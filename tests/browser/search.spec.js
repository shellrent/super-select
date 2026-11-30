import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// Live search and long lists (#3), as bootstrap-select 1.13.14 with the search without
// accents on by default.
const HEAD = '<link rel="stylesheet" href="/dist/css/super-select.css"><script type="module">import * as api from "/js/index.esm.js"; window.api = api</script>'
const CITIES = `
  <form id="form">
    <label for="city">Città</label>
    <select id="city" name="city" data-super-select data-super-select-live-search data-super-select-live-search-placeholder="Cerca">
      <optgroup label="Nord">
        <option value="mi" data-super-select-tokens="lombardia meneghina">Milano</option>
        <option value="ve" data-super-select-subtext="Laguna">Venezia</option>
      </optgroup>
      <optgroup label="Centro">
        <option value="rm">Roma</option>
        <option value="cc" data-super-select-tokens="umbria">Città di Castello</option>
        <option value="fi" disabled>Firenze</option>
      </optgroup>
      <option data-super-select-divider></option>
      <option value="pa" data-super-select-content="<b>Palermo</b> <small>PA</small>">Palermo</option>
    </select>
    <button type="button" id="after">Dopo</button>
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

const host = (page, id = 'city') => page.locator(`.super-select:has(#${id})`)
const toggle = (page, id) => host(page, id).locator('.super-select-toggle')
const search = (page, id) => host(page, id).getByRole('combobox', { name: /Cerca|Search/ })
const visibleOptions = (page, id) => host(page, id).locator('[role="option"]')
const visibleTexts = (page, id) => visibleOptions(page, id).allTextContents()
const typeIn = async (page, text, id) => {
  await search(page, id).fill(text)
}

test.describe('live search', () => {
  test('opening moves the focus to a search combobox that controls the listbox', async ({ page }) => {
    await page$(page, CITIES)
    await toggle(page).click()
    const field = search(page)
    await expect(field).toBeFocused()
    await expect(field).toHaveAttribute('aria-expanded', 'true')
    await expect(field).toHaveAttribute('placeholder', 'Cerca')
    await expect(field).toHaveAttribute('aria-controls', await host(page).getByRole('listbox', { includeHidden: true }).getAttribute('id'))
    await expect(field).toHaveAttribute('aria-activedescendant', await visibleOptions(page).first().getAttribute('id'))
    await expect(toggle(page)).not.toHaveAttribute('aria-activedescendant')
  })

  test('filters the text, the subtext, the tokens and the HTML without tags, without accents and case, not the group labels', async ({ page }) => {
    await page$(page, CITIES)
    await toggle(page).click()
    for (const [query, expected] of [
      ['ROMA', ['Roma']], ['citta', ['Città di Castello']], ['laguna', ['Venezia Laguna']], ['meneghina', ['Milano']],
      ['umb', ['Città di Castello']], ['pa', ['Palermo PA']], ['a', ['Milano', 'Venezia Laguna', 'Roma', 'Città di Castello', 'Palermo PA']],
      ['nord', []], ['fir', ['Firenze']]
    ]) {
      await typeIn(page, query)
      expect(await visibleTexts(page), query).toEqual(expected)
    }
    // Groups and dividers without results are hidden.
    await typeIn(page, 'roma')
    await expect(host(page).locator('.super-select-group-label:visible')).toHaveText(['Centro'])
    await expect(host(page).locator('.super-select-divider')).toHaveCount(0)
    await typeIn(page, 'a')
    await expect(host(page).locator('.super-select-divider')).toHaveCount(2)
  })

  test('liveSearchStyle "startsWith" and liveSearchNormalize false', async ({ page }) => {
    await page$(page, `${CITIES}
      <select id="strict" data-super-select data-super-select-live-search data-super-select-live-search-style="startsWith" data-super-select-live-search-normalize="false">
        <option>Città di Castello</option><option>Cittadella</option><option data-super-select-tokens="castelli romani">Frascati</option>
      </select>`)
    await toggle(page, 'strict').click()
    for (const [query, expected] of [['citta', ['Cittadella']], ['città', ['Città di Castello']], ['castel', ['Frascati']], ['della', []]]) {
      await typeIn(page, query, 'strict')
      expect(await visibleTexts(page, 'strict'), query).toEqual(expected)
    }
  })

  test('without results shows noneResultsText with the query as text', async ({ page }) => {
    await page$(page, `${CITIES}
      <select id="custom" data-super-select data-super-select-live-search data-super-select-none-results-text="Niente per {0}"><option>Uno</option></select>`)
    await toggle(page).click()
    await typeIn(page, '<b>xyz</b>')
    const message = host(page).locator('.super-select-no-results')
    await expect(message).toBeVisible()
    await expect(message).toHaveText('Nessun risultato per "<b>xyz</b>"')
    await expect(message.locator('b')).toHaveCount(0)
    await expect(search(page)).not.toHaveAttribute('aria-activedescendant')
    await page.keyboard.press('Enter')
    await expect(page.locator('#city')).toHaveValue('mi')
    await page.keyboard.press('Escape')
    await toggle(page, 'custom').click()
    await typeIn(page, 'due', 'custom')
    await expect(host(page, 'custom').locator('.super-select-no-results')).toHaveText('Niente per "due"')
  })

  test('the keyboard stays in the field: arrows move the active option, Enter chooses without submitting', async ({ page }) => {
    await page$(page, CITIES)
    await page.evaluate(() => {
      window.submitted = 0
      document.getElementById('form').addEventListener('submit', event => {
        event.preventDefault()
        window.submitted++
      })
    })
    await toggle(page).click()
    await typeIn(page, 'a')
    const active = () => host(page).locator('.super-select-active').textContent()
    expect(await active()).toBe('Milano')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    expect(await active()).toBe('Roma')
    await expect(search(page)).toHaveAttribute('aria-activedescendant', await host(page).locator('.super-select-active').getAttribute('id'))
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    expect(await active()).toBe('Palermo PA')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#city')).toHaveValue('mi')
    await expect(toggle(page)).toBeFocused()
    expect(await page.evaluate(() => window.submitted)).toBe(0)
  })

  test('Escape and Tab close; the search starts empty at the next opening; letters on the button start the search', async ({ page }) => {
    await page$(page, CITIES)
    await toggle(page).click()
    await typeIn(page, 'roma')
    await page.keyboard.press('Escape')
    await expect(toggle(page)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(search(page)).toHaveValue('')
    expect(await visibleOptions(page).count()).toBe(6)
    await page.keyboard.press('Tab')
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#after')).toBeFocused()
    await toggle(page).focus()
    await page.keyboard.press('v')
    await expect(search(page)).toHaveValue('v')
    await expect(search(page)).toBeFocused()
    await page.keyboard.type('en')
    expect(await visibleTexts(page)).toEqual(['Venezia Laguna'])
    await page.mouse.click(5, 5)
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
  })

  test('the number of results is announced once the typing pauses', async ({ page }) => {
    await page$(page, CITIES)
    await toggle(page).click()
    const live = host(page).locator('[role="status"]')
    await expect(live).toHaveAttribute('aria-live', 'polite')
    await search(page).pressSequentially('ro', { delay: 50 })
    await expect(live).toHaveText('')
    await expect(live).toHaveText('1 risultato')
    await typeIn(page, 'a')
    await expect(live).toHaveText('5 risultati')
    await typeIn(page, 'zz')
    await expect(live).toHaveText('Nessun risultato per "zz"')
    await page.keyboard.press('Escape')
    await expect(live).toHaveText('')
  })

  test('clicks choose in the filtered list and the multiple select keeps the field focused', async ({ page }) => {
    await page$(page, `${CITIES}<select id="many" multiple data-super-select data-super-select-live-search><option>Alfa</option><option>Beta</option><option>Gamma</option></select>`)
    await toggle(page, 'many').click()
    await typeIn(page, 'a', 'many')
    await host(page, 'many').getByRole('option', { name: 'Gamma' }).click()
    await expect(search(page, 'many')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    expect(await page.evaluate(() => [...document.getElementById('many').selectedOptions].map(option => option.text))).toEqual(['Alfa', 'Gamma'])
    await expect(toggle(page, 'many')).toHaveAttribute('aria-expanded', 'true')
  })
})

test.describe('long lists', () => {
  const long = count => `<select id="long" data-super-select data-super-select-live-search>${Array.from({ length: count }, (_, index) => `<option value="${index + 1}">Option ${index + 1}</option>`).join('')}</select>`

  test('from virtualScroll options only the rows in view are drawn, with aria-setsize and aria-posinset', async ({ page }) => {
    await page$(page, long(5000))
    await toggle(page, 'long').click()
    const rendered = await visibleOptions(page, 'long').count()
    expect(rendered).toBeGreaterThan(5)
    expect(rendered).toBeLessThan(60)
    await expect(visibleOptions(page, 'long').first()).toHaveAttribute('aria-setsize', '5000')
    await expect(visibleOptions(page, 'long').first()).toHaveAttribute('aria-posinset', '1')
    // The last option, from the keyboard and with the scroll.
    await page.keyboard.press('ArrowUp')
    const last = host(page, 'long').getByRole('option', { name: 'Option 5000', exact: true })
    await expect(last).toBeInViewport()
    await expect(last).toHaveClass(/super-select-active/)
    await expect(last).toHaveAttribute('aria-posinset', '5000')
    await expect(search(page, 'long')).toHaveAttribute('aria-activedescendant', await last.getAttribute('id'))
    await host(page, 'long').locator('[role="listbox"]').evaluate(listbox => { listbox.scrollTop = listbox.scrollHeight / 2 })
    await expect(host(page, 'long').getByRole('option', { name: /^Option 25\d\d$/ }).first()).toBeVisible()
    await host(page, 'long').locator('[role="listbox"]').evaluate(listbox => { listbox.scrollTop = 0 })
    await host(page, 'long').getByRole('option', { name: 'Option 3', exact: true }).click()
    await expect(page.locator('#long')).toHaveValue('3')
    await toggle(page, 'long').click()
    await page.keyboard.press('PageDown')
    await page.keyboard.press('PageDown')
    await expect(host(page, 'long').locator('.super-select-active')).toHaveText('Option 23')
  })

  test('opening and filtering 5,000 options does not block', async ({ page, browserName }) => {
    await page$(page, long(5000))
    const timing = await page.evaluate(async () => {
      const select = document.getElementById('long')
      const instance = window.api.SuperSelect.getInstance(select)
      const field = select.parentElement.querySelector('.super-select-search-input')
      let start = performance.now()
      instance.show()
      const open = performance.now() - start
      const filters = []
      for (const text of ['4', '49', '499', '4999', '']) {
        start = performance.now()
        field.value = text
        field.dispatchEvent(new Event('input', { bubbles: true }))
        filters.push(performance.now() - start)
      }
      return { open, filter: Math.max(...filters), count: select.parentElement.querySelectorAll('[role="option"]').length }
    })
    expect(timing.count).toBeLessThan(60)
    // Thresholds kept stable for CI: the measure is stricter on Chromium, as in the issue.
    const limit = browserName === 'chromium' ? 100 : 250
    expect(timing.filter, `filter ${timing.filter} ms`).toBeLessThan(limit)
    expect(timing.open, `open ${timing.open} ms`).toBeLessThan(limit * 2)
  })

  test('below virtualScroll, or with false, every option is drawn; with true always virtual', async ({ page }) => {
    await page$(page, `${long(20)}
      <select id="all" data-super-select data-super-select-virtual-scroll="false">${Array.from({ length: 700 }, (_, index) => `<option>All ${index}</option>`).join('')}</select>
      <select id="few" data-super-select data-super-select-virtual-scroll="true"><option>A</option><option>B</option></select>`)
    expect(await page.evaluate(() => ['long', 'all', 'few'].map(id => {
      const box = document.getElementById(id).parentElement
      return [box.querySelectorAll('[role="option"]').length, box.querySelectorAll('.super-select-spacer').length]
    }))).toEqual([[20, 0], [700, 0], [2, 2]])
  })
})
