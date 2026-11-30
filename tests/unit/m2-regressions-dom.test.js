// @vitest-environment jsdom
// Regressions found by the review of M2 (2026-11-30): each test reproduces one defect.
import { afterEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'
import { normalizeAutocomplete } from '../../js/src/autocomplete/options.js'

const input = (attributes = '') => {
  document.body.innerHTML = `<form id="form"><label for="field">Campo</label><input id="field" name="field" type="text" ${attributes}></form>`
  return document.getElementById('field')
}
const type = (element, text) => {
  element.focus()
  element.value = text
  element.setSelectionRange(text.length, text.length)
  element.dispatchEvent(new Event('input', { bubbles: true }))
}

afterEach(() => {
  for (const node of document.querySelectorAll('input, select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('review of M2', () => {
  it('accepts limit: Infinity, as the suggestions of the tags in the Manager', () => {
    expect(normalizeAutocomplete({ local: [], limit: Number.POSITIVE_INFINITY }).datasets[0].limit).toBe(Number.POSITIVE_INFINITY)
    expect(() => normalizeAutocomplete({ local: [], limit: 1.5 })).toThrow(/"autocomplete.datasets\[0\].limit"/)
    const element = input()
    const instance = new SuperSelect(element, { autocomplete: { local: Array.from({ length: 8 }, (_, index) => `r${index}`), limit: Number.POSITIVE_INFINITY, hint: false } })
    type(element, 'r')
    expect(instance._acListbox.querySelectorAll('[role="option"]')).toHaveLength(8)
  })

  it('places the menu of the autocomplete below the field with display: static', () => {
    const element = input()
    const instance = new SuperSelect(element, { display: 'static', autocomplete: { local: ['Roma'], hint: false } })
    type(element, 'r')
    expect([instance._element.classList.contains('super-select-static'), instance._acIsOpen(), instance._popper]).toEqual([true, true, null])
  })

  it('a remote result without id stays visible without breaking the active option, the announcement and changed', async () => {
    document.body.innerHTML = '<label for="city">Città</label><select id="city"></select>'
    const select = document.getElementById('city')
    const instance = new SuperSelect(select, { allowClear: true, remote: { transport: (request, ok) => ok([{ text: 'Intestazione' }, { id: 'a', text: 'A' }, { id: 'b', text: 'B' }]) } })
    const changed = vi.fn()
    select.addEventListener('changed.super-select', changed)
    instance.show()
    await Promise.resolve()
    expect([instance._options[instance._active].text, instance._search.hasAttribute('aria-activedescendant')]).toEqual(['A', true])
    instance._listbox.querySelectorAll('[role="option"]')[2].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect([select.value, changed.mock.calls.length, instance._element.querySelector('.super-select-clear').hidden]).toEqual(['b', 1, false])
    expect(() => instance.render()).not.toThrow()
  })

  it('data() of the autocomplete forgets the suggestion after val() and after the reset', async () => {
    const element = input()
    const instance = new SuperSelect(element, { autocomplete: { hint: false, local: [{ id: 1, value: 'Roma' }, { id: 2, value: 'Milano' }] } })
    type(element, 'ro')
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(instance.data()).toEqual([{ id: 1, value: 'Roma' }])
    instance.val('Milano')
    expect(instance.data()).toEqual([])
    type(element, 'ro')
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    document.getElementById('form').reset()
    await new Promise(resolve => setTimeout(resolve))
    expect([element.value, instance.data()]).toEqual(['', []])
  })

  it('a tag removed with the mouse while text is typed is removed', () => {
    const element = input('value="alpha,beta"')
    const instance = new SuperSelect(element, { tags: true })
    const text = instance.input()
    text.focus()
    text.value = 'gamma'
    const button = instance._tagList.querySelector('.super-select-tag-remove')
    // The mousedown keeps the focus: no blur, so the click reaches the button.
    expect(button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))).toBe(false)
    button.click()
    expect(instance.items()).toEqual(['beta'])
  })

  it('Enter with the suggestions of tags open never submits, also with freeInput: false', () => {
    const element = input()
    const instance = new SuperSelect(element, { tags: { freeInput: false }, autocomplete: { local: ['Roma', 'Rovigo'] } })
    type(instance.input(), 'ro')
    expect(instance._acIsOpen()).toBe(true)
    expect(instance.input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))).toBe(false)
    expect([instance._acIsOpen(), instance.items()]).toEqual([false, []])
  })

  it('the element keeps the values of the tags after val(), refresh() and update()', () => {
    const element = input('value=""')
    const instance = new SuperSelect(element, { tags: { maxTags: 2 } })
    instance.val(['a', 'b', 'c'])
    expect([instance.items(), element.value]).toEqual([['a', 'b'], 'a,b'])
    element.value = 'd,d'
    instance.refresh()
    expect([instance.items(), element.value]).toEqual([['d'], 'd'])
    instance.val('a,b')
    instance.update({ tags: { delimiter: ';' } })
    expect(element.value).toBe('a;b')
    instance.update({ tags: { delimiter: ';', maxTags: 1 } })
    expect([instance.items(), element.value]).toEqual([['a'], 'a'])
    // On a <select multiple> the options created for removed tags go away.
    document.body.innerHTML = '<select id="tags" multiple><option value="x" selected>X</option></select>'
    const select = document.getElementById('tags')
    const tags = new SuperSelect(select, { tags: true })
    tags.add('nuovo')
    tags.val(['x'])
    expect([...select.options].map(option => option.value)).toEqual(['x'])
  })

  it('the live region of the autocomplete stays in the page after refresh() and update()', () => {
    const element = input()
    const instance = new SuperSelect(element, { autocomplete: { local: ['Roma'] } })
    instance.refresh()
    expect([instance._live.isConnected, document.querySelectorAll('[role="status"]').length]).toEqual([true, 1])
    instance.update({ autocomplete: { local: ['Roma'], minLength: 2 } })
    expect([instance._live.isConnected, document.querySelectorAll('[role="status"]').length]).toEqual([true, 1])
  })

  it('render() works on the autocomplete', () => {
    const element = input()
    const instance = new SuperSelect(element, { autocomplete: { local: ['Roma'] } })
    const rendered = vi.fn()
    element.addEventListener('rendered.super-select', rendered)
    expect(() => instance.render()).not.toThrow()
    expect(rendered).toHaveBeenCalledTimes(1)
  })

  it('the suggestions added to tags by update() keep their engines and events', () => {
    const element = input()
    const instance = new SuperSelect(element, { tags: true })
    const requests = []
    element.addEventListener('request.super-select', event => requests.push(event.params.term))
    instance.update({ autocomplete: { remote: { transport: (request, ok) => ok(['Roma']) } } })
    type(instance.input(), 'ro')
    expect(requests).toEqual(['ro'])
  })

  it('an async answer arriving at once does not close and reopen the menu', () => {
    const element = input()
    const instance = new SuperSelect(element, { autocomplete: { hint: false, datasets: [
      { name: 'early', source: (query, sync, async) => async([]) },
      { name: 'local', local: ['Roma', 'Rovigo'] }
    ] } })
    type(element, 'ro')
    const events = []
    for (const name of ['show', 'hide']) element.addEventListener(`${name}.super-select`, () => events.push(name))
    type(element, 'r')
    type(element, 'ro')
    expect([events, instance._acIsOpen()]).toEqual([[], true])
  })

  it('update({ data }) adds the new items as options', () => {
    document.body.innerHTML = '<select id="field"><option value="a">A</option></select>'
    const select = document.getElementById('field')
    const instance = new SuperSelect(select)
    instance.update({ data: [{ id: 'n', text: 'Nuova', code: 7 }] })
    expect([[...select.options].map(option => option.value), instance._options.length]).toEqual([['a', 'n'], 2])
  })

  it('select of a remote result carries the object as data(), with the id as a string', async () => {
    document.body.innerHTML = '<label for="city">Città</label><select id="city"></select>'
    const select = document.getElementById('city')
    const instance = new SuperSelect(select, { remote: { transport: (request, ok) => ok([{ id: 5, text: 'Cinque', extra: true }]) } })
    const payloads = []
    for (const name of ['select', 'selected']) select.addEventListener(`${name}.super-select`, event => payloads.push([event.data.id, event.data.extra, event.data.element?.value]))
    instance.show()
    await Promise.resolve()
    instance._listbox.querySelector('[role="option"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(payloads).toEqual([['5', true, '5'], ['5', true, '5']])
  })

  it('a canceled hide keeps the choice of a suggestion from happening, and a removed field closes the menu', async () => {
    const element = input()
    const instance = new SuperSelect(element, { autocomplete: { hint: false, local: ['Roma'] } })
    type(element, 'ro')
    element.addEventListener('hide.super-select', event => event.preventDefault(), { once: true })
    instance._acListbox.querySelector('[role="option"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect([element.value, instance._acIsOpen()]).toEqual(['ro', true])
    instance._element.remove()
    await new Promise(resolve => setTimeout(resolve))
    expect(instance._acIsOpen()).toBe(false)
  })
})
