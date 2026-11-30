// @vitest-environment jsdom
// Forms, value from scripts and lifecycle (#5) without a browser: val, refresh, update,
// setStyle, enable/disable, validation, reset, removal while open and dispose.
import { afterEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'

const setup = html => {
  document.body.innerHTML = `<form id="form"><select id="field" name="field">${html}</select><button>Invia</button></form><div id="other"></div>`
  return document.getElementById('field')
}

afterEach(() => {
  for (const node of document.querySelectorAll('select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe('value and configuration from scripts', () => {
  it('reads and writes the value with val(), single and multiple', () => {
    const select = setup('<option value="a">A</option><option value="b">B</option>')
    const instance = new SuperSelect(select)
    const changes = []
    select.addEventListener('changed.super-select', event => changes.push(event.previousValue))
    expect([instance.val(), instance.val('b'), instance.val(['a', 'b'])]).toEqual(['a', 'b', 'a'])
    expect(changes).toEqual(['a', 'b'])
    instance.dispose()
    select.multiple = true
    const many = new SuperSelect(select)
    expect([many.val(['b', 'x']), many.val('a'), many.val()]).toEqual([['b'], ['a'], ['a']])
    many.dispose()
    expect(many.val()).toBeUndefined()
  })

  it('refreshes, updates (rejecting invalid configurations and mode changes) and sets the style', () => {
    const select = setup('<option value="a">A</option>')
    const instance = new SuperSelect(select, { style: 'one' })
    select.add(new Option('B', 'b'))
    let refreshed = 0
    select.addEventListener('refreshed.super-select', () => refreshed++)
    expect(instance.refresh()).toBe(true)
    expect([instance._options.length, refreshed]).toEqual([2, 1])
    expect(instance.update({ header: 'Titolo' })).toBe(true)
    expect(instance._menu.querySelector('.super-select-header').textContent).toContain('Titolo')
    expect(() => instance.update({ size: -1 })).toThrow(RangeError)
    expect(() => instance.update({ remote: { url: '/search' } })).toThrow(/cannot change the mode/)
    expect(instance._config.header).toBe('Titolo')
    instance.setStyle('two', 'add')
    instance.setStyle('one', 'remove')
    expect(instance._toggle.className).toBe('super-select-toggle two')
    instance.setStyle()
    expect(instance._toggle.className).toBe('super-select-toggle two')
    instance.setStyle('three')
    expect(instance._config.style).toBe('three')
    // A mode without an interface yet (#9).
    const autocomplete = new SuperSelect(Object.assign(document.createElement('input'), { type: 'text' }), { autocomplete: true })
    expect([autocomplete.refresh(), autocomplete.setStyle('x'), autocomplete.val()]).toEqual([false, undefined, ''])
  })
})

describe('form and state', () => {
  it('enables and disables, also with a disabled fieldset, and closes the open menu', () => {
    const select = setup('<option>A</option>')
    const instance = new SuperSelect(select)
    instance.show()
    expect(instance.disable()).toBe(true)
    expect([instance._isShown(), instance._toggle.disabled, select.disabled, instance._element.classList.contains('super-select-disabled')]).toEqual([false, true, true, true])
    instance.enable()
    expect(instance._toggle.disabled).toBe(false)
    const fieldset = document.createElement('fieldset')
    fieldset.disabled = true
    document.getElementById('form').append(fieldset)
    fieldset.append(instance._element)
    instance.render()
    expect(instance._toggle.disabled).toBe(true)
    instance.dispose()
    expect([instance.enable(), instance.disable()]).toEqual([false, false])
  })

  it('shows the native validity after invalid, the classes of the application, and follows the reset', () => {
    vi.useFakeTimers()
    const select = setup('<option value="">-</option><option value="a">A</option><option value="b" selected>B</option>')
    select.required = true
    select.classList.add('is-valid')
    const instance = new SuperSelect(select)
    const feedback = instance._element.querySelector('.super-select-feedback')
    expect(instance._element.classList.contains('super-select-is-valid')).toBe(true)
    instance.val('')
    select.dispatchEvent(new Event('invalid'))
    expect([instance._element.classList.contains('super-select-is-invalid'), instance._toggle.getAttribute('aria-invalid'), feedback.hidden, feedback.textContent])
      .toEqual([true, 'true', false, select.validationMessage])
    instance.val('a')
    expect([instance._element.classList.contains('super-select-is-invalid'), feedback.hidden]).toEqual([false, true])
    select.classList.replace('is-valid', 'is-invalid')
    instance.render()
    expect(instance._toggle.getAttribute('aria-invalid')).toBe('true')
    select.classList.remove('is-invalid')
    instance.show()
    document.getElementById('form').reset()
    vi.runAllTimers()
    expect([select.value, instance._toggle.querySelector('.super-select-value').textContent, instance._isShown()]).toEqual(['b', 'B', false])
    const prevented = new Event('reset', { cancelable: true })
    prevented.preventDefault()
    instance.val('a')
    document.getElementById('form').dispatchEvent(prevented)
    vi.runAllTimers()
    expect(instance._toggle.querySelector('.super-select-value').textContent).toBe('A')
  })

  it('mobile() switches to the native menu on touch screens, as the option', () => {
    const select = setup('<option>A</option>')
    const native = window.matchMedia
    window.matchMedia = query => ({ matches: query === '(pointer: coarse)', media: query })
    try {
      const instance = new SuperSelect(select)
      expect(instance._element.classList.contains('super-select-mobile')).toBe(false)
      expect(instance.mobile()).toBe(true)
      expect([instance._config.mobile, instance._element.classList.contains('super-select-mobile'), instance._toggle.tabIndex, instance.show()]).toEqual([true, true, -1, false])
      expect([select.hasAttribute('tabindex'), select.hasAttribute('aria-hidden')]).toEqual([false, false])
      // The remote search has no native menu: its results are not in the <select>.
      const remote = new SuperSelect(document.createElement('select'), { remote: { url: '/search' } })
      expect([remote.mobile(), remote._mobileActive]).toEqual([true, false])
      const tags = new SuperSelect(Object.assign(document.createElement('input'), { type: 'text' }), { tags: true })
      expect(tags.mobile()).toBe(false)
    } finally {
      window.matchMedia = native
    }
  })

  it('passes tabindex and autofocus to the button and gives them back', () => {
    const select = setup('<option>A</option>')
    select.tabIndex = 4
    select.autofocus = true
    const instance = new SuperSelect(select)
    expect([instance._toggle.getAttribute('tabindex'), instance._toggle.autofocus, select.tabIndex]).toEqual(['4', true, -1])
    instance.dispose()
    expect(select.getAttribute('tabindex')).toBe('4')
  })

  it('closes the open menu when the field leaves the page or is disabled from outside', async () => {
    const select = setup('<option>A</option>')
    const instance = new SuperSelect(select, { container: '#other' })
    instance.show()
    document.getElementById('form').remove()
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve))
    expect(instance._isShown()).toBe(false)
    document.getElementById('other').append(instance._element)
    instance.show()
    select.setAttribute('disabled', '')
    await new Promise(resolve => setTimeout(resolve))
    expect([instance._isShown(), instance._toggle.disabled]).toEqual([false, true])
    instance.dispose()
    expect(instance._watcher).toBeNull()
  })
})
