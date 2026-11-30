// Remote requests, independent of the mode: the remote search (#7) uses them, and so will
// the remote suggestions of the tags and of the autocomplete (#8, #9). The options are
// those of `ajax` in select2 4.0.13, with `wildcard` and `rateLimitBy` from Bloodhound; the
// transport is `fetch` with an AbortController instead of $.ajax.
const RATE_LIMITS = Object.freeze(['debounce', 'throttle'])
const CREDENTIALS = Object.freeze(['omit', 'same-origin', 'include'])

export const RemoteDefault = Object.freeze({
  url: null,
  wildcard: null,
  delay: 0,
  rateLimitBy: 'debounce',
  data: null,
  method: 'GET',
  headers: {},
  credentials: 'same-origin',
  processResults: null,
  prepare: null,
  transport: null,
  cache: false
})

const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * The options of a remote source with their defaults, validated: `true` alone is not
 * enough, a `url` or a `transport` is required. `name` is the option in the messages.
 */
export const normalizeRemote = (value, name = 'remote') => {
  const invalid = (option, expected) => {
    throw new RangeError(`SUPER-SELECT: Option "${name}.${option}" must be ${expected}.`)
  }
  const options = { ...RemoteDefault, ...(isPlainObject(value) ? value : {}) }
  for (const key of Object.keys(options)) {
    if (!Object.hasOwn(RemoteDefault, key)) invalid(key, 'a known option (it does not exist)')
  }
  const { url, wildcard, delay, rateLimitBy, data, method, headers, credentials, processResults, prepare, transport, cache } = options
  if (url !== null && typeof url !== 'string' && typeof url !== 'function') invalid('url', 'a string or a function')
  if (!url && !transport) invalid('url', 'set, unless "remote.transport" makes the requests')
  if (wildcard !== null && (typeof wildcard !== 'string' || !wildcard)) invalid('wildcard', 'null or a non-empty string')
  if (!Number.isInteger(delay) || delay < 0) invalid('delay', 'a non-negative integer (milliseconds)')
  if (!RATE_LIMITS.includes(rateLimitBy)) invalid('rateLimitBy', '"debounce" or "throttle"')
  for (const [option, fn] of [['data', data], ['processResults', processResults], ['prepare', prepare], ['transport', transport]]) {
    if (fn !== null && typeof fn !== 'function') invalid(option, 'null or a function')
  }
  if (typeof method !== 'string' || !/^[a-z]+$/i.test(method)) invalid('method', 'an HTTP method')
  if (!isPlainObject(headers) || Object.values(headers).some(header => typeof header !== 'string')) invalid('headers', 'an object of strings')
  if (!CREDENTIALS.includes(credentials)) invalid('credentials', '"omit", "same-origin" or "include"')
  if (typeof cache !== 'boolean') invalid('cache', 'a boolean')
  return Object.freeze({ ...options, method: method.toUpperCase(), headers: { ...headers } })
}

// The parameters of select2: those of the query, plus `q` with the same text.
const defaultData = params => ({ ...params, q: params.term })

/**
 * Parameters as select2 sends them: arrays as `key[]`, objects as `key[name]`; a
 * string is already encoded. Undefined values are left out, null is empty.
 */
export const serializeParams = data => {
  if (typeof data === 'string') return data
  const search = new URLSearchParams()
  const add = (key, value) => {
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) add(`${key}[${typeof item === 'object' && item !== null ? index : ''}]`, item)
    } else if (isPlainObject(value)) {
      for (const [name, item] of Object.entries(value)) add(`${key}[${name}]`, item)
    } else if (value !== undefined) {
      search.append(key, value === null ? '' : String(value))
    }
  }
  for (const [key, value] of Object.entries(data ?? {})) add(key, value)
  return search.toString()
}

const sameOrigin = url => {
  if (typeof location === 'undefined') return true
  try {
    return new URL(url, document.baseURI).origin === location.origin
  } catch {
    return false
  }
}

/**
 * The request for the parameters of a query: URL (from the function, with the text in
 * place of `wildcard`), method, headers and body. As select2 always did, a request to the same
 * origin carries `X-Requested-With: XMLHttpRequest`, unless `headers` sets it.
 */
export const buildRequest = (options, params) => {
  let url = typeof options.url === 'function' ? options.url(params) : (options.url ?? '')
  url = String(url ?? '')
  if (options.wildcard) url = url.replaceAll(options.wildcard, encodeURIComponent(params.term ?? ''))
  // With `wildcard` the text is in the URL: no parameters unless `data` asks for them.
  const data = options.data ?? (options.wildcard ? () => ({}) : defaultData)
  const query = serializeParams(data(params))
  const headers = { ...options.headers }
  const hasHeader = name => Object.keys(headers).some(key => key.toLowerCase() === name)
  if (!hasHeader('x-requested-with') && sameOrigin(url)) headers['X-Requested-With'] = 'XMLHttpRequest'
  let body = null
  if (options.method === 'GET' || options.method === 'HEAD') {
    if (query) url += `${url.includes('?') ? '&' : '?'}${query}`
  } else {
    body = query
    if (!hasHeader('content-type')) headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8'
  }
  const request = { url, method: options.method, headers, credentials: options.credentials, body }
  // `prepare` of Bloodhound changes the request of a query (#9).
  return options.prepare ? (options.prepare(params, request) ?? request) : request
}

