// The demos of the site have no server: while the page is open, the requests to
// /demo-api/ are answered in the browser by the same routes as the development server
// (examples/mock-api.mjs). Every other request goes to the real fetch.
import { answer } from '../examples/mock-api.mjs'

const PREFIX = '/demo-api/'

export function installDemoApi() {
  const original = window.fetch
  window.fetch = (resource, options = {}) => {
    const url = new URL(typeof resource === 'string' ? resource : resource.url, window.location.href)
    if (url.origin !== window.location.origin || !url.pathname.startsWith(PREFIX)) {
      return original(resource, options)
    }
    const headers = Object.fromEntries([...new Headers(options.headers)].map(([name, value]) => [name.toLowerCase(), value]))
    const { status, body, delay } = answer({ route: decodeURIComponent(url.pathname.slice(PREFIX.length)), searchParams: url.searchParams, headers })
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer)
        reject(new DOMException('The request was aborted.', 'AbortError'))
      }
      // Some latency, as a real server, so the "Searching…" state is visible.
      const timer = setTimeout(() => {
        options.signal?.removeEventListener('abort', abort)
        resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
      }, Math.max(delay, 250))
      if (options.signal?.aborted) abort()
      else options.signal?.addEventListener('abort', abort, { once: true })
    })
  }
  return () => {
    window.fetch = original
  }
}
