import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Single dropdown (#2): structure, ARIA, mouse, keyboard, events, options and positioning,
// as bootstrap-select 1.13.14 with the differences recorded in the requirements.
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
// The button outside stays above the field, so that the open menu does not cover it.
const COUNTRIES = `
  <button type="button" id="outside">Fuori</button>
  <label for="country">Paese</label>
  <select id="country" name="country" data-super-select>
    <optgroup label="Europa" data-super-select-subtext="UE">
      <option value="it" data-super-select-subtext="IT">Italia</option>
      <option value="fr">Francia</option>
      <option value="de" disabled>Germania</option>
      <option value="es">Spagna</option>
    </optgroup>
    <option data-super-select-divider></option>
    <optgroup label="America">
      <option value="us">Stati Uniti</option>
      <option value="br">Brasile</option>
    </optgroup>
    <option value="xx" hidden>Nascosta</option>
  </select>`

let errors
const page$ = async (page, body, { head = '', bodyAttributes = '' } = {}) => {
  errors = collectErrors(page)
  await open(page, { head: HEAD + head, body: `<main id="app">${body}</main>`, bodyAttributes })
  await page.waitForFunction(() => window.api)
}
test.afterEach(() => {
  expect(errors).toEqual([])
})

const toggle = (page, id = 'country') => page.locator(`.super-select:has(#${id}) .super-select-toggle`)
const listbox = (page, id = 'country') => page.locator(`#${id}`).locator('xpath=..').locator('[role="listbox"]')
const option = (page, name, id = 'country') => listbox(page, id).getByRole('option', { name, exact: true, includeHidden: true })
// Records the library and native events of a <select>.
const record = (page, id = 'country') => page.evaluate(id => {
  window.events = []
  const select = document.getElementById(id)
  for (const name of ['show', 'shown', 'hide', 'hidden', 'changed', 'rendered', 'loaded']) {
    select.addEventListener(`${name}.super-select`, event => window.events.push({
      name, reason: event.reason ?? null, related: event.relatedTarget?.classList.contains('super-select-toggle') ?? null,
      ...(name === 'changed' ? { clickedIndex: event.clickedIndex, isSelected: event.isSelected, previousValue: event.previousValue } : {})
    }))
  }
  for (const name of ['input', 'change']) select.addEventListener(name, () => window.events.push({ name, value: select.value }))
}, id)
const events = page => page.evaluate(() => window.events)
const expanded = (page, id) => expect(toggle(page, id)).toHaveAttribute('aria-expanded', 'true')
const collapsed = (page, id) => expect(toggle(page, id)).toHaveAttribute('aria-expanded', 'false')

test.describe('structure and accessibility', () => {
  test('builds a combobox and a listbox around the hidden <select>, which keeps the value', async ({ page }) => {
    await page$(page, COUNTRIES)
    const combobox = page.getByRole('combobox', { name: 'Paese' })
    await expect(combobox).toHaveAttribute('aria-haspopup', 'listbox')
    await expect(combobox).toHaveAttribute('aria-expanded', 'false')
    await expect(combobox).toHaveText('Italia')
    const result = await page.evaluate(() => {
      const select = document.getElementById('country')
      const host = select.parentElement
      const button = host.querySelector('[role="combobox"]')
      const list = document.getElementById(button.getAttribute('aria-controls'))
      return {
        host: host.className,
        hidden: [select.className, select.tabIndex, select.getAttribute('aria-hidden'), getComputedStyle(select).opacity],
        label: document.getElementById(button.getAttribute('aria-labelledby'))?.textContent,
        listbox: [list.getAttribute('role'), list.getAttribute('aria-labelledby') === button.getAttribute('aria-labelledby')],
        groups: [...list.querySelectorAll('[role="group"]')].map(group => document.getElementById(group.getAttribute('aria-labelledby')).textContent),
        options: [...list.querySelectorAll('[role="option"]')].map(node => [node.textContent, node.getAttribute('aria-selected'), node.getAttribute('aria-disabled')]),
        separators: list.querySelectorAll('.super-select-divider[aria-hidden="true"]').length,
        value: select.value
      }
    })
    expect(result).toEqual({
      host: 'super-select super-select-dropdown',
      hidden: ['super-select-native', -1, 'true', '0'],
      label: 'Paese',
      listbox: ['listbox', true],
      groups: ['Europa UE', 'America'],
      options: [['Italia IT', 'true', null], ['Francia', 'false', null], ['Germania', 'false', 'true'], ['Spagna', 'false', null], ['Stati Uniti', 'false', null], ['Brasile', 'false', null]],
      separators: 1,
      value: 'it'
    })
    await page.getByText('Paese').click()
    await expect(combobox).toBeFocused()
  })

  test('the button shows the placeholder, the option title, the HTML and the subtext as configured', async ({ page }) => {
    await page$(page, `
      <select id="title" title="Scegli un paese"><option value="it">Italia</option><option value="fr" selected>Francia</option></select>
      <select id="placeholder" title="Scegli un paese"><option value="it">Italia</option></select>
      <select id="none" multiple><option value="it">Italia</option></select>
      <select id="empty"><option value="">Nessuna scelta</option><option value="it">Italia</option></select>
      <select id="rich">
        <option value="it" title="IT" data-super-select-content="<b>Italia</b>">Italia</option>
        <option value="fr" selected data-super-select-content="<b>Francia</b>" data-super-select-subtext="FR" data-super-select-icon="flag">Francia</option>
      </select>`)
    const result = await page.evaluate(() => {
      const { SuperSelect } = window.api
      const text = id => document.querySelector(`.super-select:has(#${id}) .super-select-toggle`)
      const read = id => [text(id).querySelector('.super-select-value').innerHTML, text(id).classList.contains('super-select-placeholder'), text(id).title]
      new SuperSelect('#title')
      new SuperSelect('#placeholder')
      new SuperSelect('#none', { noneSelectedText: 'Niente' })
      new SuperSelect('#empty')
      new SuperSelect('#rich')
      const rich = [read('rich')]
      SuperSelect.getInstance('#rich').dispose()
      new SuperSelect('#rich', { showContent: false, showSubtext: true, iconBase: 'icon' })
      rich.push(read('rich'))
      document.getElementById('rich').value = 'it'
      SuperSelect.getInstance('#rich').render()
      rich.push(read('rich'))
      return { title: read('title'), placeholder: [...read('placeholder'), document.getElementById('placeholder').value], none: read('none'), empty: read('empty'), rich }
    })
    expect(result).toEqual({
      title: ['<span class="super-select-value-item"><span class="super-select-text">Francia</span></span>', false, 'Francia'],
      placeholder: ['Scegli un paese', true, 'Scegli un paese', ''],
      none: ['Niente', true, 'Niente'],
      empty: ['<span class="super-select-value-item"><span class="super-select-text">Nessuna scelta</span></span>', true, 'Nessuna scelta'],
      rich: [
        ['<span class="super-select-value-item"><b>Francia</b></span>', false, 'Francia'],
        ['<span class="super-select-value-item"><i class="icon flag super-select-icon" aria-hidden="true"></i> <span class="super-select-text">Francia</span> <small class="super-select-subtext">FR</small></span>', false, 'Francia FR'],
        ['<span class="super-select-value-item">IT</span>', false, 'IT']
      ]
    })
  })

  test('the title placeholder is an empty option for the form and the reset, removed by dispose', async ({ page }) => {
    await page$(page, '<form id="form"><select id="field" name="field" title="Scegli" data-super-select><option value="a">A</option><option value="b">B</option></select></form>')
    await toggle(page, 'field').click()
    await option(page, 'B', 'field').click()
    expect(await page.evaluate(() => {
      const form = document.getElementById('form')
      const chosen = new FormData(form).get('field')
      // The reset brings back the placeholder option; the button follows the reset with #5.
      form.reset()
      const reset = [new FormData(form).get('field'), document.getElementById('field').selectedIndex]
      window.api.SuperSelect.getInstance('#field').dispose()
      const select = document.getElementById('field')
      return { chosen, reset, options: select.options.length, value: select.value }
    })).toEqual({ chosen: 'b', reset: ['', 0], options: 2, value: 'a' })
  })
})

test.describe('mouse', () => {
  test('a click opens, a click on an option chooses it and closes, with native and library events', async ({ page }) => {
    await page$(page, COUNTRIES)
    await record(page)
    await toggle(page).click()
    await expanded(page)
    await expect(page.locator('.super-select-menu')).toBeVisible()
    await option(page, 'Spagna').click()
    await collapsed(page)
    await expect(page.locator('#country')).toHaveValue('es')
    await expect(toggle(page)).toHaveText('Spagna')
    await expect(toggle(page)).toBeFocused()
    expect(await events(page)).toEqual([
      { name: 'show', reason: 'click', related: true },
      { name: 'shown', reason: 'click', related: true },
      { name: 'input', value: 'es' },
      // `changed` comes from the listener of the component on `change`, registered first.
      { name: 'changed', reason: null, related: null, clickedIndex: 3, isSelected: true, previousValue: 'it' },
      { name: 'change', value: 'es' },
      { name: 'hide', reason: 'select', related: true },
      { name: 'hidden', reason: 'select', related: true }
    ])
  })

  test('disabled options, group labels and dividers keep the menu open; outside clicks close it', async ({ page }) => {
    await page$(page, COUNTRIES)
    await toggle(page).click()
    await option(page, 'Germania').click({ force: true })
    await listbox(page).getByText('America').click()
    await expanded(page)
    await expect(page.locator('#country')).toHaveValue('it')
    await record(page)
    await page.locator('#outside').click()
    await collapsed(page)
    await toggle(page).click()
    await toggle(page).click()
    await collapsed(page)
    expect((await events(page)).filter(event => event.name === 'hide').map(event => event.reason)).toEqual(['outside', 'click'])
  })

  test('the option under the pointer becomes the active one', async ({ page }) => {
    await page$(page, COUNTRIES)
    await toggle(page).click()
    await option(page, 'Brasile').hover()
    await expect(option(page, 'Brasile')).toHaveClass(/super-select-active/)
    await expect(toggle(page)).toHaveAttribute('aria-activedescendant', await option(page, 'Brasile').getAttribute('id'))
    await option(page, 'Germania').hover({ force: true })
    await expect(option(page, 'Brasile')).toHaveClass(/super-select-active/)
  })

  test('only one menu is open at a time', async ({ page }) => {
    await page$(page, `<select id="second" data-super-select><option>Uno</option></select>${COUNTRIES}`)
    await record(page)
    await toggle(page).click()
    await toggle(page, 'second').click()
    await collapsed(page)
    await expanded(page, 'second')
    expect((await events(page)).filter(event => event.name === 'hidden').map(event => event.reason)).toEqual(['other'])
    await page.evaluate(() => window.api.SuperSelect.getInstance('#country').show())
    await collapsed(page, 'second')
  })
})

test.describe('keyboard', () => {
  test('arrows, Home, End and the page keys move over the enabled options; Enter chooses', async ({ page }) => {
    await page$(page, COUNTRIES)
    await toggle(page).focus()
    await page.keyboard.press('ArrowDown')
    await expanded(page)
    const active = () => page.locator('.super-select-option.super-select-active').textContent()
    expect(await active()).toBe('Italia IT')
    const visited = []
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'End', 'ArrowDown', 'ArrowUp', 'Home', 'PageDown', 'PageUp']) {
      await page.keyboard.press(key)
      visited.push(await active())
    }
    expect(visited).toEqual(['Francia', 'Spagna', 'Stati Uniti', 'Brasile', 'Italia IT', 'Brasile', 'Italia IT', 'Brasile', 'Italia IT'])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await collapsed(page)
    await expect(page.locator('#country')).toHaveValue('fr')
    await expect(toggle(page)).toBeFocused()
  })

  test('Space, Enter, Home and End open; letters open and jump to the matching option', async ({ page }) => {
    await page$(page, COUNTRIES)
    await toggle(page).focus()
    for (const [key, expected] of [[' ', 'Italia IT'], ['Enter', 'Italia IT'], ['End', 'Brasile'], ['Home', 'Italia IT'], ['s', 'Spagna']]) {
      await page.keyboard.press(key)
      await expanded(page)
      await expect(page.locator('.super-select-option.super-select-active')).toHaveText(expected)
      await page.keyboard.press('Escape')
      await collapsed(page)
    }
    await page.keyboard.press('s')
    await page.keyboard.press('s')
    await expect(page.locator('.super-select-option.super-select-active')).toHaveText('Stati Uniti')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(900)
    await page.keyboard.type('st')
    await expect(page.locator('.super-select-option.super-select-active')).toHaveText('Stati Uniti')
    await page.keyboard.press(' ')
    await expect(page.locator('#country')).toHaveValue('it')
    await page.waitForTimeout(900)
    await page.keyboard.press(' ')
    await expect(page.locator('#country')).toHaveValue('us')
  })

  test('Escape and Tab close without choosing; selectOnTab and Alt+ArrowUp choose', async ({ page }) => {
    await page$(page, `${COUNTRIES}<select id="tab" data-super-select data-super-select-select-on-tab><option>Uno</option><option>Due</option></select>`)
    await record(page)
    await toggle(page).focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await collapsed(page)
    await expect(toggle(page)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Tab')
    await collapsed(page)
    await expect(toggle(page, 'tab')).toBeFocused()
    await expect(page.locator('#country')).toHaveValue('it')
    await toggle(page, 'tab').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Tab')
    await collapsed(page, 'tab')
    await expect(page.locator('#tab')).toHaveValue('Due')
    await toggle(page).focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Alt+ArrowUp')
    await collapsed(page)
    await expect(page.locator('#country')).toHaveValue('fr')
    expect((await events(page)).filter(event => event.name === 'hide').map(event => event.reason)).toEqual(['escape', 'tab', 'select'])
  })
})

