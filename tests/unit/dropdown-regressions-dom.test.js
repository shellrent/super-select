// @vitest-environment jsdom
// Regressions found by the review of M1 (2026-11-30): each test reproduces one defect.
import { afterEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'

const setup = (html, multiple = false) => {
  document.body.innerHTML = `<label for="field">Campo</label><select id="field"${multiple ? ' multiple' : ''}>${html}</select>`
  return document.getElementById('field')
}
const click = node => node.dispatchEvent(new MouseEvent('click', { bubbles: true }))
const key = (target, name, options = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options }))

afterEach(() => {
  for (const node of document.querySelectorAll('select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
})

describe('review of M1', () => {
  it('refresh() and update() on a select disabled while the menu is open close the menu', () => {
    const select = setup('<option>A</option>')
    const instance = new SuperSelect(select)
    instance.show()
    select.disabled = true
    instance.refresh()
    expect([instance._isShown(), instance._toggle.disabled]).toEqual([false, true])
    select.disabled = false
    instance.show()
    select.disabled = true
    instance.update({ header: 'Titolo' })
    expect(instance._isShown()).toBe(false)
  })

  it('an instance disposed inside a listener of input, change or changed stops without errors', () => {
    const select = setup('<option value="a">A</option><option value="b">B</option><option value="c">C</option>', true)
    const instance = new SuperSelect(select, { actionsBox: true, maxOptions: 1 })
    select.addEventListener('change', () => instance.dispose(), { once: true })
    instance.show()
    expect(() => click(instance._list.node(1))).not.toThrow()
    expect(SuperSelect.getInstance(select)).toBeNull()
    const again = new SuperSelect(select, { actionsBox: true, maxOptions: 1 })
    again.show()
    select.addEventListener('changed.super-select', () => again.dispose(), { once: true })
    expect(() => click(again._menu.querySelector('[data-super-select-action="deselect-all"]'))).not.toThrow()
    const third = new SuperSelect(select)
    select.addEventListener('input', () => third.dispose(), { once: true })
    expect(third.val('c')).toBeUndefined()
    const fourth = new SuperSelect(select, { maxOptions: 1 })
    select.addEventListener('change', () => fourth.dispose(), { once: true })
    expect(() => fourth.selectAll()).not.toThrow()
  })

  it('title keeps a value chosen by a script before the creation', () => {
    const select = setup('<option value="a">A</option><option value="b">B</option>')
    select.title = 'Scegli'
    select.value = 'b'
    const instance = new SuperSelect(select)
    expect([select.value, instance._toggle.textContent]).toEqual(['b', 'B'])
    instance.dispose()
    select.value = 'a'
    const fresh = new SuperSelect(select)
    expect([select.value, fresh._toggle.textContent]).toEqual(['', 'Scegli'])
  })

  it('an instance that replaces another one keeps the name of the button, the placeholder and the value', () => {
    const select = setup('<option value="a">A</option><option value="b">B</option>')
    select.title = 'Scegli'
    const first = new SuperSelect(select)
    first.val('b')
    const second = new SuperSelect(select)
    const label = document.querySelector('label')
    expect(SuperSelect.getInstance(select)).toBe(second)
    expect(label.id).not.toBe('')
    expect(second._toggle.getAttribute('aria-labelledby')).toBe(label.id)
    expect([select.options.length, select.value, second._toggle.textContent]).toEqual([3, 'b', 'B'])
    second.dispose()
    expect([label.hasAttribute('id'), select.options.length]).toEqual([false, 2])
  })

  it('a re-render with the menu open attaches Popper to the scrollable ancestors again', () => {
    const select = setup('<option>A</option>')
    const instance = new SuperSelect(select)
    instance.show()
    const setOptions = vi.fn()
    instance._createPopper = function () {
      this._popper = { setOptions, update() {}, destroy() {} }
    }
    instance.refresh()
    expect(setOptions).toHaveBeenCalledOnce()
  })

  it('select all stopped by both limits reports both of them', () => {
    const select = setup('<optgroup label="G" data-super-select-max-options="1"><option value="a">A</option><option value="b">B</option></optgroup><option value="c">C</option><option value="d">D</option>', true)
    const instance = new SuperSelect(select, { maxOptions: 2 })
    const events = []
    for (const name of ['maxReached', 'maxReachedGrp']) select.addEventListener(`${name}.super-select`, () => events.push(name))
    instance.selectAll()
    expect([...select.selectedOptions].map(option => option.value)).toEqual(['a', 'c'])
    expect(events).toEqual(['maxReached', 'maxReachedGrp'])
    expect(instance._menu.querySelector('.super-select-notice').textContent).toBe('Limit reached (2 items max) Group limit reached (1 item max)')
  })

  it('Alt+ArrowUp chooses and closes also a multiple select, without removing a chosen option', () => {
    const select = setup('<option value="a" selected>A</option><option value="b">B</option>', true)
    const instance = new SuperSelect(select)
    instance.show()
    key(instance._toggle, 'ArrowUp', { altKey: true })
    expect([[...select.selectedOptions].map(option => option.value), instance._isShown()]).toEqual([['a'], false])
    instance.show()
    key(instance._toggle, 'ArrowDown')
    key(instance._toggle, 'ArrowUp', { altKey: true })
    expect([[...select.selectedOptions].map(option => option.value), instance._isShown()]).toEqual([['a', 'b'], false])
  })

  it('an option removed by a script while the menu is open emits no change', () => {
    const select = setup('<option value="a">A</option><option value="b">B</option>')
    const instance = new SuperSelect(select)
    const changes = []
    select.addEventListener('change', () => changes.push(select.value))
    instance.show()
    select.options[1].remove()
    click(instance._list.node(1))
    expect([changes, select.value]).toEqual([[], 'a'])
  })

  it('in a virtual list aria-activedescendant follows the drawn rows while scrolling', () => {
    const select = setup(Array.from({ length: 700 }, (_, index) => `<option>${index}</option>`).join(''))
    const instance = new SuperSelect(select)
    const listbox = instance._listbox
    Object.defineProperty(listbox, 'clientHeight', { configurable: true, get: () => 100 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: 0, bottom: 20, height: 20, left: 0, right: 0, width: 0 }))
    try {
      instance.show()
      expect(instance._toggle.getAttribute('aria-activedescendant')).toBe(instance._list.node(0).id)
      listbox.scrollTop = 500 * 20
      listbox.dispatchEvent(new Event('scroll'))
      expect(instance._list.node(0)).toBeNull()
      expect(instance._toggle.hasAttribute('aria-activedescendant')).toBe(false)
      listbox.scrollTop = 0
      listbox.dispatchEvent(new Event('scroll'))
      expect(instance._toggle.getAttribute('aria-activedescendant')).toBe(instance._list.node(0).id)
    } finally {
      vi.restoreAllMocks()
    }
  })
})
