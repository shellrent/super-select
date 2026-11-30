// @vitest-environment jsdom
// The remote search (#7) and the options of select2 also valid for the dropdown, with a
// server simulated by a stub of fetch: layout, real input and the network are in the
// Playwright tests (tests/browser/remote.spec.js).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'

const CITIES = [
  { id: 'mi', text: 'Milano', region: 'Lombardia' },
  { id: 'ro', text: 'Roma', region: 'Lazio' },
  { id: 'to', text: 'Torino', region: 'Piemonte', html: '<b>Torino</b> <img src=x onerror="window.hacked = 1">' },
  { id: 'na', text: 'Napoli', disabled: true }
]

let requests
let respond
const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body })
beforeEach(() => {
  requests = []
  // The default server filters the cities by `term`, as the routes of the Manager.
  respond = url => reply(CITIES.filter(city => city.text.toLowerCase().includes(url.searchParams.get('term') ?? '')))
  vi.stubGlobal('fetch', vi.fn((url, init) => {
    const request = { url: new URL(url, 'http://localhost'), init }
    requests.push(request)
    return new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      Promise.resolve(respond(request.url, init)).then(resolve, reject)
    })
  }))
})
afterEach(() => {
  for (const node of document.querySelectorAll('select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  delete window.hacked
})

const flush = async () => {
  for (let index = 0; index < 40; index++) await Promise.resolve()
}
const setup = (html = '', { multiple = false, title = null } = {}) => {
  document.body.innerHTML = `<form id="form"><label for="city">Città</label><select id="city" name="city"${multiple ? ' multiple' : ''}${title ? ` title="${title}"` : ''}>${html}</select></form>`
  return document.getElementById('city')
}
const create = (select, options = {}) => new SuperSelect(select, { locale: 'it', remote: { url: '/cities' }, ...options })
const click = (node, init = {}) => node.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }))
const key = (target, name, init = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }))
const type = async (instance, text) => {
  instance._search.value = text
  instance._search.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}
const texts = instance => [...instance._listbox.querySelectorAll('[role="option"]')].map(node => node.textContent.trim())
const option = (instance, text) => [...instance._listbox.querySelectorAll('[role="option"]')].find(node => node.textContent.includes(text))
const message = instance => (instance._message.hidden ? null : [instance._message.dataset.superSelectState, instance._message.textContent])
const record = (select, names) => {
  const events = []
  for (const name of names) select.addEventListener(name, () => events.push(name.replace('.super-select', '')), true)
  return events
}