test.describe('events and methods', () => {
  test('show and hide can be canceled; toggle, show and hide return whether they acted', async ({ page }) => {
    await page$(page, COUNTRIES)
    expect(await page.evaluate(() => {
      const select = document.getElementById('country')
      const instance = window.api.SuperSelect.getInstance(select)
      const cancel = event => event.preventDefault()
      select.addEventListener('show.super-select', cancel)
      const blocked = [instance.show(), instance._isShown()]
      select.removeEventListener('show.super-select', cancel)
      const opened = [instance.show(), instance.show()]
      select.addEventListener('hide.super-select', cancel)
      const kept = [instance.hide(), instance._isShown()]
      select.removeEventListener('hide.super-select', cancel)
      return { blocked, opened, kept, closed: [instance.toggle(), instance.toggle(), instance.hide(), instance.hide()] }
    })).toEqual({ blocked: [false, false], opened: [true, false], kept: [false, true], closed: [true, true, true, false] })
  })

  test('loaded arrives after the creation, rendered after render(), changed after a change made by a script', async ({ page }) => {
    await page$(page, COUNTRIES, { bodyAttributes: 'data-super-select-no-auto-init' })
    await record(page)
    await page.evaluate(() => {
      new window.api.SuperSelect('#country')
      window.events.push({ name: 'created' })
    })
    await expect.poll(() => events(page)).toContainEqual({ name: 'loaded', reason: null, related: null })
    await page.evaluate(() => {
      const select = document.getElementById('country')
      select.value = 'br'
      window.api.SuperSelect.getInstance(select).render()
      select.value = 'us'
      select.dispatchEvent(new Event('change'))
    })
    expect((await events(page)).map(event => event.name)).toEqual(['rendered', 'created', 'loaded', 'rendered', 'change', 'changed'])
    expect((await events(page)).at(-1)).toMatchObject({ clickedIndex: null, isSelected: null, previousValue: null })
    await expect(toggle(page)).toHaveText('Stati Uniti')
    await expect(option(page, 'Stati Uniti')).toHaveAttribute('aria-selected', 'true')
  })

  test('a disabled <select> gives a disabled button that does not open', async ({ page }) => {
    await page$(page, '<select id="off" disabled data-super-select><option>Uno</option></select>')
    await expect(toggle(page, 'off')).toBeDisabled()
    await expect(page.locator('.super-select:has(#off)')).toHaveClass(/super-select-disabled/)
    expect(await page.evaluate(() => window.api.SuperSelect.getInstance('#off').show())).toBe(false)
  })
})

