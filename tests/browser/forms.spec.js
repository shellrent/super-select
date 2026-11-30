import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Forms, value from scripts and lifecycle (#5).
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
const FORM = `
  <form id="form">
    <label for="country">Paese</label>
    <select id="country" name="country" data-super-select required>
      <option value="">Scegli</option>
      <option value="it">Italia</option>
      <option value="fr" selected>Francia</option>
      <option value="de">Germania</option>
    </select>
    <label for="services">Servizi</label>
    <select id="services" name="services[]" multiple data-super-select>
      <option value="hosting" selected>Hosting</option>
      <option value="domain">Dominio</option>
      <option value="mail" selected>Posta</option>
    </select>
    <button id="submit">Invia</button>
    <button id="reset" type="reset">Annulla</button>
  </form>`

let errors
const page$ = async (page, body = FORM, options = {}) => {
  errors = collectErrors(page)
  await open(page, { head: HEAD, body: `<main id="app">${body}</main>`, ...options })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const host = (page, id) => page.locator(`.super-select:has(#${id})`)
const toggle = (page, id) => host(page, id).locator('.super-select-toggle')
const value = (page, id) => host(page, id).locator('.super-select-value')
const instance = (page, id, call) => page.evaluate(({ id, call }) => {
  const select = document.getElementById(id)
  const target = window.api.SuperSelect.getInstance(select)
  return new Function('instance', 'select', `return (${call})`)(target, select)
}, { id, call })

test('val() reads and writes the value, single and multiple, with input, change and changed', async ({ page }) => {
  await page$(page)
  await page.evaluate(() => {
    window.events = []
    for (const id of ['country', 'services']) {
      const select = document.getElementById(id)
      for (const name of ['input', 'change', 'changed.super-select']) {
        select.addEventListener(name, event => window.events.push([id, name, event.previousValue ?? null]))
      }
    }
  })
  expect(await instance(page, 'country', 'instance.val()')).toBe('fr')
  expect(await instance(page, 'services', 'instance.val()')).toEqual(['hosting', 'mail'])
  expect(await instance(page, 'country', 'instance.val("de")')).toBe('de')
  expect(await instance(page, 'services', 'instance.val(["domain"])')).toEqual(['domain'])
  expect(await instance(page, 'services', 'instance.val("mail")')).toEqual(['mail'])
  await expect(value(page, 'country')).toHaveText('Germania')
  await expect(value(page, 'services')).toHaveText('Posta')
  expect(await page.evaluate(() => window.events.filter(([, name]) => name !== 'input'))).toEqual([
    ['country', 'changed.super-select', 'fr'], ['country', 'change', null],
    ['services', 'changed.super-select', ['hosting', 'mail']], ['services', 'change', null],
    ['services', 'changed.super-select', ['domain']], ['services', 'change', null]
  ])
  expect(await page.evaluate(() => {
    const data = new FormData(document.getElementById('form'))
    return [data.get('country'), data.getAll('services[]')]
  })).toEqual(['de', ['mail']])
  // A value changed by a script without render() or change keeps the old text, as in the original.
  await page.locator('#country').evaluate(select => { select.value = 'it' })
  await expect(value(page, 'country')).toHaveText('Germania')
  await instance(page, 'country', 'instance.render()')
  await expect(value(page, 'country')).toHaveText('Italia')
})

test('refresh() reads options added and removed and the disabled state, also with the menu open', async ({ page }) => {
  await page$(page)
  await page.evaluate(() => document.getElementById('country').addEventListener('refreshed.super-select', () => { window.refreshed = true }))
  await toggle(page, 'country').click()
  await page.locator('#country').evaluate(select => {
    select.add(new Option('Spagna', 'es'))
    select.querySelector('[value="de"]').remove()
    select.querySelector('[value="it"]').disabled = true
  })
  await expect(host(page, 'country').getByRole('option')).toHaveText(['Scegli', 'Italia', 'Francia', 'Germania'])
  expect(await instance(page, 'country', 'instance.refresh()')).toBe(true)
  await expect(toggle(page, 'country')).toHaveAttribute('aria-expanded', 'true')
  await expect(host(page, 'country').getByRole('option')).toHaveText(['Scegli', 'Italia', 'Francia', 'Spagna'])
  await expect(host(page, 'country').getByRole('option', { name: 'Italia' })).toHaveAttribute('aria-disabled', 'true')
  await expect(host(page, 'country').locator('.super-select-active')).toHaveText('Francia')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('#country')).toHaveValue('es')
  expect(await page.evaluate(() => window.refreshed)).toBe(true)
})

test('update() changes part of the configuration and keeps the instance when it is invalid', async ({ page }) => {
  await page$(page)
  const result = await page.evaluate(() => {
    const select = document.getElementById('country')
    const instance = window.api.SuperSelect.getInstance(select)
    const toggle = () => select.parentElement.querySelector('.super-select-toggle')
    const before = toggle()
    const updated = instance.update({ liveSearch: true, style: 'extra' })
    const after = [Boolean(select.parentElement.querySelector('.super-select-search-input')), toggle().classList.contains('extra'), toggle() !== before]
    const rejected = []
    for (const config of [{ size: 0 }, { liveSearch: 'yes' }, { tags: true }]) {
      try {
        instance.update(config)
      } catch (error) {
        rejected.push(error.constructor.name)
      }
    }
    return { updated, after, rejected, kept: instance._config.liveSearch && instance._config.size === 'auto' && toggle().classList.contains('extra') }
  })
  expect(result).toEqual({ updated: true, after: [true, true, true], rejected: ['RangeError', 'TypeError', 'TypeError'], kept: true })
})

test('setStyle() adds, removes and replaces the classes of the button', async ({ page }) => {
  await page$(page)
  expect(await page.evaluate(() => {
    const select = document.getElementById('country')
    const instance = window.api.SuperSelect.getInstance(select)
    const classes = () => [...select.parentElement.querySelector('.super-select-toggle').classList].filter(name => !name.startsWith('super-select')).join(' ')
    const steps = []
    instance.setStyle('one two', 'add')
    steps.push(classes())
    instance.setStyle('one', 'remove')
    steps.push(classes())
    instance.setStyle('three')
    steps.push(classes())
    instance.refresh()
    steps.push(classes())
    return steps
  })).toEqual(['one two', 'two', 'three', 'three'])
})

test('enable(), disable() and a disabled fieldset; disabling closes the menu', async ({ page }) => {
  await page$(page, `${FORM}<fieldset id="set" disabled><select id="inner" data-super-select><option>Uno</option></select></fieldset>`)
  await expect(toggle(page, 'inner')).toBeDisabled()
  await toggle(page, 'country').click()
  expect(await instance(page, 'country', 'instance.disable()')).toBe(true)
  await expect(toggle(page, 'country')).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle(page, 'country')).toBeDisabled()
  await expect(page.locator('#country')).toBeDisabled()
  await expect(host(page, 'country')).toHaveClass(/super-select-disabled/)
  expect(await page.evaluate(() => new FormData(document.getElementById('form')).has('country'))).toBe(false)
  await instance(page, 'country', 'instance.enable()')
  await expect(toggle(page, 'country')).toBeEnabled()
  await page.locator('#set').evaluate(fieldset => { fieldset.disabled = false })
  await instance(page, 'inner', 'instance.render()')
  await expect(toggle(page, 'inner')).toBeEnabled()
})

