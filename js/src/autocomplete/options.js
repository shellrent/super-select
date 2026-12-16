// The options of the group `autocomplete` (#9): those of typeahead.js 0.11.1 and, for every
// dataset, those of Bloodhound. Without `datasets` the group itself is the only dataset.
import { normalizeRemote } from '../util/remote.js'

export const TypeaheadDefault = Object.freeze({
  minLength: 1,
  highlight: false,
  hint: true,
  forceSelection: false,
  classNames: null,
  datasets: null
})

export const DatasetDefault = Object.freeze({
  name: null,
  source: null,
  async: null,
  limit: 5,
  display: null,
  templates: null,
  local: null,
  prefetch: null,
  remote: null,
  datumTokenizer: null,
  queryTokenizer: null,
  identify: null,
  sufficient: 5,
  sorter: null
})

export const PrefetchDefault = Object.freeze({
  url: null,
  cache: true,
  cacheKey: null,
  ttl: 24 * 60 * 60 * 1000,
  thumbprint: '',
  prepare: null,
  transform: null,
  headers: {},
  credentials: 'same-origin'
})

// The options already normalized: update() validates the whole configuration again.
const NORMALIZED = Symbol('normalized')

const TEMPLATES = ['notFound', 'pending', 'header', 'footer', 'suggestion']
const CLASS_NAMES = ['input', 'hint', 'menu', 'dataset', 'suggestion', 'cursor', 'highlight']
const TOKENIZERS = ['whitespace', 'nonword']

const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)

const fail = (option, expected) => {
  throw new RangeError(`SUPER-SELECT: Option "autocomplete.${option}" must be ${expected}.`)
}

const isFieldOrFunction = value => value === null || typeof value === 'function' || (typeof value === 'string' && value !== '')

const checkKeys = (options, defaults, path) => {
  for (const key of Object.keys(options)) {
    if (!Object.hasOwn(defaults, key)) fail(`${path}${key}`, 'a known option (it does not exist)')
  }
}

const checkTokenizer = (value, path) => {
  if (value === null || typeof value === 'function' || TOKENIZERS.includes(value)) return
  if (isPlainObject(value) && (value.type === undefined || TOKENIZERS.includes(value.type)) && Array.isArray(value.keys) && value.keys.every(key => typeof key === 'string')) return
  fail(path, 'null, "whitespace", "nonword", { type, keys } or a function')
}

// The identity of a datum, as `_.stringify` of Bloodhound.
const stringify = datum => (typeof datum === 'object' && datum !== null ? JSON.stringify(datum) : String(datum))

const normalizePrefetch = (value, path) => {
  if (value === null || value === undefined) return null
  const options = { ...PrefetchDefault, ...(typeof value === 'string' ? { url: value } : value) }
  checkKeys(options, PrefetchDefault, `${path}.`)
  if (typeof options.url !== 'string' || !options.url) fail(`${path}.url`, 'a URL')
  if (!Number.isInteger(options.ttl) || options.ttl < 0) fail(`${path}.ttl`, 'a non-negative integer (milliseconds)')
  for (const name of ['prepare', 'transform']) {
    if (options[name] !== null && typeof options[name] !== 'function') fail(`${path}.${name}`, 'null or a function')
  }
  return Object.freeze({ ...options, thumbprint: String(options.thumbprint ?? '') })
}

// `remote` of Bloodhound on the engine of #7: `transform` adapts the response, the text
// of the query is `params.term`; without `wildcard` it is sent as `term` and `q`.
const normalizeDatasetRemote = (value, path) => {
  if (value === null || value === undefined) return null
  const { transform = null, prepare = null, ...rest } = typeof value === 'string' ? { url: value } : value
  if (transform !== null && typeof transform !== 'function') fail(`${path}.transform`, 'null or a function')
  if (prepare !== null && typeof prepare !== 'function') fail(`${path}.prepare`, 'null or a function')
  return normalizeRemote({
    cache: true,
    ...rest,
    ...(transform ? { processResults: response => transform(response) } : {}),
    ...(prepare ? { prepare: (params, request) => prepare(params.term, request) } : {})
  }, `autocomplete.${path}`)
}

