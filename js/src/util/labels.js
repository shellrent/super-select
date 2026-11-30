// Interface texts in English and Italian, chosen by `locale` and replaced key by key with
// the `labels` option, as in Tick Tock Picker. The keys grow with the tasks that use them;
// placeholders are named (`{query}`), not positional like bootstrap-select (`{0}`).
const en = {
  noneSelected: 'Nothing selected',
  noneResults: 'No results matched {query}',
  selectAll: 'Select all',
  deselectAll: 'Deselect all',
  done: 'Done',
  close: 'Close',
  search: 'Search',
  resultsOne: '1 result',
  results: '{count} results',
  countSelectedOne: '{count} item selected',
  countSelected: '{count} items selected',
  maxOptionsOne: 'Limit reached ({n} item max)',
  maxOptions: 'Limit reached ({n} items max)',
  maxOptionsGroupOne: 'Group limit reached ({n} item max)',
  maxOptionsGroup: 'Group limit reached ({n} items max)',
  noResults: 'No results found',
  searching: 'Searching…',
  loadingMore: 'Loading more results…',
  errorLoading: 'The results could not be loaded.',
  inputTooShortOne: 'Please enter 1 or more characters',
  inputTooShort: 'Please enter {n} or more characters',
  inputTooLongOne: 'Please delete 1 character',
  inputTooLong: 'Please delete {n} characters',
  clear: 'Remove all items',
  tagList: 'tags',
  removeTag: 'Remove {tag}',
  tagAdded: 'Added {tag}',
  tagRemoved: 'Removed {tag}',
  tagExists: '{tag} is already present'
}
const it = {
  noneSelected: 'Nessuna selezione',
  noneResults: 'Nessun risultato per {query}',
  selectAll: 'Seleziona tutto',
  deselectAll: 'Deseleziona tutto',
  done: 'Fatto',
  close: 'Chiudi',
  search: 'Cerca',
  resultsOne: '1 risultato',
  results: '{count} risultati',
  countSelectedOne: 'Selezionato {count} di {total}',
  countSelected: 'Selezionati {count} di {total}',
  maxOptionsOne: 'Limite raggiunto ({n} elemento max)',
  maxOptions: 'Limite raggiunto ({n} elementi max)',
  maxOptionsGroupOne: 'Limite del gruppo raggiunto ({n} elemento max)',
  maxOptionsGroup: 'Limite del gruppo raggiunto ({n} elementi max)',
  noResults: 'Nessun risultato trovato',
  searching: 'Ricerca in corso…',
  loadingMore: 'Caricamento di altri risultati…',
  errorLoading: 'Impossibile caricare i risultati.',
  inputTooShortOne: 'Inserisci almeno 1 carattere',
  inputTooShort: 'Inserisci almeno {n} caratteri',
  inputTooLongOne: 'Cancella 1 carattere',
  inputTooLong: 'Cancella {n} caratteri',
  clear: 'Rimuovi tutti gli elementi',
  tagList: 'tag inseriti',
  removeTag: 'Rimuovi {tag}',
  tagAdded: 'Aggiunto: {tag}',
  tagRemoved: 'Rimosso: {tag}',
  tagExists: '{tag} è già presente'
}

// `locale` accepts every BCP 47 tag known to Intl and 'default', the runtime language.
const language = locale => new Intl.DateTimeFormat(locale).resolvedOptions().locale.split('-')[0]

export const getLabels = config => ({ ...en, ...(language(config.locale) === 'it' ? it : {}), ...config.labels })

// An explicit option with the name of the original plugin (for example `noneSelectedText`)
// wins over the dictionary.
export const label = (config, key, option) => (option && config[option]) ?? getLabels(config)[key]

export const validateLabels = config => {
  language(config.locale)
  const labels = config.labels ?? {}
  for (const [key, value] of Object.entries(labels)) {
    if (!Object.hasOwn(en, key) || typeof value !== 'string' || !value.trim()) {
      throw new RangeError(`Invalid label "${key}".`)
    }
  }
  return { ...config, labels: { ...labels } }
}
