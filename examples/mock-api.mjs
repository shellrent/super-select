// Routes simulated by the development server (`npm run dev`, and the server of the
// Playwright tests) for the examples and the comparison page: the remote search (#7)
// works without a real backend. They answer as the routes of the Manager:
//
// - /examples/api/cities?term=: [{ id, text, html }] without pagination, only with the
//   header X-Requested-With: XMLHttpRequest (400 without it, as the router of the Manager);
// - /examples/api/cities-paged?term=&page=: { results, pagination: { more } }, 10 per page;
// - /examples/api/slow: as cities, after 1.5 s;
// - /examples/api/error: 500.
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

const send = (response, status, body) => {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(body))
}

const handle = (request, response) => {
  const url = new URL(request.url, 'http://localhost')
  const route = url.pathname.replace(/^\/+/, '')
  const term = fold(url.searchParams.get('term') ?? '')
  const found = CITIES.filter(city => fold(city.text).includes(term))
  if (route === 'error') {
    send(response, 500, { error: 'Errore simulato' })
  } else if (route === 'cities-paged') {
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const results = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ id, text, region }) => ({ id, text, region }))
    send(response, 200, { results, pagination: { more: page * PAGE_SIZE < found.length } })
  } else if (route === 'cities' || route === 'slow') {
    if (request.headers['x-requested-with'] !== 'XMLHttpRequest') {
      send(response, 400, { error: 'Richiesta non ajax' })
      return
    }
    setTimeout(() => send(response, 200, found), route === 'slow' ? 1500 : 150)
  } else {
    send(response, 404, { error: 'Rotta sconosciuta' })
  }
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
