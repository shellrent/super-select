import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Multiple select (#4), as bootstrap-select 1.13.14: choices, text of the button, limits,
// actions, accessibility and form.
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
const SERVICES = (attributes = '') => `
  <form id="form">
    <label for="services">Servizi</label>
    <select id="services" name="services[]" multiple data-super-select ${attributes}>
      <optgroup label="Web">
        <option value="hosting">Hosting</option>
        <option value="domain">Dominio</option>
        <option value="mail">Posta</option>
      </optgroup>
      <optgroup label="Server" data-super-select-max-options="1">
        <option value="vps">VPS</option>
        <option value="dedicated">Dedicato</option>
        <option value="cloud" disabled>Cloud</option>
      </optgroup>
    </select>
  </form>`

let errors
const page$ = async (page, body) => {
  errors = collectErrors(page)
  await open(page, { head: HEAD, body: `<main id="app">${body}</main>` })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const host = (page, id = 'services') => page.locator(`.super-select:has(#${id})`)
const toggle = (page, id) => host(page, id).locator('.super-select-toggle')
const value = (page, id) => host(page, id).locator('.super-select-value')
const option = (page, name, id) => host(page, id).getByRole('option', { name, exact: true })
const selected = (page, id = 'services') => page.locator(`#${id}`).evaluate(select => [...select.selectedOptions].map(item => item.value))
const record = page => page.evaluate(() => {
  window.events = []
  const select = document.getElementById('services')
  for (const name of ['changed', 'maxReached', 'maxReachedGrp']) {
    select.addEventListener(`${name}.super-select`, event => window.events.push([name, event.clickedIndex ?? null, event.isSelected ?? null, event.previousValue ?? null]))
  }
  for (const name of ['input', 'change']) select.addEventListener(name, () => window.events.push([name]))
})

test('options are added and removed with click, Enter and Space, the menu stays open, FormData has every value', async ({ page }) => {
  await page$(page, SERVICES())
  await record(page)
  await expect(host(page).locator('.super-select-listbox')).toHaveAttribute('aria-multiselectable', 'true')
  await toggle(page).click()
  await option(page, 'Dominio').click()
  await option(page, 'Hosting').click()
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
  await option(page, 'Dominio').click()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press(' ')
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
  expect(await selected(page)).toEqual(['hosting', 'mail', 'vps'])
  await expect(option(page, 'Posta')).toHaveAttribute('aria-selected', 'true')
  await expect(option(page, 'Posta').locator('.super-select-tick')).toBeVisible()
  await expect(value(page)).toHaveText('Hosting, Posta, VPS')
  expect(await page.evaluate(() => new FormData(document.getElementById('form')).getAll('services[]'))).toEqual(['hosting', 'mail', 'vps'])
  expect((await page.evaluate(() => window.events)).slice(0, 6)).toEqual([
    ['input'], ['changed', 1, true, []], ['change'],
    ['input'], ['changed', 0, true, ['domain']], ['change']
  ])
})

test('selectedTextFormat: values, static, count and count > N, with countSelectedText', async ({ page }) => {
  await page$(page, `${SERVICES()}
    <select id="static" multiple data-super-select data-super-select-selected-text-format="static" title="Scegli"><option selected>A</option></select>
    <select id="count" multiple data-super-select data-super-select-selected-text-format="count"><option selected>A</option><option selected>B</option><option>C</option></select>
    <select id="custom" multiple data-super-select data-super-select-selected-text-format="count" data-super-select-count-selected-text="{0} su {1}"><option selected>A</option><option selected>B</option></select>
    <select id="above" multiple data-super-select data-super-select-selected-text-format="count > 2"><option selected>A</option><option selected>B</option><option>C</option></select>`)
  await expect(value(page)).toHaveText('Nessuna selezione')
  await expect(toggle(page)).toHaveClass(/super-select-placeholder/)
  await expect(value(page, 'static')).toHaveText('Scegli')
  await expect(value(page, 'count')).toHaveText('Selezionati 2 di 3')
  await expect(value(page, 'custom')).toHaveText('2 su 2')
  await expect(value(page, 'above')).toHaveText('A, B')
  await page.locator('#above').evaluate(select => {
    select.options[2].selected = true
    select.dispatchEvent(new Event('change'))
  })
  await expect(value(page, 'above')).toHaveText('Selezionati 3 di 3')
  await page.locator('#count').evaluate(select => {
    select.options[1].selected = false
    select.dispatchEvent(new Event('change'))
  })
  // A single choice shows its value also with "count", as in bootstrap-select.
  await expect(value(page, 'count')).toHaveText('A')
  expect(await page.evaluate(() => {
    const select = document.createElement('select')
    select.multiple = true
    select.innerHTML = '<option selected>A</option><option selected>B</option>'
    document.getElementById('app').append(select)
    new window.api.SuperSelect(select, { selectedTextFormat: 'count', countSelectedText: (count, total) => `${count}/${total}` })
    return select.parentElement.querySelector('.super-select-value').textContent
  })).toBe('2/2')
})

test('the name of the button includes the number of chosen items', async ({ page }) => {
  await page$(page, SERVICES())
  await page.locator('#services').evaluate(select => {
    select.options[0].selected = true
    select.options[3].selected = true
    select.dispatchEvent(new Event('change'))
  })
  await expect(page.getByRole('combobox', { name: 'Servizi Selezionati 2 di 6' })).toBeVisible()
})

test('maxOptions and the group limit stop the choice with a message, an announcement and the events', async ({ page }) => {
  await page$(page, SERVICES('data-super-select-max-options="2"'))
  await record(page)
  await toggle(page).click()
  await option(page, 'Hosting').click()
  await option(page, 'Dominio').click()
  await option(page, 'Posta').click()
  expect(await selected(page)).toEqual(['hosting', 'domain'])
  const notice = host(page).locator('.super-select-notice')
  await expect(notice).toHaveText('Limite raggiunto (2 elementi max)')
  await expect(host(page).locator('[role="status"]')).toHaveText('Limite raggiunto (2 elementi max)')
  await expect(notice).toHaveCount(0, { timeout: 3000 })
  // The group limit of 1 replaces the choice inside the group.
  await option(page, 'Dominio').click()
  await option(page, 'VPS').click()
  await option(page, 'Dedicato').click()
  expect(await selected(page)).toEqual(['hosting', 'dedicated'])
  const events = await page.evaluate(() => window.events)
  expect(events.filter(([name]) => name.startsWith('max'))).toEqual([['maxReached', null, null, null]])
  expect(events.filter(([name]) => name === 'change')).toHaveLength(5)
})

test('a group limit above 1 shows the group message; maxOptions 1 replaces and closes; maxOptionsText', async ({ page }) => {
  await page$(page, `
    <select id="groups" multiple data-super-select data-super-select-max-options-text='["Totale {n}", "Gruppo {n}"]'>
      <optgroup label="G" data-super-select-max-options="2"><option>A</option><option>B</option><option>C</option></optgroup>
    </select>
    <select id="one" multiple data-super-select data-super-select-max-options="1"><option>A</option><option>B</option></select>`)
  const events = []
  await page.exposeFunction('pushEvent', name => events.push(name))
  await page.locator('#groups').evaluate(select => select.addEventListener('maxReachedGrp.super-select', () => window.pushEvent('maxReachedGrp')))
  await toggle(page, 'groups').click()
  for (const name of ['A', 'B', 'C']) await option(page, name, 'groups').click()
  await expect(host(page, 'groups').locator('.super-select-notice')).toHaveText('Gruppo 2')
  expect(await selected(page, 'groups')).toEqual(['A', 'B'])
  await expect.poll(() => events).toEqual(['maxReachedGrp'])
  await page.keyboard.press('Escape')
  await toggle(page, 'one').click()
  await option(page, 'A', 'one').click()
  await expect(toggle(page, 'one')).toHaveAttribute('aria-expanded', 'false')
  await toggle(page, 'one').click()
  await option(page, 'B', 'one').click()
  expect(await selected(page, 'one')).toEqual(['B'])
})

test('actions select and deselect the visible enabled options, with the search, within the limits, with one change', async ({ page }) => {
  await page$(page, SERVICES('data-super-select-actions-box data-super-select-live-search data-super-select-done-button'))
  await record(page)
  await toggle(page).click()
  const menu = host(page).locator('.super-select-menu')
  await menu.getByRole('button', { name: 'Seleziona tutto', exact: true }).click()
  // The group "Server" allows one option: VPS is chosen, Dedicato not, Cloud is disabled.
  expect(await selected(page)).toEqual(['hosting', 'domain', 'mail', 'vps'])
  await expect(host(page).getByRole('combobox', { name: 'Cerca' })).toBeFocused()
  await menu.getByRole('button', { name: 'Deseleziona tutto' }).click()
  expect(await selected(page)).toEqual([])
  await host(page).getByRole('combobox', { name: 'Cerca' }).fill('o')
  await menu.getByRole('button', { name: 'Seleziona tutto', exact: true }).click()
  expect(await selected(page)).toEqual(['hosting', 'domain', 'mail', 'dedicated'])
  const events = await page.evaluate(() => window.events)
  expect(events.filter(([name]) => name === 'change')).toHaveLength(3)
  expect(events.filter(([name]) => name === 'changed')[0]).toEqual(['changed', null, null, []])
  expect(events.filter(([name]) => name === 'maxReachedGrp')).toHaveLength(1)
  await menu.getByRole('button', { name: 'Fatto' }).click()
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
})

test('selectAll() and deselectAll() from script, Ctrl+A from the keyboard, nothing on a single select', async ({ page }) => {
  await page$(page, `${SERVICES()}<select id="single" data-super-select><option>A</option></select>`)
  await record(page)
  expect(await page.evaluate(() => {
    const { SuperSelect } = window.api
    const instance = SuperSelect.getInstance('#services')
    return [instance.selectAll(), instance.selectAll(), instance.deselectAll(), instance.deselectAll(), SuperSelect.getInstance('#single').selectAll()]
  })).toEqual([true, false, true, false, false])
  await toggle(page).click()
  await page.keyboard.press('ControlOrMeta+a')
  expect(await selected(page)).toEqual(['hosting', 'domain', 'mail', 'vps'])
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('ControlOrMeta+a')
  expect(await selected(page)).toEqual(['hosting', 'domain', 'mail', 'vps'])
  expect((await page.evaluate(() => window.events)).filter(([name]) => name === 'change')).toHaveLength(3)
})
