import { describe, expect, it } from 'vitest'
import { getLabels, label, validateLabels } from '../../js/src/util/labels.js'

describe('interface labels', () => {
  it('selects Italian and falls back to English for other locales', () => {
    expect(getLabels({ locale: 'it-CH' }).noneSelected).toBe('Nessuna selezione')
    expect(getLabels({ locale: 'it' }).selectAll).toBe('Seleziona tutto')
    expect(getLabels({ locale: 'fr-FR' }).noneSelected).toBe('Nothing selected')
    expect(getLabels({ locale: 'en-US' }).noneResults).toBe('No results matched {query}')
  })

  it('replaces single keys with labels, isolated from later changes of the input object', () => {
    const input = { locale: 'it-IT', labels: { done: 'Chiudi il menu' } }
    const config = validateLabels(input)
    input.labels.done = 'Changed'
    expect(getLabels(config).done).toBe('Chiudi il menu')
    expect(getLabels(config).close).toBe('Chiudi')
    expect(getLabels({ ...config, locale: 'en-US' }).done).toBe('Chiudi il menu')
  })

  it('lets an explicit option with the name of the original plugin win over the dictionary', () => {
    const config = validateLabels({ locale: 'it-IT', labels: {}, noneSelectedText: 'Scegli…' })
    expect(label(config, 'noneSelected', 'noneSelectedText')).toBe('Scegli…')
    expect(label({ ...config, noneSelectedText: null }, 'noneSelected', 'noneSelectedText')).toBe('Nessuna selezione')
    expect(label(config, 'selectAll')).toBe('Seleziona tutto')
  })

  it('rejects unknown, empty and non-string labels and invalid locales', () => {
    for (const labels of [{ unknown: 'x' }, { done: '' }, { done: '  ' }, { close: 42 }]) {
      expect(() => validateLabels({ locale: 'it-IT', labels })).toThrow(RangeError)
    }
    expect(() => validateLabels({ locale: 'not a locale', labels: {} })).toThrow(RangeError)
    expect(validateLabels({ locale: 'default' }).labels).toEqual({})
  })
})
