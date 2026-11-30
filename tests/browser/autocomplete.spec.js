import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Autocomplete (#9), as typeahead.js 0.11.1 with Bloodhound, on the three engines: real
// keys, menu, hint, remote requests, forceSelection, the formats of the Manager and the
// suggestions of the tags.
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
const CITIES = ['Bari', 'Bergamo', 'Bologna', 'Milano', 'Modena', 'Napoli', 'Ragusa', 'Ravenna', 'Roma', 'Rovigo']

let errors
const page$ = async (page, body) => {
  errors = collectErrors(page)
  await open(page, { head: HEAD, body: `<main id="app"><form id="form" onsubmit="window.submitted = (window.submitted ?? 0) + 1; return false">${body}<button id="submit">Invia</button></form></main>` })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const field = (options, attributes = '') => `<label for="city">Città</label>
  <input id="city" name="city" ${attributes} data-super-select data-super-select-autocomplete='${JSON.stringify(options)}'>`
const input = page => page.locator('#city')
const options = page => page.locator('.super-select:has(#city) [role="option"]')
const menu = page => page.locator('.super-select-autocomplete-menu')
const hint = page => page.locator('.super-select:has(#city) .super-select-hint')

test.describe('autocomplete', () => {
  test('suggests while typing from minLength, chooses with the arrows and Enter without submitting', async ({ page }) => {
    await page$(page, field({ local: CITIES, minLength: 2, hint: false, highlight: true }))
    await input(page).click()
    await page.keyboard.type('r')
    await expect(menu(page)).toBeHidden()
    await page.keyboard.type('o')
    await expect(options(page)).toHaveText(['Roma', 'Rovigo'])
    await expect(input(page)).toHaveAttribute('aria-expanded', 'true')
    // The highlight stays inside one label: the text of the option does not split.
    await expect(options(page).first().locator('.super-select-option-label > .super-select-highlight')).toHaveText('Ro')
    const [label, highlighted] = await Promise.all([options(page).first().locator('.super-select-option-label'), options(page).first().locator('.super-select-highlight')].map(locator => locator.boundingBox()))
    expect(highlighted.x + highlighted.width).toBeLessThan(label.x + label.width)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(input(page)).toHaveValue('Rovigo')
    await expect(input(page)).toHaveAttribute('aria-activedescendant', await options(page).nth(1).getAttribute('id'))
    await page.keyboard.press('Enter')
    await expect(menu(page)).toBeHidden()
    await expect(input(page)).toHaveValue('Rovigo')
    await expect(input(page)).toBeFocused()
    expect(await page.evaluate(() => window.submitted)).toBeUndefined()
    expect(await page.evaluate(() => [...new FormData(document.getElementById('form'))])).toEqual([['city', 'Rovigo']])
    // With the menu closed Enter submits the form as usual.
    await page.keyboard.press('Enter')
    expect(await page.evaluate(() => window.submitted)).toBe(1)
  })

  test('Escape closes and gives back the text typed; a click chooses and keeps the focus', async ({ page }) => {
    await page$(page, field({ local: CITIES, hint: false }))
    await input(page).click()
    await page.keyboard.type('ra')
    await page.keyboard.press('ArrowDown')
    await expect(input(page)).toHaveValue('Ragusa')
    await page.keyboard.press('Escape')
    await expect(menu(page)).toBeHidden()
    await expect(input(page)).toHaveValue('ra')
    await page.keyboard.press('ArrowDown')
    await expect(menu(page)).toBeVisible()
    await options(page).filter({ hasText: 'Ravenna' }).click()
    await expect(input(page)).toHaveValue('Ravenna')
    await expect(input(page)).toBeFocused()
  })

  test('shows the hint behind the field and accepts it with Tab or the right arrow', async ({ page }) => {
    await page$(page, field({ local: CITIES }, 'class="form-field"'))
    await input(page).click()
    await page.keyboard.type('mil')
    await expect(hint(page)).toHaveValue('milano')
    const [box, hintBox] = await Promise.all([input(page).boundingBox(), hint(page).boundingBox()])
    expect([Math.round(hintBox.x - box.x), Math.round(hintBox.y - box.y), Math.round(hintBox.width - box.width)]).toEqual([0, 0, 0])
    await page.keyboard.press('Tab')
    await expect(input(page)).toHaveValue('Milano')
    await expect(input(page)).toBeFocused()
    await page.keyboard.press('Control+A')
    await page.keyboard.type('bo')
    await expect(hint(page)).toHaveValue('bologna')
    await page.keyboard.press('ArrowRight')
    await expect(input(page)).toHaveValue('Bologna')
  })

  test('shows more datasets with their templates and moves through all of them', async ({ page }) => {
    await page$(page, field({
      hint: false,
      datasets: [
        { name: 'nord', local: ['Bergamo', 'Bologna', 'Milano'], templates: { header: '<strong>Nord</strong>' } },
        { name: 'sud', local: ['Bari', 'Napoli'], templates: { header: '<strong>Sud</strong>', notFound: 'Niente al sud' } }
      ]
    }))
    await input(page).click()
    await page.keyboard.type('b')
    await expect(page.locator('.super-select-dataset-nord [role="option"]')).toHaveText(['Bergamo', 'Bologna'])
    await expect(page.locator('.super-select-dataset-sud [role="option"]')).toHaveText(['Bari'])
    await expect(page.getByRole('group', { name: 'Sud' })).toBeVisible()
    for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowDown')
    await expect(input(page)).toHaveValue('Bari')
    await page.keyboard.press('Control+A')
    await page.keyboard.type('mi')
    await expect(page.locator('.super-select-dataset-sud')).toHaveText('Niente al sud')
  })

  test('asks the server after the local results, aborts the old requests and reports the pending state', async ({ page }) => {
    const answers = []
    await page.route('**/api/cities/**', route => {
      answers.push(route)
    })
    await page$(page, field({ hint: false, local: ['Roma'], remote: { url: '/api/cities/%QUERY', wildcard: '%QUERY', delay: 0 }, templates: { pending: 'Ricerca…' } }))
    await page.evaluate(() => {
      window.events = []
      for (const name of ['request', 'requestAbort', 'response']) {
        document.addEventListener(`${name}.super-select`, event => window.events.push(`${name}:${event.params.term}`))
      }
    })
    await input(page).click()
    await page.keyboard.type('r')
    await expect(options(page)).toHaveText(['Roma'])
    await expect.poll(() => answers.length).toBe(1)
    await page.keyboard.type('o')
    await expect.poll(() => answers.length).toBe(2)
    await answers[1].fulfill({ json: ['Roma', 'Rovigo', 'Rocca'] })
    await expect(options(page)).toHaveText(['Roma', 'Rovigo', 'Rocca'])
    expect(await page.evaluate(() => window.events)).toEqual(['request:r', 'requestAbort:r', 'request:ro', 'response:ro'])
  })

  test('forceSelection empties a text not chosen when the field loses the focus', async ({ page }) => {
    await page$(page, field({ local: CITIES, hint: false, forceSelection: true }))
    await input(page).click()
    await page.keyboard.type('rom')
    await page.keyboard.press('Tab')
    await expect(input(page)).toHaveValue('')
    await input(page).click()
    await page.keyboard.type('rom')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(input(page)).toHaveValue('Roma')
  })

  test('works with the formats of the Manager: TypeaheadField and AutocompleteField', async ({ page }) => {
    await page$(page, `${field({ hint: false, remote: { url: '/examples/api/autocomplete' } })}
      <label for="typeahead">Typeahead</label><input id="typeahead" name="typeahead">`)
    await page.evaluate(() => new window.api.SuperSelect('#typeahead', {
      autocomplete: { hint: false, remote: { url: '/examples/api/typeahead/%QUERY', wildcard: '%QUERY', transform: response => response.cities } }
    }))
    await input(page).click()
    await page.keyboard.type('vero')
    // AutocompleteField: the label is shown, the value written.
    await expect(options(page)).toHaveText(['Verona (Veneto)'])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(input(page)).toHaveValue('Verona')
    await page.locator('#typeahead').click()
    const cities = page.locator('.super-select:has(#typeahead) [role="option"]')
    // The menu of "p" is open when "a" is typed: emptied, it closes without aborting the
    // request of "pa" (failed on Firefox in CI, when the answer to "p" came first).
    await page.keyboard.type('p')
    await expect(cities).toHaveCount(5)
    await page.keyboard.type('a')
    await expect(cities).toHaveText(['Padova', 'Palermo', 'Parma'])
  })

  test('gives the suggestions to the tags in the format of the Manager, only from the suggestions', async ({ page }) => {
    await page$(page, '<label for="regions">Regioni</label><input id="regions" name="regions">')
    await page.evaluate(() => new window.api.SuperSelect('#regions', {
      tags: { itemValue: 'value', itemText: 'text', freeInput: false },
      autocomplete: { remote: { url: '/examples/api/tags/%QUERY', wildcard: '%QUERY', transform: response => response.regions } }
    }))
    const text = page.locator('.super-select:has(#regions) .super-select-tags-input')
    await text.click()
    await page.keyboard.type('tosc')
    const suggestions = page.locator('.super-select:has(#regions) [role="option"]')
    await expect(suggestions).toHaveText(['Toscana'])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('.super-select:has(#regions) .super-select-tag-text')).toHaveText(['Toscana'])
    await expect(text).toHaveValue('')
    await page.keyboard.type('libero')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(page.locator('.super-select:has(#regions) .super-select-tag-text')).toHaveCount(1)
    expect(await page.locator('#regions').inputValue()).toBe('toscana')
  })
})