/**
 * The response in the format of select2, `{ results, pagination: { more } }`: from
 * `processResults` when given, otherwise the response must be a list or already have
 * `results`. Returns null for any other format.
 */
export const normalizeResponse = (response, params, processResults) => {
  const value = processResults ? processResults(response, params) : response
  const results = Array.isArray(value) ? value : value?.results
  if (!Array.isArray(results)) return null
  return { results, pagination: { more: Boolean(value?.pagination?.more) } }
}

class RequestError extends Error {
  constructor(reason, { status = null, cause = null } = {}) {
    super(`SUPER-SELECT: the remote request failed (${reason}).`, { cause })
    this.reason = reason
    this.status = status
  }
}

/**
 * The requests of one instance. `query(params, callback)` waits as `rateLimitBy` says
 * (no wait with `immediate`), aborts the request in progress and calls `callback` once
 * with `{ results, pagination, cached }`, `{ error }` or `{ canceled: true }`; an aborted
 * query never calls it. The hooks receive every step: `onRequest` can cancel the request
 * by returning false.
 */
export class RemoteSearch {
  constructor(options, hooks = {}, cache = new Map()) {
    this._options = options
    this._hooks = hooks
    this._cache = cache
    this._timer = null
    this._pending = null
    this._last = 0
    this._current = null
  }

  /** Whether a query waits or a request is in progress. */
  get busy() {
    return Boolean(this._timer || this._current)
  }

  query(params, callback, { immediate = false } = {}) {
    this.abort()
    const run = () => {
      this._timer = null
      this._pending = null
      this._last = Date.now()
      this._send(params, callback)
    }
    const wait = this._options.delay
    if (immediate || !wait) {
      run()
      return
    }
    if (this._options.rateLimitBy === 'throttle') {
      // At most one request every `delay` ms: now if the last one is old enough,
      // otherwise at the end of the interval with the last parameters.
      const left = this._last + wait - Date.now()
      if (left <= 0) {
        run()
        return
      }
      this._pending = { params }
      this._timer = setTimeout(run, left)
      return
    }
    this._pending = { params }
    this._timer = setTimeout(run, wait)
  }

  /** Stops the waiting query and the request in progress; `onAbort` reports the request. */
  abort({ silent = false } = {}) {
    clearTimeout(this._timer)
    this._timer = null
    this._pending = null
    const current = this._current
    if (!current) return
    this._current = null
    current.controller.abort()
    current.handle?.abort?.()
    if (!silent) this._hooks.onAbort?.({ params: current.params })
  }

  dispose() {
    this.abort({ silent: true })
    this._hooks = {}
  }

  _send(params, callback) {
    const options = this._options
    let request
    try {
      request = buildRequest(options, params)
    } catch (error) {
      this._fail({ params, callback, current: null }, new RequestError('request', { cause: error }))
      return
    }
    const key = options.cache ? JSON.stringify([request.method, request.url, request.body]) : null
    if (key && this._cache.has(key)) {
      const result = { ...this._cache.get(key), cached: true }
      this._hooks.onResponse?.({ params, ...result, response: null })
      callback(result)
      return
    }
    if (this._hooks.onRequest?.({ params, ...request }) === false) {
      callback({ canceled: true })
      return
    }
    const controller = new AbortController()
    const current = { params, controller, handle: null, callback }
    this._current = current
    const succeed = response => {
      if (this._current !== current) return
      let result
      try {
        result = normalizeResponse(response, params, options.processResults)
      } catch (error) {
        this._fail(current, new RequestError('format', { cause: error }))
        return
      }
      if (!result) {
        this._fail(current, new RequestError('format'))
        return
      }
      this._current = null
      if (key) this._cache.set(key, result)
      this._hooks.onResponse?.({ params, ...result, cached: false, response })
      callback({ ...result, cached: false })
    }
    const fail = error => {
      if (this._current !== current) return
      this._fail(current, error instanceof RequestError ? error : new RequestError('transport', { cause: error }))
    }
    if (options.transport) {
      try {
        current.handle = options.transport({ ...request, params, signal: controller.signal }, succeed, fail)
      } catch (error) {
        fail(error)
      }
      return
    }
    this._fetch(request, controller.signal).then(succeed, fail)
  }

  async _fetch({ url, method, headers, credentials, body }, signal) {
    let response
    try {
      response = await fetch(url, { method, headers, credentials, body, signal })
    } catch (error) {
      throw new RequestError('network', { cause: error })
    }
    if (!response.ok) {
      throw new RequestError('http', { status: response.status })
    }
    try {
      return await response.json()
    } catch (error) {
      throw new RequestError('parse', { status: response.status, cause: error })
    }
  }

  _fail(current, error) {
    if (this._current === current) this._current = null
    const { params, callback } = current
    this._hooks.onError?.({ params, reason: error.reason, status: error.status, error })
    callback({ error })
  }
}
