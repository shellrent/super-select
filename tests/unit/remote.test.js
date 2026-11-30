import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildRequest, normalizeRemote, normalizeResponse, RemoteSearch, serializeParams } from '../../js/src/util/remote.js'

// The engine of the remote requests (#7), without a DOM: fetch is replaced by a stub that
// answers when the test says so.
const json = (body, { status = 200 } = {}) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

const deferredFetch = () => {
  const calls = []
  const stub = vi.fn((url, init) => new Promise((resolve, reject) => {
    const call = { url, init, resolve, reject }
    init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
    calls.push(call)
  }))
  return { stub, calls }
}

const flush = async () => {
  for (let index = 0; index < 5; index++) await Promise.resolve()
}

describe('options of the remote requests', () => {
  it('fills the defaults and validates every option', () => {
    expect(normalizeRemote({ url: '/search' })).toMatchObject({ url: '/search', delay: 0, rateLimitBy: 'debounce', method: 'GET', credentials: 'same-origin', cache: false, wildcard: null })
    expect(normalizeRemote({ url: '/search', method: 'post' }).method).toBe('POST')
    expect(normalizeRemote({ transport: () => {} }).url).toBeNull()
    for (const [options, message] of [
      [true, /"remote.url" must be set/],
      [{}, /"remote.url" must be set/],
      [{ url: 3 }, /"remote.url" must be a string or a function/],
      [{ url: '/s', delay: -1 }, /"remote.delay"/],
      [{ url: '/s', delay: 1.5 }, /"remote.delay"/],
      [{ url: '/s', rateLimitBy: 'later' }, /"remote.rateLimitBy"/],
      [{ url: '/s', data: {} }, /"remote.data"/],
      [{ url: '/s', processResults: 'x' }, /"remote.processResults"/],
      [{ url: '/s', method: 'GET /' }, /"remote.method"/],
      [{ url: '/s', headers: { a: 1 } }, /"remote.headers"/],
      [{ url: '/s', credentials: 'all' }, /"remote.credentials"/],
      [{ url: '/s', cache: 'yes' }, /"remote.cache"/],
      [{ url: '/s', wildcard: '' }, /"remote.wildcard"/],
      [{ url: '/s', dataType: 'json' }, /"remote.dataType" must be a known option/]
    ]) {
      expect(() => normalizeRemote(options)).toThrow(message)
    }
  })

  it('writes the parameters as select2 sends them', () => {
    expect(serializeParams({ term: 'a b', _type: 'query', page: undefined, q: 'a b', none: null })).toBe('term=a+b&_type=query&q=a+b&none=')
    expect(serializeParams({ ids: [1, 2], filter: { kind: 'x', deep: [{ a: true }] } })).toBe('ids%5B%5D=1&ids%5B%5D=2&filter%5Bkind%5D=x&filter%5Bdeep%5D%5B0%5D%5Ba%5D=true')
    expect(serializeParams('raw=1')).toBe('raw=1')
    expect(serializeParams(null)).toBe('')
  })

  it('builds the request of the Manager: ?term= with the default parameters of select2', () => {
    const request = buildRequest(normalizeRemote({ url: '/clients/search' }), { term: 'ros', _type: 'query' })
    expect(request).toEqual({
      url: '/clients/search?term=ros&_type=query&q=ros',
      method: 'GET',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'same-origin',
      body: null
    })
  })

  it('builds the URL from a function, a wildcard or custom parameters, and sends other methods as a form', () => {
    const params = { term: 'a/b', _type: 'query:append', page: 2 }
    expect(buildRequest(normalizeRemote({ url: p => `/s?page=${p.page}`, data: p => ({ text: p.term }) }), params).url).toBe('/s?page=2&text=a%2Fb')
    expect(buildRequest(normalizeRemote({ url: '/find/%QUERY', wildcard: '%QUERY' }), params).url).toBe('/find/a%2Fb')
    expect(buildRequest(normalizeRemote({ url: '/find/%QUERY', wildcard: '%QUERY', data: p => ({ page: p.page }) }), params).url).toBe('/find/a%2Fb?page=2')
    const post = buildRequest(normalizeRemote({ url: '/s', method: 'POST', headers: { 'x-requested-with': 'Fetch' } }), params)
    expect(post).toMatchObject({ url: '/s', method: 'POST', body: 'term=a%2Fb&_type=query%3Aappend&page=2&q=a%2Fb' })
    expect(post.headers).toEqual({ 'x-requested-with': 'Fetch', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' })
  })

  it('reads a list, the format of select2 or the result of processResults', () => {
    const params = { term: '' }
    expect(normalizeResponse([{ id: 1, text: 'A' }], params, null)).toEqual({ results: [{ id: 1, text: 'A' }], pagination: { more: false } })
    expect(normalizeResponse({ results: [], pagination: { more: 1 } }, params, null)).toEqual({ results: [], pagination: { more: true } })
    expect(normalizeResponse({ items: ['x'] }, params, (data, query) => ({ results: data.items.map(text => ({ id: text, text, query: query.term })) })))
      .toEqual({ results: [{ id: 'x', text: 'x', query: '' }], pagination: { more: false } })
    expect(normalizeResponse({ items: [] }, params, null)).toBeNull()
  })
})

describe('remote search', () => {
  let network
  beforeEach(() => {
    network = deferredFetch()
    vi.stubGlobal('fetch', network.stub)
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('waits for a pause (debounce), aborts the request in progress and answers only the last query', async () => {
    const hooks = { onRequest: vi.fn(), onResponse: vi.fn(), onAbort: vi.fn() }
    const search = new RemoteSearch(normalizeRemote({ url: '/s', delay: 300 }), hooks)
    const callback = vi.fn()
    search.query({ term: 'r', _type: 'query' }, callback)
    search.query({ term: 'ro', _type: 'query' }, callback)
    vi.advanceTimersByTime(299)
    expect(network.stub).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(network.calls.map(call => call.url)).toEqual(['/s?term=ro&_type=query&q=ro'])
    expect(network.calls[0].init).toMatchObject({ method: 'GET', credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    expect(search.busy).toBe(true)
    // A new query aborts the request in progress at once, not after the wait.
    search.query({ term: 'ros', _type: 'query' }, callback)
    expect(network.calls[0].init.signal.aborted).toBe(true)
    expect(hooks.onAbort).toHaveBeenCalledWith({ params: { term: 'ro', _type: 'query' } })
    vi.advanceTimersByTime(300)
    network.calls[1].resolve(json([{ id: 1, text: 'Rossi' }]))
    await flush()
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith({ results: [{ id: 1, text: 'Rossi' }], pagination: { more: false }, cached: false })
    expect(hooks.onRequest).toHaveBeenCalledTimes(2)
    expect(hooks.onResponse.mock.calls[0][0]).toMatchObject({ params: { term: 'ros' }, cached: false, response: [{ id: 1, text: 'Rossi' }] })
    expect(search.busy).toBe(false)
  })

  it('throttles: at most one request every delay, the last parameters at the end of the interval', () => {
    const search = new RemoteSearch(normalizeRemote({ url: '/s', delay: 300, rateLimitBy: 'throttle' }))
    search.query({ term: 'a' }, () => {})
    expect(network.calls.length).toBe(1)
    vi.advanceTimersByTime(100)
    search.query({ term: 'ab' }, () => {})
    search.query({ term: 'abc' }, () => {})
    expect(network.calls.length).toBe(1)
    vi.advanceTimersByTime(200)
    expect(network.calls.map(call => new URL(call.url, 'http://x').searchParams.get('term'))).toEqual(['a', 'abc'])
    vi.advanceTimersByTime(400)
    search.query({ term: 'abcd' }, () => {})
    expect(network.calls.length).toBe(3)
  })

  it('sends immediate queries without waiting and keeps the results with cache', async () => {
    const hooks = { onRequest: vi.fn(), onResponse: vi.fn() }
    const cache = new Map()
    const search = new RemoteSearch(normalizeRemote({ url: '/s', delay: 300, cache: true }), hooks, cache)
    const callback = vi.fn()
    search.query({ term: '' }, callback, { immediate: true })
    network.calls[0].resolve(json({ results: [{ id: 'a', text: 'A' }], pagination: { more: true } }))
    await flush()
    search.query({ term: '' }, callback, { immediate: true })
    expect(network.calls.length).toBe(1)
    expect(callback.mock.calls.map(([result]) => result.cached)).toEqual([false, true])
    expect(callback.mock.calls[1][0]).toMatchObject({ results: [{ id: 'a' }], pagination: { more: true } })
    expect(hooks.onResponse.mock.calls[1][0]).toMatchObject({ cached: true, response: null })
    expect(hooks.onRequest).toHaveBeenCalledTimes(1)
    expect(cache.size).toBe(1)
  })

  it('reports HTTP, network, JSON and format errors without throwing', async () => {
    const onError = vi.fn()
    const search = new RemoteSearch(normalizeRemote({ url: '/s' }), { onError })
    const callback = vi.fn()
    const answer = async reply => {
      search.query({ term: 'x' }, callback)
      reply(network.calls.at(-1))
      await flush()
    }
    await answer(call => call.resolve(json({}, { status: 500 })))
    await answer(call => call.reject(new TypeError('Failed to fetch')))
    await answer(call => call.resolve({ ok: true, status: 200, json: async () => JSON.parse('<html>') }))
    await answer(call => call.resolve(json({ data: [] })))
    expect(onError.mock.calls.map(([info]) => [info.reason, info.status])).toEqual([['http', 500], ['network', null], ['parse', 200], ['format', null]])
    expect(callback.mock.calls.every(([result]) => result.error instanceof Error)).toBe(true)
  })

  it('cancels a request from onRequest and answers a format error of processResults', async () => {
    const callback = vi.fn()
    const canceled = new RemoteSearch(normalizeRemote({ url: '/s' }), { onRequest: () => false })
    canceled.query({ term: 'x' }, callback)
    expect([network.calls.length, callback.mock.calls[0][0]]).toEqual([0, { canceled: true }])
    const onError = vi.fn()
    const broken = new RemoteSearch(normalizeRemote({ url: '/s', processResults: () => { throw new Error('bad') } }), { onError })
    broken.query({ term: 'x' }, callback)
    network.calls[0].resolve(json([]))
    await flush()
    expect(onError.mock.calls[0][0]).toMatchObject({ reason: 'format' })
    expect(onError.mock.calls[0][0].error.cause.message).toBe('bad')
  })

  it('uses a custom transport, which can abort and fail', () => {
    const abort = vi.fn()
    let success
    let failure
    const transport = vi.fn((request, ok, ko) => {
      success = ok
      failure = ko
      return { abort }
    })
    const callback = vi.fn()
    const onError = vi.fn()
    const search = new RemoteSearch(normalizeRemote({ transport, data: params => ({ search: params.term }) }), { onError })
    search.query({ term: 'x' }, callback)
    expect(transport.mock.calls[0][0]).toMatchObject({ url: '?search=x', method: 'GET', params: { term: 'x' } })
    expect(transport.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal)
    search.query({ term: 'xy' }, callback)
    expect(abort).toHaveBeenCalledTimes(1)
    success([{ id: 1, text: 'One' }])
    expect(callback).toHaveBeenCalledWith({ results: [{ id: 1, text: 'One' }], pagination: { more: false }, cached: false })
    search.query({ term: 'z' }, callback)
    failure(new Error('down'))
    expect(onError.mock.calls[0][0]).toMatchObject({ reason: 'transport' })
    // A transport that throws is an error too.
    const throwing = new RemoteSearch(normalizeRemote({ transport: () => { throw new Error('x') } }), { onError })
    throwing.query({ term: 'a' }, callback)
    expect(onError).toHaveBeenCalledTimes(2)
    // A URL function that throws gives an error of the request.
    new RemoteSearch(normalizeRemote({ url: () => { throw new Error('no url') } }), { onError }).query({ term: 'a' }, callback)
    expect(onError.mock.calls[2][0].reason).toBe('request')
  })

  it('dispose() aborts the waiting query and the request in progress, silently', async () => {
    const onAbort = vi.fn()
    const callback = vi.fn()
    const search = new RemoteSearch(normalizeRemote({ url: '/s', delay: 100 }), { onAbort })
    search.query({ term: 'a' }, callback, { immediate: true })
    search.dispose()
    expect(network.calls[0].init.signal.aborted).toBe(true)
    search.query({ term: 'b' }, callback)
    search.dispose()
    vi.advanceTimersByTime(200)
    await flush()
    expect([network.calls.length, onAbort.mock.calls.length, callback.mock.calls.length]).toEqual([1, 0, 0])
  })
})
