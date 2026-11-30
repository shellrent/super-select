import { expect, test } from '@playwright/test'
import { axeViolations } from './support/axe.js'
import { collectErrors, open } from './support/page.js'

// WCAG 2.2 AA with axe (#6): both variants, light and dark, with the menu open, chosen,
// disabled and grouped options, search, actions and the messages.
const MARKUP = `
  <form id="form">
    <label for="single">Paese</label>
    <select id="single" required data-super-select data-super-select-show-tick data-super-select-header="Paesi">
      <option value="">Nessuno</option>
      <optgroup label="Europa" data-super-select-subtext="UE">
        <option value="it" data-super-select-subtext="IT" selected>Italia</option>
        <option value="fr" disabled>Francia</option>
      </optgroup>
      <option data-super-select-divider></option>
      <option value="us" data-super-select-content="<b>Stati Uniti</b> <small>US</small>">Stati Uniti</option>
    </select>
    <label for="many">Servizi</label>
    <select id="many" multiple data-super-select data-super-select-live-search data-super-select-actions-box data-super-select-done-button data-super-select-max-options="2">
      <option selected>Hosting</option><option selected>Dominio</option><option>Posta</option><option disabled>Cloud</option>
    </select>
    <label for="remote">Città</label>
    <select id="remote" title="Cerca una città" data-super-select data-super-select-allow-clear data-super-select-remote='{"url": "/a11y/cities"}'>
      <option value="1" selected>Roma</option>
    </select>
    <label for="labels">Etichette</label>
    <input id="labels" name="labels" value="priorità,rinnovo" data-super-select data-super-select-tags='{"maxTags": 3}'>
    <label for="suggest">Città suggerite</label>
    <input id="suggest" name="suggest" data-super-select data-super-select-autocomplete='{"highlight": true, "datasets": [{"name": "nord", "local": ["Milano", "Monza"], "templates": {"header": "Nord"}}, {"name": "sud", "local": ["Matera"], "templates": {"header": "Sud", "footer": "Fine"}}]}'>
    <label for="disabled">Disabilitata</label>
    <select id="disabled" disabled data-super-select><option>Uno</option></select>
    <button>Invia</button>
  </form>`

let errors
test.afterEach(() => {
  expect(errors).toEqual([])
})

for (const theme of ['', 'themes/bootstrap/']) {
  for (const scheme of ['light', 'dark']) {
    test.describe(`${theme || 'default theme'}, ${scheme}`, () => {
      test.beforeEach(async ({ page }) => {
        errors = collectErrors(page)
        await page.route('**/a11y/**', route => (new URL(route.request().url()).searchParams.get('term') === 'error' ?
          route.fulfill({ status: 500, json: { error: 'Errore' } }) :
          route.fulfill({ json: [{ id: '1', text: 'Roma' }, { id: '2', text: 'Milano', html: '<b>Milano</b> <small>MI</small>' }, { id: '3', text: 'Napoli', disabled: true }] })))
        await open(page, {
          head: `<link rel="stylesheet" href="/dist/css/${theme}super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>`,
          html: `data-super-select-theme="${scheme}"`,
          // The page follows the scheme too, as an application with a dark theme does.
          body: `<main id="app" style="color-scheme: ${scheme}; background: Canvas; color: CanvasText">${MARKUP}</main>`
        })
        await page.waitForFunction(() => window.api)
      })

      test('closed fields, the single menu open and the validation message', async ({ page }) => {
        expect(await axeViolations(page, '.super-select')).toEqual([])
        await page.locator('.super-select:has(#single) .super-select-toggle').click()
        await expect(page.locator('.super-select:has(#single) .super-select-menu')).toBeVisible()
        expect(await axeViolations(page, '.super-select')).toEqual([])
        await page.keyboard.press('Escape')
        await page.evaluate(() => window.api.SuperSelect.getInstance('#single').val(''))
        await page.getByRole('button', { name: 'Invia' }).click()
        await expect(page.locator('.super-select:has(#single) .super-select-feedback')).toBeVisible()
        expect(await axeViolations(page, '.super-select')).toEqual([])
      })

      test('the multiple menu with search, actions, no results and the limit message', async ({ page }) => {
        await page.locator('.super-select:has(#many) .super-select-toggle').click()
        const menu = page.locator('.super-select:has(#many) .super-select-menu')
        await menu.getByRole('option', { name: 'Posta' }).click()
        await expect(menu.locator('.super-select-notice')).toBeVisible()
        // The message fades after a moment: it is checked at full opacity, before that.
        await page.evaluate(() => {
          clearTimeout(window.api.SuperSelect.getInstance('#many')._noticeTimer)
          for (const animation of document.getAnimations()) animation.pause()
        })
        expect(await axeViolations(page, '.super-select')).toEqual([])
        await menu.getByRole('combobox').fill('zzz')
        await expect(menu.locator('.super-select-message')).toBeVisible()
        expect(await axeViolations(page, '.super-select')).toEqual([])
      })

      test('the remote search with results, the error message and the clear button', async ({ page }) => {
        const remote = page.locator('.super-select:has(#remote)')
        await expect(remote.locator('.super-select-clear')).toHaveAccessibleName('Rimuovi tutti gli elementi')
        await remote.locator('.super-select-toggle').click()
        await expect(remote.getByRole('option')).toHaveCount(3)
        expect(await axeViolations(page, '.super-select')).toEqual([])
        // In the Firefox of Playwright, getByRole with a name followed by axe on this page
        // crashes the page (seen 2026-11-30, not with other locators): the field is found
        // by its class.
        await remote.locator('.super-select-search-input').fill('error')
        await expect(remote.locator('.super-select-message')).toHaveText('Impossibile caricare i risultati.')
        expect(await axeViolations(page, '.super-select')).toEqual([])
      })

      test('the tags with a tag in focus, a duplicate highlighted and the limit reached', async ({ page }) => {
        const tags = page.locator('.super-select:has(#labels)')
        const input = tags.locator('.super-select-tags-input')
        await input.click()
        await page.keyboard.type('priorità')
        await page.keyboard.press('Enter')
        await expect(tags.locator('.super-select-tag-exists')).toBeVisible()
        await page.evaluate(() => {
          for (const animation of document.getAnimations()) animation.finish()
        })
        expect(await axeViolations(page, '.super-select')).toEqual([])
        await page.keyboard.type('terzo')
        await page.keyboard.press('Enter')
        await page.keyboard.press('ArrowLeft')
        await expect(tags.locator('.super-select-tag-remove').last()).toBeFocused()
        expect(await axeViolations(page, '.super-select')).toEqual([])
        await page.evaluate(() => window.api.SuperSelect.getInstance('#labels').disable())
        expect(await axeViolations(page, '.super-select')).toEqual([])
      })

      test('the autocomplete with two datasets, an active suggestion, the highlight and the hint', async ({ page }) => {
        const field = page.locator('#suggest')
        await field.click()
        await page.keyboard.type('m')
        await expect(page.locator('.super-select:has(#suggest) .super-select-suggestion')).toHaveCount(3)
        expect(await axeViolations(page, '.super-select')).toEqual([])
        await page.keyboard.press('ArrowDown')
        await expect(field).toHaveAttribute('aria-activedescendant', /option-0$/)
        expect(await axeViolations(page, '.super-select')).toEqual([])
      })
    })
  }
}
