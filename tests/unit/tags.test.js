import { describe, expect, it } from 'vitest'
import { createAccessors, findItem, hasSeparator, joinValues, normalizeTags, separatorsOf, splitText, splitValue, TagsDefault } from '../../js/src/tags/parse.js'

// Pure logic of the tags (#8): options, split of the text, accessors and duplicates.
describe('options of the tags', () => {
  it('fills the defaults of bootstrap-tagsinput, with the keys as KeyboardEvent.key', () => {
    expect(normalizeTags(true)).toMatchObject({ confirmKeys: ['Enter', ','], delimiter: ',', freeInput: true, addOnBlur: true, allowDuplicates: false, trimValue: false, maxTags: null })
    expect(Object.keys(normalizeTags({}))).toEqual(Object.keys(TagsDefault))
    // `delimiterRegex` from the markup is the text of a RegExp.
    expect(normalizeTags({ delimiterRegex: '[,;]' }).delimiterRegex).toEqual(/[,;]/)
    expect(normalizeTags({ delimiterRegex: /\s+/ }).delimiterRegex).toEqual(/\s+/)
  })

  it('rejects unknown options and values that are not allowed', () => {
    for (const [options, message] of [
      [{ maxTag: 2 }, /"tags.maxTag" must be a known option/],
      [{ maxTags: 0 }, /"tags.maxTags"/],
      [{ maxChars: 2.5 }, /"tags.maxChars"/],
      [{ confirmKeys: [13] }, /"tags.confirmKeys"/],
      [{ confirmKeys: 'Enter' }, /"tags.confirmKeys"/],
      [{ tokenSeparators: [''] }, /"tags.tokenSeparators"/],
      [{ delimiter: '' }, /"tags.delimiter"/],
      [{ delimiterRegex: '[' }, /"tags.delimiterRegex" must be a valid regular expression/],
      [{ delimiterRegex: 3 }, /"tags.delimiterRegex"/],
      [{ itemValue: '' }, /"tags.itemValue"/],
      [{ tagClass: 3 }, /"tags.tagClass"/],
      [{ items: 'a,b' }, /"tags.items"/],
      [{ freeInput: 'yes' }, /"tags.freeInput"/],
      [{ createTag: 'x' }, /"tags.createTag"/]
    ]) {
      expect(() => normalizeTags(options)).toThrow(message)
    }
  })
})

describe('split and join of the values', () => {
  it('splits the value of an <input> with delimiter or delimiterRegex, without empty values', () => {
    expect(splitValue('a,b,,c')).toEqual(['a', 'b', 'c'])
    expect(splitValue(' a , b ', { trimValue: true })).toEqual(['a', 'b'])
    expect(splitValue(' a , b ')).toEqual([' a ', ' b '])
    expect(splitValue('a;b|c', { delimiterRegex: /[;|]/ })).toEqual(['a', 'b', 'c'])
    expect(splitValue('a - b', { delimiter: ' - ' })).toEqual(['a', 'b'])
    expect(splitValue('')).toEqual([])
    expect(joinValues(['a', 'b'], ';')).toEqual('a;b')
  })

  it('splits a typed or pasted text with tokenSeparators, delimiter and the confirm keys that write a character', () => {
    const separators = separatorsOf({ tokenSeparators: [';', '.'], delimiter: ',', confirmKeys: ['Enter', ',', ' '] })
    expect(separators).toEqual([';', '.', ',', ' '])
    expect(splitText('uno, due;tre.quattro  cinque', separators)).toEqual(['uno', 'due', 'tre', 'quattro', 'cinque'])
    expect(splitText('a+b', ['+'])).toEqual(['a', 'b'])
    expect(splitText('solo', [])).toEqual(['solo'])
    expect([hasSeparator('a;b', separators), hasSeparator('ab', separators)]).toEqual([true, false])
  })
})

describe('items', () => {
  it('reads strings, objects of select2 and of the Manager, field names and functions', () => {
    const plain = createAccessors(normalizeTags({}))
    expect([plain.value('a'), plain.text('a'), plain.title('a'), plain.tagClass('a')]).toEqual(['a', 'a', null, ''])
    expect([plain.value({ id: 3, text: 'Tre' }), plain.text({ id: 3, text: 'Tre' })]).toEqual(['3', 'Tre'])
    expect([plain.value({ value: 'v', label: 'L' }), plain.text({ value: 'v', label: 'L' })]).toEqual(['v', 'L'])
    const fields = createAccessors(normalizeTags({ itemValue: 'code', itemText: 'name', itemTitle: 'hint', tagClass: item => `badge-${item.code}` }))
    const item = { code: 'it', name: 'Italia', hint: 'Paese' }
    expect([fields.value(item), fields.text(item), fields.title(item), fields.tagClass(item)]).toEqual(['it', 'Italia', 'Paese', 'badge-it'])
    // Missing fields: the value is empty, the text falls back on the value.
    expect([fields.value({}), fields.text({ code: 'x' }), fields.title({})]).toEqual(['', 'x', null])
    const functions = createAccessors(normalizeTags({ itemValue: entry => entry.id * 2, tagClass: 'badge' }))
    expect([functions.value({ id: 2 }), functions.tagClass({})]).toEqual(['4', 'badge'])
  })

  it('finds the last item with the same value, as bootstrap-tagsinput removes it', () => {
    const value = item => String(item.id)
    const items = [{ id: 1 }, { id: 2 }, { id: 1 }]
    expect([findItem(items, '1', value), findItem(items, '2', value), findItem(items, '3', value)]).toEqual([2, 1, -1])
  })
})
