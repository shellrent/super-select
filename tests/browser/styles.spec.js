import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// The theme (#6): CSS artifacts, variants, sizes, coexistence with Bootstrap, tokens at
// runtime, external menu, narrow viewport, touch, forced colors and reduced motion.
const metadata = JSON.parse(readFileSync(path.resolve('package.json'), 'utf8'))
const ESM = '<script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
const FIELD = `
  <label for="field">Paese</label>
  <select id="field" data-super-select>
    <option>Italia</option><option>Francia</option><option disabled>Germania</option>
  </select>`

let errors
const page$ = async (page, { css = '/dist/css/super-select.css', head = '', body = FIELD, html = '' } = {}) => {
  errors = collectErrors(page)
  await open(page, { head: `${css ? `<link rel="stylesheet" href="${css}">` : ''}${head}${ESM}`, body: `<main id="app">${body}</main>`, html })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const host = (page, id = 'field') => page.locator(`.super-select:has(#${id})`)
const toggle = (page, id) => host(page, id).locator('.super-select-toggle')
const style = (locator, ...properties) => locator.evaluate((element, properties) => {
  const computed = getComputedStyle(element)
  return Object.fromEntries(properties.map(name => [name, computed.getPropertyValue(name)]))
}, properties)

for (const theme of ['', 'themes/bootstrap/']) {
  for (const rtl of [false, true]) {
    for (const minified of [false, true]) {
      const artifact = `${theme}super-select${rtl ? '.rtl' : ''}${minified ? '.min' : ''}.css`
      test(`${artifact} styles the dropdown on its own`, async ({ page }) => {
        await page$(page, { css: `/dist/css/${artifact}`, html: rtl ? 'dir="rtl"' : '' })
        await toggle(page).click()
        const menu = host(page).locator('.super-select-menu')
        await expect(menu).toBeVisible()
        await expect(host(page).locator('.super-select-active')).toHaveCSS('background-color', theme ? 'rgb(0, 105, 217)' : 'rgb(88, 86, 214)')
        await expect(toggle(page)).toHaveCSS('border-top-color', theme ? 'rgb(128, 189, 255)' : 'rgb(88, 86, 214)')
        await expect(menu).toHaveCSS('background-color', 'rgb(255, 255, 255)')
        await expect(toggle(page)).toHaveCSS('box-sizing', 'border-box')
        await expect(menu).toHaveCSS('direction', rtl ? 'rtl' : 'ltr')
        const classes = await host(page).evaluate(element => [...element.querySelectorAll('[class]')].flatMap(node => [...node.classList]))
        expect(classes.every(name => name.startsWith('super-select-'))).toBe(true)
        const css = readFileSync(path.resolve('dist/css', artifact), 'utf8')
        expect(css).toContain(`${metadata.name} v${metadata.version}`)
        expect(css).not.toMatch(/--(?:bs|cui)-/)
      })
    }
  }
}

test('light, dark and auto themes from data-super-select-theme, also for an external menu', async ({ page }) => {
  await page$(page, { body: `<div data-super-select-theme="dark">${FIELD}<select id="outside" data-super-select data-super-select-container="body"><option>Uno</option></select></div>` })
  await toggle(page).click()
  await expect(host(page).locator('.super-select-menu')).toHaveCSS('background-color', 'rgb(33, 38, 49)')
  await expect(toggle(page)).toHaveCSS('color', 'rgb(219, 223, 230)')
  await page.keyboard.press('Escape')
  // The menu in <body> is outside the theme attribute: the theme goes on a common ancestor.
  await page.evaluate(() => document.documentElement.setAttribute('data-super-select-theme', 'dark'))
  await toggle(page, 'outside').click()
  await expect(page.locator('body > .super-select-menu')).toHaveCSS('background-color', 'rgb(33, 38, 49)')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-super-select-theme', 'auto')
    document.querySelector('[data-super-select-theme="dark"]').removeAttribute('data-super-select-theme')
  })
  await toggle(page).click()
  await expect(host(page).locator('.super-select-menu')).toHaveCSS('background-color', 'rgb(33, 38, 49)')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(host(page).locator('.super-select-menu')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})