test('the reset of the form brings the button back to the initial values, also with the title placeholder', async ({ page }) => {
  await page$(page, `${FORM}<form id="other"><select id="titled" title="Scegli" data-super-select><option>A</option><option>B</option></select><button type="reset" id="reset-other">R</button></form>`)
  await toggle(page, 'country').click()
  await host(page, 'country').getByRole('option', { name: 'Italia' }).click()
  await instance(page, 'services', 'instance.val(["domain"])')
  await page.locator('#reset').click()
  await expect(value(page, 'country')).toHaveText('Francia')
  await expect(value(page, 'services')).toHaveText('Hosting, Posta')
  await expect(host(page, 'services').locator('.super-select-option', { hasText: 'Dominio' })).toHaveAttribute('aria-selected', 'false')
  await instance(page, 'titled', 'instance.val("B")')
  await page.evaluate(() => document.getElementById('other').reset())
  await expect(value(page, 'titled')).toHaveText('Scegli')
  await expect(toggle(page, 'titled')).toHaveClass(/super-select-placeholder/)
})

test('required: the submit is blocked, the button gets the focus and shows the error until a choice', async ({ page }) => {
  await page$(page)
  await page.evaluate(() => {
    window.submitted = 0
    document.getElementById('form').addEventListener('submit', event => {
      event.preventDefault()
      window.submitted++
    })
  })
  await instance(page, 'country', 'instance.val("")')
  await page.locator('#submit').click()
  expect(await page.evaluate(() => window.submitted)).toBe(0)
  await expect(toggle(page, 'country')).toBeFocused()
  await expect(host(page, 'country')).toHaveClass(/super-select-is-invalid/)
  await expect(toggle(page, 'country')).toHaveAttribute('aria-invalid', 'true')
  const feedback = host(page, 'country').locator('.super-select-feedback')
  await expect(feedback).toBeVisible()
  expect(await feedback.textContent()).toBe(await page.locator('#country').evaluate(select => select.validationMessage))
  await expect(toggle(page, 'country')).toHaveAttribute('aria-describedby', await feedback.getAttribute('id'))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(host(page, 'country')).not.toHaveClass(/super-select-is-invalid/)
  await expect(feedback).toBeHidden()
  await page.locator('#submit').click()
  expect(await page.evaluate(() => window.submitted)).toBe(1)
})

