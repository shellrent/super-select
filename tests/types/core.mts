import {
  SuperSelect, init, VERSION,
  type SuperSelectData, type SuperSelectMode, type SuperSelectOptions, type SuperSelectTagItem
} from '@shellrent/super-select'
import '@shellrent/super-select/css'
import '@shellrent/super-select/css/rtl'
import '@shellrent/super-select/css/bootstrap'
import '@shellrent/super-select/css/bootstrap/rtl'
import '@shellrent/super-select/dist/css/themes/bootstrap/super-select.min.css'

const select = document.createElement('select')
const input = document.createElement('input')

// Dropdown (bootstrap-select).
const options: SuperSelectOptions = {
  locale: 'it-IT', labels: { selectAll: 'Tutti' }, liveSearch: true, liveSearchStyle: 'startsWith',
  actionsBox: true, maxOptions: 3, maxOptionsText: (total, group) => [`${total}`, `${group}`],
  selectedTextFormat: 'count > 2', countSelectedText: (selected, total) => `${selected}/${total}`,
  size: 6, width: 'fit', windowPadding: [8, 0, 8, 0], container: 'body', virtualScroll: true,
  templateResult: data => data.html ?? data.text, sorter: (items, params) => items.filter(item => item.text.includes(params.term))
}
const dropdown = new SuperSelect(select, options)
const mode: SuperSelectMode | null = dropdown.mode
const opened: boolean = dropdown.show('custom') && dropdown.hide() && dropdown.toggle()
const value = dropdown.val(['it', 1])
dropdown.setStyle('btn-primary', 'add')
dropdown.update({ liveSearch: false })
// @ts-expect-error Unknown option.
dropdown.update({ liveSearchMode: 'contains' })
// @ts-expect-error liveSearchStyle is 'contains' or 'startsWith'.
new SuperSelect(select, { liveSearchStyle: 'endsWith' })
// @ts-expect-error Unknown label.
new SuperSelect(select, { labels: { unknown: 'No' } })

// Remote search (select2).
new SuperSelect('#customer', {
  allowClear: true, minimumInputLength: 2,
  remote: {
    url: params => `/customers?page=${params.page ?? 1}`, delay: 300, rateLimitBy: 'throttle', cache: true,
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    data: params => ({ q: params.term }),
    processResults: (response, params) => ({ results: (response as { items: SuperSelectData[] }).items, pagination: { more: (params.page ?? 1) < 3 } })
  }
})
// @ts-expect-error rateLimitBy is 'debounce' or 'throttle'.
new SuperSelect(select, { remote: { url: '/x', rateLimitBy: 'immediate' } })

// Tags (bootstrap-tagsinput, select2 tags).
const tags = new SuperSelect(input, {
  tags: { itemValue: 'id', itemText: 'name', maxTags: 5, confirmKeys: ['Enter', ','], tokenSeparators: [';'], createTag: ({ term }) => term.trim() || null },
  autocomplete: { remote: { url: '/labels/%QUERY', wildcard: '%QUERY' }, display: 'name' }
})
const added: boolean = tags.add({ id: 1, name: 'web' }) && tags.remove('web')
const items: SuperSelectTagItem[] | undefined = tags.items()
const field: HTMLInputElement | null = tags.input()

// Autocomplete (typeahead.js and Bloodhound).
new SuperSelect(input, {
  autocomplete: {
    minLength: 2, highlight: true, hint: false, forceSelection: true,
    datasets: [
      { name: 'cities', local: ['Milano', 'Roma'], limit: 3 },
      { name: 'remote', remote: { url: '/cities/%QUERY', wildcard: '%QUERY', transform: response => response as string[] }, templates: { header: '<h3>Remote</h3>', notFound: ({ query }) => `No ${query}` } }
    ]
  }
})
// @ts-expect-error A dataset template receives a context, not a string.
new SuperSelect(input, { autocomplete: { templates: { header: (query: string) => query } } })

// Native events carry their payload as properties.
select.addEventListener(SuperSelect.eventName('changed'), event => {
  const previous: string | string[] | null = event.previousValue
  const index: number | null = event.clickedIndex
  // @ts-expect-error The payload is not in event.detail.
  event.detail.previousValue
  void [previous, index]
})
select.addEventListener('hide.super-select', event => {
  const reason: string = event.reason
  event.preventDefault()
  void reason
})
input.addEventListener(SuperSelect.eventName('tagAdded'), event => {
  const item: SuperSelectTagItem = event.item
  void [item, event.initial]
})
select.addEventListener(SuperSelect.eventName('request'), event => {
  const credentials: RequestCredentials = event.credentials
  const dataset: string | null | undefined = event.dataset
  if (event.url.startsWith('/private')) event.preventDefault()
  void [credentials, dataset, event.params.term]
})
input.addEventListener(SuperSelect.eventName('rendered'), event => {
  const suggestions: unknown[] | undefined = event.suggestions
  void [suggestions, event.query]
})
select.addEventListener(SuperSelect.eventName('requestError'), event => {
  const status: number | null = event.status
  void [status, event.error.message, event.reason]
})

// Instances, initialization and lifecycle.
const instance: SuperSelect | null = SuperSelect.getInstance(select)
SuperSelect.getOrCreateInstance('#country', { showTick: true }).refresh()
init()
init(document.body)
init(document.createDocumentFragment())
// @ts-expect-error init() accepts a document, an element or a fragment, not a selector.
init('#form')
// @ts-expect-error Private state is not public API.
dropdown._config
dropdown.dispose()
const version: string = VERSION + SuperSelect.VERSION
void [mode, opened, value, added, items, field, instance, version]