test.describe('options of the menu', () => {
  test('header, showTick with the SVG or tickIcon, style, hideDisabled and icons', async ({ page }) => {
    await page$(page, `
      <select id="field" data-super-select data-super-select-header="Servizi" data-super-select-show-tick data-super-select-style="extra other" data-super-select-hide-disabled>
        <option value="a" data-super-select-icon="star">A</option><option value="b" disabled>B</option><option value="c">C</option>
      </select>
      <select id="ticks" data-super-select data-super-select-show-tick data-super-select-tick-icon="ok" data-super-select-icon-base="icon"><option>A</option></select>`)
    await expect(toggle(page, 'field')).toHaveClass(/super-select-toggle extra other/)
    await toggle(page, 'field').click()
    const menu = page.locator('.super-select:has(#field) .super-select-menu')
    await expect(menu.locator('.super-select-header')).toHaveText('Servizi')
    await expect(listbox(page, 'field').getByRole('option')).toHaveText(['A', 'C'])
    await expect(listbox(page, 'field').locator('i.star.super-select-icon')).toHaveCount(1)
    await expect(option(page, 'A', 'field').locator('span.super-select-tick')).toBeVisible()
    await expect(option(page, 'C', 'field').locator('span.super-select-tick')).toBeHidden()
    await menu.getByRole('button', { name: 'Chiudi' }).click()
    await collapsed(page, 'field')
    await expect(page.locator('.super-select:has(#ticks) i.icon.ok.super-select-tick')).toHaveCount(1)
  })

  test('size shows a number of rows, or fits the window with "auto"', async ({ page }) => {
    const options = Array.from({ length: 40 }, (_, index) => `<option>Option ${index + 1}</option>`).join('')
    await page$(page, `<select id="rows" data-super-select data-super-select-size="5">${options}</select>
      <select id="auto" data-super-select>${options}</select>
      <select id="free" data-super-select data-super-select-size="false">${options}</select>`)
    const measure = async id => {
      await toggle(page, id).click()
      const result = await page.evaluate(id => {
        const box = document.querySelector(`.super-select:has(#${id})`)
        const list = box.querySelector('[role="listbox"]')
        const menu = box.querySelector('.super-select-menu').getBoundingClientRect()
        return { rows: list.clientHeight / list.querySelector('[role="option"]').offsetHeight, bottom: menu.bottom, height: innerHeight, scrolls: list.scrollHeight > list.clientHeight }
      }, id)
      await page.keyboard.press('Escape')
      return result
    }
    const rows = await measure('rows')
    expect(rows.rows).toBeCloseTo(5, 1)
    const auto = await measure('auto')
    expect(auto.bottom).toBeLessThanOrEqual(auto.height)
    expect(auto.scrolls).toBe(true)
    // Without a number of rows the menu still stays inside the window and scrolls.
    const free = await measure('free')
    expect(free.bottom).toBeLessThanOrEqual(free.height)
    expect(free.scrolls).toBe(true)
    expect(free.rows).toBeGreaterThan(rows.rows)
  })

  test('dropupAuto opens upward near the bottom, windowPadding keeps the margins, alignment follows dropdownAlignRight', async ({ page }) => {
    const options = Array.from({ length: 8 }, (_, index) => `<option>Option ${index + 1}</option>`).join('')
    await page$(page, `<div style="height: calc(100vh - 6rem)"></div>
      <div style="display: flex; justify-content: space-between">
        <select id="up" data-super-select data-super-select-width="12rem">${options}</select>
        <select id="down" data-super-select data-super-select-dropup-auto="false" data-super-select-width="12rem" data-super-select-size="false">${options}</select>
        <select id="right" data-super-select data-super-select-dropdown-align-right="true" data-super-select-width="8rem"><option>Un'opzione dal testo molto lungo</option></select>
      </div>
      <select id="padded" data-super-select data-super-select-window-padding="[0, 0, 300, 0]">${options}</select>`)
    const place = async id => {
      await toggle(page, id).click()
      const result = await page.evaluate(id => {
        const box = document.querySelector(`.super-select:has(#${id})`)
        const button = box.querySelector('.super-select-toggle').getBoundingClientRect()
        const menu = box.querySelector('.super-select-menu').getBoundingClientRect()
        return { above: menu.bottom <= button.top + 1, right: Math.round(menu.right - button.right), left: Math.round(menu.left - button.left), bottom: innerHeight - menu.bottom }
      }, id)
      await page.keyboard.press('Escape')
      return result
    }
    expect((await place('up')).above).toBe(true)
    expect((await place('down')).above).toBe(false)
    expect((await place('right')).right).toBe(0)
    await page.locator('#padded').evaluate(select => select.parentElement.scrollIntoView({ block: 'center' }))
    const padded = await place('padded')
    expect(padded.above || padded.bottom >= 299).toBe(true)
  })

  test('width: a CSS value, "fit" and "auto"', async ({ page }) => {
    await page$(page, `<div style="width: 600px">
      <select id="css" data-super-select data-super-select-width="250px"><option>Uno</option></select>
      <select id="fit" data-super-select data-super-select-width="fit"><option>Uno</option></select>
      <select id="auto" data-super-select data-super-select-width="auto"><option>Uno</option><option>Un'opzione decisamente lunga</option></select>
      <select id="full" data-super-select><option>Uno</option></select></div>`)
    const widths = await page.evaluate(() => Object.fromEntries(['css', 'fit', 'auto', 'full'].map(id => [id, document.querySelector(`.super-select:has(#${id})`).getBoundingClientRect().width])))
    expect(widths.css).toBe(250)
    expect(widths.fit).toBeLessThan(150)
    expect(widths.auto).toBeGreaterThan(widths.fit)
    expect(widths.full).toBe(600)
  })

  test('display "static" keeps the menu in the page below the field, without Popper and top layer', async ({ page }) => {
    await page$(page, '<select id="field" data-super-select data-super-select-display="static"><option>Uno</option></select>')
    await toggle(page, 'field').click()
    expect(await page.evaluate(() => {
      const menu = document.querySelector('.super-select-menu')
      const button = document.querySelector('.super-select-toggle').getBoundingClientRect()
      return { popover: menu.hasAttribute('popover'), position: getComputedStyle(menu).position, below: menu.getBoundingClientRect().top >= button.bottom }
    })).toEqual({ popover: false, position: 'absolute', below: true })
  })

  test('container moves the menu, keeps its tokens and direction, and dispose removes it', async ({ page }) => {
    await page$(page, '<div dir="rtl"><select id="field" data-super-select data-super-select-container="body"><option>Uno</option></select></div>')
    expect(await page.evaluate(() => {
      const menu = document.querySelector('.super-select-menu')
      return [menu.parentElement === document.body, menu.dir, getComputedStyle(menu).getPropertyValue('--super-select-menu-bg') !== '']
    })).toEqual([true, 'rtl', true])
    await toggle(page, 'field').click()
    await page.locator('.super-select-menu').getByRole('option', { name: 'Uno' }).click()
    await collapsed(page, 'field')
    await page.evaluate(() => window.api.SuperSelect.getInstance('#field').dispose())
    await expect(page.locator('.super-select-menu')).toHaveCount(0)
  })

  test('mobile uses the native menu of touch devices', async ({ page }) => {
    await page.addInitScript(() => {
      const native = window.matchMedia
      window.matchMedia = query => (query === '(pointer: coarse)' ? { matches: true, media: query } : native.call(window, query))
    })
    await page$(page, '<select id="field" data-super-select data-super-select-mobile><option>Uno</option><option>Due</option></select>')
    expect(await page.evaluate(() => {
      const select = document.getElementById('field')
      const button = document.querySelector('.super-select-toggle')
      const shown = window.api.SuperSelect.getInstance(select).show()
      select.value = 'Due'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      return { host: select.parentElement.classList.contains('super-select-mobile'), tab: [select.tabIndex, button.tabIndex], shown, text: button.textContent }
    })).toEqual({ host: true, tab: [0, -1], shown: false, text: 'Due' })
  })

  test('the HTML of the options goes through the sanitizer, configurable from JavaScript only', async ({ page }) => {
    const markup = '<b onclick="window.pwned = 1">Bold</b><img src="data:," onerror="window.pwned = 1"><script>window.pwned = 1</script><u>under</u>'
    await page$(page, `<select id="a"><option data-super-select-content='${markup}'>A</option></select>
      <select id="b"><option data-super-select-content='${markup}'>B</option></select>
      <select id="c" data-super-select-sanitize="false"><option data-super-select-content='<u onclick="window.pwned = 1">C</u>'>C</option></select>`)
    expect(await page.evaluate(() => {
      const { SuperSelect } = window.api
      new SuperSelect('#a')
      new SuperSelect('#b', { allowList: { b: [] }, sanitizeFn: null })
      new SuperSelect('#c')
      const label = id => document.querySelector(`.super-select:has(#${id}) [role="option"] .super-select-option-label`).innerHTML
      return { a: label('a'), b: label('b'), c: label('c'), name: document.querySelector('.super-select:has(#a) [role="option"]').getAttribute('aria-label'), imageOnly: (() => {
        const select = document.createElement('select')
        select.innerHTML = '<option data-super-select-content="<img src=&quot;data:,&quot; alt=&quot;&quot;>">Solo immagine</option>'
        document.getElementById('app').append(select)
        new SuperSelect(select)
        return select.parentElement.querySelector('[role="option"]').getAttribute('aria-label')
      })(), pwned: window.pwned ?? null }
    // `sanitize` cannot be turned off from the markup.
    })).toEqual({ a: '<b>Bold</b><img><u>under</u>', b: '<b>Bold</b>', c: '<u>C</u>', name: null, imageOnly: 'Solo immagine', pwned: null })
    expect(await page.evaluate(() => {
      const select = document.createElement('select')
      select.innerHTML = '<option data-super-select-content="<i>x</i>">x</option>'
      document.getElementById('app').append(select)
      new window.api.SuperSelect(select, { sanitizeFn: html => html.replace('<i>', '<em>').replace('</i>', '</em>') })
      return select.parentElement.querySelector('.super-select-option-label').innerHTML
    })).toBe('<em>x</em>')
  })
})

