import { describe, expect, it } from 'vitest'
import { firstEnabled, isTypeaheadKey, lastEnabled, navigate, nextEnabled, pageEnabled, typeahead } from '../../js/src/dropdown/keyboard.js'
import { foldText, startsWithText } from '../../js/src/util/search.js'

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
