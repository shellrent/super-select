// Pure logic of the tags (#8): the options of the group `tags` (bootstrap-tagsinput 0.7.1
// and the user values of select2), the split of the text into tags and the accessors of
// the items. No DOM here: the field is in view.js, the behavior in SuperSelect.

export const TagsDefault = Object.freeze({
  items: null,
  itemValue: null,
  itemText: null,
  itemTitle: null,
  tagClass: null,
  freeInput: true,
  addOnBlur: true,
  maxTags: null,
  maxChars: null,
  confirmKeys: Object.freeze(['Enter', ',']),
  delimiter: ',',
  delimiterRegex: null,
  cancelConfirmKeysOnEmpty: false,
  onTagExists: null,
  trimValue: false,
  allowDuplicates: false,
  tokenSeparators: Object.freeze([]),
  tokenizer: null,
  createTag: null,
  insertTag: null,
  block: false
})

const invalid = (option, expected) => {
  throw new RangeError(`SUPER-SELECT: Option "tags.${option}" must be ${expected}.`)
}

const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)
const isFieldOrFunction = value => value === null || typeof value === 'function' || (typeof value === 'string' && value !== '')
const isLimit = value => value === null || (Number.isInteger(value) && value > 0)
const isStringList = value => Array.isArray(value) && value.every(item => typeof item === 'string' && item !== '')

/**
 * The options of the tags with their defaults, validated. `delimiterRegex` accepts a
 * RegExp or, from the markup, the text of one.
 */
export const normalizeTags = value => {
  const options = { ...TagsDefault, ...(isPlainObject(value) ? value : {}) }
  for (const key of Object.keys(options)) {
    if (!Object.hasOwn(TagsDefault, key)) invalid(key, 'a known option (it does not exist)')
  }
  for (const name of ['itemValue', 'itemText', 'itemTitle']) {
    if (!isFieldOrFunction(options[name])) invalid(name, 'null, the name of a field or a function')
  }
  if (options.tagClass !== null && typeof options.tagClass !== 'string' && typeof options.tagClass !== 'function') invalid('tagClass', 'null, a string or a function')
  if (options.items !== null && !Array.isArray(options.items)) invalid('items', 'null or a list of values or objects')
  for (const name of ['maxTags', 'maxChars']) {
    if (!isLimit(options[name])) invalid(name, 'null or a positive integer')
  }
  if (!isStringList(options.confirmKeys)) invalid('confirmKeys', 'a list of values of KeyboardEvent.key')
  if (!isStringList(options.tokenSeparators)) invalid('tokenSeparators', 'a list of non-empty strings')
  if (typeof options.delimiter !== 'string' || !options.delimiter) invalid('delimiter', 'a non-empty string')
  let { delimiterRegex } = options
  if (typeof delimiterRegex === 'string') {
    try {
      delimiterRegex = new RegExp(delimiterRegex)
    } catch {
      invalid('delimiterRegex', 'a valid regular expression')
    }
  }
  if (delimiterRegex !== null && !(delimiterRegex instanceof RegExp)) invalid('delimiterRegex', 'null, a RegExp or its text')
  for (const name of ['freeInput', 'addOnBlur', 'cancelConfirmKeysOnEmpty', 'trimValue', 'allowDuplicates', 'block']) {
    if (typeof options[name] !== 'boolean') invalid(name, 'a boolean')
  }
  for (const name of ['onTagExists', 'tokenizer', 'createTag', 'insertTag']) {
    if (options[name] !== null && typeof options[name] !== 'function') invalid(name, 'null or a function')
  }
  return Object.freeze({
    ...options,
    delimiterRegex,
    confirmKeys: Object.freeze([...options.confirmKeys]),
    tokenSeparators: Object.freeze([...options.tokenSeparators]),
    items: options.items ? Object.freeze([...options.items]) : null
  })
}

const isObject = item => typeof item === 'object' && item !== null

/**
 * The accessors of the items, as in bootstrap-tagsinput: the name of a field or a
 * function. Without `itemValue` a string is its own value and an object gives `value`
 * or `id` (the formats `{ label, value }` and select2); without `itemText` the text is the
 * `text` or `label` of an object, otherwise the value.
 */
export const createAccessors = ({ itemValue, itemText, itemTitle, tagClass }) => {
  const read = spec => (typeof spec === 'function' ? spec : item => (isObject(item) ? item[spec] : undefined))
  const value = itemValue ? read(itemValue) : item => (isObject(item) ? (item.value ?? item.id) : item)
  const toValue = item => {
    const result = value(item)
    return result === undefined || result === null ? '' : String(result)
  }
  const text = itemText ? read(itemText) : item => (isObject(item) ? (item.text ?? item.label ?? value(item)) : item)
  const title = itemTitle ? read(itemTitle) : () => null
  const classes = typeof tagClass === 'function' ? tagClass : () => tagClass ?? ''
  return {
    value: toValue,
    text: item => {
      const result = text(item)
      return result === undefined || result === null ? toValue(item) : String(result)
    },
    title: item => {
      const result = title(item)
      return result === undefined || result === null || result === '' ? null : String(result)
    },
    tagClass: item => String(classes(item) ?? '').trim()
  }
}

/** The values written in an <input>, split with `delimiterRegex` or `delimiter`, without empty ones. */
export const splitValue = (value, { delimiter = ',', delimiterRegex = null, trimValue = false } = {}) => String(value ?? '')
  .split(delimiterRegex ?? delimiter)
  .map(item => (trimValue ? item.trim() : item))
  .filter(item => item.trim() !== '')

/** The value of an <input> with the tags: their values joined with `delimiter`. */
export const joinValues = (values, delimiter = ',') => values.join(delimiter)

const escape = text => text.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')

/**
 * The separators that split a text into tags: those of `tokenSeparators`, `delimiter`
 * and the confirm keys that write a character (',' and ' ', not 'Enter').
 */
export const separatorsOf = ({ tokenSeparators = [], delimiter = ',', confirmKeys = [] }) => [...new Set([
  ...tokenSeparators,
  delimiter,
  ...confirmKeys.filter(key => [...key].length === 1)
])]

/** A text split by the separators, without the empty pieces. */
export const splitText = (text, separators) => {
  if (!separators.length) return [String(text ?? '')].filter(piece => piece.trim() !== '')
  const pattern = new RegExp(separators.map(separator => escape(separator)).join('|'))
  return String(text ?? '').split(pattern).filter(piece => piece.trim() !== '')
}

/** Whether a text contains one of the separators. */
export const hasSeparator = (text, separators) => separators.some(separator => String(text ?? '').includes(separator))

/** The index of an item with the same value, or -1 (the last one, as bootstrap-tagsinput). */
export const findItem = (items, value, valueOf) => {
  for (let index = items.length - 1; index >= 0; index--) {
    if (valueOf(items[index]) === value) return index
  }
  return -1
}
