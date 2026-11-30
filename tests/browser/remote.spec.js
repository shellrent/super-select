import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Remote search (#7), as select2 4.0.13: the server is simulated with page.route, so that
// every test chooses answers, delays and errors; one test uses the routes of the
// development server (examples/mock-api.mjs) in the format of the Manager.
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
const CITIES = ['Bologna', 'Firenze', 'Genova', 'Milano', 'Napoli', 'Palermo', 'Roma', 'Torino', 'Venezia', 'Verona']
  .map((text, index) => ({ id: String(index + 1), text, code: text.slice(0, 2).toUpperCase() }))

let errors
let requests
const page$ = async (page, body, { respond } = {}) => {
  errors = collectErrors(page)
  requests = []
  await page.route('**/api/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    requests.push({ url, headers: await request.allHeaders() })
    const term = (url.searchParams.get('term') ?? '').toLowerCase()
    const answer = respond ? await respond(url, route) : CITIES.filter(city => city.text.toLowerCase().includes(term))
    if (answer === undefined) return
    try {
      await route.fulfill({ json: answer })
    } catch {
      // The page aborted the request meanwhile.
    }
  })
  await open(page, { head: HEAD, body: `<main id="app"><form id="form">${body}<button type="button" id="after">Dopo</button></form></main>` })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const host = (page, id = 'city') => page.locator(`.super-select:has(#${id})`)
const toggle = (page, id) => host(page, id).locator('.super-select-toggle')
const search = (page, id) => host(page, id).getByRole('combobox', { name: 'Cerca' })
const options = (page, id) => host(page, id).getByRole('option')
const message = (page, id) => host(page, id).locator('.super-select-message')
const events = page => page.evaluate(() => window.events)
const listen = (page, names) => page.evaluate(list => {
  window.events = []
  for (const name of list) {
    document.addEventListener(`${name}.super-select`, event => window.events.push([name, event.data?.id ?? event.reason ?? event.params?.term ?? null]))
  }
}, names)
const single = (attributes = '', inner = '', remote = '{"url": "/api/cities"}') => `<label for="city">Città</label>
  <select id="city" name="city" data-super-select data-super-select-remote='${remote}' ${attributes}>${inner}</select>`

test.describe('remote search', () => {
  test('searches while typing, chooses with the keyboard and sends the value with the form', async ({ page }) => {
    await page$(page, single('title="Cerca una città"', '', '{"url": "/api/cities", "delay": 250}'))
    await expect(toggle(page)).toHaveText('Cerca una città')
    await toggle(page).click()
    await expect(search(page)).toBeFocused()
    await expect(options(page)).toHaveCount(10)
    // The opening asks at once, the typing after `delay`; X-Requested-With as jQuery sent it.
    expect(requests.map(request => request.url.search)).toEqual(['?term=&_type=query&q='])
    expect(requests[0].headers['x-requested-with']).toBe('XMLHttpRequest')
    await search(page).pressSequentially('rom')
    await expect(options(page)).toHaveText(['Roma'])
    expect(requests.map(request => request.url.searchParams.get('term'))).toEqual(['', 'rom'])
    await expect(search(page)).toHaveAttribute('aria-activedescendant', await options(page).first().getAttribute('id'))
    await page.keyboard.press('Enter')
    await expect(host(page).locator('.super-select-menu')).toBeHidden()
    await expect(toggle(page)).toBeFocused()
    await expect(toggle(page)).toHaveText('Roma')
    expect(await page.evaluate(() => [...new FormData(document.getElementById('form'))])).toEqual([['city', '7']])
    // The value is an <option> of the <select>, with the object of the result.
    expect(await page.evaluate(() => window.api.SuperSelect.getInstance('#city').data().map(({ id, text, code }) => [id, text, code]))).toEqual([['7', 'Roma', 'RO']])
  })

  test('says how many characters are missing or too many, then the states of the request', async ({ page }) => {
    let release
    await page$(page, single('data-super-select-minimum-input-length="2" data-super-select-maximum-input-length="4"'), {
      respond: url => (url.searchParams.get('term') === 'mil' ? new Promise(resolve => { release = () => resolve(CITIES.filter(city => city.text === 'Milano')) }) : [])
    })
    await toggle(page).click()
    await expect(message(page)).toHaveText('Inserisci almeno 2 caratteri')
    await search(page).fill('m')
    await expect(message(page)).toHaveText('Inserisci almeno 1 carattere')
    await search(page).fill('milan')
    await expect(message(page)).toHaveText('Cancella 1 carattere')
    expect(requests).toEqual([])
    await search(page).fill('mil')
    await expect(message(page)).toHaveText('Ricerca in corso…')
    await expect(search(page)).toHaveAttribute('aria-busy', 'true')
    release()
    await expect(options(page)).toHaveText(['Milano'])
    await expect(message(page)).toBeHidden()
    await expect(search(page)).not.toHaveAttribute('aria-busy')
    await search(page).fill('zz')
    await expect(message(page)).toHaveText('Nessun risultato per "zz"')
    await expect(host(page).getByRole('status')).toHaveText('Nessun risultato per "zz"')
  })

  test('a new search aborts the request in progress and only the last answer is shown', async ({ page }) => {
    const pending = []
    await page$(page, single(), {
      respond: url => {
        if (url.searchParams.get('term') === 'mi') return new Promise(resolve => pending.push(() => resolve(CITIES.slice(3, 4))))
        return url.searchParams.get('term') === 'pa' ? CITIES.filter(city => city.text === 'Palermo') : []
      }
    })
    await listen(page, ['request', 'requestAbort', 'response'])
    await toggle(page).click()
    await search(page).fill('mi')
    await expect.poll(() => pending.length).toBe(1)
    await search(page).fill('pa')
    await expect(options(page)).toHaveText(['Palermo'])
    pending[0]()
    await page.waitForTimeout(100)
    await expect(options(page)).toHaveText(['Palermo'])
    expect(await events(page)).toEqual([['request', ''], ['response', ''], ['request', 'mi'], ['requestAbort', 'mi'], ['request', 'pa'], ['response', 'pa']])
  })

  test('sends the configured headers and parameters, and shows the errors', async ({ page }) => {
    await page$(page, `<label for="city">Città</label><select id="city" data-super-select></select>`, {
      respond: url => (url.pathname.endsWith('/broken') ? new Promise(() => {}) : CITIES.slice(0, 2))
    })
    await page.route(/\/api\/broken/, route => route.fulfill({ status: 503, body: 'Service Unavailable' }))
    await page.evaluate(() => {
      window.instance = new window.api.SuperSelect('#city', {
        remote: { url: '/api/cities', headers: { 'X-Token': 'abc' }, data: params => ({ search: params.term, page: params.page ?? 1 }) }
      })
    })
    await toggle(page).click()
    await expect(options(page)).toHaveCount(2)
    expect(requests[0].url.search).toBe('?search=&page=1')
    expect([requests[0].headers['x-token'], requests[0].headers['x-requested-with']]).toEqual(['abc', 'XMLHttpRequest'])
    await page.keyboard.press('Escape')
    await page.evaluate(() => window.instance.update({ remote: { url: '/api/broken' } }))
    await listen(page, ['requestError'])
    await toggle(page).click()
    await expect(message(page)).toHaveText('Impossibile caricare i risultati.')
    await expect(options(page)).toHaveCount(0)
    expect(await page.evaluate(() => window.events)).toEqual([['requestError', 'http']])
  })

  test('loads the next page by scrolling to the end of the results', async ({ page }) => {
    await page$(page, single('data-super-select-size="6"', '', '{"url": "/api/paged"}'), {
      respond: url => {
        const page = Number(url.searchParams.get('page') ?? 1)
        const results = Array.from({ length: 20 }, (_, index) => ({ id: `${page}-${index}`, text: `Risultato ${(page - 1) * 20 + index + 1}` }))
        return { results, pagination: { more: page < 2 } }
      }
    })
    await toggle(page).click()
    await expect(options(page)).toHaveCount(20)
    expect(requests.length).toBe(1)
    await host(page).getByRole('listbox').evaluate(listbox => {
      listbox.scrollTop = listbox.scrollHeight
    })
    await expect(options(page)).toHaveCount(40)
    expect(requests.map(request => [request.url.searchParams.get('_type'), request.url.searchParams.get('page')])).toEqual([['query', null], ['query:append', '2']])
    // The scroll stays where it was and the keyboard reaches the new results.
    expect(await host(page).getByRole('listbox').evaluate(listbox => listbox.scrollTop)).toBeGreaterThan(0)
    for (let step = 0; step < 8; step++) await search(page).press('PageDown')
    await expect(host(page).locator('.super-select-option.super-select-active')).toHaveText('Risultato 40')
    await page.waitForTimeout(100)
    expect(requests.length).toBe(2)
  })

  test('sanitizes the HTML of the results and keeps the menu as wide as the field', async ({ page }) => {
    const long = 'Un risultato con un testo molto lungo che non entra nella larghezza del campo'
    await page$(page, single('style="width: 240px"'), {
      respond: () => [
        { id: 'a', text: 'Grassetto', html: '<b>Grassetto</b> <img src="x" onerror="window.hacked = true">' },
        { id: 'b', text: long }
      ]
    })
    await toggle(page).click()
    await expect(options(page).first().locator('b')).toHaveText('Grassetto')
    await page.waitForTimeout(100)
    expect(await page.evaluate(() => window.hacked)).toBeUndefined()
    const [field, menu, option] = await Promise.all([toggle(page), host(page).locator('.super-select-menu'), options(page).nth(1)].map(locator => locator.boundingBox()))
    expect(Math.abs(menu.width - field.width)).toBeLessThan(2)
    // A long result wraps instead of widening the menu.
    expect(option.height).toBeGreaterThan(30)
    await options(page).first().click()
    await expect(toggle(page).locator('b')).toHaveText('Grassetto')
  })

  test('starts from the <option selected> and from data, and empties the field with allowClear', async ({ page }) => {
    await page$(page, `${single('title="Scegli" data-super-select-allow-clear', '<option value="7" selected>Roma</option>')}
      <label for="other">Altra</label>
      <select id="other" name="other" data-super-select data-super-select-remote='{"url": "/api/cities"}'
        data-super-select-data='[{"id": "4", "text": "Milano", "selected": true, "code": "MI"}]'></select>`)
    await expect(toggle(page)).toHaveText('Roma')
    await expect(toggle(page, 'other')).toHaveText('Milano')
    expect(await page.evaluate(() => window.api.SuperSelect.getInstance('#other').data()[0].code)).toBe('MI')
    await listen(page, ['clear', 'cleared'])
    const clear = host(page).getByRole('button', { name: 'Rimuovi tutti gli elementi' })
    await expect(clear).toBeVisible()
    // The button sits inside the field, before the caret, and leaves the value room.
    const [button, field, caret] = await Promise.all([clear, toggle(page), host(page).locator('.super-select-caret')].map(locator => locator.boundingBox()))
    expect(button.x + button.width).toBeLessThanOrEqual(caret.x)
    expect(button.y >= field.y && button.y + button.height <= field.y + field.height + 1).toBe(true)
    await clear.click()
    await expect(toggle(page)).toHaveText('Scegli')
    await expect(toggle(page)).toBeFocused()
    await expect(clear).toBeHidden()
    expect(await page.evaluate(() => [document.getElementById('city').value, window.events])).toEqual(['', [['clear', null], ['cleared', null]]])
    await toggle(page, 'other').focus()
    await page.keyboard.press('Delete')
    await expect(toggle(page, 'other')).toHaveText('Milano')
    // The reset of the form gives back the initial choice.
    await page.evaluate(() => document.getElementById('form').reset())
    await expect(toggle(page)).toHaveText('Roma')
  })

  test('a multiple select closes after a choice, respects the limit and removes a choice from the menu', async ({ page }) => {
    await page$(page, `<label for="city">Città</label>
      <select id="city" name="city" multiple data-super-select data-super-select-max-options="2" data-super-select-remote='{"url": "/api/cities"}'></select>`)
    await listen(page, ['select', 'selected', 'unselect', 'unselected', 'maxReached'])
    for (const name of ['Roma', 'Milano']) {
      await toggle(page).click()
      await options(page).filter({ hasText: name }).click()
      await expect(host(page).locator('.super-select-menu')).toBeHidden()
    }
    await expect(toggle(page)).toHaveText('Roma, Milano')
    await toggle(page).click()
    await options(page).filter({ hasText: 'Torino' }).click()
    await expect(host(page).locator('.super-select-notice')).toHaveText('Limite raggiunto (2 elementi max)')
    await options(page).filter({ hasText: 'Roma' }).click()
    await expect(toggle(page)).toHaveText('Milano')
    expect(await events(page)).toEqual([['select', '7'], ['selected', '7'], ['select', '4'], ['selected', '4'], ['maxReached', null], ['unselect', '7'], ['unselected', '7']])
    expect(await page.evaluate(() => [...new FormData(document.getElementById('form'))])).toEqual([['city', '4']])
  })

  test('dispose() with a request in progress stops it without errors', async ({ page }) => {
    await page$(page, single(), { respond: () => new Promise(() => {}) })
    await toggle(page).click()
    await expect(message(page)).toHaveText('Ricerca in corso…')
    expect(await page.evaluate(() => {
      const select = document.getElementById('city')
      window.api.SuperSelect.getInstance(select).dispose()
      return [select.parentElement.id, document.querySelectorAll('.super-select').length]
    })).toEqual(['form', 0])
  })

  test('works with the routes of the Manager: ?term=, [{id, text, html}] and X-Requested-With', async ({ page }) => {
    errors = collectErrors(page)
    requests = []
    await open(page, { head: HEAD, body: `<label for="city">Città</label>
      <select id="city" data-super-select data-super-select-remote='{"url": "/examples/api/cities", "delay": 300}'></select>` })
    await page.waitForFunction(() => window.api)
    await toggle(page).click()
    await search(page).fill('vero')
    await expect(options(page)).toHaveText(['Verona Veneto'])
    await expect(options(page).locator('small')).toHaveText('Veneto')
    await page.keyboard.press('Enter')
    await expect(toggle(page)).toHaveText('Verona Veneto')
    await expect(page.locator('#city')).toHaveValue('41')
  })
})
