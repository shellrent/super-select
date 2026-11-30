// @vitest-environment jsdom
// The DOM logic of the dropdown (#2) without a browser: reading the <select>, building the
// nodes, configuration, choice, keyboard and dispose. Layout, positioning, top layer and
// real input are verified by tests/browser/dropdown.spec.js.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flattenOptions, readEntries } from '../../js/src/dropdown/model.js'
import { cleanHtml, createMenu, createToggle, fillLabel, renderList } from '../../js/src/dropdown/view.js'
import { DefaultAllowlist } from '../../js/src/util/sanitizer.js'
import SuperSelect from '../../js/src/super-select.js'

const ids = { toggle: 't', menu: 'm', listbox: 'l', option: 'o-', group: 'g-', labelledBy: 'label', label: null, multiple: false }
const config = { ...SuperSelect.Default }
const select = html => {
  document.body.innerHTML = `<label for="field">Campo</label><select id="field">${html}</select><button id="after">Dopo</button>`
  return document.getElementById('field')
}
const keydown = (target, key, options = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }))

afterEach(() => {
  for (const node of document.querySelectorAll('select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe('reading the <select>', () => {
  it('returns options, groups and dividers, never two dividers in a row', () => {
    const entries = readEntries(select(`
      <option data-super-select-divider></option>
      <option value="a" class="first" style="color: red" title="A!" data-super-select-subtext="sub" data-super-select-icon="star" data-super-select-tokens="alpha">A</option>
      <optgroup label="G1" class="group" data-super-select-subtext="g" data-super-select-icon="folder">
        <option value="b">B</option><option data-super-select-divider="true"></option><option value="c" data-super-select-content="<b>C</b>">C</option>
        <option data-super-select-divider></option>
      </optgroup>
      <option data-super-select-divider></option>
      <optgroup label="G2" disabled><option value="d">D</option></optgroup>
      <optgroup label="Empty"><option hidden>X</option></optgroup>
      <option value="e" data-super-select-divider="false">E</option>
      <option data-super-select-divider></option>`))
    expect(entries.map(entry => entry.type === 'group' ? [entry.label, entry.options.map(item => item.text ?? '-')] : entry.text ?? '-'))
      .toEqual(['A', '-', ['G1', ['B', '-', 'C']], '-', ['G2', ['D']], '-', 'E'])
    const [a, , g1, , g2] = entries
    expect(a).toMatchObject({ index: 1, position: 0, title: 'A!', subtext: 'sub', icon: 'star', tokens: 'alpha', className: 'first', style: 'color: red', disabled: false, group: null })
    expect(g1).toMatchObject({ id: 1, subtext: 'g', icon: 'folder', className: 'group', disabled: false })
    expect(g1.options[2]).toMatchObject({ content: '<b>C</b>', className: 'group', group: 1, position: 2 })
    expect(g2.options[0].disabled).toBe(true)
    expect(flattenOptions(entries).map(entry => entry.text)).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('leaves out hidden options, the placeholder option and, with hideDisabled, the disabled ones', () => {
    const field = select('<option value="">-</option><option value="a" disabled>A</option><optgroup label="G" disabled><option>B</option></optgroup><option>C</option>')
    const texts = options => flattenOptions(options).map(entry => entry.text)
    expect(texts(readEntries(field, { skip: field.options[0] }))).toEqual(['A', 'B', 'C'])
    expect(texts(readEntries(field, { hideDisabled: true }))).toEqual(['-', 'C'])
  })
})

describe('building the nodes', () => {
  it('fills labels as text, with icon and subtext, or with sanitized HTML', () => {
    const target = document.createElement('span')
    fillLabel(target, { text: '<b>x</b>', icon: 'star big', subtext: 'sub' }, { ...config, iconBase: 'icon' })
    expect(target.innerHTML).toBe('<i class="icon star big super-select-icon" aria-hidden="true"></i> <span class="super-select-text">&lt;b&gt;x&lt;/b&gt;</span> <small class="super-select-subtext">sub</small>')
    fillLabel(target, { text: 'x', content: '<b onclick="x()">x</b><script>1</script>' }, config)
    expect(target.innerHTML).toBe('<b>x</b>')
    fillLabel(target, { text: 'x', content: '<b>x</b>', icon: 'star', subtext: 's' }, config, { html: false, showIcon: false, showSubtext: false })
    expect(target.innerHTML).toBe('<span class="super-select-text">x</span>')
    expect(cleanHtml('<u onclick="x()">u</u>', { ...config, sanitize: false })).toBe('<u onclick="x()">u</u>')
    expect(cleanHtml('<u>u</u><b>b</b>', { ...config, allowList: { b: [] } })).toBe('<b>b</b>')
    expect(cleanHtml('<u>u</u>', { ...config, allowList: undefined })).toBe('<u>u</u>')
    expect(cleanHtml('<u>u</u>', { ...config, sanitizeFn: html => html.toUpperCase() })).toBe('<U>U</U>')
    expect(DefaultAllowlist.b).toEqual([])
  })

  it('creates a combobox button and a listbox menu with an optional header', () => {
    const toggle = createToggle(ids)
    expect([toggle.type, toggle.id, toggle.getAttribute('role'), toggle.getAttribute('aria-controls'), toggle.children.length]).toEqual(['button', 't', 'combobox', 'l', 2])
    const plain = createMenu(ids, config, { close: 'Chiudi' })
    expect(plain.innerHTML).toBe('<div class="super-select-listbox" id="l" role="listbox" tabindex="-1" aria-labelledby="label"></div>')
    const named = createMenu({ ...ids, labelledBy: '', label: 'Nome', multiple: true }, { ...config, header: 'Titolo' }, { close: 'Chiudi' })
    expect(named.querySelector('.super-select-header').textContent).toBe('Titolo')
    expect(named.querySelector('.super-select-close').getAttribute('aria-label')).toBe('Chiudi')
    expect([...named.querySelector('[role="listbox"]').attributes].map(item => `${item.name}=${item.value}`))
      .toEqual(['class=super-select-listbox', 'id=l', 'role=listbox', 'tabindex=-1', 'aria-label=Nome', 'aria-multiselectable=true'])
  })

  it('renders groups, dividers and options, with the text of the option as the name of HTML options', () => {
    const field = select('<option value="a" disabled>A</option><optgroup label="G" disabled data-super-select-icon="i"><option value="b" data-super-select-content="<b>B</b>">B</option><option data-super-select-divider></option><option>C</option></optgroup>')
    const listbox = document.createElement('div')
    const nodes = renderList(listbox, readEntries(field), { ...config, tickIcon: 'ok', iconBase: 'x' }, ids)
    expect(nodes.map(node => [node.id, node.getAttribute('aria-label'), node.getAttribute('aria-disabled'), node.lastChild.className])).toEqual([
      ['o-0', null, 'true', 'x ok super-select-tick'],
      ['o-1', null, 'true', 'x ok super-select-tick'],
      // The ids follow the index of the option in the <select>, dividers included.
      ['o-3', null, 'true', 'x ok super-select-tick']
    ])
    const group = listbox.querySelector('[role="group"]')
    expect([group.getAttribute('aria-labelledby'), group.getAttribute('aria-disabled'), group.querySelectorAll('.super-select-divider[aria-hidden="true"]').length, listbox.querySelector('#g-1').textContent])
      .toEqual(['g-1', 'true', 1, ' G'])
  })
})

describe('SuperSelect dropdown', () => {
  it('validates the options of the dropdown', () => {
    select('<option>A</option>')
    for (const [options, message] of [
      [{ size: 0 }, /"size"/], [{ size: 'big' }, /"size"/], [{ display: 'none' }, /"display"/],
      [{ dropdownAlignRight: 'left' }, /"dropdownAlignRight"/], [{ width: true }, /"width"/],
      [{ windowPadding: [1, 2, 3, 4, 5] }, /"windowPadding"/], [{ windowPadding: ['1'] }, /"windowPadding"/],
      [{ container: '#missing' }, /"container"/]
    ]) {
      expect(() => new SuperSelect('#field', options)).toThrow(message)
    }
    expect(document.querySelector('.super-select')).toBeNull()
    const instance = new SuperSelect('#field', { container: true, size: 3, windowPadding: [10, 0], display: 'dynamic', width: '10rem' })
    expect(instance._config.container).toBe(document.body)
    expect(instance._menu.parentElement).toBe(document.body)
    expect(instance._element.style.width).toBe('10rem')
  })

  it('wraps the <select>, chooses with the keyboard and gives everything back on dispose', () => {
    vi.useFakeTimers()
    const field = select('<option value="a">Alfa</option><option value="b" disabled>Beta</option><option value="c">Gamma</option><option value="d">Delta</option>')
    field.className = 'layout form-control'
    const seen = []
    for (const name of ['show', 'shown', 'hide', 'hidden', 'changed', 'rendered', 'loaded']) {
      field.addEventListener(`${name}.super-select`, event => seen.push(`${name}:${event.reason ?? event.clickedIndex ?? ''}`))
    }
    field.addEventListener('change', () => seen.push(`change:${field.value}`))
    const instance = new SuperSelect(field)
    vi.runAllTimers()
    const { _element: host, _toggle: toggle } = instance
    expect(host.className).toBe('super-select super-select-dropdown layout')
    expect(toggle.getAttribute('aria-labelledby')).toBe(document.querySelector('label').id)
    expect(toggle.textContent).toBe('Alfa')

    keydown(toggle, 'ArrowDown')
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    keydown(toggle, 'ArrowDown')
    expect(toggle.getAttribute('aria-activedescendant')).toBe(instance._list.node(2).id)
    keydown(toggle, 'End')
    keydown(toggle, 'Home')
    keydown(toggle, 'PageDown')
    keydown(toggle, 'g')
    keydown(toggle, 'Enter')
    expect(field.value).toBe('c')
    expect(toggle.textContent).toBe('Gamma')
    expect(instance._list.node(2).getAttribute('aria-selected')).toBe('true')

    keydown(toggle, ' ')
    keydown(toggle, 'ArrowUp', { altKey: true })
    keydown(toggle, 'x')
    keydown(toggle, 'Escape')
    keydown(toggle, 'Tab')
    expect(seen).toEqual(['rendered:', 'loaded:', 'show:keyboard', 'shown:keyboard', 'change:c', 'changed:2', 'hide:select', 'hidden:select',
      'show:keyboard', 'shown:keyboard', 'hide:select', 'hidden:select', 'show:keyboard', 'shown:keyboard', 'hide:escape', 'hidden:escape'])

    instance.dispose()
    expect(field.parentElement).toBe(document.body)
    expect([field.className, field.hasAttribute('tabindex'), field.hasAttribute('aria-hidden'), document.querySelector('label').hasAttribute('id')])
      .toEqual(['layout form-control', false, false, false])
    expect(document.querySelector('.super-select')).toBeNull()
  })

  it('handles clicks, the header, a multiple select and the changes made by scripts', () => {
    const field = select('<option value="a" selected>A</option><option value="b">B</option><option value="c" disabled>C</option>')
    field.multiple = true
    const instance = new SuperSelect(field, { header: 'Titolo', multipleSeparator: ' + ' })
    const { _toggle: toggle, _menu: menu } = instance
    toggle.click()
    const changed = []
    field.addEventListener('changed.super-select', event => changed.push([event.clickedIndex, event.isSelected, event.previousValue]))
    instance._list.node(1).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    instance._list.node(2).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    menu.querySelector('.super-select-header-text').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    instance._listbox.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }))
    instance._list.node(0).dispatchEvent(new MouseEvent('mousemove', { bubbles: true }))
    expect(instance._active).toBe(0)
    expect(toggle.textContent).toBe('A + B')
    expect(instance._isShown()).toBe(true)
    menu.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    menu.querySelector('.super-select-close').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(instance._isShown()).toBe(false)
    field.options[0].selected = false
    field.dispatchEvent(new Event('change'))
    expect(changed).toEqual([[1, true, ['a']], [null, null, null]])
    expect(toggle.textContent).toBe('B')
    for (const option of field.options) option.selected = false
    instance.render()
    expect([toggle.textContent, toggle.classList.contains('super-select-placeholder')]).toEqual(['Nothing selected', true])
    field.dispatchEvent(new Event('focus'))
    expect(document.activeElement).toBe(toggle)
  })

  it('keeps one menu open, closes on outside clicks and Tab, and ignores right clicks and other keys', () => {
    select('<option>A</option>')
    const other = document.createElement('select')
    other.innerHTML = '<option>B</option>'
    document.body.append(other)
    const first = new SuperSelect('#field')
    const second = new SuperSelect(other)
    first.show()
    second.show()
    expect([first._isShown(), second._isShown()]).toEqual([false, true])
    SuperSelect.clearMenus(new MouseEvent('click', { button: 2 }))
    SuperSelect.clearMenus(new KeyboardEvent('keyup', { key: 'a' }))
    expect(second._isShown()).toBe(true)
    second._toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(second._isShown()).toBe(false)
    second.show()
    document.getElementById('after').dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true }))
    expect(second._isShown()).toBe(false)
    expect([first.mode, second.toggle(), second.toggle(), second.hide()]).toEqual(['dropdown', true, true, false])
  })

  it('leaves the modes without an interface untouched and keeps the placeholder of a single select', () => {
    const field = select('<option value="a">A</option><option value="b">B</option>')
    field.title = 'Scegli'
    // The autocomplete has no interface yet (#9).
    const input = Object.assign(document.createElement('input'), { type: 'text' })
    document.body.append(input)
    const autocomplete = new SuperSelect(input, { autocomplete: true })
    expect([autocomplete.mode, autocomplete._toggle, input.parentElement === document.body, autocomplete.show(), autocomplete.hide(), autocomplete.render()])
      .toEqual(['autocomplete', null, true, false, false, undefined])
    autocomplete.dispose()
    const dropdown = new SuperSelect(field)
    expect([field.options.length, field.selectedIndex, dropdown._toggle.textContent]).toEqual([3, 0, 'Scegli'])
    field.disabled = true
    expect(dropdown.show()).toBe(false)
    dropdown.dispose()
    expect([field.options.length, field.value]).toEqual([2, 'a'])
  })
})