const normalizeDataset = (value, index) => {
  const path = `datasets[${index}]`
  const options = { ...DatasetDefault, ...value }
  checkKeys(options, DatasetDefault, `${path}.`)
  if (options.name !== null && (typeof options.name !== 'string' || !/^[\w-]+$/.test(options.name))) fail(`${path}.name`, 'null or a name of letters, digits, "_" and "-"')
  if (options.source !== null && typeof options.source !== 'function' && !Array.isArray(options.source)) fail(`${path}.source`, 'null, a list or a function (query, sync, async)')
  if (options.async !== null && typeof options.async !== 'boolean') fail(`${path}.async`, 'null or a boolean')
  // `Infinity` as the suggestions of the tags in the Manager (review of M2).
  if (!(Number.isInteger(options.limit) && options.limit > 0) && options.limit !== Number.POSITIVE_INFINITY) fail(`${path}.limit`, 'a positive integer or Infinity')
  if (!Number.isInteger(options.sufficient) || options.sufficient < 0) fail(`${path}.sufficient`, 'a non-negative integer')
  for (const name of ['display', 'identify']) {
    if (!isFieldOrFunction(options[name])) fail(`${path}.${name}`, 'null, the name of a field or a function')
  }
  if (options.sorter !== null && typeof options.sorter !== 'function') fail(`${path}.sorter`, 'null or a function')
  if (options.local !== null && !Array.isArray(options.local)) fail(`${path}.local`, 'null or a list')
  checkTokenizer(options.datumTokenizer, `${path}.datumTokenizer`)
  checkTokenizer(options.queryTokenizer, `${path}.queryTokenizer`)
  const templates = options.templates ?? {}
  if (!isPlainObject(templates)) fail(`${path}.templates`, 'null or an object')
  for (const [key, template] of Object.entries(templates)) {
    if (!TEMPLATES.includes(key)) fail(`${path}.templates.${key}`, `one of ${TEMPLATES.join(', ')}`)
    if (template !== null && typeof template !== 'string' && typeof template !== 'function') fail(`${path}.templates.${key}`, 'null, a string or a function')
  }
  const identify = typeof options.identify === 'string' ? datum => stringify(datum?.[options.identify]) : (options.identify ?? stringify)
  return Object.freeze({
    ...options,
    name: options.name ?? `dataset-${index + 1}`,
    local: options.local ?? (Array.isArray(options.source) ? options.source : null),
    source: typeof options.source === 'function' ? options.source : null,
    identify,
    templates: Object.freeze({ ...templates }),
    prefetch: normalizePrefetch(options.prefetch, `${path}.prefetch`),
    remote: normalizeDatasetRemote(options.remote, `${path}.remote`)
  })
}

/** The options of the autocomplete with their defaults, validated; `true` alone is not enough. */
export const normalizeAutocomplete = value => {
  if (value?.[NORMALIZED]) return value
  const options = isPlainObject(value) ? value : {}
  const typeahead = {}
  const dataset = {}
  for (const [key, item] of Object.entries(options)) {
    if (Object.hasOwn(TypeaheadDefault, key)) typeahead[key] = item
    else dataset[key] = item
  }
  const merged = { ...TypeaheadDefault, ...typeahead }
  if (!Number.isInteger(merged.minLength) || merged.minLength < 0) fail('minLength', 'a non-negative integer')
  for (const name of ['highlight', 'hint', 'forceSelection']) {
    if (typeof merged[name] !== 'boolean') fail(name, 'a boolean')
  }
  const classNames = merged.classNames ?? {}
  if (!isPlainObject(classNames)) fail('classNames', 'null or an object')
  for (const [key, name] of Object.entries(classNames)) {
    if (!CLASS_NAMES.includes(key)) fail(`classNames.${key}`, `one of ${CLASS_NAMES.join(', ')}`)
    if (typeof name !== 'string') fail(`classNames.${key}`, 'a string of classes')
  }
  let datasets = merged.datasets
  if (datasets !== null && (!Array.isArray(datasets) || !datasets.length || !datasets.every(isPlainObject))) fail('datasets', 'null or a non-empty list of objects')
  if (datasets && Object.keys(dataset).length) fail('datasets', 'alone: the options of a dataset go inside it')
  datasets = (datasets ?? [dataset]).map((item, index) => normalizeDataset(item, index))
  for (const [index, item] of datasets.entries()) {
    if (!item.source && !item.local && !item.prefetch && !item.remote) fail(`datasets[${index}]`, 'given a source, local, prefetch or remote')
  }
  return Object.freeze({ ...merged, classNames: Object.freeze({ ...classNames }), datasets: Object.freeze(datasets), [NORMALIZED]: true })
}
