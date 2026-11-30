import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// jQuery is optional (#1, final model of Tick Tock Picker #8): the core ignores it, the
// adapter registers `$.fn.superSelect` and mirrors the events.
const BODY = '<main id="app"><select id="field"><option>Uno</option></select><select id="second"></select></main>'

let errors
test.beforeEach(({ page }) => {
  errors = collectErrors(page)
})
test.afterEach(() => {
  expect(errors).toEqual([])
})

for (const version of ['jquery', 'jquery3']) {
  test.describe(version, () => {
    const script = `<script src="/node_modules/${version}/dist/jquery.js"></script>`

    test('the core ignores jQuery even when it is in the page', async ({ page }) => {
      await open(page, { head: script, body: BODY })
      expect(await page.evaluate(async () => {
        const { SuperSelect } = await import('/js/index.esm.js')
        const { default: EventHandler } = await import('/js/src/dom/event-handler.js')
        const $ = window.jQuery
        const field = document.getElementById('field')
        let jQueryCalls = 0
        let nativeCalls = 0
        $(field).on(SuperSelect.eventName('test'), () => jQueryCalls++)
        field.addEventListener(SuperSelect.eventName('test'), () => nativeCalls++)
        new SuperSelect(field)
        EventHandler.trigger(field, SuperSelect.eventName('test'))
        return { plugin: 'superSelect' in $.fn, jQueryCalls, nativeCalls }
      })).toEqual({ plugin: false, jQueryCalls: 0, nativeCalls: 1 })
    })

    test('the adapter registers the plugin when jQuery is already in the page', async ({ page }) => {
      await open(page, { head: script, body: BODY })
      expect(await page.evaluate(async () => {
        const api = await import('/dist/js/super-select.esm.mjs')
        const { registerJQuery } = await import('/dist/js/super-select.jquery.esm.mjs')
        const $ = window.jQuery
        const plugin = $.fn.superSelect
        registerJQuery($)
        const stable = $.fn.superSelect === plugin
        const fields = $('select')
        // A jQuery object in the options becomes the element it wraps (for a future `container`).
        const chained = fields.superSelect({ labels: { done: 'OK' }, container: $('#app') }) === fields
        const instances = fields.toArray().map(element => api.SuperSelect.getInstance(element))
        const created = instances.every(instance => instance?.mode === 'dropdown' && instance._config.labels.done === 'OK' &&
          instance._config.container === document.getElementById('app'))
        let rejected = 0
        for (const method of ['_renderView', 'constructor', 'toString', 'mode', 'missing']) {
          try {
            fields.superSelect(method)
          } catch (error) {
            if (error instanceof TypeError) rejected++
          }
        }
        const disposed = fields.superSelect('dispose') === fields && fields.toArray().every(element => api.SuperSelect.getInstance(element) === null)
        return { type: typeof plugin, stable, constructor: plugin.Constructor === api.SuperSelect, chained, created, rejected, disposed }
      })).toEqual({ type: 'function', stable: true, constructor: true, chained: true, created: true, rejected: 5, disposed: true })
    })

    test('the plugin drives the tags with add, remove, removeAll and focus, and jQuery receives their events', async ({ page }) => {
      await open(page, { head: script, body: BODY })
      expect(await page.evaluate(async () => {
        await import('/dist/js/super-select.jquery.esm.mjs')
        const $ = window.jQuery
        const field = $('<input type="text" id="tags" value="a">').appendTo('#app')
        const seen = []
        field.on('tagAdded.super-select tagRemoved.super-select', event => seen.push(`${event.type}:${event.item}`))
        field.superSelect({ tags: true }).superSelect('add', 'b').superSelect('remove', 'a')
        const afterRemove = field.val()
        field.superSelect('removeAll').superSelect('focus')
        return { afterRemove, value: field.val(), seen, focused: document.activeElement.classList.contains('super-select-tags-input') }
      })).toEqual({ afterRemove: 'b', value: '', seen: ['tagAdded:a', 'tagAdded:b', 'tagRemoved:a', 'tagRemoved:b'], focused: true })
    })

    test('registerJQuery($) registers on an instance that is not global, and noConflict() restores the previous plugin', async ({ page }) => {
      await open(page, { head: script, body: BODY })
      expect(await page.evaluate(async () => {
        const $ = window.jQuery.noConflict(true)
        const previous = function () { return 'previous' }
        $.fn.superSelect = previous
        const { registerJQuery } = await import('/dist/js/super-select.jquery.esm.mjs')
        const untouched = $.fn.superSelect === previous && !window.jQuery
        registerJQuery($)
        const plugin = $.fn.superSelect
        $('#field').superSelect()
        const created = Boolean(plugin.Constructor.getInstance('#field'))
        const returned = plugin.noConflict() === plugin
        const restored = $.fn.superSelect === previous
        registerJQuery($)
        return { untouched, created, returned, restored, again: $.fn.superSelect !== previous }
      })).toEqual({ untouched: true, created: true, returned: true, restored: true, again: true })
    })

    test('the bridge calls jQuery and native listeners once each and aligns cancelation and propagation', async ({ page }) => {
      await open(page, { head: script, body: BODY })
      expect(await page.evaluate(async () => {
        // Sources, so that the adapter and the test share the same EventHandler.
        const { registerJQuery } = await import('/js/jquery.js')
        const { SuperSelect } = await import('/js/index.esm.js')
        const { default: EventHandler } = await import('/js/src/dom/event-handler.js')
        const $ = window.jQuery
        registerJQuery($)
        const field = document.getElementById('field')
        const app = document.getElementById('app')
        const name = SuperSelect.eventName('hide')
        const calls = { jQuery: 0, native: 0, ancestor: 0 }
        let payload = null
        $(field).on(name, event => {
          calls.jQuery++
          payload ??= event.reason
        })
        field.addEventListener(name, () => calls.native++)
        app.addEventListener(name, () => calls.ancestor++)
        const plain = EventHandler.trigger(field, name, { reason: 'api' })
        const once = { ...calls }

        $(field).one(name, event => event.preventDefault())
        const canceledByjQuery = EventHandler.trigger(field, name).defaultPrevented
        let jQueryPrevented = null
        $(field).one(name, event => {
          setTimeout(() => { jQueryPrevented = event.isDefaultPrevented() })
        })
        field.addEventListener(name, event => event.preventDefault(), { once: true })
        const canceledNatively = EventHandler.trigger(field, name).defaultPrevented
        await new Promise(resolve => setTimeout(resolve))

        $(field).one(name, event => event.stopPropagation())
        const before = calls.ancestor
        EventHandler.trigger(field, name)
        const stopped = calls.ancestor === before
        return { once, payload, plain: plain.defaultPrevented, canceledByjQuery, canceledNatively, jQueryPrevented, stopped }
      })).toEqual({
        once: { jQuery: 1, native: 1, ancestor: 1 },
        payload: 'api',
        plain: false,
        canceledByjQuery: true,
        canceledNatively: true,
        jQueryPrevented: true,
        stopped: true
      })
    })

    test('data-super-select-no-jquery prevents the registration and the bridge', async ({ page }) => {
      await open(page, { head: script, body: BODY, bodyAttributes: 'data-super-select-no-jquery' })
      expect(await page.evaluate(async () => {
        const { registerJQuery } = await import('/js/jquery.js')
        const { SuperSelect } = await import('/js/index.esm.js')
        const { default: EventHandler } = await import('/js/src/dom/event-handler.js')
        const $ = window.jQuery
        registerJQuery($)
        const field = document.getElementById('field')
        let jQueryCalls = 0
        $(field).on(SuperSelect.eventName('test'), () => jQueryCalls++)
        new SuperSelect(field)
        EventHandler.trigger(field, SuperSelect.eventName('test'))
        return { plugin: 'superSelect' in $.fn, instance: SuperSelect.getInstance(field)?.mode, jQueryCalls }
      })).toEqual({ plugin: false, instance: 'dropdown', jQueryCalls: 0 })
    })
  })
}

test('the jQuery UMD bundle registers the plugin at DOMContentLoaded when jQuery arrives after it', async ({ page }) => {
  await page.goto('/tests/browser/fixtures/jquery-late.html')
  expect(await page.evaluate(() => ({
    before: window.pluginBeforejQuery,
    whenjQueryArrives: window.pluginWhenjQueryArrives,
    afterLoad: typeof window.jQuery.fn.superSelect,
    constructor: window.jQuery.fn.superSelect.Constructor === window.superSelectJQuery.SuperSelect,
    // The markup is initialized by the core of the same bundle.
    mode: window.superSelectJQuery.SuperSelect.getInstance('#field')?.mode,
    core: typeof window.superSelect
  }))).toEqual({ before: false, whenjQueryArrives: 'undefined', afterLoad: 'function', constructor: true, mode: 'dropdown', core: 'undefined' })
})
