import { describe, expect, it } from 'vitest'
import { resolveMode } from '../../js/src/util/mode.js'

const select = { localName: 'select', multiple: false }
const multiple = { localName: 'select', multiple: true }
const input = { localName: 'input', type: 'text' }

describe('mode resolution', () => {
  it('chooses the mode from the element and the options, without a mode option', () => {
    expect(resolveMode(select)).toBe('dropdown')
    expect(resolveMode(multiple, {})).toBe('dropdown')
    expect(resolveMode(select, { remote: { url: '/search' } })).toBe('remote')
    expect(resolveMode(multiple, { remote: true })).toBe('remote')
    expect(resolveMode(input, { tags: true })).toBe('tags')
    expect(resolveMode(multiple, { tags: {} })).toBe('tags')
    expect(resolveMode(input, { autocomplete: { source: [] } })).toBe('autocomplete')
  })

  it('gives the suggestions to the tags when tags and autocomplete are both on', () => {
    expect(resolveMode(input, { tags: true, autocomplete: true })).toBe('tags')
    expect(resolveMode(multiple, { tags: true, autocomplete: {} })).toBe('tags')
  })

  it('treats false and null as options that are off', () => {
    expect(resolveMode(select, { remote: false, tags: null, autocomplete: false })).toBe('dropdown')
    expect(resolveMode(input, { tags: false, autocomplete: true })).toBe('autocomplete')
  })

  it('accepts the text-like input types only', () => {
    for (const type of ['text', 'search', 'email', 'url', 'tel']) {
      expect(resolveMode({ localName: 'input', type }, { tags: true })).toBe('tags')
    }
    for (const type of ['checkbox', 'hidden', 'number', 'date']) {
      expect(() => resolveMode({ localName: 'input', type }, { tags: true })).toThrow(/types text, search/)
    }
  })

  it.each([
    ['a single select with tags', select, { tags: true }, /needs an <input> or a <select multiple>/],
    ['tags with remote', multiple, { tags: true, remote: {} }, /cannot be combined/],
    ['a select with autocomplete', select, { autocomplete: true }, /"autocomplete" option needs an <input>/],
    ['an input with remote', input, { remote: {}, autocomplete: true }, /"remote" option needs a <select>/],
    ['an input without options', input, {}, /needs the "tags" or the "autocomplete" option/],
    ['another element', { localName: 'div' }, {}, /not <div>/],
    ['no element', null, {}, /not null/]
  ])('rejects %s with a TypeError', (_, element, options, message) => {
    expect(() => resolveMode(element, options)).toThrow(TypeError)
    expect(() => resolveMode(element, options)).toThrow(message)
  })
})