test('sizes from fieldSize, from the size classes of Bootstrap 4 and 5 and from an input group', async ({ page }) => {
  await page$(page, { body: `
    <select id="normal" data-super-select><option>A</option></select>
    <select id="small" data-super-select data-super-select-field-size="sm"><option>A</option></select>
    <select id="bs4" class="form-control form-control-lg" data-super-select><option>A</option></select>
    <select id="bs5" class="form-select form-select-sm" data-super-select><option>A</option></select>
    <div class="input-group-lg"><select id="group" data-super-select><option>A</option></select></div>` })
  const metrics = id => style(toggle(page, id), 'font-size', 'padding-top', 'padding-left', 'border-top-left-radius')
  expect(await metrics('normal')).toEqual({ 'font-size': '16px', 'padding-top': '6px', 'padding-left': '12px', 'border-top-left-radius': '6px' })
  expect(await metrics('small')).toEqual({ 'font-size': '14px', 'padding-top': '4px', 'padding-left': '8px', 'border-top-left-radius': '4px' })
  expect(await metrics('bs5')).toEqual(await metrics('small'))
  expect(await metrics('bs4')).toEqual({ 'font-size': '20px', 'padding-top': '8px', 'padding-left': '16px', 'border-top-left-radius': '8px' })
  expect(await metrics('group')).toEqual(await metrics('bs4'))
  expect(await host(page, 'bs4').getAttribute('class')).toBe('super-select super-select-dropdown super-select-lg')
  expect(await page.evaluate(() => {
    try {
      new window.api.SuperSelect(document.createElement('select'), { fieldSize: 'xl' })
    } catch (error) {
      return error instanceof RangeError
    }
    return false
  })).toBe(true)
})

const BOOTSTRAP = {
  '4.6': path.resolve('.cache/originals/bootstrap@4.6.2/dist/css/bootstrap.css'),
  '5.3': path.resolve('node_modules/bootstrap/dist/css/bootstrap.css')
}

for (const [version, file] of Object.entries(BOOTSTRAP)) {
  test(`the CSS of Bootstrap ${version} in the page does not change the dropdown, and the application can still style it`, async ({ page }) => {
    // Bootstrap 4 is the copy of `npm run originals` (not in CI); Bootstrap 5 a devDependency.
    test.skip(!existsSync(file), `Bootstrap ${version} is not downloaded: run npm run originals`)
    const measure = async () => {
      await toggle(page).click()
      const result = {
        toggle: await style(toggle(page), 'padding-top', 'padding-left', 'border-top-width', 'border-top-color', 'background-color', 'border-top-left-radius', 'height', 'text-align'),
        // The width follows the page, whose margins Bootstrap resets: it is not compared.
        menu: await style(host(page).locator('.super-select-menu'), 'padding-top', 'border-top-color', 'background-color', 'border-top-left-radius'),
        option: await style(host(page).locator('.super-select-option').first(), 'padding-top', 'padding-left', 'color', 'background-color', 'height')
      }
      await page.keyboard.press('Escape')
      return result
    }
    // Without transitions the colors are read at their final value.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page$(page)
    const alone = await measure()
    await page.addStyleTag({ path: file })
    // The theme of the component comes after Bootstrap, as in the Manager.
    await page.evaluate(() => document.head.append(document.querySelector('link[href$="super-select.css"]')))
    expect(await measure()).toEqual(alone)
    await page.addStyleTag({ content: '.super-select-toggle { background-color: rgb(1, 2, 3); }' })
    await expect(toggle(page)).toHaveCSS('background-color', 'rgb(1, 2, 3)')
  })
}

test('custom properties at runtime: semantic tokens on an ancestor, component tokens on the host and on the menu', async ({ page }) => {
  await page$(page, { body: `<div id="brand" style="--super-select-primary: rgb(10, 120, 60)">
      ${FIELD}
      <select id="detached" class="brand-field" data-super-select data-super-select-container="#brand"><option>Uno</option></select>
    </div>`, head: '<style>.brand-field, .brand-field + .super-select-menu, #brand > .super-select-menu { --super-select-toggle-bg: rgb(250, 240, 200); --super-select-menu-bg: rgb(240, 250, 240); }</style>' })
  await toggle(page).click()
  await expect(host(page).locator('.super-select-active')).toHaveCSS('background-color', 'rgb(10, 120, 60)')
  await page.keyboard.press('Escape')
  await expect(toggle(page, 'detached')).toHaveCSS('background-color', 'rgb(250, 240, 200)')
  await toggle(page, 'detached').click()
  const menu = page.locator('#brand > .super-select-menu')
  await expect(menu).toHaveCSS('background-color', 'rgb(240, 250, 240)')
  await expect(menu.locator('.super-select-active')).toHaveCSS('background-color', 'rgb(10, 120, 60)')
})

