import { describe, expect, it } from 'vitest'
import { firstEnabled, isTypeaheadKey, lastEnabled, navigate, nextEnabled, pageEnabled, typeahead } from '../../js/src/dropdown/keyboard.js'
import { createMatcher, filterEntries, foldText, searchTexts, startsWithText } from '../../js/src/util/search.js'

// Positions 0-6: the options in visual order; false = disabled.
const enabled = [false, true, true, false, true, true, false]

describe('dropdown keyboard navigation', () => {
  it('finds the first and the last enabled options', () => {
    expect([firstEnabled(enabled), lastEnabled(enabled)]).toEqual([1, 5])
    expect([firstEnabled([false]), lastEnabled([])]).toEqual([-1, -1])
  })

  it('moves with the arrows over the disabled options and cycles at the ends, as bootstrap-select', () => {
    expect(nextEnabled(enabled, 1, 1)).toBe(2)
    expect(nextEnabled(enabled, 2, 1)).toBe(4)
    expect(nextEnabled(enabled, 5, 1)).toBe(1)
    expect(nextEnabled(enabled, 1, -1)).toBe(5)
    expect(nextEnabled(enabled, -1, 1)).toBe(1)
    expect(nextEnabled(enabled, -1, -1)).toBe(5)
    expect(nextEnabled([false, false], 0, 1)).toBe(-1)
    expect(nextEnabled([true], 0, 1)).toBe(0)
  })

  it('moves a page at a time and stops at the ends', () => {
    const many = Array.from({ length: 30 }, (_, index) => index % 5 !== 0)
    expect(pageEnabled(many, 1, 10)).toBe(13)
    expect(pageEnabled(many, 28, 10)).toBe(29)
    expect(pageEnabled(many, 13, -10)).toBe(1)
    // Without an active option the first (or last) enabled one counts as the first step.
    expect(pageEnabled(many, -1, 10)).toBe(12)
    expect(pageEnabled(many, -1, -10)).toBe(18)
  })

  it('maps the navigation keys and ignores the others', () => {
    expect(['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp', 'Enter', 'a'].map(key => navigate(enabled, 2, key, 2)))
      .toEqual([4, 1, 1, 5, 5, 1, null, null])
  })

  it('selects by typing: the same letter cycles, several letters search the start of the text, accents are ignored', () => {
    const texts = ['Ancona', 'Bari', 'Bergamo', 'Brindisi', 'Bolzano', 'Èboli', 'Bologna']
    const all = texts.map(text => text !== 'Bolzano')
    expect(typeahead(texts, all, 'b', -1)).toBe(1)
    expect(typeahead(texts, all, 'b', 1)).toBe(2)
    expect(typeahead(texts, all, 'bb', 2)).toBe(3)
    expect(typeahead(texts, all, 'b', 6)).toBe(1)
    expect(typeahead(texts, all, 'bo', 1)).toBe(6)
    expect(typeahead(texts, all, 'eb', -1)).toBe(5)
    expect(typeahead(texts, all, 'z', 0)).toBe(-1)
    expect(typeahead(texts, all, 'b', 4)).toBe(1)
  })

  it('recognizes the keys that type a character', () => {
    expect(isTypeaheadKey({ key: 'a' })).toBe(true)
    expect(isTypeaheadKey({ key: 'è' })).toBe(true)
    expect(isTypeaheadKey({ key: ' ' })).toBe(true)
    expect(isTypeaheadKey({ key: 'Enter' })).toBe(false)
    expect(isTypeaheadKey({ key: 'a', ctrlKey: true })).toBe(false)
    expect(isTypeaheadKey({ key: 'a', metaKey: true })).toBe(false)
  })
})

describe('text comparison', () => {
  it('compares without case and accents, unless accents are kept', () => {
    expect(foldText('Èboli Città')).toBe('eboli citta')
    expect(foldText('Èboli', { accents: true })).toBe('èboli')
    expect(foldText(null)).toBe('')
    expect(startsWithText('  Perù', 'peru')).toBe(true)
    expect(startsWithText('Perù', 'peru', { accents: true })).toBe(false)
  })
})

describe('live search', () => {
  const entry = (text, extra = {}) => ({ type: 'option', text, ...extra })

  it('searches the text, the HTML without tags, the subtext and every token, not the group', () => {
    expect(searchTexts(entry('Italia', { subtext: 'IT', tokens: 'roma  milano' }))).toEqual(['Italia', 'IT', 'roma', 'milano'])
    expect(searchTexts(entry('Francia', { content: '<b>Francia</b> <small>FR</small>' }))).toEqual(['Francia FR'])
    expect(searchTexts(entry(''))).toEqual([])
  })

  it('finds the query anywhere or at the start, without case and, by default, without accents', () => {
    const città = entry('Città di Castello', { tokens: 'umbria perugia', subtext: 'PG' })
    const find = (query, options) => createMatcher(query, options)(città)
    expect([find('CASTELLO'), find('citta'), find('città'), find('pg'), find('rugia')]).toEqual([true, true, true, true, true])
    expect([find('citta', { normalize: false }), find('città', { normalize: false })]).toEqual([false, true])
    expect([find('castello', { style: 'startsWith' }), find('citt', { style: 'startsWith' }), find('peru', { style: 'startsWith' }), find('umb', { style: 'startsWith' })])
      .toEqual([false, true, true, true])
    expect([find(''), find('   '), find('xyz')]).toEqual([true, true, false])
    expect(città.searchFolded).toEqual(['citta di castello', 'pg', 'umbria', 'perugia'])
  })

  it('keeps the groups with matches and the dividers between the remaining entries', () => {
    const divider = { type: 'divider' }
    const entries = [
      entry('Alfa'), divider,
      { type: 'group', label: 'G1', options: [entry('Beta'), divider, entry('Gamma')] }, divider,
      { type: 'group', label: 'G2', options: [entry('Delta')] }, divider,
      entry('Epsilon')
    ]
    const shape = list => list.map(item => item.type === 'group' ? [item.label, shape(item.options)] : item.text ?? '-')
    const search = query => shape(filterEntries(entries, createMatcher(query)))
    expect(search('')).toEqual(['Alfa', '-', ['G1', ['Beta', '-', 'Gamma']], '-', ['G2', ['Delta']], '-', 'Epsilon'])
    expect(search('a')).toEqual(['Alfa', '-', ['G1', ['Beta', '-', 'Gamma']], '-', ['G2', ['Delta']]])
    expect(search('gam')).toEqual([['G1', ['Gamma']]])
    expect(search('lon')).toEqual(['Epsilon'])
    expect(search('zz')).toEqual([])
  })
})
