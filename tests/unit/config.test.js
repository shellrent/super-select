import { describe, expect, it } from 'vitest'
import Config from '../../js/src/util/config.js'
import Data from '../../js/src/dom/data.js'
import Manipulator from '../../js/src/dom/manipulator.js'
import SuperSelect from '../../js/src/super-select.js'

// A minimal element for the markup readers, without a DOM.
const element = (attributes = {}, { localName = 'select', multiple = false, type } = {}) => {
  const dataset = {}
  for (const [name, value] of Object.entries(attributes)) {
    dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value
  }
  return { nodeType: 1, localName, multiple, type, dataset, getAttribute: name => attributes[name] ?? null }
}

// The configuration of a SuperSelect on that element, as the constructor computes it.
const configOf = (source, config) => Object.assign(Object.create(SuperSelect.prototype), { _source: source })._getConfig(config)

class Sample extends Config {
  static get Default() { return { format: 'd/m/Y', name: null, required: true } }
  static get DefaultType() { return { format: 'string', name: '(string|null)', required: 'boolean' } }
  static get NAME() { return 'sample' }
}

describe('configuration', () => {
  it('merges defaults, JSON in data-super-select-config, single attributes and JavaScript, in this order', () => {
    const source = element({
      'data-super-select': '',
      'data-super-select-config': '{"locale":"en-US","labels":{"done":"Da JSON"},"tags":null}',
      'data-super-select-locale': 'it-IT'
    })
    expect(configOf(source)).toEqual({ ...SuperSelect.Default, locale: 'it-IT', labels: { done: 'Da JSON' } })
    expect(configOf(source, { locale: 'fr-FR', labels: {} })).toEqual({ ...SuperSelect.Default, locale: 'fr-FR' })
    // The activation attribute is not an option.
    expect(Manipulator.getDataAttributes(source)).toEqual({ locale: 'it-IT' })
  })

  it('normalizes the attribute values and reads the mode options from the markup', () => {
    const source = element({ 'data-super-select-tags': 'true', 'data-super-select-autocomplete': '{"limit":5,"local":["a"]}' }, { localName: 'input', type: 'text' })
    // `tags` on becomes its group of options with the defaults (#8).
    expect(configOf(source)).toMatchObject({ tags: { delimiter: ',', confirmKeys: ['Enter', ','] }, autocomplete: { minLength: 1, datasets: [{ limit: 5, local: ['a'] }] } })
    expect(Manipulator.getDataAttributes(element({ 'data-super-select-remote': '', 'data-super-select-size': '8', 'data-super-select-x': 'null' })))
      .toEqual({ remote: '', size: 8, x: null })
    // JSON with a "%" (a wildcard of Bloodhound) is read as JSON; the encoded form still works (#9).
    expect(Manipulator.getDataAttributes(element({ 'data-super-select-remote': '{"url":"/s/%QUERY"}', 'data-super-select-y': '%7B%22a%22%3A1%7D', 'data-super-select-z': '50%' })))
      .toEqual({ remote: { url: '/s/%QUERY' }, y: { a: 1 }, z: '50%' })
  })

  it('reads an empty attribute as the presence of the option, as for HTML boolean attributes', () => {
    const tags = element({ 'data-super-select-tags': '', 'data-super-select-live-search': '' }, { localName: 'input', type: 'text' })
    expect(configOf(tags)).toMatchObject({ tags: { freeInput: true }, liveSearch: true })
    // `autocomplete` present but without a source: on, then rejected by the validation of the group.
    expect(() => configOf(element({ 'data-super-select-autocomplete': '' }, { localName: 'input', type: 'text' }))).toThrow(/"autocomplete.datasets\[0\]" must be given a source/)
    // `remote` present but without a URL: on, then rejected by the validation of the group.
    expect(() => configOf(element({ 'data-super-select-remote': '' }))).toThrow(/"remote.url" must be set/)
    // Options that do not accept a boolean get null or the empty string, as their type allows.
    const sample = new Sample()
    const markup = element({ 'data-super-select-format': '', 'data-super-select-name': '', 'data-super-select-required': '' })
    expect(sample._mergeConfigObj({}, markup)).toEqual({ format: '', name: null, required: true })
    // An empty value for an option that accepts neither null nor a string fails the type check.
    expect(() => configOf(element({ 'data-super-select-labels': '' }))).toThrow(/Option "labels" provided type "null"/)
  })

  it('throws a clear error for data-super-select-config that is not a JSON object', () => {
    expect(configOf(element({ 'data-super-select-config': '' }))).toEqual(SuperSelect.Default)
    expect(configOf(element({ 'data-super-select-config': '  ' }))).toEqual(SuperSelect.Default)
    expect(() => configOf(element({ 'data-super-select-config': '{"locale":' }))).toThrow(TypeError)
    expect(() => configOf(element({ 'data-super-select-config': "{'locale':'it-IT'}" }))).toThrow(/data-super-select-config attribute does not contain valid JSON/)
    for (const value of ['[]', '"it-IT"', '42', 'null', 'true']) {
      expect(() => configOf(element({ 'data-super-select-config': value }))).toThrow(/must contain a JSON object/)
    }
  })

  it('keeps the sanitizer options out of the markup', () => {
    const source = element({
      'data-super-select-config': '{"sanitize":false,"allowList":{},"locale":"it-IT"}',
      'data-super-select-sanitize-fn': 'untrusted'
    })
    expect(new Config()._mergeConfigObj({}, source)).toEqual({ locale: 'it-IT' })
  })

  it('checks the types of the merged configuration and the mode of the element', () => {
    expect(() => configOf(element({ 'data-super-select-locale': '42' }))).toThrow(/Option "locale" provided type "number"/)
    expect(() => configOf(element(), { tags: 'yes' })).toThrow(/Option "tags" provided type "string"/)
    // A value of the wrong type in the markup can be replaced from JavaScript.
    expect(configOf(element({ 'data-super-select-locale': '42' }), { locale: 'it-IT' }).locale).toBe('it-IT')
    expect(() => configOf(element(), { tags: true })).toThrow(TypeError)
    expect(() => configOf(element(), { labels: { missing: 'x' } })).toThrow(RangeError)
    expect(() => configOf(element({}, { localName: 'div' }))).toThrow(/a <select> or an <input> is required/)
    expect(new Sample()._getConfig({ format: 'x' })).toEqual({ format: 'x', name: null, required: true })
    expect(() => new Sample()._getConfig({ required: 'yes' })).toThrow(/SAMPLE: Option "required"/)
    expect(() => Config.NAME).toThrow(Error)
  })
})

describe('instance registry', () => {
  it('keeps one component per element and frees the element when it is removed', () => {
    const target = {}
    const instance = {}
    Data.set(target, 'super-select', instance)
    expect(Data.get(target, 'super-select')).toBe(instance)
    expect(Data.get(target, 'other')).toBeNull()
    expect(Data.get({}, 'super-select')).toBeNull()
    expect(() => Data.set(target, 'other', {})).toThrow(/Super Select allows only one component per element/)
    expect(() => Data.assertAvailable(target, 'super-select')).not.toThrow()
    Data.remove(target, 'super-select')
    Data.remove(target, 'super-select')
    expect(Data.get(target, 'super-select')).toBeNull()
    expect(() => Data.set(target, 'other', {})).not.toThrow()
    Data.remove(target, 'other')
  })
})