test('at 320 px the menu stays inside the window and scrolls, without horizontal scroll of the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 })
  const options = Array.from({ length: 40 }, (_, index) => `<option>Un'opzione dal testo piuttosto lungo numero ${index + 1}</option>`).join('')
  await page$(page, { body: `<select id="field" data-super-select data-super-select-size="false">${options}</select>` })
  await toggle(page).click()
  const box = await host(page).locator('.super-select-menu').boundingBox()
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(320)
  expect(box.y + box.height).toBeLessThanOrEqual(480)
  expect(await host(page).locator('.super-select-listbox').evaluate(list => list.scrollHeight > list.clientHeight)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('touch screens: options and buttons of at least 44 px', async ({ page, browserName }) => {
  await page$(page, { body: `<select id="field" multiple data-super-select data-super-select-actions-box data-super-select-header="Titolo"><option>A</option><option>B</option></select>` })
  // The rule is in the CSS for every engine; Chromium also applies it with a touch screen.
  expect(await page.evaluate(() => [...document.styleSheets].flatMap(sheet => [...sheet.cssRules])
    .filter(rule => rule.media?.mediaText === '(pointer: coarse)')
    .flatMap(rule => [...rule.cssRules].map(inner => inner.cssText))
    .some(text => text.includes('.super-select-option') && text.includes('min-height')))).toBe(true)
  test.skip(browserName !== 'chromium', 'Only Chromium emulates a coarse pointer')
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await session.send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' })
  test.skip(!await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'The pointer is not emulated as coarse')
  // With touch emulation the click of Playwright waits forever: the menu opens from the API.
  await page.evaluate(() => window.api.SuperSelect.getInstance('#field').show())
  for (const selector of ['.super-select-option', '.super-select-action', '.super-select-close']) {
    const heights = await host(page).locator(selector).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))
    expect(Math.min(...heights), selector).toBeGreaterThanOrEqual(44)
  }
})

test('reduced motion turns the transitions and the animation off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page$(page, { body: `<select id="field" multiple data-super-select data-super-select-max-options="1"><option selected>A</option></select>` })
  await expect(toggle(page)).toHaveCSS('transition-duration', '0s')
  await page.evaluate(() => window.api.SuperSelect.getInstance('#field')._notice('Messaggio'))
  await expect(host(page).locator('.super-select-notice')).toHaveCSS('animation-name', 'none')
})

test('forced colors keep focus, active, chosen and disabled options and the icons visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  test.skip(!await page.evaluate(() => matchMedia('(forced-colors: active)').matches), 'This engine does not emulate forced colors')
  await page$(page, { body: `<select id="field" data-super-select data-super-select-show-tick><option selected>Italia</option><option>Francia</option><option disabled>Germania</option></select>` })
  await toggle(page).focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  const option = name => host(page).locator('.super-select-option', { hasText: name })
  expect(await style(toggle(page), 'outline-style')).toEqual({ 'outline-style': 'solid' })
  expect(await style(option('Italia'), 'border-inline-start-style')).toEqual({ 'border-inline-start-style': 'solid' })
  const adjustable = await page.evaluate(() => CSS.supports('forced-color-adjust', 'none'))
  if (adjustable) {
    expect(await style(option('Francia'), 'forced-color-adjust')).toEqual({ 'forced-color-adjust': 'none' })
    expect(await style(host(page).locator('.super-select-caret'), 'forced-color-adjust')).toEqual({ 'forced-color-adjust': 'none' })
  }
  const disabled = await style(option('Germania'), 'color')
  expect(disabled.color).not.toBe('')
})
