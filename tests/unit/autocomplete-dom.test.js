// @vitest-environment jsdom
// The autocomplete (#9) without layout: field and attributes, datasets and templates,
// keyboard, hint, selection, forceSelection, events, and the suggestions of the tags.
import { afterEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'

const CITIES = ['Roma', 'Rovigo', 'Ragusa', 'Milano', 'Reggio Emilia', 'Rimini', 'Ravenna']

const setup = (attributes = '') => {
  document.body.innerHTML = `<form id="form"><label for="city">Città</label><input id="city" name="city" type="text" class="form-control" ${attributes}><button id="submit">Invia</button></form>`
  return document.getElementById('city')
}
const create = (element, autocomplete = { local: CITIES }, options = {}) => new SuperSelect(element, { locale: 'it', autocomplete, ...options })
const key = (target, name, init = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }))
const type = (input, text) => {
  input.focus()
  input.value = text
  input.setSelectionRange(text.length, text.length)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const suggestions = instance => [...instance._acListbox.querySelectorAll('[role="option"]')].map(node => node.textContent)
const record = (element, names) => {
  const events = []
  for (const name of names) element.addEventListener(`${name}.super-select`, event => events.push([name, event.suggestion ?? event.reason ?? null]))
  return events
}

afterEach(() => {
  for (const node of document.querySelectorAll('input')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('autocomplete', () => {
  it('keeps the field visible as a combobox in a host, and gives it back with its attributes', () => {
    const element = setup('autocomplete="name"')
    const instance = create(element)
    const host = instance._element
    expect([instance.mode, element.parentElement, host.classList.contains('super-select-autocomplete'), element.classList.contains('super-select-native')]).toEqual(['autocomplete', host, true, false])
    expect([element.getAttribute('role'), element.getAttribute('aria-autocomplete'), element.getAttribute('aria-expanded'), element.getAttribute('aria-controls'), element.getAttribute('autocomplete')])
      .toEqual(['combobox', 'both', 'false', instance._ids.listbox, 'off'])
    expect(instance._acListbox.getAttribute('aria-labelledby')).toBe(document.querySelector('label').id)
    expect(host.querySelector('.super-select-hint').getAttribute('aria-hidden')).toBe('true')
    expect([instance._menu.parentElement, host.querySelectorAll('[role="status"]').length]).toEqual([host, 1])
    instance.dispose()
    expect([element.parentElement.id, element.getAttribute('autocomplete'), element.hasAttribute('role'), element.className, document.querySelector('.super-select')]).toEqual(['form', 'name', false, 'form-control', null])
  })

  it('suggests from minLength, highlights the text and limits each dataset', () => {
    const element = setup()
    const instance = create(element, { local: CITIES, minLength: 2, highlight: true, hint: false })
    expect(element.getAttribute('aria-autocomplete')).toBe('list')
    type(element, 'r')
    expect([instance._acIsOpen(), suggestions(instance)]).toEqual([false, []])
    type(element, 'ro')
    expect([instance._acIsOpen(), suggestions(instance), element.getAttribute('aria-expanded')]).toEqual([true, ['Roma', 'Rovigo'], 'true'])
    expect(instance._acListbox.querySelector('[role="option"]').innerHTML).toBe('<span class="super-select-option-label"><strong class="super-select-highlight">Ro</strong>ma</span>')
    type(element, 'zz')
    expect([suggestions(instance), instance._acIsOpen()]).toEqual([[], false])
    instance.update({ autocomplete: { local: CITIES, minLength: 1 } })
    type(element, 'r')
    expect(suggestions(instance)).toEqual(['Roma', 'Rovigo', 'Ragusa', 'Reggio Emilia', 'Rimini'])
  })

  it('moves between the suggestions, shows their text in the field and Escape gives back the query', () => {
    const element = setup()
    const instance = create(element)
    const events = record(element, ['highlight'])
    type(element, 'ra')
    expect(suggestions(instance)).toEqual(['Ragusa', 'Ravenna'])
    key(element, 'ArrowDown')
    expect([element.value, element.getAttribute('aria-activedescendant'), instance._acListbox.querySelector('.super-select-active').textContent]).toEqual(['Ragusa', `${instance._ids.option}0`, 'Ragusa'])
    key(element, 'ArrowDown')
    key(element, 'ArrowDown')
    expect([element.value, element.hasAttribute('aria-activedescendant')]).toEqual(['ra', false])
    key(element, 'ArrowUp')
    expect(element.value).toBe('Ravenna')
    expect(key(element, 'Escape')).toBe(false)
    expect([element.value, instance._acIsOpen()]).toEqual(['ra', false])
    expect(events.map(([, suggestion]) => suggestion)).toEqual(['Ragusa', 'Ravenna', null, 'Ravenna'])
    // The arrows open the menu again.
    key(element, 'ArrowDown')
    expect(instance._acIsOpen()).toBe(true)
  })

  it('chooses with Enter (without submitting) or a click: select can cancel, then the field, input and change', () => {
    const element = setup()
    const instance = create(element)
    const events = record(element, ['select', 'selected', 'hide'])
    let changes = 0
    element.addEventListener('change', () => changes++)
    type(element, 'mi')
    key(element, 'ArrowDown')
    expect(key(element, 'Enter')).toBe(false)
    expect([element.value, changes, instance._acIsOpen(), instance.data()]).toEqual(['Milano', 1, false, ['Milano']])
    element.addEventListener('select.super-select', event => event.preventDefault(), { once: true })
    type(element, 'rov')
    instance._acListbox.querySelector('[role="option"]').click()
    expect(element.value).toBe('rov')
    instance._acListbox.querySelector('[role="option"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(element.value).toBe('Rovigo')
    expect(events.filter(([name]) => name !== 'hide').map(([name]) => name)).toEqual(['select', 'selected', 'select', 'select', 'selected'])
    // Enter with the menu open and no active suggestion closes it without submitting.
    type(element, 'r')
    expect([key(element, 'Enter'), instance._acIsOpen()]).toEqual([false, false])
    expect(key(element, 'Enter')).toBe(true)
  })

  it('shows and accepts the hint with Tab or the arrow towards the end, with the autocomplete event', () => {
    const element = setup()
    const instance = create(element)
    const hint = instance._element.querySelector('.super-select-hint')
    const events = record(element, ['autocomplete'])
    type(element, 'mil')
    expect(hint.value).toBe('milano')
    expect(key(element, 'Tab')).toBe(false)
    expect([element.value, hint.value, events]).toEqual(['Milano', '', [['autocomplete', 'Milano']]])
    type(element, 'rim')
    key(element, 'ArrowRight')
    expect(element.value).toBe('Rimini')
    // Without a completion Tab leaves the field as usual.
    type(element, 'xyz')
    expect([hint.value, key(element, 'Tab')]).toEqual(['', true])
  })

  it('renders datasets with header, footer, notFound, pending and suggestion templates, sanitized', () => {
    const element = setup()
    let resolve
    const instance = create(element, {
      hint: false,
      datasets: [
        { name: 'nord', local: ['Milano', 'Monza'], templates: { header: '<h3>Nord</h3>', footer: () => 'fine', suggestion: city => `<b>${city}</b><img src=x onerror="window.hacked = 1">`, notFound: 'Nessuna città del nord' } },
        { name: 'remote', source: (query, sync, async) => { resolve = async }, templates: { pending: 'Attendere…', notFound: ({ query }) => { const node = document.createElement('em'); node.textContent = `Niente per ${query}`; return node } } }
      ]
    })
    type(element, 'm')
    const datasets = [...instance._acListbox.children]
    expect(datasets.map(node => node.className)).toEqual(['super-select-dataset super-select-dataset-nord', 'super-select-dataset super-select-dataset-remote'])
    expect(datasets[0].getAttribute('aria-labelledby')).toBe(datasets[0].querySelector('.super-select-dataset-header').id)
    expect([datasets[0].textContent, datasets[1].textContent, instance._acListbox.innerHTML.includes('onerror')]).toEqual(['NordMilanoMonzafine', 'Attendere…', false])
    resolve(['Mantova'])
    expect(suggestions(instance)).toEqual(['Milano', 'Monza', 'Mantova'])
    type(element, 'z')
    expect(instance._acListbox.textContent).toBe('Nessuna città del nordAttendere…')
    resolve([])
    expect(instance._acListbox.textContent).toBe('Nessuna città del nordNiente per z')
    // An answer to an older query is ignored.
    type(element, 'mo')
    const late = resolve
    type(element, 'mi')
    late(['Modena'])
    expect(suggestions(instance)).toEqual(['Milano'])
  })

  it('uses display for the text written, shows the label of { label, value } and announces the results', async () => {
    vi.useFakeTimers()
    try {
      const element = setup()
      const instance = create(element, { hint: false, local: [{ label: 'Roma (RM)', value: 'Roma' }, { label: 'Rovigo (RO)', value: 'Rovigo' }] })
      type(element, 'ro')
      expect(suggestions(instance)).toEqual(['Roma (RM)', 'Rovigo (RO)'])
      vi.advanceTimersByTime(500)
      expect(instance._live.textContent).toBe('2 risultati')
      key(element, 'ArrowDown')
      key(element, 'Enter')
      expect([element.value, instance.data()]).toEqual(['Roma', [{ label: 'Roma (RM)', value: 'Roma' }]])
      instance.update({ autocomplete: { hint: false, display: item => item.label.toUpperCase(), local: [{ label: 'Pisa' }] } })
      type(element, 'pi')
      key(element, 'ArrowDown')
      expect(element.value).toBe('PISA')
      type(element, 'zz')
      vi.advanceTimersByTime(500)
      expect(instance._live.textContent).toBe('Nessun risultato trovato')
    } finally {
      vi.useRealTimers()
    }
  })

  it('empties a text not chosen from the suggestions with forceSelection', () => {
    const element = setup('value="Roma"')
    const instance = create(element, { local: CITIES, forceSelection: true })
    let changes = 0
    element.addEventListener('change', () => changes++)
    element.focus()
    element.blur()
    expect(element.value).toBe('Roma')
    type(element, 'rom')
    element.blur()
    expect([element.value, changes]).toEqual(['', 1])
    type(element, 'mil')
    key(element, 'ArrowDown')
    key(element, 'Enter')
    element.blur()
    expect(element.value).toBe('Milano')
    // val() writes a value accepted as chosen, without opening the suggestions.
    instance.val('Torino')
    element.focus()
    element.blur()
    expect([element.value, instance._acIsOpen()]).toEqual(['Torino', false])
  })

  it('opens with show(), closes with hide(), emits the events of the menu and closes on refresh, update and disable', () => {
    const element = setup()
    const instance = create(element)
    const events = record(element, ['show', 'shown', 'hide', 'hidden', 'rendered'])
    element.focus()
    element.value = 'ro'
    expect(instance.show()).toBe(true)
    expect([instance.show(), instance.toggle(), instance._acIsOpen()]).toEqual([true, true, false])
    expect(events.map(([name]) => name)).toEqual(['rendered', 'show', 'shown', 'hide', 'hidden'])
    element.addEventListener('show.super-select', event => event.preventDefault(), { once: true })
    expect(instance.toggle()).toBe(false)
    instance.show()
    expect(instance.refresh()).toBe(true)
    expect(instance._acIsOpen()).toBe(false)
    instance.show()
    instance.disable()
    expect([instance._acIsOpen(), instance.show(), instance._element.classList.contains('super-select-disabled')]).toEqual([false, false, true])
    instance.enable()
    element.dispatchEvent(new Event('blur'))
    // A click outside closes the menu.
    instance.show()
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(instance._acIsOpen()).toBe(false)
  })

  it('emits the events of the requests of a remote dataset with its name', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ items: ['Rocca'] }) })))
    const element = setup()
    const instance = create(element, { hint: false, remote: { url: '/cities/%QUERY', wildcard: '%QUERY', transform: data => data.items } })
    const seen = []
    element.addEventListener('request.super-select', event => seen.push([event.type, event.dataset, event.url]))
    element.addEventListener('response.super-select', event => seen.push([event.type, event.dataset]))
    type(element, 'ro')
    await vi.waitFor(() => expect(suggestions(instance)).toEqual(['Rocca']))
    expect(seen).toEqual([['request.super-select', 'dataset-1', '/cities/ro'], ['response.super-select', 'dataset-1']])
  })

  it('gives the suggestions to the tags: a suggestion becomes a tag, free text only with freeInput', () => {
    document.body.innerHTML = '<form><label for="labels">Etichette</label><input id="labels" value=""></form>'
    const element = document.getElementById('labels')
    const instance = new SuperSelect(element, {
      locale: 'it',
      tags: { itemValue: 'id', itemText: 'name', freeInput: false },
      autocomplete: { local: [{ id: 'mi', name: 'Milano' }, { id: 'ro', name: 'Roma' }], datumTokenizer: { keys: ['name'] } }
    })
    const input = instance.input()
    expect([input.getAttribute('role'), input.getAttribute('aria-autocomplete'), instance._element.querySelector('.super-select-hint')]).toEqual(['combobox', 'list', null])
    type(input, 'ro')
    expect(suggestions(instance)).toEqual(['Roma'])
    key(input, 'ArrowDown')
    key(input, 'Enter')
    expect([element.value, input.value, instance._acIsOpen()]).toEqual(['ro', '', false])
    // Free text is refused, also on blur.
    type(input, 'libero')
    key(input, 'Enter')
    input.dispatchEvent(new FocusEvent('blur'))
    expect(element.value).toBe('ro')
    // A click on a suggestion adds a tag too.
    type(input, 'mi')
    instance._acListbox.querySelector('[role="option"]').click()
    expect([element.value, instance.items().map(item => item.name)]).toEqual(['ro,mi', ['Roma', 'Milano']])
  })

  it('highlights every word of the query, keeps the active suggestion while the results change, and follows the reset', async () => {
    const element = setup('value="Roma"')
    const instance = create(element, { hint: false, highlight: true, display: 'name', local: [{ name: 'Reggio Emilia' }, { name: 'Ravenna' }] })
    type(element, 'emilia re')
    expect(instance._acListbox.querySelector('.super-select-option-label').innerHTML)
      .toBe('<strong class="super-select-highlight">Re</strong>ggio <strong class="super-select-highlight">Emilia</strong>')
    type(element, 'r')
    key(element, 'ArrowDown')
    key(element, 'ArrowDown')
    expect(element.value).toBe('Ravenna')
    // New results with the same suggestion keep it active.
    instance._acUpdate('r')
    expect(instance._acListbox.querySelector('.super-select-active').textContent).toBe('Ravenna')
    document.getElementById('form').reset()
    await new Promise(resolve => setTimeout(resolve))
    expect([instance._acIsOpen(), element.value, instance._acSelected]).toEqual([false, 'Roma', 'Roma'])
  })

  it('reports the aborted and failed requests, and updates the open menu when the prefetched data arrive', async () => {
    let answer
    vi.stubGlobal('fetch', vi.fn((url, init) => new Promise((resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      answer = resolve
    })))
    const element = setup()
    const instance = create(element, { hint: false, datasets: [
      { name: 'cities', remote: { url: '/cities/%QUERY', wildcard: '%QUERY' } },
      { name: 'all', prefetch: { url: '/all', cache: false } }
    ] })
    const prefetched = answer
    const seen = []
    for (const name of ['requestAbort', 'requestError']) element.addEventListener(`${name}.super-select`, event => seen.push([name, event.dataset]))
    type(element, 'ro')
    type(element, 'rov')
    answer({ ok: false, status: 500, json: async () => ({}) })
    await vi.waitFor(() => expect(seen).toEqual([['requestAbort', 'cities'], ['requestError', 'cities']]))
    prefetched({ ok: true, status: 200, json: async () => ['Rovigo'] })
    await vi.waitFor(() => expect(suggestions(instance)).toEqual(['Rovigo']))
  })

  it('keeps the request of a new query when the open menu is left empty, and opens again with its answer', async () => {
    // Firefox in CI (GitLab pipeline 23660): the answer to "p" opened the menu, "pa" emptied it
    // and closing it aborted the request of "pa", so the suggestions never came.
    const answers = []
    vi.stubGlobal('fetch', vi.fn((url, init) => new Promise((resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      answers.push({ url, resolve })
    })))
    const element = setup()
    const instance = create(element, { hint: false, remote: { url: '/cities/%QUERY', wildcard: '%QUERY' } })
    const aborted = record(element, ['requestAbort'])
    type(element, 'p')
    answers[0].resolve({ ok: true, status: 200, json: async () => ['Padova', 'Palermo', 'Pisa'] })
    await vi.waitFor(() => expect(suggestions(instance)).toEqual(['Padova', 'Palermo', 'Pisa']))
    expect(instance._acIsOpen()).toBe(true)
    type(element, 'pa')
    expect([instance._acIsOpen(), aborted]).toEqual([false, []])
    answers[1].resolve({ ok: true, status: 200, json: async () => ['Padova', 'Palermo'] })
    await vi.waitFor(() => expect(suggestions(instance)).toEqual(['Padova', 'Palermo']))
    expect([answers.map(answer => answer.url), instance._acIsOpen(), aborted]).toEqual([['/cities/p', '/cities/pa'], true, []])
  })

  it('accepts the hint with the left arrow in RTL', () => {
    document.body.setAttribute('dir', 'rtl')
    try {
      const element = setup()
      create(element, { local: ['שלום', 'שמש'] })
      type(element, 'שמ')
      key(element, 'ArrowRight')
      expect(element.value).toBe('שמ')
      key(element, 'ArrowLeft')
      expect(element.value).toBe('שמש')
    } finally {
      document.body.removeAttribute('dir')
    }
  })
})
