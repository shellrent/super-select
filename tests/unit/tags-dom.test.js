// @vitest-environment jsdom
// The tags mode (#8) without layout: value, keyboard, paste, limits, duplicates, objects,
// <select multiple>, API, events and form. Real input and layout are in tags.spec.js.
import { afterEach, describe, expect, it, vi } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'

const setup = (field = '<input id="labels" name="labels" type="text" value="priorità,rinnovo">') => {
  document.body.innerHTML = `<form id="form"><label for="labels">Etichette</label>${field}<button id="submit">Invia</button></form>`
  return document.getElementById('labels')
}
const create = (element, tags = true, options = {}) => new SuperSelect(element, { locale: 'it', tags, ...options })
const key = (target, name, init = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }))
const type = (instance, text, confirm = 'Enter') => {
  const input = instance.input()
  input.value = text
  return key(input, confirm)
}
const texts = instance => [...instance._tagList.querySelectorAll('.super-select-tag-text')].map(node => node.textContent)
const record = (element, names) => {
  const events = []
  for (const name of names) element.addEventListener(`${name}.super-select`, event => events.push([name, event.item ?? null, event.initial ?? null]))
  return events
}
const paste = (input, text) => {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  event.clipboardData = { getData: () => text }
  input.dispatchEvent(event)
  return event
}

afterEach(() => {
  for (const node of document.querySelectorAll('input, select')) SuperSelect.getInstance(node)?.dispose()
  document.body.replaceChildren()
})

