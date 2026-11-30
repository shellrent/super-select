import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Bloodhound, prefetchStorage, resolveTokenizer, SearchIndex, tokenizers } from '../../js/src/autocomplete/bloodhound.js'
import { normalizeAutocomplete } from '../../js/src/autocomplete/options.js'

// The engine of the suggestions (#9), as Bloodhound: tokenizers, index, sufficient, sorter,
// remote results and the cache of prefetch. No DOM: storage and fetch are stubs.
const CITIES = ['Roma', 'Rovigo', 'Ragusa', 'Milano', 'Reggio Emilia', 'Città di Castello']

const memoryStorage = () => {
  const data = new Map()
  return {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    data
  }
}

describe('tokenizers and index', () => {
  it('splits by spaces or by everything that is not a letter or a digit, also on the fields of objects', () => {
    expect(tokenizers.whitespace(' Reggio  Emilia ')).toEqual(['Reggio', 'Emilia'])
    expect(tokenizers.nonword("Sant'Agata-di Militello")).toEqual(['Sant', 'Agata', 'di', 'Militello'])
    expect(tokenizers.whitespace(null)).toEqual([])
    expect(resolveTokenizer({ type: 'nonword', keys: ['name', 'region'] })({ name: 'Reggio-Emilia', region: 'Emilia Romagna' })).toEqual(['Reggio', 'Emilia', 'Emilia', 'Romagna'])
    expect(resolveTokenizer('nonword', datum => datum.name)({ name: 'a-b' })).toEqual(['a', 'b'])
    expect(resolveTokenizer(null, datum => datum.name)({ name: 'a b' })).toEqual(['a', 'b'])
    expect(resolveTokenizer(text => [text.toUpperCase()])('x')).toEqual(['X'])
  })

  it('finds the datums whose tokens start with every token of the query, without case and accents', () => {
    const index = new SearchIndex({ identify: String, datumTokenizer: tokenizers.whitespace, queryTokenizer: tokenizers.whitespace })
    index.add(CITIES)
    index.add(['Roma'])
    expect(index.search('ro')).toEqual(['Roma', 'Rovigo'])
    expect(index.search('R')).toEqual(['Roma', 'Rovigo', 'Ragusa', 'Reggio Emilia'])
    expect(index.search('emilia reg')).toEqual(['Reggio Emilia'])
    expect(index.search('citta cas')).toEqual(['Città di Castello'])
    expect(index.search('xyz')).toEqual([])
    expect(index.search('roma xyz')).toEqual([])
    expect(index.search('')).toEqual([])
    expect(index.all()).toHaveLength(6)
  })
})

describe('Bloodhound', () => {
  const options = extra => normalizeAutocomplete({ local: CITIES, ...extra }).datasets[0]

  it('gives the local results, ordered by the sorter', () => {
    const engine = new Bloodhound(options({ sorter: (a, b) => a.localeCompare(b) }))
    const sync = vi.fn()
    engine.search('r', sync, vi.fn())
    expect(sync).toHaveBeenCalledWith(['Ragusa', 'Reggio Emilia', 'Roma', 'Rovigo'])
    expect(engine.async).toBe(false)
  })

  it('asks the server only when the local results are fewer than sufficient, without duplicates', async () => {
    const requests = []
    vi.stubGlobal('fetch', vi.fn(async url => {
      requests.push(url)
      return { ok: true, status: 200, json: async () => ({ cities: ['Roma', 'Rocca di Papa'] }) }
    }))
    try {
      const engine = new Bloodhound(options({ sufficient: 3, remote: { url: '/cities/%QUERY', wildcard: '%QUERY', transform: response => response.cities } }), { hooks: {} })
      expect(engine.async).toBe(true)
      const async = vi.fn()
      engine.search('r', vi.fn(), async)
      expect(requests).toEqual([])
      engine.search('ro', vi.fn(), async)
      expect(requests).toEqual(['/cities/ro'])
      await vi.waitFor(() => expect(async).toHaveBeenCalledWith(['Rocca di Papa']))
      engine.dispose()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  describe('prefetch', () => {
    let storage
    beforeEach(() => {
      storage = memoryStorage()
      vi.stubGlobal('localStorage', storage)
      vi.stubGlobal('location', { protocol: 'https:' })
    })
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('loads the data once, keeps them with ttl and thumbprint, and reads them from the cache', async () => {
      const fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ items: ['Pisa', 'Prato'] }) }))
      vi.stubGlobal('fetch', fetch)
      const onPrefetch = vi.fn()
      const settings = { prefetch: { url: '/all', thumbprint: 'v1', ttl: 1000, transform: data => data.items }, local: [] }
      const first = new Bloodhound(normalizeAutocomplete(settings).datasets[0], { onPrefetch })
      await vi.waitFor(() => expect(onPrefetch).toHaveBeenCalled())
      const sync = vi.fn()
      first.search('p', sync, vi.fn())
      expect(sync).toHaveBeenCalledWith(['Pisa', 'Prato'])
      expect(JSON.parse(storage.getItem('__super_select__/all'))).toMatchObject({ data: ['Pisa', 'Prato'], thumbprint: 'v1', protocol: 'https:' })
      // A second engine reads the cache.
      const second = new Bloodhound(normalizeAutocomplete(settings).datasets[0])
      const cached = vi.fn()
      second.search('pr', cached, vi.fn())
      expect([cached.mock.calls[0][0], fetch.mock.calls.length]).toEqual([['Prato'], 1])
      // Another thumbprint, or an expired entry, goes back to the network.
      expect(prefetchStorage.get('/all', 'v2')).toBeNull()
      expect(storage.getItem('__super_select__/all')).toBeNull()
      prefetchStorage.set('/old', ['x'], { ttl: -1, thumbprint: '' })
      expect(prefetchStorage.get('/old', '')).toBeNull()
    })

    it('works without storage and without cache, and ignores a failed prefetch', async () => {
      vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
      expect(prefetchStorage.get('/x', '')).toBeNull()
      expect(() => prefetchStorage.set('/x', [], { ttl: 1, thumbprint: '' })).not.toThrow()
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })))
      const engine = new Bloodhound(normalizeAutocomplete({ prefetch: { url: '/all', cache: false }, local: ['a'] }).datasets[0])
      await new Promise(resolve => setTimeout(resolve))
      const sync = vi.fn()
      engine.search('a', sync, vi.fn())
      expect(sync).toHaveBeenCalledWith(['a'])
    })
  })
})

