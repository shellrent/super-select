// Routes simulated by the development server (`npm run dev`, and the server of the
// Playwright tests) for the examples and the comparison page: the remote search (#7)
// works without a real backend. They answer as the routes of the Manager:
//
// - /examples/api/cities?term=: [{ id, text, html }] without pagination, only with the
//   header X-Requested-With: XMLHttpRequest (400 without it, as the router of the Manager);
// - /examples/api/cities-paged?term=&page=: { results, pagination: { more } }, 10 per page;
// - /examples/api/slow: as cities, after 1.5 s;
// - /examples/api/error: 500;
// - /examples/api/typeahead/<text>: { cities: [strings] }, the text concatenated to the URL,
//   as TypeaheadField;
// - /examples/api/autocomplete?term=: [{ label, value }], as AutocompleteField;
// - /examples/api/tags/<text>: { regions: [{ value, text }] }, as the suggestions of the tags;
// - /examples/api/prefetch: every city, for prefetch.
const CITIES = [
  ['Bari', 'Puglia'], ['Bergamo', 'Lombardia'], ['Bologna', 'Emilia-Romagna'], ['Bolzano', 'Trentino-Alto Adige'],
  ['Brescia', 'Lombardia'], ['Cagliari', 'Sardegna'], ['Catania', 'Sicilia'], ['Città di Castello', 'Umbria'],
  ['Como', 'Lombardia'], ['Cosenza', 'Calabria'], ['Ferrara', 'Emilia-Romagna'], ['Firenze', 'Toscana'],
  ['Genova', 'Liguria'], ['La Spezia', 'Liguria'], ['Lecce', 'Puglia'], ['Livorno', 'Toscana'],
  ['Lucca', 'Toscana'], ['Messina', 'Sicilia'], ['Milano', 'Lombardia'], ['Modena', 'Emilia-Romagna'],
  ['Napoli', 'Campania'], ['Novara', 'Piemonte'], ['Padova', 'Veneto'], ['Palermo', 'Sicilia'],
  ['Parma', 'Emilia-Romagna'], ['Perugia', 'Umbria'], ['Pescara', 'Abruzzo'], ['Pisa', 'Toscana'],
  ['Reggio Calabria', 'Calabria'], ['Rimini', 'Emilia-Romagna'], ['Roma', 'Lazio'], ['Salerno', 'Campania'],
  ['Sassari', 'Sardegna'], ['Siena', 'Toscana'], ['Taranto', 'Puglia'], ['Torino', 'Piemonte'],
  ['Trento', 'Trentino-Alto Adige'], ['Trieste', 'Friuli-Venezia Giulia'], ['Udine', 'Friuli-Venezia Giulia'],
  ['Venezia', 'Veneto'], ['Verona', 'Veneto'], ['Vicenza', 'Veneto']
].map(([text, region], index) => ({
  id: String(index + 1),
  text,
  region,
  // HTML from the server, as the Manager does: the component sanitizes it.
  html: `${text} <small>${region}</small>`
}))

const PAGE_SIZE = 10

const fold = text => text.toLocaleLowerCase('it').normalize('NFD').replace(/\p{Diacritic}/gu, '')

/**
 * The answer of a route, without Node or the DOM: the development server sends it, and
 * the demos of the documentation site answer their requests with it in the browser.
 * `route` is the path after /examples/api/, `headers` has lower-case names.
 * @param {{ route: string, searchParams: URLSearchParams, headers?: Record<string, string> }} request
 * @returns {{ status: number, body: unknown, delay: number }}
 */
export const answer = ({ route, searchParams, headers = {} }) => {
  const term = fold(searchParams.get('term') ?? '')
  const found = CITIES.filter(city => fold(city.text).includes(term))
  const [base, rest = ''] = route.split(/\/(.*)/s)
  if (base === 'typeahead' || base === 'tags') {
    const text = fold(decodeURIComponent(rest))
    if (base === 'typeahead') {
      return { status: 200, body: { cities: CITIES.filter(city => fold(city.text).includes(text)).map(city => city.text) }, delay: 0 }
    }
    const regions = [...new Set(CITIES.map(city => city.region))].filter(region => fold(region).includes(text))
    return { status: 200, body: { regions: regions.map(region => ({ value: fold(region).replace(/\W+/g, '-'), text: region })) }, delay: 0 }
  }
  if (route === 'autocomplete') {
    return { status: 200, body: found.map(city => ({ label: `${city.text} (${city.region})`, value: city.text })), delay: 0 }
  }
  if (route === 'prefetch') return { status: 200, body: CITIES.map(city => city.text), delay: 0 }
  if (route === 'error') return { status: 500, body: { error: 'Errore simulato' }, delay: 0 }
  if (route === 'cities-paged') {
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const results = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ id, text, region }) => ({ id, text, region }))
    return { status: 200, body: { results, pagination: { more: page * PAGE_SIZE < found.length } }, delay: 0 }
  }
  if (route === 'cities' || route === 'slow') {
    if (headers['x-requested-with'] !== 'XMLHttpRequest') return { status: 400, body: { error: 'Richiesta non ajax' }, delay: 0 }
    return { status: 200, body: found, delay: route === 'slow' ? 1500 : 150 }
  }
  return { status: 404, body: { error: 'Rotta sconosciuta' }, delay: 0 }
}

const handle = (request, response) => {
  const url = new URL(request.url, 'http://localhost')
  const { status, body, delay } = answer({ route: url.pathname.replace(/^\/+/, ''), searchParams: url.searchParams, headers: request.headers })
  setTimeout(() => {
    response.statusCode = status
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    response.setHeader('Cache-Control', 'no-store')
    response.end(JSON.stringify(body))
  }, delay)
}

/** Vite plugin with the routes of /examples/api/. */
export default function mockApi() {
  return {
    name: 'super-select-mock-api',
    configureServer(server) {
      server.middlewares.use('/examples/api', handle)
    }
  }
}
