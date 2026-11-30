import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// jQuery is optional (#1, final model of Tick Tock Picker #8): the core ignores it, the
// adapter registers `$.fn.superSelect` and mirrors the events. With #10 the plugin covers
// every mode: methods, values returned, events and their cancelation, with jQuery 4 and 3.
const VERSIONS = ['jquery', 'jquery3']
const BODY = '<main id="app"><select id="field"><option>Uno</option></select><select id="second"></select></main>'

let errors
test.beforeEach(({ page }) => {
  errors = collectErrors(page)
})
test.afterEach(() => {
  expect(errors).toEqual([])
})

for (const version of VERSIONS) {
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

// The four modes on one page, created through the plugin of the dist bundle.
const MODES = `<main id="app"><form id="form" onsubmit="return false">
  <label for="single">Singola</label>
  <select id="single" name="single"><option value="a">Alfa</option><option value="b">Beta</option><option value="c">Gamma</option></select>
  <label for="multi">Multipla</label>
  <select id="multi" name="multi" multiple>
    <optgroup label="Gruppo" data-super-select-max-options="2"><option value="1">Uno</option><option value="2">Due</option><option value="5">Cinque</option></optgroup>
    <option value="3">Tre</option><option value="4">Quattro</option>
  </select>
  <label for="remote">Remota</label><select id="remote" name="remote"></select>
  <label for="slow">Lenta</label><select id="slow" name="slow"></select>
  <label for="broken">Guasta</label><select id="broken" name="broken"></select>
  <label for="tags">Tag</label><input id="tags" name="tags" value="a,b">
  <label for="city">Città</label><input id="city" name="city">
</form></main>`
const CITIES = ['Milano', 'Roma', 'Rovigo']
// Every event of every mode (component contract).
const EVENTS = [
  'autocomplete', 'changed', 'clear', 'cleared', 'hidden', 'hide', 'highlight', 'loaded', 'maxReached', 'maxReachedGrp',
  'refreshed', 'rendered', 'request', 'requestAbort', 'requestError', 'response', 'select', 'selected', 'show', 'shown',
  'tagAdd', 'tagAdded', 'tagRemove', 'tagRemoved', 'unselect', 'unselected'
]

const openModes = async (page, version) => {
  await open(page, {
    head: `<link rel="stylesheet" href="/dist/css/super-select.css"><script src="/node_modules/${version}/dist/jquery.js"></script>
      <script type="module">import * as api from "/dist/js/super-select.esm.mjs"; await import("/dist/js/super-select.jquery.esm.mjs"); window.api = api</script>`,
    body: MODES
  })
  await page.waitForFunction(() => window.api && window.jQuery.fn.superSelect)
}
const host = (page, id) => page.locator(`.super-select:has(#${id})`)
const optionOf = (page, id, text) => host(page, id).locator('[role="option"]').filter({ hasText: new RegExp(`^${text}`) })
// Remote search: '/examples/api/cities' answers after 150 ms, 'slow' after 1.5 s, 'error' with 500.
const createRemote = page => page.evaluate(() => {
  const $ = window.jQuery
  $('#remote').superSelect({ remote: { url: '/examples/api/cities' } })
  $('#slow').superSelect({ remote: { url: '/examples/api/slow' } })
  $('#broken').superSelect({ remote: { url: '/examples/api/error' } })
})

for (const version of VERSIONS) {
  test.describe(`${version}, every mode`, () => {
    test('reaches every method, returns the value of the first element and chains the others', async ({ page }) => {
      await openModes(page, version)
      expect(await page.evaluate(() => {
        const $ = window.jQuery
        const { SuperSelect } = window.api
        const both = $('#single, #multi')
        const single = $('#single')
        const multi = $('#multi')
        const shown = () => $('.super-select:has(#single)').hasClass('super-select-show')
        const toggle = () => $('.super-select:has(#single) .super-select-toggle')
        const result = { chained: both.superSelect() === both, first: both.superSelect('val') }
        result.empty = [$('#none').superSelect('val'), $('#none').superSelect('data'), $('#none').superSelect('show').length]
        result.val = [single.superSelect('val', 'b') === single, single.superSelect('val'), single.val()]
        result.data = single.superSelect('data').map(item => [item.id, item.text, item.element === single.find('option')[1]])
        result.multiple = [
          multi.superSelect('selectAll').superSelect('val'),
          multi.superSelect('deselectAll').superSelect('val'),
          multi.superSelect('val', ['3', '4']).superSelect('val')
        ]
        result.menu = [single.superSelect('show') && shown(), single.superSelect('hide') && shown(), single.superSelect('toggle') && shown(), single.superSelect('toggle', 'api') && shown()]
        single.append('<option value="d">Delta</option>')
        result.refresh = single.superSelect('refresh').superSelect('val', 'd').superSelect('val')
        single.find('option')[0].selected = true
        result.render = single.superSelect('render') === single && toggle().text().includes('Alfa')
        // Options given to an element that has an instance are not applied: `update` applies them.
        const instance = SuperSelect.getInstance(single[0])
        single.superSelect({ liveSearch: true })
        result.options = [SuperSelect.getInstance(single[0]) === instance, instance._config.liveSearch]
        result.update = [single.superSelect('update', { liveSearch: true }) === single, instance._config.liveSearch]
        result.style = [single.superSelect('setStyle', 'extra', 'add') === single, toggle().hasClass('extra')]
        result.disabled = [single.superSelect('disable').prop('disabled'), single.superSelect('enable').prop('disabled')]
        result.mobile = [single.superSelect('mobile') === single, instance._config.mobile]
        result.focus = single.superSelect('focus') === single && document.activeElement === toggle()[0]
        result.otherModes = [multi.superSelect('items'), multi.superSelect('input'), multi.superSelect('add', 'x').superSelect('val')]
        result.disposed = [single.superSelect('dispose') === single, SuperSelect.getInstance(single[0]), single.closest('.super-select').length]
        return result
      })).toEqual({
        chained: true,
        first: 'a',
        empty: [undefined, undefined, 0],
        val: [true, 'b', 'b'],
        data: [['b', 'Beta', true]],
        multiple: [['1', '2', '3', '4'], [], ['3', '4']],
        menu: [true, false, true, false],
        refresh: 'd',
        render: true,
        options: [true, false],
        update: [true, true],
        style: [true, true],
        disabled: [true, false],
        mobile: [true, true],
        focus: true,
        otherModes: [undefined, null, ['3', '4']],
        disposed: [true, null, 0]
      })

      // Remote search: the object of the result chosen.
      await createRemote(page)
      await page.evaluate(() => window.jQuery('#remote').superSelect('show'))
      await host(page, 'remote').getByRole('combobox', { name: 'Cerca' }).fill('rom')
      await expect(host(page, 'remote').locator('[role="option"]')).toHaveCount(1)
      await optionOf(page, 'remote', 'Roma').click()
      expect(await page.evaluate(() => {
        const remote = window.jQuery('#remote')
        return [remote.superSelect('val'), remote.superSelect('data').map(item => [item.id, item.text, item.region])]
      })).toEqual(['31', [['31', 'Roma', 'Lazio']]])

      // Tags.
      expect(await page.evaluate(() => {
        const $ = window.jQuery
        const tags = $('#tags').superSelect({ tags: true })
        const result = { items: tags.superSelect('items') }
        result.chained = tags.superSelect('add', 'c').superSelect('remove', 'a') === tags
        result.after = [tags.superSelect('items'), tags.superSelect('data'), tags.superSelect('val'), tags.val()]
        result.input = tags.superSelect('input') === $('.super-select:has(#tags) .super-select-tags-input')[0]
        result.val = tags.superSelect('val', 'x,y').superSelect('items')
        tags.superSelect('removeAll').superSelect('focus')
        result.removed = [tags.val(), document.activeElement === tags.superSelect('input')]
        return result
      })).toEqual({
        items: ['a', 'b'],
        chained: true,
        after: [['b', 'c'], ['b', 'c'], 'b,c', 'b,c'],
        input: true,
        val: ['x', 'y'],
        removed: ['', true]
      })

      // Autocomplete.
      expect(await page.evaluate(cities => {
        const city = window.jQuery('#city').superSelect({ autocomplete: { local: cities, hint: false } })
        return [city.superSelect('val', 'Milano') === city, city.superSelect('val'), city.superSelect('data')]
      }, CITIES)).toEqual([true, 'Milano', []])
      await page.locator('#city').fill('ro')
      await expect(host(page, 'city').locator('[role="option"]')).toHaveCount(2)
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      expect(await page.evaluate(() => {
        const city = window.jQuery('#city')
        const result = [city.superSelect('val'), city.superSelect('data')]
        city.superSelect('show')
        result.push(city.attr('aria-expanded'), city.superSelect('hide').attr('aria-expanded'))
        return result
      })).toEqual(['Roma', ['Roma'], 'true', 'false'])
    })

    test('gives every event of every mode once to jQuery and once to native listeners, with its payload', async ({ page }) => {
      await openModes(page, version)
      await page.evaluate(names => {
        const $ = window.jQuery
        window.seen = { jQuery: [], native: [] }
        const entry = (name, event) => [name, event.target.id, event.reason ?? null, event.data?.id ?? null, event.item ?? event.suggestion ?? null, event.params?.term ?? null, event.isSelected ?? null]
        for (const name of names) {
          // jQuery puts the data of .on() in event.data: the payload is also the second argument.
          $(document).on(`${name}.super-select`, (event, payload) => window.seen.jQuery.push(entry(name, { ...payload, target: event.target })))
          document.addEventListener(`${name}.super-select`, event => window.seen.native.push(entry(name, event)))
        }
      }, EVENTS)
      // Dropdown: creation, methods, choice, limits, removal and clearing.
      await page.evaluate(() => {
        const $ = window.jQuery
        $('#single').superSelect({ allowClear: true }).superSelect('render').superSelect('refresh').superSelect('val', 'b')
        $('#multi').superSelect({ maxOptions: 3 })
      })
      await host(page, 'single').locator('.super-select-toggle').click()
      await optionOf(page, 'single', 'Gamma').click()
      await host(page, 'single').locator('.super-select-clear').click()
      await host(page, 'multi').locator('.super-select-toggle').click()
      // The group stops at 2 (maxReachedGrp), the select at 3 (maxReached), then a choice goes away.
      for (const text of ['Uno', 'Due', 'Cinque', 'Tre', 'Quattro', 'Uno']) await optionOf(page, 'multi', text).click()
      await page.keyboard.press('Escape')
      // Remote search: request and response, a request aborted by the closing, an error.
      await createRemote(page)
      await host(page, 'remote').locator('.super-select-toggle').click()
      await expect(host(page, 'remote').locator('[role="option"]')).not.toHaveCount(0)
      await page.keyboard.press('Escape')
      await page.evaluate(() => window.jQuery('#slow').superSelect('show').superSelect('hide'))
      await page.evaluate(() => window.jQuery('#broken').superSelect('show'))
      // The message says "Ricerca in corso…" while the request is pending: wait for the error.
      await expect(host(page, 'broken').locator('.super-select-message')).toHaveText('Impossibile caricare i risultati.')
      await page.keyboard.press('Escape')
      // Tags and autocomplete (with the hint).
      await page.evaluate(cities => {
        const $ = window.jQuery
        $('#tags').superSelect({ tags: true }).superSelect('add', 'c').superSelect('remove', 'a')
        $('#city').superSelect({ autocomplete: { local: cities } })
      }, CITIES)
      await page.locator('#city').click()
      await page.keyboard.type('mi')
      await page.keyboard.press('Tab')
      await page.locator('#city').fill('ro')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(page.locator('#city')).toHaveValue('Roma')
      const seen = await page.evaluate(() => window.seen)
      expect(seen.jQuery).toEqual(seen.native)
      expect([...new Set(seen.native.map(([name]) => name))].sort()).toEqual(EVENTS)
      // A few payloads, as the listeners received them.
      expect(seen.native).toEqual(expect.arrayContaining([
        ['select', 'single', 'select', 'c', null, null, null],
        ['changed', 'single', null, null, null, null, null],
        ['tagAdded', 'tags', 'api', null, 'c', null, null],
        ['select', 'city', 'keyboard', null, 'Roma', null, null],
        ['request', 'remote', null, null, null, '', null]
      ]))
    })

    test('lets a jQuery handler cancel every cancelable event', async ({ page }) => {
      const requests = []
      page.on('request', request => {
        if (request.url().includes('/examples/api/')) requests.push(request.url())
      })
      await openModes(page, version)
      expect(await page.evaluate(() => {
        const $ = window.jQuery
        const cancel = name => $(document).one(`${name}.super-select`, event => event.preventDefault())
        const single = $('#single').superSelect()
        const open = () => $('.super-select:has(#single)').hasClass('super-select-show')
        cancel('show')
        single.superSelect('show')
        const shown = open()
        single.superSelect('show')
        cancel('hide')
        single.superSelect('hide')
        const hidden = !open()
        single.superSelect('hide')
        const tags = $('#tags').superSelect({ tags: true })
        cancel('tagAdd')
        tags.superSelect('add', 'c')
        cancel('tagRemove')
        tags.superSelect('remove', 'a')
        const remote = $('#remote').superSelect({ remote: { url: '/examples/api/cities' } })
        cancel('request')
        remote.superSelect('show').superSelect('hide')
        return { shown, hidden, tags: tags.superSelect('items') }
      })).toEqual({ shown: false, hidden: false, tags: ['a', 'b'] })
      expect(requests).toEqual([])

      // The choices of the menu: select, unselect and clear.
      await page.evaluate(() => {
        const $ = window.jQuery
        $('#single').superSelect('dispose').superSelect({ allowClear: true })
        $('#multi').superSelect()
        $(document).on('select.super-select unselect.super-select clear.super-select', event => event.preventDefault())
      })
      await host(page, 'single').locator('.super-select-toggle').click()
      await optionOf(page, 'single', 'Beta').click()
      await host(page, 'single').locator('.super-select-clear').click()
      await page.keyboard.press('Escape')
      await page.evaluate(() => window.jQuery('#multi').superSelect('val', ['3']))
      await host(page, 'multi').locator('.super-select-toggle').click()
      await optionOf(page, 'multi', 'Tre').click()
      await page.keyboard.press('Escape')
      expect(await page.evaluate(() => [window.jQuery('#single').val(), window.jQuery('#multi').val()])).toEqual(['a', ['3']])

      // Autocomplete: highlight, autocomplete (the hint) and select.
      await page.evaluate(cities => {
        const $ = window.jQuery
        $(document).off('select.super-select unselect.super-select clear.super-select')
        $('#city').superSelect({ autocomplete: { local: cities } })
        $(document).on('highlight.super-select autocomplete.super-select', event => event.preventDefault())
      }, CITIES)
      await page.locator('#city').click()
      await page.keyboard.type('mi')
      await page.keyboard.press('ArrowRight')
      await expect(page.locator('#city')).toHaveValue('mi')
      await page.keyboard.press('ArrowDown')
      await expect(page.locator('#city')).toHaveValue('mi')
      await page.evaluate(() => {
        const $ = window.jQuery
        $(document).off('highlight.super-select autocomplete.super-select')
        $(document).one('select.super-select', event => event.preventDefault())
      })
      await page.keyboard.press('ArrowDown')
      await expect(page.locator('#city')).toHaveValue('Milano')
      await page.keyboard.press('Enter')
      expect(await page.evaluate(() => window.jQuery('#city').superSelect('data'))).toEqual([])
    })

    test('select.super-select reaches only the library event, and does not select the text of the field', async ({ page }) => {
      await openModes(page, version)
      await page.evaluate(cities => {
        const $ = window.jQuery
        window.calls = { library: 0, native: 0, plain: 0, defaults: 0 }
        // A hook of the page for its own select events keeps working.
        ;($.event.special.select ??= {})._default = () => {
          window.calls.defaults++
          return false
        }
        $('#city').superSelect({ autocomplete: { local: cities, hint: false } })
          .on('select.super-select', () => window.calls.library++)
          .on('select', () => window.calls.plain++)
        document.getElementById('city').addEventListener('select', () => window.calls.native++)
      }, CITIES)
      await page.locator('#city').click()
      await page.keyboard.type('ro')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(page.locator('#city')).toHaveValue('Roma')
      expect(await page.locator('#city').evaluate(input => [input.selectionStart, input.selectionEnd])).toEqual([4, 4])
      // The text selected by the user is a native select: not for the handler of the library.
      await page.locator('#city').evaluate(input => input.select())
      await expect.poll(() => page.evaluate(() => window.calls.native)).toBe(1)
      await page.evaluate(() => window.jQuery(document.body).trigger('select'))
      expect(await page.evaluate(() => window.calls)).toEqual({ library: 1, native: 1, plain: 1, defaults: 1 })
    })

    test('dispose removes the handlers of the component and keeps those of the page', async ({ page }) => {
      await openModes(page, version)
      expect(await page.evaluate(async () => {
        const $ = window.jQuery
        const single = $('#single')
        const seen = []
        single.on('changed.super-select show.super-select', event => seen.push(`jQuery:${event.type}`))
        single[0].addEventListener('changed.super-select', () => seen.push('native:changed'))
        single.superSelect().superSelect('val', 'b')
        const before = [...seen]
        single.superSelect('dispose')
        await new Promise(resolve => setTimeout(resolve, 50))
        seen.length = 0
        single.val('c').trigger('change')
        const after = [...seen]
        const types = Object.keys($._data(single[0], 'events') ?? {}).sort()
        single.superSelect().superSelect('show')
        return { before, after, types, again: seen }
      })).toEqual({
        before: ['jQuery:changed', 'native:changed'],
        after: [],
        types: ['changed', 'show'],
        again: ['jQuery:show']
      })
    })

    test('the jQuery UMD bundle registers the plugin at DOMContentLoaded when jQuery arrives after it', async ({ page }) => {
      await open(page, {
        // The adapter runs while the document is still loading, before jQuery exists.
        head: '<script src="/dist/js/super-select.jquery.bundle.min.js"></script>',
        body: `<main id="app"><select id="field" data-super-select></select></main>
          <script>window.pluginBeforejQuery = Boolean(window.jQuery)</script>
          <script src="/node_modules/${version}/dist/jquery.js"></script>
          <script>window.pluginWhenjQueryArrives = typeof window.jQuery.fn.superSelect</script>`
      })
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
  })
}

// The other suites run without jQuery: only this file loads it.
test('the pages of the other suites have no jQuery', async ({ page }) => {
  for (const url of ['/examples/', '/tests/browser/fixtures/page.html']) {
    await page.goto(url)
    expect(await page.evaluate(() => typeof window.jQuery)).toBe('undefined')
  }
})