describe('tags on an <input>', () => {
  it('builds the field around the hidden <input>, with a named list and a text input with the label', () => {
    const element = setup()
    const instance = create(element)
    const host = instance._element
    expect([instance.mode, host.classList.contains('super-select-tags'), element.parentElement, element.classList.contains('super-select-native')]).toEqual(['tags', true, host, true])
    expect(texts(instance)).toEqual(['priorità', 'rinnovo'])
    const input = instance.input()
    expect(input.getAttribute('aria-labelledby')).toBe(document.querySelector('label').id)
    expect(instance._tagList.getAttribute('aria-labelledby')).toBe(`${document.querySelector('label').id} ${instance._ids.tagListName}`)
    expect(document.getElementById(instance._ids.tagListName).textContent).toBe('tag inseriti')
    expect([...host.querySelectorAll('.super-select-tag-remove')].map(button => button.getAttribute('aria-label'))).toEqual(['Rimuovi priorità', 'Rimuovi rinnovo'])
    // A click on the label moves the focus to the text input.
    element.focus()
    expect(document.activeElement).toBe(input)
    instance.dispose()
    expect([element.parentElement.id, element.value, element.hasAttribute('class'), document.querySelector('.super-select')]).toEqual(['form', 'priorità,rinnovo', false, null])
  })

  it('adds with the confirm keys, without submitting the form, and writes the value joined by the delimiter', () => {
    const element = setup()
    const instance = create(element)
    const events = record(element, ['tagAdd', 'tagAdded', 'changed'])
    let changes = 0
    element.addEventListener('change', () => changes++)
    expect(type(instance, 'urgente')).toBe(false)
    expect(type(instance, 'nuovo', ',')).toBe(false)
    // Space is not a confirm key by default: it is typed.
    expect(type(instance, 'con spazio', ' ')).toBe(true)
    expect([texts(instance), element.value, changes, instance.input().value]).toEqual([['priorità', 'rinnovo', 'urgente', 'nuovo'], 'priorità,rinnovo,urgente,nuovo', 2, 'con spazio'])
    expect(events).toEqual([['tagAdd', 'urgente', null], ['changed', null, null], ['tagAdded', 'urgente', false], ['tagAdd', 'nuovo', null], ['changed', null, null], ['tagAdded', 'nuovo', false]])
    expect(instance._live.textContent).toBe('')
    // On an empty field Enter confirms nothing and does not submit; cancelConfirmKeysOnEmpty lets it go.
    instance.input().value = ''
    expect(key(instance.input(), 'Enter')).toBe(false)
    instance.update({ tags: { cancelConfirmKeysOnEmpty: true, confirmKeys: ['Enter', ' '], delimiter: ';' } })
    expect(key(instance.input(), 'Enter')).toBe(true)
    type(instance, 'dopo', ' ')
    expect(element.value).toBe('priorità;rinnovo;urgente;nuovo;dopo')
  })

  it('trims with trimValue, ignores empty text, refuses duplicates with a highlight and stops at maxTags', () => {
    vi.useFakeTimers()
    try {
      const element = setup('<input id="labels" value="">')
      const instance = create(element, { trimValue: true, maxTags: 2 })
      const events = record(element, ['maxReached'])
      type(instance, '  uno  ')
      type(instance, '   ')
      type(instance, 'uno')
      const existing = instance._tagList.children[0]
      expect([texts(instance), existing.classList.contains('super-select-tag-exists'), instance.input().value]).toEqual([['uno'], true, ''])
      vi.advanceTimersByTime(0)
      expect(instance._live.textContent).toBe('uno è già presente')
      vi.advanceTimersByTime(1000)
      expect(existing.classList.contains('super-select-tag-exists')).toBe(false)
      type(instance, 'due')
      type(instance, 'tre')
      vi.advanceTimersByTime(0)
      expect([texts(instance), events.length, instance._live.textContent, instance._element.classList.contains('super-select-tags-max')]).toEqual([['uno', 'due'], 1, 'Limite raggiunto (2 elementi max)', true])
      instance.remove('due')
      expect(instance._element.classList.contains('super-select-tags-max')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('allows duplicates and a custom onTagExists, and turns the text into a tag at maxChars', () => {
    const element = setup('<input id="labels" value="a">')
    const exists = vi.fn()
    const instance = create(element, { onTagExists: exists, maxChars: 3 })
    type(instance, 'a')
    expect(exists.mock.calls[0][1]).toBe(instance._tagList.children[0])
    instance.input().value = 'abc'
    expect(key(instance.input(), 'd')).toBe(false)
    expect(texts(instance)).toEqual(['a', 'abc'])
    instance.update({ tags: { allowDuplicates: true } })
    type(instance, 'a')
    expect(element.value).toBe('a,abc,a')
  })

  it('cancels tagAdd and tagRemove, and passes the reason', () => {
    const element = setup()
    const instance = create(element)
    element.addEventListener('tagAdd.super-select', event => event.preventDefault(), { once: true })
    type(instance, 'no')
    element.addEventListener('tagRemove.super-select', event => event.preventDefault(), { once: true })
    expect([instance.remove('priorità'), texts(instance)]).toEqual([false, ['priorità', 'rinnovo']])
    let reason
    element.addEventListener('tagRemoved.super-select', event => {
      reason = event.reason
    })
    instance._tagList.querySelector('.super-select-tag-remove').click()
    expect([texts(instance), reason, document.activeElement]).toEqual([['rinnovo'], 'click', instance.input()])
  })

  it('removes with Backspace and moves between the tags with the arrows, also in RTL', () => {
    const element = setup('<input id="labels" value="a,b,c">')
    const instance = create(element)
    const input = instance.input()
    input.focus()
    key(input, 'Backspace')
    expect(texts(instance)).toEqual(['a', 'b'])
    key(input, 'ArrowLeft')
    const buttons = () => [...instance._tagList.querySelectorAll('.super-select-tag-remove')]
    expect(document.activeElement).toBe(buttons()[1])
    key(document.activeElement, 'ArrowLeft')
    key(document.activeElement, 'ArrowLeft')
    expect(document.activeElement).toBe(buttons()[0])
    key(document.activeElement, 'ArrowRight')
    key(document.activeElement, 'ArrowRight')
    expect(document.activeElement).toBe(input)
    key(input, 'ArrowLeft')
    key(document.activeElement, 'Delete')
    expect([texts(instance), document.activeElement]).toEqual([['a'], input])
    key(input, 'ArrowLeft')
    key(document.activeElement, 'Backspace')
    expect([texts(instance), document.activeElement]).toEqual([[], input])
    instance.add('x')
    key(input, 'ArrowLeft')
    key(document.activeElement, 'Escape')
    expect(document.activeElement).toBe(input)
    // With text in the field the keys write in it.
    input.value = 'testo'
    expect([key(input, 'Backspace'), key(input, 'ArrowLeft')]).toEqual([true, true])
    instance.dispose()
    element.setAttribute('dir', 'rtl')
    document.body.setAttribute('dir', 'rtl')
    const rtl = create(element)
    rtl.input().focus()
    key(rtl.input(), 'ArrowRight')
    expect(document.activeElement).toBe(rtl._tagList.querySelector('.super-select-tag-remove'))
    document.body.removeAttribute('dir')
  })

  it('splits a pasted text, the text with tokenSeparators and the strings of add() into more tags', () => {
    const element = setup('<input id="labels" value="">')
    const instance = create(element, { tokenSeparators: [';'], confirmKeys: ['Enter', ',', ' '] })
    const input = instance.input()
    expect(paste(input, 'uno, due;tre\nquattro').defaultPrevented).toBe(true)
    expect(texts(instance)).toEqual(['uno', 'due', 'tre', 'quattro'])
    expect(paste(input, 'solo').defaultPrevented).toBe(false)
    input.value = 'cinque;sei;se'
    input.dispatchEvent(new Event('input'))
    expect([texts(instance).slice(-2), input.value]).toEqual([['cinque', 'sei'], 'se'])
    expect(type(instance, 'x', ';')).toBe(false)
    expect(instance.add('sette,otto')).toBe(true)
    expect(element.value).toBe('uno,due,tre,quattro,cinque,sei,x,sette,otto')
    instance.update({ tags: { tokenizer: text => text.split('|') } })
    paste(instance.input(), 'nove|dieci')
    expect(texts(instance).slice(-2)).toEqual(['nove', 'dieci'])
  })

  it('adds the text on blur with addOnBlur and focuses the text input on a click in the field', () => {
    const element = setup('<input id="labels" value="">')
    const instance = create(element)
    instance.input().value = 'blur'
    instance.input().dispatchEvent(new FocusEvent('blur'))
    expect(texts(instance)).toEqual(['blur'])
    instance._tagsField.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(document.activeElement).toBe(instance.input())
    instance.update({ tags: { addOnBlur: false } })
    instance.input().value = 'resta'
    instance.input().dispatchEvent(new FocusEvent('blur'))
    expect([texts(instance), instance.input().value]).toEqual([['blur'], 'resta'])
  })

  it('builds the items with createTag and places them with insertTag, as select2', () => {
    const element = setup('<input id="labels" value="b">')
    const instance = create(element, {
      createTag: ({ term }) => (term.startsWith('#') ? null : term.toUpperCase()),
      insertTag: (items, tag) => items.unshift(tag)
    })
    type(instance, '#no')
    type(instance, 'a')
    expect([texts(instance), element.value]).toEqual([['A', 'b'], 'A,b'])
    // An insertTag that breaks the list adds at the end; update() replaces the whole group.
    instance.update({ tags: { insertTag: items => items.splice(0) } })
    type(instance, 'c')
    expect(texts(instance)).toEqual(['A', 'b', 'c'])
  })

  it('works with objects: itemValue, itemText, itemTitle, tagClass, items, and free input only with createTag', () => {
    const element = setup('<input id="labels" value="">')
    const items = [{ code: 'it', name: 'Italia', hint: 'Europa' }, { code: 'fr', name: 'Francia' }]
    const instance = create(element, { itemValue: 'code', itemText: 'name', itemTitle: 'hint', tagClass: item => `badge-${item.code}`, items })
    const events = []
    // Listeners of the initial tags are on the document, as tagAdded arrives during the creation.
    expect([texts(instance), element.value]).toEqual([['Italia', 'Francia'], 'it,fr'])
    const tag = instance._tagList.children[0]
    expect([tag.title, tag.classList.contains('badge-it'), instance._tagList.children[1].hasAttribute('title')]).toEqual(['Europa', true, false])
    expect(type(instance, 'libero')).toBe(true)
    expect(texts(instance)).toHaveLength(2)
    expect(instance.add({ code: 'de', name: 'Germania' })).toBe(true)
    expect([instance.remove({ code: 'it' }), instance.items().map(item => item.code), instance.data().map(item => item.name)]).toEqual([true, ['fr', 'de'], ['Francia', 'Germania']])
    element.addEventListener('tagRemoved.super-select', event => events.push(event.item.code))
    expect([instance.removeAll(), events, element.value]).toEqual([true, ['fr', 'de'], ''])
  })

  it('emits tagAdded with initial for the tags of the creation, on the listeners of the document', () => {
    const element = setup()
    const initial = []
    const listener = event => initial.push([event.item, event.initial, event.reason])
    document.addEventListener('tagAdded.super-select', listener)
    create(element)
    document.removeEventListener('tagAdded.super-select', listener)
    expect(initial).toEqual([['priorità', true, 'initial'], ['rinnovo', true, 'initial']])
  })

  it('follows val(), a change made by a script and refresh(), and gives back the initial tags on reset', async () => {
    const element = setup()
    const instance = create(element)
    expect(instance.val(['x', 'y'])).toBe('x,y')
    expect(texts(instance)).toEqual(['x', 'y'])
    element.value = 'z'
    element.dispatchEvent(new Event('change'))
    expect(texts(instance)).toEqual(['z'])
    element.value = 'w,w'
    expect([instance.refresh(), texts(instance)]).toEqual([true, ['w']])
    document.getElementById('form').reset()
    await new Promise(resolve => setTimeout(resolve))
    expect([texts(instance), element.value]).toEqual([['priorità', 'rinnovo'], 'priorità,rinnovo'])
  })

  it('disables the field, reports required and sets style, focus and the methods of other modes', () => {
    const element = setup('<input id="labels" required value="">')
    const instance = create(element, true, { style: 'one' })
    element.dispatchEvent(new Event('invalid'))
    expect([instance._element.classList.contains('super-select-is-invalid'), instance.input().getAttribute('aria-invalid'), instance._feedback.hidden]).toEqual([true, 'true', false])
    instance.add('ok')
    expect([instance._element.classList.contains('super-select-is-invalid'), instance._feedback.hidden]).toEqual([false, true])
    instance.disable()
    expect([instance.input().disabled, instance._tagList.querySelector('button').disabled, instance._element.classList.contains('super-select-disabled')]).toEqual([true, true, true])
    expect(type(instance, 'bloccato')).toBe(true)
    instance.enable()
    instance.setStyle('two', 'add')
    expect(instance._tagsField.className).toBe('super-select-tags-field one two')
    instance.focus()
    expect([document.activeElement, instance.show(), instance.mobile(), instance.selectAll()]).toEqual([instance.input(), false, false, false])
    // The methods of the tags do nothing in the other modes.
    const select = Object.assign(document.createElement('select'), { innerHTML: '<option>A</option>' })
    document.body.append(select)
    const dropdown = new SuperSelect(select)
    expect([dropdown.add('a'), dropdown.remove('a'), dropdown.removeAll(), dropdown.items(), dropdown.input()]).toEqual([false, false, false, undefined, null])
  })
})

describe('tags on a <select multiple>', () => {
  const field = '<select id="labels" name="labels[]" multiple><option value="a" selected>Alfa</option><option value="b">Beta</option><option value="c" selected>Gamma</option></select>'

  it('starts from the chosen options and chooses or creates options for the new tags', () => {
    const element = setup(field)
    const instance = create(element)
    // The text of an option is shown for its value.
    expect(texts(instance)).toEqual(['Alfa', 'Gamma'])
    type(instance, 'b')
    type(instance, 'nuovo')
    expect([[...element.selectedOptions].map(option => option.value), element.options.length]).toEqual([['a', 'b', 'c', 'nuovo'], 4])
    expect([...new FormData(document.getElementById('form')).getAll('labels[]')]).toEqual(['a', 'b', 'c', 'nuovo'])
    // Removing a tag deselects its option; an option created for a tag goes away.
    instance.remove('nuovo')
    instance.remove('a')
    expect([[...element.selectedOptions].map(option => option.value), element.options.length]).toEqual([['b', 'c'], 3])
    document.getElementById('form').reset()
    return new Promise(resolve => setTimeout(resolve)).then(() => {
      expect([[...element.selectedOptions].map(option => option.value), texts(instance)]).toEqual([['a', 'c'], ['Alfa', 'Gamma']])
    })
  })

  it('keeps the objects of the options created for them', () => {
    const element = setup(field)
    const instance = create(element, { createTag: ({ term }) => ({ id: term.toLowerCase(), text: term }) })
    type(instance, 'Delta')
    instance.refresh()
    expect([texts(instance), instance.items().at(-1)]).toEqual([['Alfa', 'Gamma', 'Delta'], { id: 'delta', text: 'Delta' }])
  })
})