describe('options of the autocomplete', () => {
  it('fills the defaults of typeahead and of Bloodhound, with the group as the only dataset', () => {
    const options = normalizeAutocomplete({ local: ['a'], minLength: 2 })
    expect(options).toMatchObject({ minLength: 2, highlight: false, hint: true, forceSelection: false })
    expect(options.datasets[0]).toMatchObject({ name: 'dataset-1', limit: 5, sufficient: 5, local: ['a'], source: null })
    expect(options.datasets[0].identify({ id: 1 })).toBe('{"id":1}')
    // An array as source is the local data; normalizing again gives the same object.
    const twice = normalizeAutocomplete({ datasets: [{ name: 'uno', source: ['x'], identify: 'id' }, { source: (query, sync) => sync([]) }] })
    expect([twice.datasets[0].local, twice.datasets[0].identify({ id: 7 }), twice.datasets[1].name]).toEqual([['x'], '7', 'dataset-2'])
    expect(normalizeAutocomplete(twice)).toBe(twice)
    const remote = normalizeAutocomplete({ remote: '/search' }).datasets[0].remote
    expect(remote).toMatchObject({ url: '/search', cache: true, delay: 0 })
  })

  it('adapts prepare and transform of Bloodhound to the requests of the engine', () => {
    const prepare = vi.fn((query, request) => ({ ...request, url: `${request.url}?search=${query}` }))
    const { remote } = normalizeAutocomplete({ remote: { url: '/s', prepare, transform: response => response.list } }).datasets[0]
    expect(remote.prepare({ term: 'ab' }, { url: '/s' })).toEqual({ url: '/s?search=ab' })
    expect(remote.processResults({ list: [1] })).toEqual([1])
  })

  it('rejects unknown options and values that are not allowed', () => {
    for (const [options, message] of [
      [{ local: [], minLenght: 1 }, /"autocomplete.datasets\[0\].minLenght" must be a known option/],
      [{ local: [], minLength: -1 }, /"autocomplete.minLength"/],
      [{ local: [], hint: 'yes' }, /"autocomplete.hint"/],
      [{ local: [], classNames: { open: 'x' } }, /"autocomplete.classNames.open"/],
      [{ local: [], classNames: { menu: 3 } }, /"autocomplete.classNames.menu"/],
      [{ datasets: [] }, /"autocomplete.datasets"/],
      [{ datasets: [{ local: [] }], limit: 3 }, /"autocomplete.datasets" must be alone/],
      [{ local: [], name: 'con spazio' }, /"autocomplete.datasets\[0\].name"/],
      [{ source: 'x' }, /"autocomplete.datasets\[0\].source"/],
      [{ local: [], limit: 0 }, /"autocomplete.datasets\[0\].limit"/],
      [{ local: [], sufficient: -1 }, /"autocomplete.datasets\[0\].sufficient"/],
      [{ local: [], display: 3 }, /"autocomplete.datasets\[0\].display"/],
      [{ local: [], sorter: 'x' }, /"autocomplete.datasets\[0\].sorter"/],
      [{ local: 'x' }, /"autocomplete.datasets\[0\].local"/],
      [{ local: [], datumTokenizer: 'comma' }, /"autocomplete.datasets\[0\].datumTokenizer"/],
      [{ local: [], templates: { empty: 'x' } }, /"autocomplete.datasets\[0\].templates.empty"/],
      [{ local: [], templates: { notFound: 3 } }, /"autocomplete.datasets\[0\].templates.notFound"/],
      [{ local: [], templates: 'x' }, /"autocomplete.datasets\[0\].templates"/],
      [{ prefetch: {} }, /"autocomplete.datasets\[0\].prefetch.url"/],
      [{ prefetch: { url: '/x', ttl: -1 } }, /"autocomplete.datasets\[0\].prefetch.ttl"/],
      [{ prefetch: { url: '/x', expire: 1 } }, /"autocomplete.datasets\[0\].prefetch.expire" must be a known option/],
      [{ prefetch: { url: '/x', transform: 'x' } }, /"autocomplete.datasets\[0\].prefetch.transform"/],
      [{ remote: { url: '/x', transform: 'x' } }, /"autocomplete.datasets\[0\].remote.transform"/],
      [{ remote: { url: '/x', prepare: 'x' } }, /"autocomplete.datasets\[0\].remote.prepare"/],
      [{ remote: { url: '/x', delay: -1 } }, /"autocomplete.datasets\[0\].remote.delay"/],
      [{ async: 'yes', local: [] }, /"autocomplete.datasets\[0\].async"/]
    ]) {
      expect(() => normalizeAutocomplete(options)).toThrow(message)
    }
  })
})