test.describe('clipping and modals', () => {
  test('the menu is not cut by a container with overflow, nor by a modal <dialog>', async ({ page }) => {
    const options = Array.from({ length: 8 }, (_, index) => `<option>Option ${index + 1}</option>`).join('')
    await page$(page, `<div style="height: 3rem; overflow: hidden"><select id="clipped" data-super-select>${options}</select></div>
      <dialog id="dialog" style="max-height: 8rem; overflow: hidden"><select id="modal" data-super-select>${options}</select></dialog>`)
    const lastVisible = id => page.evaluate(id => {
      const nodes = document.querySelectorAll(`.super-select:has(#${id}) [role="option"]`)
      const rect = nodes[nodes.length - 1].getBoundingClientRect()
      return document.elementFromPoint(rect.left + 10, rect.top + rect.height / 2)?.closest('[role="option"]') === nodes[nodes.length - 1]
    }, id)
    await toggle(page, 'clipped').click()
    expect(await lastVisible('clipped')).toBe(true)
    await page.keyboard.press('Escape')
    await page.evaluate(() => document.getElementById('dialog').showModal())
    await toggle(page, 'modal').click()
    expect(await lastVisible('modal')).toBe(true)
    // Escape closes the menu, not the dialog.
    await page.keyboard.press('Escape')
    await collapsed(page, 'modal')
    expect(await page.evaluate(() => document.getElementById('dialog').open)).toBe(true)
  })
})

