// @vitest-environment jsdom
// The multiple select (#4) without a browser: limits, text formats, actions, messages and
// validation. Layout and real input are verified by tests/browser/multiple.spec.js.
import { afterEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'

const create = (html, options = {}) => {
  document.body.innerHTML = `<label for="field">Servizi</label><select id="field" multiple>${html}</select>`
  const select = document.getElementById('field')
  const instance = new SuperSelect(select, options)
  const events = []
  for (const name of ['changed', 'maxReached', 'maxReachedGrp']) {
    select.addEventListener(`${name}.super-select`, event => events.push([name, event.previousValue ?? null]))
  }
  select.addEventListener('change', () => events.push(['change']))
  const click = index => instance._list.node(index).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  const values = () => [...select.selectedOptions].map(option => option.value)
  const text = () => instance._toggle.querySelector('.super-select-value').textContent
  return { select, instance, events, click, values, text }
}

afterEach(() => {
  for (const node of document.querySelectorAll('select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe('multiple select', () => {
  it('stops at maxOptions with the message and the event, and replaces with a limit of 1', () => {
    vi.useFakeTimers()
    const { instance, events, click, values } = create('<option value="a">A</option><option value="b">B</option><option value="c">C</option>', { maxOptions: 2 })
    instance.show()
    click(0)
    click(1)
    click(2)
    expect(values()).toEqual(['a', 'b'])
    expect(instance._menu.querySelector('.super-select-notice').textContent).toBe('Limit reached (2 items max)')
    vi.advanceTimersByTime(0)
    expect(instance._live.textContent).toBe('Limit reached (2 items max)')
    vi.advanceTimersByTime(1500)
    expect(instance._menu.querySelector('.super-select-notice')).toBeNull()
    expect(events.filter(([name]) => name === 'maxReached')).toHaveLength(1)
    instance.dispose()
    const one = create('<option value="a" selected>A</option><option value="b">B</option>', { maxOptions: 1 })
    one.instance.show()
    one.click(1)
    expect([one.values(), one.instance._isShown()]).toEqual([['b'], false])
  })

  it('applies the limits of the groups, also with maxOptionsText as a function or a string', () => {
    const groups = '<optgroup label="G" data-super-select-max-options="2"><option>A</option><option>B</option><option>C</option></optgroup>' +
      '<optgroup label="H" data-super-select-max-options="1"><option>D</option><option>E</option></optgroup><optgroup label="I" data-super-select-max-options="x"><option>F</option></optgroup>'
    const { instance, events, click, values } = create(groups, { maxOptionsText: (total, group) => [`T${total}`, `G${group}`] })
    instance.show()
    for (const index of [0, 1, 2, 3, 4, 5]) click(index)
    expect(values()).toEqual(['A', 'B', 'E', 'F'])
    expect(instance._menu.querySelector('.super-select-notice').textContent).toBe('G2')
    expect(events.filter(([name]) => name.startsWith('max'))).toEqual([['maxReachedGrp', null]])
    instance.dispose()
    const both = create('<optgroup label="G" data-super-select-max-options="1"><option selected>A</option><option>B</option></optgroup><option>C</option>', { maxOptions: 1, maxOptionsText: 'Basta {n}' })
    both.instance.show()
    both.click(2)
    expect(both.values()).toEqual(['C'])
    expect(both.instance._maxText(1, 3)).toBe('Basta 3')
  })

  it('formats the button: values, static, count, count > N, and the hidden count of the name', () => {
    const options = '<option selected>A</option><option selected>B</option><option selected>C</option><option hidden>X</option>'
    const formats = [['values', 'A, B, C'], ['static', 'Nothing selected'], ['count', '3 items selected'], ['count > 2', '3 items selected'], ['count > 3', 'A, B, C']]
    for (const [format, expected] of formats) {
      const { instance, text } = create(options, { selectedTextFormat: format })
      expect(text(), format).toBe(expected)
      instance.dispose()
    }
    const { instance, select, text } = create(options, { countSelectedText: '{count} of {total}', selectedTextFormat: 'count' })
    expect([text(), document.getElementById(instance._ids.count).textContent]).toEqual(['3 of 3', '3 of 3'])
    expect(instance._toggle.getAttribute('aria-labelledby')).toBe(`${document.querySelector('label').id} ${instance._ids.count}`)
    select.options[1].selected = false
    select.options[2].selected = false
    instance.render()
    expect([text(), instance._countText(1, 3)]).toEqual(['A', '1 of 3'])
    expect(() => create(options, { selectedTextFormat: 'counter' })).toThrow(/"selectedTextFormat"/)
    expect(() => create(options, { maxOptions: true })).toThrow(/"maxOptions"/)
  })

  it('selects and deselects all with the actions, Ctrl+A and the methods, with one change', () => {
    const { instance, events, values } = create('<option value="a">A</option><option value="b" disabled>B</option><option value="c">C</option>',
      { actionsBox: true, doneButton: true, selectAllText: 'Tutto', deselectAllText: 'Niente', doneButtonText: 'Chiudi' })
    instance.show()
    const button = name => [...instance._menu.querySelectorAll('button')].find(node => node.textContent === name)
    button('Tutto').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(values()).toEqual(['a', 'c'])
    button('Niente').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(values()).toEqual([])
    const ctrlA = () => instance._toggle.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true }))
    ctrlA()
    expect(values()).toEqual(['a', 'c'])
    ctrlA()
    expect(values()).toEqual([])
    expect(events.filter(([name]) => name === 'change')).toHaveLength(4)
    expect(events.find(([name]) => name === 'changed')).toEqual(['changed', []])
    button('Chiudi').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(instance._isShown()).toBe(false)
    instance._source.disabled = true
    expect(instance.selectAll()).toBe(false)
  })

  it('stops select all at maxOptions and emits the event once', () => {
    const { instance, events, values } = create('<option>A</option><option>B</option><option>C</option>', { maxOptions: 2, liveSearch: true })
    instance.show()
    expect(instance.selectAll()).toBe(true)
    expect(values()).toEqual(['A', 'B'])
    expect(events.filter(([name]) => name === 'maxReached')).toHaveLength(1)
    // With text in the search field, Ctrl+A belongs to the text.
    instance._search.value = 'a'
    const event = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true })
    instance._search.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    instance._search.value = ''
    instance._search.dispatchEvent(new KeyboardEvent('keydown', { key: 'A', metaKey: true, bubbles: true, cancelable: true }))
    expect(values()).toEqual(['A', 'B'])
  })
})
