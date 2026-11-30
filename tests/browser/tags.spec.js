import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Tags (#8), as bootstrap-tagsinput 0.7.1 with the user values of select2, on the three
// engines: real keys, paste, focus, form and layout.
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'

let errors
const page$ = async (page, body) => {
  errors = collectErrors(page)
  await open(page, { head: HEAD, body: `<main id="app"><form id="form" onsubmit="window.submitted = (window.submitted ?? 0) + 1; return false">${body}<button id="submit">Invia</button></form></main>` })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const host = (page, id = 'labels') => page.locator(`.super-select:has(#${id})`)
const input = (page, id) => host(page, id).locator('.super-select-tags-input')
const tags = (page, id) => host(page, id).locator('.super-select-tag-text')
const value = (page, id = 'labels') => page.locator(`#${id}`).inputValue()
const formData = page => page.evaluate(() => [...new FormData(document.getElementById('form'))])
const field = (attributes = '', initial = 'priorità,rinnovo') => `<label for="labels">Etichette</label>
  <input id="labels" name="labels" value="${initial}" data-super-select ${attributes}>`
const MANAGER = `data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true}'`

const pasteText = (page, id, text) => input(page, id).evaluate((node, pasted) => {
  const data = new DataTransfer()
  data.setData('text/plain', pasted)
  const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
  // Firefox gives a synthetic paste an empty clipboardData: the test sets its own.
  if (event.clipboardData?.getData('text/plain') !== pasted) Object.defineProperty(event, 'clipboardData', { value: data })
  node.dispatchEvent(event)
}, text)

test.describe('tags', () => {
  test('confirms with Enter, comma and space without submitting the form, and sends the values joined by commas', async ({ page }) => {
    await page$(page, field(MANAGER))
    await expect(tags(page)).toHaveText(['priorità', 'rinnovo'])
    await page.locator('label[for="labels"]').click()
    await expect(input(page)).toBeFocused()
    await page.keyboard.type('urgente')
    await page.keyboard.press('Enter')
    await page.keyboard.type('nuovo,altro ')
    await page.keyboard.press('Enter')
    await expect(tags(page)).toHaveText(['priorità', 'rinnovo', 'urgente', 'nuovo', 'altro'])
    await expect(input(page)).toHaveValue('')
    expect(await page.evaluate(() => window.submitted)).toBeUndefined()
    expect(await formData(page)).toEqual([['labels', 'priorità,rinnovo,urgente,nuovo,altro']])
    // A tag already present is not added again: the existing one is highlighted.
    await page.keyboard.type('nuovo ')
    await expect(host(page).locator('.super-select-tag-exists')).toHaveText('nuovo')
    await expect(host(page).getByRole('status')).toHaveText('nuovo è già presente')
    await expect(tags(page)).toHaveCount(5)
  })

  test('removes with Backspace and with the buttons, and moves between the tags with the arrows', async ({ page }) => {
    await page$(page, field('data-super-select-tags', 'a,b,c'))
    await input(page).click()
    await page.keyboard.press('Backspace')
    await expect(tags(page)).toHaveText(['a', 'b'])
    await page.keyboard.press('ArrowLeft')
    await expect(host(page).getByRole('button', { name: 'Rimuovi b' })).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(host(page).getByRole('button', { name: 'Rimuovi a' })).toBeFocused()
    await page.keyboard.press('Delete')
    await expect(tags(page)).toHaveText(['b'])
    await expect(host(page).getByRole('button', { name: 'Rimuovi b' })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(input(page)).toBeFocused()
    await host(page).getByRole('button', { name: 'Rimuovi b' }).click()
    await expect(tags(page)).toHaveCount(0)
    await expect(input(page)).toBeFocused()
    expect(await value(page)).toBe('')
    // The tab order has only the text input: the buttons are reached with the arrows.
    await page.keyboard.press('Tab')
    await expect(page.locator('#submit')).toBeFocused()
  })

  test('splits a pasted text and the separators of select2 into tags', async ({ page }) => {
    await page$(page, field(`data-super-select-tags='{"tokenSeparators": [";"]}'`, ''))
    await input(page).click()
    await pasteText(page, 'labels', 'uno, due;tre\nquattro')
    await expect(tags(page)).toHaveText(['uno', 'due', 'tre', 'quattro'])
    await page.keyboard.type('cinque;sei')
    await expect(tags(page)).toHaveText(['uno', 'due', 'tre', 'quattro', 'cinque'])
    await expect(input(page)).toHaveValue('sei')
    // The focus leaves the field: addOnBlur adds the text.
    await page.keyboard.press('Tab')
    await expect(tags(page)).toHaveCount(6)
    // Without trimValue the space after the comma stays, as in bootstrap-tagsinput.
    expect(await value(page)).toBe('uno, due,tre,quattro,cinque,sei')
  })

  test('stops at maxTags with a message and turns the text into a tag at maxChars', async ({ page }) => {
    await page$(page, field(`data-super-select-tags='{"maxTags": 3, "maxChars": 4}'`, 'uno'))
    await input(page).click()
    await page.keyboard.type('abcdefg')
    await expect(tags(page)).toHaveText(['uno', 'abcd'])
    await expect(input(page)).toHaveValue('fg')
    await page.keyboard.press('Enter')
    await page.keyboard.type('xy')
    await page.keyboard.press('Enter')
    await expect(tags(page)).toHaveText(['uno', 'abcd', 'fg'])
    await expect(host(page).getByRole('status')).toHaveText('Limite raggiunto (3 elementi max)')
    await expect(host(page)).toHaveClass(/super-select-tags-max/)
  })

  test('works with objects and on a <select multiple>, with the methods and the events', async ({ page }) => {
    await page$(page, `${field(`data-super-select-tags='{"itemValue": "code", "itemText": "name", "itemTitle": "hint", "tagClass": "badge", "items": [{"code": "it", "name": "Italia", "hint": "Europa"}]}'`, '')}
      <label for="services">Servizi</label>
      <select id="services" name="services[]" multiple data-super-select data-super-select-tags>
        <option value="hosting" selected>Hosting</option><option value="mail">Posta</option>
      </select>`)
    await expect(tags(page)).toHaveText(['Italia'])
    await expect(host(page).locator('.super-select-tag')).toHaveAttribute('title', 'Europa')
    await expect(host(page).locator('.super-select-tag')).toHaveClass(/badge/)
    expect(await page.evaluate(() => {
      window.events = []
      for (const name of ['tagAdd', 'tagAdded', 'tagRemove', 'tagRemoved']) {
        document.addEventListener(`${name}.super-select`, event => window.events.push(`${name}:${event.item.code ?? event.item}`))
      }
      document.addEventListener('tagRemove.super-select', event => {
        if (event.item === 'hosting') event.preventDefault()
      })
      const countries = window.api.SuperSelect.getInstance('#labels')
      const services = window.api.SuperSelect.getInstance('#services')
      countries.add({ code: 'fr', name: 'Francia' })
      services.add('mail')
      services.add('vps')
      services.remove('hosting')
      return [countries.items().map(item => item.code), services.items(), countries.input().className]
    })).toEqual([['it', 'fr'], ['hosting', 'mail', 'vps'], 'super-select-tags-input'])
    await expect(tags(page, 'services')).toHaveText(['Hosting', 'Posta', 'vps'])
    expect(await page.evaluate(() => window.events)).toEqual(['tagAdd:fr', 'tagAdded:fr', 'tagAdd:mail', 'tagAdded:mail', 'tagAdd:vps', 'tagAdded:vps', 'tagRemove:hosting'])
    expect(await formData(page)).toEqual([['labels', 'it,fr'], ['services[]', 'hosting'], ['services[]', 'mail'], ['services[]', 'vps']])
    // Free text needs createTag when the tags are objects.
    await input(page).click()
    await page.keyboard.type('libero')
    await page.keyboard.press('Enter')
    await expect(tags(page)).toHaveCount(2)
  })

  test('gives back the initial tags on reset and reports a required field without tags', async ({ page }) => {
    await page$(page, field('required data-super-select-tags', ''))
    await page.locator('#submit').click()
    await expect(input(page)).toBeFocused()
    await expect(host(page).locator('.super-select-feedback')).toBeVisible()
    await expect(input(page)).toHaveAttribute('aria-invalid', 'true')
    await page.keyboard.type('ok')
    await page.keyboard.press('Enter')
    await expect(host(page).locator('.super-select-feedback')).toBeHidden()
    await page.evaluate(() => document.getElementById('form').reset())
    await expect(tags(page)).toHaveCount(0)
    expect(await value(page)).toBe('')
  })

  test('disables the field and keeps the height of the button of a dropdown', async ({ page }) => {
    await page$(page, `${field('data-super-select-tags')}
      <label for="other">Tendina</label><select id="other" data-super-select><option>Uno</option></select>
      <label for="block">Blocco</label><input id="block" value="prima,seconda" data-super-select data-super-select-tags='{"block": true}'>`)
    const [tagsBox, toggleBox] = await Promise.all([host(page).locator('.super-select-tags-field').boundingBox(), host(page, 'other').locator('.super-select-toggle').boundingBox()])
    expect(Math.abs(tagsBox.height - toggleBox.height)).toBeLessThan(2)
    const [first, second] = await Promise.all([0, 1].map(index => tags(page, 'block').nth(index).boundingBox()))
    expect(second.y).toBeGreaterThan(first.y + first.height - 1)
    await page.evaluate(() => window.api.SuperSelect.getInstance('#labels').disable())
    await expect(input(page)).toBeDisabled()
    await expect(host(page).getByRole('button', { name: 'Rimuovi priorità' })).toBeDisabled()
    expect(await formData(page)).toEqual([])
  })

  test('follows the sizes of the dropdown: sm and lg give the field the height of the button', async ({ page }) => {
    await page$(page, `<label for="small">Piccolo</label><input id="small" value="a" data-super-select data-super-select-tags data-super-select-field-size="sm">
      <label for="small-select">Tendina piccola</label><select id="small-select" class="form-control-sm" data-super-select><option>Uno</option></select>
      <label for="large">Grande</label><input id="large" value="a" data-super-select data-super-select-tags data-super-select-field-size="lg">
      <label for="large-select">Tendina grande</label><select id="large-select" class="form-control-lg" data-super-select><option>Uno</option></select>`)
    for (const [tags, dropdown] of [['small', 'small-select'], ['large', 'large-select']]) {
      const [field, toggle] = await Promise.all([host(page, tags).locator('.super-select-tags-field').boundingBox(), host(page, dropdown).locator('.super-select-toggle').boundingBox()])
      expect(Math.abs(field.height - toggle.height)).toBeLessThan(2)
    }
    const [small, large] = await Promise.all([host(page, 'small'), host(page, 'large')].map(locator => locator.locator('.super-select-tags-field').boundingBox()))
    expect(large.height).toBeGreaterThan(small.height)
  })

  test('removes a tag with the mouse while text is typed, and the text stays (review of M2)', async ({ page }) => {
    await page$(page, field('data-super-select-tags', 'alpha,beta'))
    await input(page).click()
    await page.keyboard.type('gamma')
    await host(page).getByRole('button', { name: 'Rimuovi alpha' }).click()
    await expect(tags(page)).toHaveText(['beta'])
    await expect(input(page)).toHaveValue('gamma')
    await expect(input(page)).toBeFocused()
  })
})