test('the classes is-invalid and is-valid of the application, tabindex and autofocus pass to the button', async ({ page }) => {
  await page$(page, `
    <select id="state" class="is-invalid" data-super-select><option>A</option></select>
    <button id="first">Primo</button>
    <select id="ordered" tabindex="5" autofocus data-super-select><option>B</option></select>`)
  await expect(host(page, 'state')).toHaveClass(/super-select-is-invalid/)
  await page.locator('#state').evaluate(select => select.classList.replace('is-invalid', 'is-valid'))
  await instance(page, 'state', 'instance.render()')
  await expect(host(page, 'state')).toHaveClass(/super-select-is-valid/)
  await expect(host(page, 'state')).not.toHaveClass(/super-select-is-invalid/)
  await expect(toggle(page, 'ordered')).toHaveAttribute('tabindex', '5')
  await expect(toggle(page, 'ordered')).toHaveAttribute('autofocus', '')
  await expect(page.locator('#ordered')).toHaveAttribute('tabindex', '-1')
  await instance(page, 'ordered', 'instance.dispose()')
  await expect(page.locator('#ordered')).toHaveAttribute('tabindex', '5')
})

test('content loaded again: init(root) activates the new selects; a removed field closes its menu and leaves no listener', async ({ page }) => {
  await page.addInitScript(() => {
    window.listeners = new Map()
    const add = EventTarget.prototype.addEventListener
    const remove = EventTarget.prototype.removeEventListener
    const key = (target, type) => (target === window ? 'window' : target === document ? 'document' : null) && `${target === window ? 'window' : 'document'}:${type}`
    EventTarget.prototype.addEventListener = function (type, ...rest) {
      const name = key(this, type)
      if (name) window.listeners.set(name, (window.listeners.get(name) ?? 0) + 1)
      return add.call(this, type, ...rest)
    }
    EventTarget.prototype.removeEventListener = function (type, ...rest) {
      const name = key(this, type)
      if (name) window.listeners.set(name, (window.listeners.get(name) ?? 0) - 1)
      return remove.call(this, type, ...rest)
    }
  })
  await page$(page, '<div id="panel"><select id="old" data-super-select data-super-select-container="body"><option>A</option></select></div><button id="out">Fuori</button>')
  const snapshot = () => page.evaluate(() => Object.fromEntries([...window.listeners].filter(([, count]) => count)))
  const baseline = await snapshot()
  await toggle(page, 'old').click()
  await expect(page.locator('body > .super-select-menu')).toBeVisible()
  // The panel is reloaded: the old field disappears with its menu still open.
  await page.evaluate(() => {
    document.getElementById('panel').innerHTML = '<select id="new" data-super-select><option>B</option></select>'
    window.api.init(document.getElementById('panel'))
  })
  await expect(page.locator('body > .super-select-menu')).toBeHidden()
  await page.locator('#out').click()
  await expect(host(page, 'new').locator('.super-select-toggle')).toHaveText('B')
  await toggle(page, 'new').click()
  await page.keyboard.press('Escape')
  expect(await snapshot()).toEqual(baseline)
  expect(await page.evaluate(() => {
    const old = window.api.SuperSelect.getInstance('#old')
    return old === null
  })).toBe(true)
})

test('dispose() with the menu open and an external container gives everything back, and the instance can be created again', async ({ page }) => {
  await page$(page, '<label for="field">Campo</label><div id="place"><select id="field" class="layout" title="Scegli"><option value="a">A</option></select></div>', { bodyAttributes: 'data-super-select-no-auto-init' })
  const before = await page.locator('#place').innerHTML()
  const result = await page.evaluate(() => {
    const { SuperSelect } = window.api
    const first = SuperSelect.getOrCreateInstance('#field', { container: 'body', liveSearch: true })
    first.show()
    first.dispose()
    const clean = document.querySelectorAll('.super-select, .super-select-menu, .super-select-live, .super-select-feedback').length === 0
    const again = SuperSelect.getOrCreateInstance('#field')
    const same = SuperSelect.getOrCreateInstance('#field') === again
    again.dispose()
    return { clean, same, value: document.getElementById('field').value }
  })
  expect(result).toEqual({ clean: true, same: true, value: 'a' })
  await expect(page.locator('#place')).toHaveJSProperty('innerHTML', before)
})
