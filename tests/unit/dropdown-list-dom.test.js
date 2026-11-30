// @vitest-environment jsdom
// The listbox (#3) without a browser: normal and virtual rendering, the window of rows,
// active option, reveal and selection state. jsdom has no layout: heights are simulated.
import { afterEach, describe, expect, it, vi } from 'vitest'
import ListView from '../../js/src/dropdown/list.js'
import { flattenOptions, readEntries } from '../../js/src/dropdown/model.js'
import { createMatcher, filterEntries } from '../../js/src/util/search.js'
import SuperSelect from '../../js/src/super-select.js'

const ids = { option: 'o-', group: 'g-', listbox: 'l' }
const config = { ...SuperSelect.Default }
const ROW = 20

const build = (html, options = {}) => {
  const select = document.createElement('select')
  select.innerHTML = html
  const entries = readEntries(select)
  const listbox = document.createElement('div')
  document.body.append(listbox)
  const list = new ListView(listbox, { config: { ...config, ...options }, ids, total: flattenOptions(entries).length })
  return { select, entries, listbox, list, options: flattenOptions(entries) }
}

// Every row is ROW pixels high and the listbox shows `height` pixels.
const layout = (listbox, height) => {
  Object.defineProperty(listbox, 'clientHeight', { configurable: true, get: () => height })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return { top: 0, bottom: ROW, height: this.classList.contains('super-select-divider') ? 0 : ROW, left: 0, right: 0, width: 0 }
  })
}

const many = count => Array.from({ length: count }, (_, index) => `<option value="${index}">Option ${index}</option>`).join('')

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe('normal listbox', () => {
  it('draws every entry, finds nodes by position and keeps active and selected states', () => {
    const { list, entries, listbox, select, options } = build('<option>A</option><optgroup label="G"><option selected>B</option></optgroup>')
    expect(list.virtual).toBe(false)
    list.render(entries)
    expect(list.positions).toEqual([0, 1])
    expect(list.node(1).textContent).toBe('B')
    expect(list.node(1).classList.contains('super-select-selected')).toBe(true)
    list.setActive(0)
    expect(listbox.querySelector('.super-select-active').textContent).toBe('A')
    select.options[0].selected = true
    list.sync(options)
    expect([list.node(0).getAttribute('aria-selected'), list.node(1).getAttribute('aria-selected')]).toEqual(['true', 'false'])
    layout(listbox, 100)
    expect(list.reveal(1)).toBe(list.node(1))
    expect(list.reveal(7)).toBeNull()
    expect(list.rowHeight()).toBe(0)
    list.render(filterEntries(entries, createMatcher('b')))
    expect([list.positions, list.node(0)]).toEqual([[1], null])
  })
})

describe('virtual listbox', () => {
  it('is used from virtualScroll options, always with true, never with false or without a height limit', () => {
    const virtual = (count, options) => build(many(count), options).list.virtual
    expect([virtual(599), virtual(600), virtual(2, { virtualScroll: true }), virtual(900, { virtualScroll: false }), virtual(900, { size: false }), virtual(10, { virtualScroll: 10 })])
      .toEqual([false, true, true, false, false, true])
  })

  it('draws a first page before the measure, then only the rows in view plus a margin', () => {
    const { list, entries, listbox } = build(many(1000))
    list.render(entries)
    expect(listbox.querySelectorAll('[role="option"]').length).toBe(30)
    layout(listbox, 100)
    list.measure()
    list.measure()
    expect(list.rowHeight()).toBe(ROW)
    // 100px / 20px = 5 rows in view, plus 10 below; none above at the top.
    expect(listbox.querySelectorAll('[role="option"]').length).toBe(16)
    const spacers = listbox.querySelectorAll('.super-select-spacer')
    expect([spacers[0].style.height, spacers[1].style.height]).toEqual(['0px', `${(1000 - 16) * ROW}px`])
    expect(list.node(0).getAttribute('aria-setsize')).toBe('1000')
    expect(list.node(15).getAttribute('aria-posinset')).toBe('16')
    listbox.scrollTop = 500 * ROW
    list.update()
    list.update()
    expect(list.node(0)).toBeNull()
    expect(list.node(500).textContent).toBe('Option 500')
  })

  it('reveals an option far away, keeps the active class and indents the options of groups', () => {
    const { list, entries, listbox } = build(`<optgroup label="G">${many(700)}</optgroup><option data-super-select-divider></option><option>Last</option>`)
    layout(listbox, 100)
    list.render(entries)
    list.measure()
    list.setActive(700)
    const node = list.reveal(700, 'center')
    expect(node.textContent).toBe('Last')
    expect(node.classList.contains('super-select-active')).toBe(true)
    expect(listbox.scrollTop).toBeGreaterThan(0)
    expect(list.reveal(3).classList.contains('super-select-option-in-group')).toBe(true)
    expect(listbox.querySelector('.super-select-group-label')?.textContent ?? 'not in view').toBe('G')
    expect(list.reveal(-5)).toBeNull()
  })
})

