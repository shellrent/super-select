// The suggestion engine of the autocomplete (#9), as Bloodhound of typeahead.js 0.11.1:
// a local index (`local`, `prefetch`) searched by the prefixes of the tokens, and remote
// results (`remote`) when the local ones are fewer than `sufficient`. The remote requests
// use the engine of the remote search (util/remote.js). Written from scratch: the trie and
// the tokenizers follow the behavior of the original, not its code.
import { foldText } from '../util/search.js'
import { RemoteSearch } from '../util/remote.js'

const WHITESPACE = /\s+/
const NONWORD = /[^\p{L}\p{N}_]+/u

const toText = value => (value === undefined || value === null ? '' : String(value))

/** The tokenizers of Bloodhound: by spaces, or by everything that is not a letter or a digit. */
export const tokenizers = Object.freeze({
  whitespace: text => toText(text).split(WHITESPACE).filter(Boolean),
  nonword: text => toText(text).split(NONWORD).filter(Boolean)
})

/**
 * A tokenizer from the options: a function, the name of one of `tokenizers`, or
 * `{ type, keys }` for the fields of an object (Bloodhound.tokenizers.obj). Without a
 * tokenizer the text of a datum (`text(datum)`) is split by spaces.
 */
export const resolveTokenizer = (spec, text = toText) => {
  if (typeof spec === 'function') return spec
  if (typeof spec === 'string') return datum => tokenizers[spec](typeof datum === 'object' && datum !== null ? text(datum) : datum)
  if (spec && typeof spec === 'object') {
    const split = tokenizers[spec.type ?? 'whitespace']
    return datum => spec.keys.flatMap(key => split(datum?.[key]))
  }
  return datum => tokenizers.whitespace(typeof datum === 'object' && datum !== null ? text(datum) : datum)
}

// The tokens compared: lower case and, unlike Bloodhound, without accents.
const normalize = tokens => tokens.map(token => foldText(token)).filter(Boolean)

/** The index of the local datums: a trie of the prefixes of their tokens. */
export class SearchIndex {
  constructor({ identify, datumTokenizer, queryTokenizer }) {
    this._identify = identify
    this._datumTokenizer = datumTokenizer
    this._queryTokenizer = queryTokenizer
    this.reset()
  }

  reset() {
    this._datums = new Map()
    this._trie = { children: new Map(), ids: [] }
  }

  add(data) {
    for (const datum of data) {
      const id = this._identify(datum)
      const known = this._datums.has(id)
      this._datums.set(id, datum)
      if (known) continue
      for (const token of normalize(this._datumTokenizer(datum))) {
        let node = this._trie
        for (const char of token) {
          if (!node.children.has(char)) node.children.set(char, { children: new Map(), ids: [] })
          node = node.children.get(char)
          if (node.ids.at(-1) !== id) node.ids.push(id)
        }
      }
    }
  }

  /** The datums whose tokens start with every token of the query, in the order they were added. */
  search(query) {
    let matches = null
    for (const token of normalize(this._queryTokenizer(query))) {
      let node = this._trie
      for (const char of token) {
        node = node?.children.get(char)
        if (!node) return []
      }
      const ids = new Set(node.ids)
      matches = matches ? matches.filter(id => ids.has(id)) : [...ids]
      if (!matches.length) return []
    }
    return (matches ?? []).map(id => this._datums.get(id))
  }

  all() {
    return [...this._datums.values()]
  }
}

const STORAGE_PREFIX = '__super_select__'

/**
 * The cache of `prefetch` in localStorage, as Bloodhound: data, protocol and thumbprint
 * with an expiry. Every access is in a try/catch: without storage (private mode, blocked
 * site data) nothing is kept and the data come from the network.
 */
export const prefetchStorage = {
  get(key, thumbprint) {
    try {
      const raw = globalThis.localStorage?.getItem(`${STORAGE_PREFIX}${key}`)
      if (!raw) return null
      const stored = JSON.parse(raw)
      const fresh = stored.expires > Date.now() && stored.thumbprint === thumbprint && stored.protocol === globalThis.location?.protocol
      if (!fresh) {
        globalThis.localStorage.removeItem(`${STORAGE_PREFIX}${key}`)
        return null
      }
      return stored.data
    } catch {
      return null
    }
  },
  set(key, data, { ttl, thumbprint }) {
    try {
      globalThis.localStorage?.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify({ data, thumbprint, protocol: globalThis.location?.protocol, expires: Date.now() + ttl }))
    } catch {
      // Storage full or not allowed: the data stay only in memory.
    }
  }
}

/**
 * A source in the form of typeahead, `(query, sync, async)`, from the options of
 * Bloodhound: `local`, `prefetch` (loaded at once, kept with `cache`, `ttl` and
 * `thumbprint`), `remote` (asked when the local results are fewer than `sufficient`),
 * `identify`, `sorter`. `hooks` receive the events of the requests; `onPrefetch` is
 * called when the prefetched data arrive.
 */
export class Bloodhound {
  constructor(options, { hooks = {}, onPrefetch = null, text = toText } = {}) {
    this._options = options
    this._identify = options.identify
    this._index = new SearchIndex({
      identify: options.identify,
      datumTokenizer: resolveTokenizer(options.datumTokenizer, text),
      queryTokenizer: resolveTokenizer(options.queryTokenizer ?? 'whitespace')
    })
    this._index.add(options.local ?? [])
    this._remote = options.remote ? new RemoteSearch(options.remote, hooks, new Map()) : null
    this._onPrefetch = onPrefetch
    this._controller = null
    if (options.prefetch) this._prefetch()
  }

  /** Whether remote results can arrive after the local ones. */
  get async() {
    return Boolean(this._remote)
  }

  _prefetch() {
    const { url, cache, cacheKey, ttl, thumbprint, transform, prepare, headers, credentials } = this._options.prefetch
    const key = cacheKey ?? url
    const stored = cache ? prefetchStorage.get(key, thumbprint) : null
    if (stored) {
      this._index.add(stored)
      return
    }
    const controller = new AbortController()
    this._controller = controller
    const request = { url, method: 'GET', headers: { ...headers }, credentials, body: null }
    const ready = prepare ? (prepare(request) ?? request) : request
    fetch(ready.url, { method: ready.method, headers: ready.headers, credentials: ready.credentials, signal: controller.signal })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then(data => {
        if (controller.signal.aborted) return
        const datums = transform ? transform(data) : data
        if (!Array.isArray(datums)) return
        this._index.add(datums)
        if (cache) prefetchStorage.set(key, datums, { ttl, thumbprint })
        this._onPrefetch?.()
      })
      .catch(() => {
        // A prefetch that fails leaves the local data; the remote ones still arrive.
      })
  }

  search(query, sync, async) {
    const { sorter, sufficient } = this._options
    let local = this._index.search(query)
    if (sorter) local = [...local].sort(sorter)
    sync(local)
    if (!this._remote) return
    if (local.length >= sufficient) {
      this._remote.abort({ silent: true })
      return
    }
    const known = new Set(local.map(datum => this._identify(datum)))
    this._remote.query({ term: query }, result => {
      if (result.results) async(result.results.filter(datum => !known.has(this._identify(datum))))
      else async([])
    })
  }

  /** Stops the request in progress (a new query, the closing of the menu). */
  cancel() {
    this._remote?.abort()
  }

  dispose() {
    this._controller?.abort()
    this._remote?.dispose()
  }
}
