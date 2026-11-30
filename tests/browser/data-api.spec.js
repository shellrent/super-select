import { expect, test } from '@playwright/test'
import { ESM, open } from './support/page.js'

// Data API (#1, model of Tick Tock Picker #24): init(root), initialization at
// DOMContentLoaded, opt-out and the document listeners shared by every instance.
const MARKUP = `
  <select id="dropdown" data-super-select><option>Uno</option></select>
  <select id="multiple" multiple data-super-select data-super-select-tags="true"></select>
  <select id="remote" data-super-select data-super-select-remote='{"url":"/search"}'></select>
  <input id="tags" data-super-select data-super-select-tags>
  <input id="autocomplete" type="search" data-super-select data-super-select-config='{"autocomplete":{"minLength":2,"local":["a"]}}'>`
const IDS = ['dropdown', 'multiple', 'remote', 'tags', 'autocomplete']

const modes = page => page.evaluate(ids => ids.map(id => window.api.SuperSelect.getInstance(`#${id}`)?.mode ?? null), IDS)

test('init(root) initializes markup added later, root included, without duplicates', async ({ page }) => {
  await open(page, { head: ESM, body: '<main id="app"></main>' })
  await page.waitForFunction(() => window.api)
  const result = await page.evaluate(markup => {
    const { SuperSelect, init } = window.api
    const app = document.getElementById('app')
    app.innerHTML = `<form id="form">${markup}</form>`
    // There is no DOM observer: the content added after the load waits for init().
    const before = SuperSelect.getInstance('#dropdown')
    init(document.getElementById('form'))
    const first = [...app.querySelectorAll('[data-super-select]')].map(element => SuperSelect.getInstance(element))
    const html = app.innerHTML
    init(document.getElementById('form'))
    init()
    const second = [...app.querySelectorAll('[data-super-select]')].map(element => SuperSelect.getInstance(element))
    const unchanged = app.innerHTML === html
    const single = document.createElement('select')
    single.setAttribute('data-super-select', '')
    app.append(single)
    init(single)
    const fragment = document.createDocumentFragment()
    const inFragment = document.createElement('select')
    inFragment.setAttribute('data-super-select', '')
    fragment.append(inFragment)
    init(fragment)
    let rejected = false
    try {
      init('#form')
    } catch (error) {
      rejected = error instanceof TypeError
    }
    return {
      before,
      created: first.every(Boolean),
      same: first.every((instance, index) => instance === second[index]),
      unchanged,
      root: Boolean(SuperSelect.getInstance(single)),
      fragment: Boolean(SuperSelect.getInstance(inFragment)),
      rejected
    }
  }, MARKUP)
  expect(result).toEqual({ before: null, created: true, same: true, unchanged: true, root: true, fragment: true, rejected: true })
  expect(await modes(page)).toEqual(['dropdown', 'tags', 'remote', 'tags', 'autocomplete'])
})

test('an invalid element does not stop init() from initializing the others', async ({ page }) => {
  await open(page, { head: ESM, body: '<main id="app"></main>' })
  await page.waitForFunction(() => window.api)
  expect(await page.evaluate(() => {
    const app = document.getElementById('app')
    app.innerHTML = `<div id="bad" data-super-select></div>
      <select id="worse" data-super-select data-super-select-tags="true"></select>
      <select id="json" data-super-select data-super-select-config="{locale: 'it-IT'}"></select>
      <select id="good" data-super-select></select>`
    const badHtml = document.getElementById('bad').outerHTML
    let error = null
    try {
      window.api.init(app)
    } catch (caught) {
      error = caught
    }
    return {
      aggregate: error instanceof AggregateError && error.errors.length === 3 && error.errors.every(item => item instanceof TypeError),
      json: error.errors.some(item => /data-super-select-config attribute does not contain valid JSON/.test(item.message)),
      good: Boolean(window.api.SuperSelect.getInstance('#good')),
      bad: window.api.SuperSelect.getInstance('#bad'),
      untouched: document.getElementById('bad').outerHTML === badHtml
    }
  })).toEqual({ aggregate: true, json: true, good: true, bad: null, untouched: true })
})

for (const build of ['esm', 'umd']) {
  test(`the ${build} build initializes the markup at DOMContentLoaded, before a slow image`, async ({ page }) => {
    let release
    const image = new Promise(resolve => {
      release = resolve
    })
    await page.route('**/slow-image.png', async route => {
      await image
      await route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' })
    })
    const script = build === 'esm' ? ESM :
      '<script src="/dist/js/super-select.bundle.js"></script><script>window.api = window.superSelect</script>'
    await open(page, {
      head: `<script>window.loaded = false; addEventListener('load', () => { window.loaded = true })</script>${build === 'umd' ? script : ''}`,
      body: `${MARKUP}<img src="/slow-image.png" alt="">${build === 'esm' ? script : ''}`
    }, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.api)
    await expect.poll(() => modes(page)).toEqual(['dropdown', 'tags', 'remote', 'tags', 'autocomplete'])
    expect(await page.evaluate(() => window.loaded)).toBe(false)
    release()
    await page.waitForFunction(() => window.loaded)
  })
}

for (const element of ['html', 'body']) {
  test(`data-super-select-no-auto-init on <${element}> leaves the markup to init()`, async ({ page }) => {
    await open(page, {
      head: ESM,
      html: element === 'html' ? 'data-super-select-no-auto-init' : '',
      bodyAttributes: element === 'body' ? 'data-super-select-no-auto-init' : '',
      body: MARKUP
    })
    await page.waitForFunction(() => window.api)
    expect(await modes(page)).toEqual([null, null, null, null, null])
    await page.evaluate(() => window.api.init())
    expect(await modes(page)).toEqual(['dropdown', 'tags', 'remote', 'tags', 'autocomplete'])
  })
}

test('the library adds no listener to document or window at import, and one per type with the first instance', async ({ page }) => {
  // Counts the listeners added to document and window, before any library code runs.
  await page.addInitScript(() => {
    window.globalListeners = []
    const add = EventTarget.prototype.addEventListener
    EventTarget.prototype.addEventListener = function (type, ...rest) {
      if (this === document || this === window) window.globalListeners.push(type)
      return add.call(this, type, ...rest)
    }
  })
  await open(page, { head: '', bodyAttributes: 'data-super-select-no-auto-init', body: '<main id="app"><select id="one"></select><select id="two"></select></main>' })
  const baseline = await page.evaluate(() => window.globalListeners.length)
  await page.evaluate(async () => {
    window.api = await import('/js/index.esm.js')
  })
  const count = () => page.evaluate(start => window.globalListeners.slice(start), baseline)
  expect(await count()).toEqual([])
  await page.evaluate(() => new window.api.SuperSelect('#one'))
  expect(await count()).toEqual(['click', 'keyup'])
  await page.evaluate(() => {
    window.api.SuperSelect.getInstance('#one').dispose()
    new window.api.SuperSelect('#one')
    new window.api.SuperSelect('#two')
    window.api.init()
  })
  expect(await count()).toEqual(['click', 'keyup'])
})