describe('remote search', () => {
  it('builds the interface of a dropdown with a search field and asks the server at every opening', async () => {
    const select = setup()
    const instance = create(select)
    expect([instance.mode, instance._element.classList.contains('super-select-remote'), Boolean(instance._search), texts(instance)]).toEqual(['remote', true, true, []])
    expect(instance._menu.classList.contains('super-select-menu-field-width')).toBe(true)
    instance.show()
    // The request of the opening starts at once, with an empty text.
    expect(requests.map(request => request.url.search)).toEqual(['?term=&_type=query&q='])
    expect(requests[0].init.headers['X-Requested-With']).toBe('XMLHttpRequest')
    expect(message(instance)).toEqual(['searching', 'Ricerca in corso…'])
    expect([instance._search.getAttribute('aria-busy'), instance._listbox.getAttribute('aria-busy')]).toEqual(['true', 'true'])
    await flush()
    expect(texts(instance)).toEqual(['Milano', 'Roma', 'Torino', 'Napoli'])
    expect([message(instance), instance._search.hasAttribute('aria-busy')]).toEqual([null, false])
    // The HTML of a result is sanitized; a result without id or disabled cannot be chosen.
    expect(option(instance, 'Torino').innerHTML).toContain('<b>Torino</b>')
    expect(option(instance, 'Torino').innerHTML).not.toContain('onerror')
    expect(option(instance, 'Napoli').getAttribute('aria-disabled')).toBe('true')
    expect(instance._search.getAttribute('aria-activedescendant')).toBe(option(instance, 'Milano').id)
    // Closing drops the results; the next opening asks again.
    instance.hide()
    expect([texts(instance), instance._search.value]).toEqual([[], ''])
    instance.show()
    expect(requests.length).toBe(2)
  })

  it('searches the typed text after `delay`, within minimumInputLength and maximumInputLength', async () => {
    vi.useFakeTimers()
    try {
      const select = setup()
      const instance = create(select, { remote: { url: '/cities', delay: 300 }, minimumInputLength: 2, maximumInputLength: 5 })
      instance.show()
      expect([requests.length, message(instance)]).toEqual([0, ['inputTooShort', 'Inserisci almeno 2 caratteri']])
      await type(instance, 'r')
      expect(message(instance)).toEqual(['inputTooShort', 'Inserisci almeno 1 carattere'])
      await type(instance, 'ro')
      expect([requests.length, message(instance)]).toEqual([0, ['searching', 'Ricerca in corso…']])
      await vi.advanceTimersByTimeAsync(300)
      expect(requests.map(request => request.url.searchParams.get('term'))).toEqual(['ro'])
      expect(texts(instance)).toEqual(['Roma'])
      await type(instance, 'romano')
      expect([message(instance), texts(instance)]).toEqual([['inputTooLong', 'Cancella 1 carattere'], []])
      await type(instance, 'romanzo')
      expect(message(instance)[1]).toBe('Cancella 2 caratteri')
      await type(instance, 'zz')
      await vi.advanceTimersByTimeAsync(300)
      expect(message(instance)).toEqual(['noneResults', 'Nessun risultato per "zz"'])
      // The live region announces the state after a pause.
      await vi.advanceTimersByTimeAsync(500)
      expect(instance._live.textContent).toBe('Nessun risultato per "zz"')
    } finally {
      vi.useRealTimers()
    }
  })

  it('chooses a result: the option enters the <select> with its object, with the events of the choice', async () => {
    const select = setup('', { title: 'Scegli una città' })
    const instance = create(select)
    const events = record(select, ['select.super-select', 'input', 'change', 'changed.super-select', 'selected.super-select', 'hide.super-select'])
    let selected
    select.addEventListener('selected.super-select', event => {
      selected = event
    })
    expect([instance._toggle.textContent, select.value]).toEqual(['Scegli una città', ''])
    instance.show()
    await flush()
    click(option(instance, 'Roma'))
    expect(events).toEqual(['select', 'input', 'change', 'changed', 'selected', 'hide'])
    expect([select.value, select.options.length, instance._toggle.textContent, instance._isShown()]).toEqual(['ro', 2, 'Roma', false])
    expect([selected.data.id, selected.data.text, selected.data.region, selected.data.element, selected.reason]).toEqual(['ro', 'Roma', 'Lazio', select.options[1], 'select'])
    expect(instance.data()).toEqual([{ id: 'ro', text: 'Roma', region: 'Lazio', selected: true, disabled: false, element: select.options[1] }])
    expect(new FormData(document.getElementById('form')).get('city')).toBe('ro')
    // At the next opening the chosen result is the same <option>, active and selected.
    instance.show()
    await flush()
    expect([option(instance, 'Roma').getAttribute('aria-selected'), instance._search.getAttribute('aria-activedescendant')]).toEqual(['true', option(instance, 'Roma').id])
    click(option(instance, 'Torino'))
    expect([select.value, select.options.length, instance._toggle.innerHTML]).toEqual(['to', 3, expect.stringContaining('<b>Torino</b>')])
  })

  it('cancels a choice from `select` and a request from `request`', async () => {
    const select = setup()
    const instance = create(select)
    select.addEventListener('select.super-select', event => event.preventDefault(), { once: true })
    instance.show()
    await flush()
    click(option(instance, 'Roma'))
    expect([select.options.length, instance._isShown()]).toEqual([0, true])
    instance.hide()
    select.addEventListener('request.super-select', event => event.preventDefault(), { once: true })
    instance.show()
    expect([requests.length, message(instance), texts(instance)]).toEqual([1, null, []])
  })

  it('reports the errors in the menu and in requestError, and the aborted requests in requestAbort', async () => {
    const select = setup()
    const instance = create(select)
    const errors = []
    const aborted = []
    select.addEventListener('requestError.super-select', event => errors.push([event.reason, event.status]))
    select.addEventListener('requestAbort.super-select', event => aborted.push(event.params.term))
    instance.show()
    await flush()
    expect(instance._search.hasAttribute('aria-activedescendant')).toBe(true)
    respond = () => reply({}, 500)
    await type(instance, 'x')
    expect([message(instance), errors]).toEqual([['errorLoading', 'Impossibile caricare i risultati.'], [['http', 500]]])
    // The results are gone, and so is the active option.
    expect([texts(instance), instance._search.hasAttribute('aria-activedescendant')]).toEqual([[], false])
    // A request still in progress is aborted by the next text.
    respond = () => new Promise(() => {})
    await type(instance, 'm')
    await type(instance, 'mi')
    expect([aborted, requests.at(-2).init.signal.aborted]).toEqual([['m'], true])
    instance.hide()
    expect(aborted).toEqual(['m', 'mi'])
  })

  it('loads the next pages while the results reach the end of the menu', async () => {
    const select = setup()
    respond = url => {
      const page = Number(url.searchParams.get('page') ?? 1)
      return reply({ results: [{ id: `p${page}`, text: `Pagina ${page}` }], pagination: { more: page < 3 } })
    }
    const instance = create(select, { remote: { url: '/pages', processResults: data => data } })
    instance.show()
    await flush()
    // jsdom has no layout: the results never fill the menu, so every page follows.
    expect(requests.map(request => [request.url.searchParams.get('_type'), request.url.searchParams.get('page')])).toEqual([['query', null], ['query:append', '2'], ['query:append', '3']])
    expect([texts(instance), message(instance)]).toEqual([['Pagina 1', 'Pagina 2', 'Pagina 3'], null])
    expect([...instance._listbox.querySelectorAll('[role="option"]')].map(node => node.id)).toEqual([0, 1, 2].map(index => `${instance._ids.option}${index}`))
  })

  it('keeps the groups and the additional fields of the results, with templates for the menu and the button', async () => {
    const select = setup()
    respond = () => reply([{ text: 'Nord', children: [{ id: 'mi', text: 'Milano', code: 'MI' }] }, { id: 'ro', text: 'Roma', code: 'RM' }])
    const node = document.createElement('em')
    node.textContent = 'nodo'
    const instance = create(select, {
      templateResult: data => (data.id === 'ro' ? node : `<span class="code">${data.code}</span> ${data.text}<script>window.hacked = 1</script>`),
      templateSelection: data => `${data.text} (${data.code})`
    })
    instance.show()
    await flush()
    const group = instance._listbox.querySelector('[role="group"]')
    expect([group.textContent.trim().startsWith('Nord'), option(instance, 'Milano').querySelector('.code').textContent, option(instance, 'nodo').contains(node)]).toEqual([true, 'MI', true])
    expect(instance._listbox.innerHTML).not.toContain('script')
    click(option(instance, 'Milano'))
    expect([instance._toggle.textContent, instance.data()[0].code]).toEqual(['Milano (MI)', 'MI'])
  })

  it('starts from the <option selected> or from `data`, and the reset of the form goes back to them', async () => {
    const select = setup('<option value="mi" selected>Milano</option>')
    const instance = create(select)
    expect([instance._toggle.textContent, instance.data()[0]]).toMatchObject(['Milano', { id: 'mi', text: 'Milano' }])
    instance.dispose()
    const second = create(select, { data: [{ id: 'ro', text: 'Roma', selected: true, region: 'Lazio' }, { id: 'mi', text: 'Milano' }] })
    expect([select.options.length, select.value, second._toggle.textContent, second.data()[0].region]).toEqual([2, 'ro', 'Roma', 'Lazio'])
    second.show()
    await flush()
    click(option(second, 'Torino'))
    expect(select.value).toBe('to')
    document.getElementById('form').reset()
    await new Promise(resolve => setTimeout(resolve))
    expect([select.value, second._toggle.textContent]).toEqual(['ro', 'Roma'])
    // An option added by a script, with `change`, as with select2.
    select.append(new Option('Bari', 'ba', true, true))
    select.dispatchEvent(new Event('change'))
    expect([second._toggle.textContent, second.data()[0].id]).toEqual(['Bari', 'ba'])
  })

  it('on a multiple select closes after every choice (select2), keeps open with Ctrl and respects maxOptions', async () => {
    const select = setup('', { multiple: true })
    const instance = create(select, { maxOptions: 2 })
    const events = record(select, ['unselect.super-select', 'unselected.super-select', 'maxReached.super-select'])
    instance.show()
    await flush()
    click(option(instance, 'Milano'))
    expect([instance.val(), instance._isShown()]).toEqual([['mi'], false])
    instance.show()
    await flush()
    click(option(instance, 'Roma'), { ctrlKey: true })
    click(option(instance, 'Torino'), { ctrlKey: true })
    expect([instance.val(), instance._isShown(), events]).toEqual([['mi', 'ro'], true, ['maxReached']])
    expect(instance._menu.querySelector('.super-select-notice').textContent).toBe('Limite raggiunto (2 elementi max)')
    // A chosen result removes the choice; actions and select all do not exist here.
    click(option(instance, 'Milano'), { metaKey: true })
    expect([instance.val(), events]).toEqual([['ro'], ['maxReached', 'unselect', 'unselected']])
    expect([instance.selectAll(), instance._menu.querySelector('.super-select-actions')]).toEqual([false, null])
  })

  it('closeOnSelect, selectOnClose and scrollAfterSelect change what happens around a choice', async () => {
    const select = setup('', { multiple: true })
    const instance = create(select, { closeOnSelect: false, scrollAfterSelect: true, selectOnClose: true })
    instance.show()
    await flush()
    key(instance._search, 'ArrowDown')
    key(instance._search, 'Enter')
    // Still open; the active option goes back to the first chosen one.
    expect([instance.val(), instance._isShown(), instance._options[instance._active].text]).toEqual([['ro'], true, 'Roma'])
    key(instance._search, 'ArrowDown')
    key(instance._search, 'Escape')
    expect([instance.val(), instance._isShown()]).toEqual([['ro', 'to'], false])
  })

  it('allowClear empties the field with its button or with Delete, after a cancelable `clear`', async () => {
    const select = setup('<option value="mi" selected>Milano</option>', { title: 'Scegli' })
    const instance = create(select, { allowClear: true })
    const button = instance._element.querySelector('.super-select-clear')
    const events = record(select, ['clear.super-select', 'change', 'cleared.super-select'])
    expect([button.hidden, button.getAttribute('aria-label'), instance._element.classList.contains('super-select-clear-visible')]).toEqual([false, 'Rimuovi tutti gli elementi', true])
    select.addEventListener('clear.super-select', event => event.preventDefault(), { once: true })
    click(button)
    expect([select.value, events]).toEqual(['mi', ['clear']])
    click(button)
    expect([select.value, instance._toggle.textContent, button.hidden, events]).toEqual(['', 'Scegli', true, ['clear', 'clear', 'change', 'cleared']])
    expect(document.activeElement).toBe(instance._toggle)
    instance.val('mi')
    key(instance._toggle, 'Delete')
    expect(select.value).toBe('')
    // Without a placeholder a single select ends without a chosen option.
    instance.dispose()
    select.querySelector('[data-super-select-placeholder]')?.remove()
    select.removeAttribute('title')
    select.value = 'mi'
    const second = create(select, { allowClear: true })
    key(second._toggle, 'Backspace')
    expect([select.selectedIndex, second._toggle.textContent]).toEqual([-1, 'Nessuna selezione'])
    second.disable()
    expect(second._element.querySelector('.super-select-clear').hidden).toBe(true)
  })

  it('types on the closed button into the search, refreshes and updates with a new request, and disposes during a request', async () => {
    const select = setup()
    const instance = create(select, { remote: { url: '/cities', cache: true } })
    key(instance._toggle, 'r')
    expect([instance._isShown(), instance._search.value, requests.map(request => request.url.searchParams.get('term'))]).toEqual([true, 'r', ['r']])
    await flush()
    instance.refresh()
    await flush()
    // The cache answers the same request of the refresh; update() forgets it.
    expect([requests.length, instance._isShown(), texts(instance)]).toEqual([2, true, ['Milano', 'Roma', 'Torino', 'Napoli']])
    instance.hide()
    instance.show()
    await flush()
    expect(requests.length).toBe(2)
    instance.update({ remote: { url: '/cities', cache: true, headers: { 'X-Token': 'a' } } })
    await flush()
    expect([requests.length, requests.at(-1).init.headers['X-Token']]).toEqual([3, 'a'])
    respond = () => new Promise(() => {})
    await type(instance, 'x')
    const pending = requests.at(-1)
    const aborted = vi.fn()
    select.addEventListener('requestAbort.super-select', aborted)
    instance.dispose()
    expect([pending.init.signal.aborted, aborted.mock.calls.length, SuperSelect.getInstance(select)]).toEqual([true, 0, null])
  })
})