test.describe('multiple select', () => {
  test('options toggle without closing the menu and the button lists the choices', async ({ page }) => {
    await page$(page, '<select id="many" multiple data-super-select><option value="a" selected>A</option><option value="b">B</option><option value="c">C</option></select>')
    await expect(listbox(page, 'many')).toHaveAttribute('aria-multiselectable', 'true')
    await toggle(page, 'many').click()
    await option(page, 'C', 'many').click()
    await option(page, 'A', 'many').click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expanded(page, 'many')
    expect(await page.evaluate(() => [...document.getElementById('many').selectedOptions].map(option => option.value))).toEqual(['b', 'c'])
    await expect(toggle(page, 'many')).toHaveText('B, C')
  })
})

test.describe('dispose', () => {
  test('gives back the <select> as it was, also with the menu open, and leaves no listener', async ({ page }) => {
    await page$(page, `<label for="field">Campo</label><div id="place"><b>prima</b><select id="field" class="layout form-control" tabindex="3" aria-hidden="false" title="Scegli"><option value="a">A</option></select><b>dopo</b></div>`,
      { bodyAttributes: 'data-super-select-no-auto-init' })
    const before = await page.locator('#place').innerHTML()
    const label = await page.locator('label').evaluate(node => node.outerHTML)
    await page.evaluate(() => {
      const instance = new window.api.SuperSelect('#field')
      window.host = instance._element
      instance.show()
    })
    expect(await page.evaluate(() => window.host.className)).toBe('super-select super-select-dropdown layout super-select-show')
    await page.evaluate(() => window.api.SuperSelect.getInstance('#field').dispose())
    await expect(page.locator('#place')).toHaveJSProperty('innerHTML', before)
    expect(await page.locator('label').evaluate(node => node.outerHTML)).toBe(label)
    await expect(page.locator('.super-select, .super-select-menu')).toHaveCount(0)
    await page.locator('body').click()
    await page.keyboard.press('Tab')
  })
})