describe('live search in SuperSelect', () => {
  it('filters, announces after a pause, chooses from the field and starts empty again', () => {
    vi.useFakeTimers()
    document.body.innerHTML = `<label for="city">Città</label><select id="city">
      <option value="rm">Roma</option><option value="mi" data-super-select-tokens="lombardia">Milano</option><option value="cc">Città di Castello</option></select>`
    const select = document.getElementById('city')
    const instance = new SuperSelect(select, { liveSearch: true, noneResultsText: 'Niente per {0}' })
    const { _search: field, _live: live, _noResults: none } = instance
    const type = text => {
      field.value = text
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const key = (name, options) => field.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options }))
    expect([field.getAttribute('role'), field.getAttribute('aria-label'), field.getAttribute('aria-expanded')]).toEqual(['combobox', 'Search', 'false'])
    instance.show()
    expect([document.activeElement, field.getAttribute('aria-expanded')]).toEqual([field, 'true'])
    type('lomb')
    expect(instance._list.positions).toEqual([1])
    expect(live.textContent).toBe('')
    vi.advanceTimersByTime(500)
    expect(live.textContent).toBe('1 result')
    type('citta')
    type('zz')
    vi.advanceTimersByTime(500)
    expect([none.hidden, none.textContent, live.textContent]).toEqual([false, 'Niente per "zz"', 'Niente per "zz"'])
    type('')
    vi.advanceTimersByTime(500)
    expect([none.hidden, live.textContent, instance._list.positions]).toEqual([true, '3 results', [0, 1, 2]])
    key('ArrowDown')
    key('PageDown')
    key('ArrowUp')
    key('x')
    key('Enter')
    expect(select.value).toBe('mi')
    expect(document.activeElement).toBe(instance._toggle)
    instance.show()
    type('ro')
    key('ArrowUp', { altKey: true })
    expect([select.value, instance._isShown()]).toEqual(['rm', false])
    instance.show()
    expect(field.value).toBe('')
    type('zz')
    key('ArrowUp', { altKey: true })
    expect(instance._isShown()).toBe(false)
    instance.show()
    key('Escape')
    expect(instance._isShown()).toBe(false)
    instance._toggle.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true, cancelable: true }))
    expect([instance._isShown(), field.value, instance._list.positions]).toEqual([true, 'r', [0, 1]])
    key('Tab')
    expect(instance._isShown()).toBe(false)
    instance.show()
    instance._menu.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    field.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    instance.dispose()
  })

  it('with selectOnTab chooses before leaving, and validates liveSearchStyle and virtualScroll', () => {
    document.body.innerHTML = '<select id="f"><option>A</option><option>B</option></select>'
    const select = document.getElementById('f')
    expect(() => new SuperSelect(select, { liveSearchStyle: 'endsWith' })).toThrow(/"liveSearchStyle"/)
    expect(() => new SuperSelect(select, { virtualScroll: 0 })).toThrow(/"virtualScroll"/)
    const instance = new SuperSelect(select, { liveSearch: true, selectOnTab: true })
    instance.show()
    instance._search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    instance._search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect([select.value, instance._isShown()]).toEqual(['B', false])
  })
})