describe('options of select2 in the dropdown', () => {
  const cities = '<optgroup label="Nord"><option value="mi">Milano</option><option value="to">Torino</option></optgroup><option value="ro">Roma</option><option value="na">Napoli</option>'

  it('matcher and sorter replace the live search and order the options', () => {
    const select = setup(cities)
    const instance = new SuperSelect(select, {
      liveSearch: true,
      matcher: (params, data) => data.text.toLowerCase().endsWith(params.term),
      sorter: items => [...items].sort((a, b) => a.text.localeCompare(b.text))
    })
    instance.show()
    // The sorter orders the items of the first level: the group (Nord) keeps its options.
    expect(texts(instance)).toEqual(['Napoli', 'Milano', 'Torino', 'Roma'])
    instance._search.value = 'o'
    instance._search.dispatchEvent(new Event('input'))
    expect(texts(instance)).toEqual(['Milano', 'Torino'])
    instance._search.value = 'i'
    instance._search.dispatchEvent(new Event('input'))
    expect(texts(instance)).toEqual(['Napoli'])
  })

  it('minimumResultsForSearch hides the live search under a number of options, negative always', () => {
    const select = setup(cities)
    expect(Boolean(new SuperSelect(select, { liveSearch: true, minimumResultsForSearch: 5 })._search)).toBe(false)
    expect(Boolean(SuperSelect.getInstance(select).update({ minimumResultsForSearch: 4 }) && SuperSelect.getInstance(select)._search)).toBe(true)
    SuperSelect.getInstance(select).update({ minimumResultsForSearch: -1 })
    expect(SuperSelect.getInstance(select)._search).toBeNull()
    expect(() => SuperSelect.getInstance(select).update({ minimumResultsForSearch: 1.5 })).toThrow(/minimumResultsForSearch/)
    expect(() => SuperSelect.getInstance(select).update({ minimumInputLength: -1 })).toThrow(/minimumInputLength/)
    expect(() => SuperSelect.getInstance(select).update({ data: ['x'] })).toThrow(/"data"/)
  })

  it('emits the events of the choice, adds `data` with groups and applies the templates', () => {
    const select = setup('<option value="ro">Roma</option>')
    const instance = new SuperSelect(select, {
      data: [{ id: 'ro', text: 'Roma', code: 'RM' }, { text: 'Nord', children: [{ id: 'mi', text: 'Milano', disabled: true }, { id: 'to', text: 'Torino', selected: true }] }, { text: 'Senza id' }],
      templateResult: data => `${data.text}${data.code ? ` <small>${data.code}</small>` : ''}`,
      templateSelection: () => null
    })
    expect([...select.querySelectorAll('optgroup > option')].map(node => [node.value, node.disabled])).toEqual([['mi', true], ['to', false]])
    expect([select.value, instance._toggle.textContent]).toEqual(['to', 'Torino'])
    const events = record(select, ['select.super-select', 'selected.super-select'])
    instance.show()
    expect(option(instance, 'Roma').innerHTML).toContain('<small>RM</small>')
    click(option(instance, 'Roma'))
    expect([events, instance.data()[0].code]).toEqual([['select', 'selected'], 'RM'])
  })
})
