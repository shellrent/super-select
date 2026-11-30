import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { collectErrors, ESM, open } from './support/page.js'

// Identity, instances, configuration from the markup and the base code taken from
// Tick Tock Picker (#1).
const { version } = JSON.parse(readFileSync(path.resolve('package.json'), 'utf8'))

let errors
test.beforeEach(async ({ page }) => {
  errors = collectErrors(page)
  await open(page, {
    head: ESM,
    body: `<main id="app">
      <select id="field" name="country"
        data-super-select
        data-super-select-config='{"locale":"en-US","labels":{"done":"Da JSON","close":"Da JSON"}}'
        data-super-select-locale="it-IT"><option value="it">Italia</option></select>
      <select id="plain"></select>
      <input id="text" value="uno,due">
      <div id="other"></div>
    </main>`
  })
  await page.waitForFunction(() => window.api)
})
test.afterEach(() => {
  expect(errors).toEqual([])
})

test('one identity for initialization, instances and events; dispose frees the element', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { SuperSelect } = window.api
    const field = document.getElementById('field')
    const instance = SuperSelect.getInstance(field)
    const identity = { name: SuperSelect.NAME, key: SuperSelect.DATA_KEY, event: SuperSelect.eventName('show'), version: SuperSelect.VERSION }
    const same = SuperSelect.getOrCreateInstance('#field', { locale: 'fr-FR' }) === instance && SuperSelect.getInstance('#field') === instance
    const config = { locale: instance._config.locale, labels: instance._config.labels }
    instance.dispose()
    instance.dispose()
    // The <select> goes back in its place, out of the interface (#2).
    const removed = SuperSelect.getInstance(field) === null && instance.mode === null && !field.closest('.super-select') &&
      field.parentElement.id === 'app' && !field.hasAttribute('class')
    const next = SuperSelect.getOrCreateInstance(field)
    const recreated = next !== instance && SuperSelect.getInstance(field) === next
    // The constructor called directly replaces the instance of the same class.
    const replacement = new SuperSelect(field)
    const replaced = SuperSelect.getInstance(field) === replacement && next._element === null
    return { identity, same, config, removed, recreated, replaced, missing: new SuperSelect('#missing').mode }
  })).toEqual({
    identity: { name: 'super-select', key: 'super-select', event: 'show.super-select', version },
    same: true,
    config: { locale: 'it-IT', labels: { done: 'Da JSON', close: 'Da JSON' } },
    removed: true,
    recreated: true,
    replaced: true,
    missing: null
  })
})

test('JavaScript options win over the markup, and the mode follows element and options', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { SuperSelect } = window.api
    const plain = new SuperSelect('#plain', { remote: { url: '/search' }, labels: { done: 'OK' } })
    const text = new SuperSelect(document.getElementById('text'), { tags: true, autocomplete: { local: ['uno'] } })
    return { plain: plain.mode, text: text.mode, labels: plain._config.labels, value: document.getElementById('text').value }
  })).toEqual({ plain: 'remote', text: 'tags', labels: { done: 'OK' }, value: 'uno,due' })
})

test('unsupported elements and options throw before touching the DOM', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { SuperSelect } = window.api
    const app = document.getElementById('app')
    const html = app.innerHTML
    const attempts = [
      () => new SuperSelect('#other'),
      () => new SuperSelect('#text'),
      () => new SuperSelect('#plain', { tags: true }),
      () => new SuperSelect('#plain', { locale: 42 }),
      () => new SuperSelect('#plain', { labels: { unknown: 'x' } })
    ].map(attempt => {
      try {
        attempt()
        return 'created'
      } catch (error) {
        return error.constructor.name
      }
    })
    const instances = ['#other', '#text', '#plain'].map(selector => SuperSelect.getInstance(selector))
    return { attempts, instances, unchanged: app.innerHTML === html }
  })).toEqual({
    attempts: ['TypeError', 'TypeError', 'TypeError', 'TypeError', 'RangeError'],
    instances: [null, null, null],
    unchanged: true
  })
})

test('an element accepts one component only', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { SuperSelect } = window.api
    class Other extends SuperSelect {
      static get NAME() { return 'other-select' }
    }
    const field = document.getElementById('field')
    const html = field.outerHTML
    let error = null
    try {
      new Other(field)
    } catch (caught) {
      error = caught
    }
    return {
      error: error instanceof TypeError && /only one component per element/.test(error.message),
      kept: SuperSelect.getInstance(field) !== null && Other.getInstance(field) === null,
      unchanged: field.outerHTML === html
    }
  })).toEqual({ error: true, kept: true, unchanged: true })
})

test('the base code keeps its behaviour: attributes, host state, focus, sanitizer and focusable controls', async ({ page }) => {
  expect(await page.evaluate(async () => {
    const { default: Manipulator } = await import('/js/src/dom/manipulator.js')
    const { default: HostState } = await import('/js/src/util/host.js')
    const { default: SelectorEngine } = await import('/js/src/dom/selector-engine.js')
    const { captureFocus, restoreFocus } = await import('/js/src/util/focus-state.js')
    const { escapeHtml, sanitizeHtml, DefaultAllowlist } = await import('/js/src/util/sanitizer.js')
    const app = document.getElementById('app')

    const host = document.createElement('div')
    Manipulator.setDataAttribute(host, 'liveSearch', true)
    const attribute = [host.getAttribute('data-super-select-live-search'), Manipulator.getDataAttribute(host, 'liveSearch')]
    Manipulator.removeDataAttribute(host, 'liveSearch')

    const state = new HostState(host)
    state.className('super-select-show', true)
    state.attribute('aria-expanded', 'true')
    const applied = host.outerHTML
    state.restore()
    const restoredHost = host.outerHTML

    host.innerHTML = '<button type="button">A</button><span data-super-select-focus-key="search" tabindex="0">B</span><button type="button" disabled>C</button><input id="keep">'
    const menu = document.createElement('div')
    menu.innerHTML = '<button type="button">D</button>'
    app.append(host, menu)
    const focusable = SelectorEngine.focusableChildren(host).map(element => element.textContent || element.id)
    const states = []
    for (const target of [host.querySelector('span'), host.querySelector('#keep'), menu.querySelector('button')]) {
      target.focus()
      states.push(captureFocus(host, menu))
    }
    document.body.focus()
    const restored = states.map(saved => restoreFocus(host, menu, saved) && document.activeElement.textContent + document.activeElement.id)
    host.remove()
    menu.remove()

    return {
      attribute,
      applied,
      restored: restoredHost,
      focusable,
      states,
      restoredFocus: restored,
      outside: captureFocus(host, menu),
      sanitized: sanitizeHtml('<strong onclick="x()">Uno</strong><script>alert(1)</script><a href="javascript:alert(1)">due</a><img src="x.png" alt="">', DefaultAllowlist),
      custom: sanitizeHtml('<b>x</b>', DefaultAllowlist, html => html.toUpperCase()),
      escaped: escapeHtml('<b title="x">&\'</b>')
    }
  })).toEqual({
    attribute: ['true', true],
    applied: '<div class="super-select-show" aria-expanded="true"></div>',
    restored: '<div></div>',
    focusable: ['A', 'B', 'keep'],
    states: [{ key: 'search' }, { id: 'keep' }, { index: 4 }],
    restoredFocus: ['B', 'keep', 'D'],
    outside: null,
    sanitized: '<strong>Uno</strong><a>due</a><img src="x.png" alt="">',
    custom: '<B>X</B>',
    escaped: '&lt;b title=&quot;x&quot;&gt;&amp;&#x27;&lt;/b&gt;'
  })
})
