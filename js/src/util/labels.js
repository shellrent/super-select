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
  results: '{count} results'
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
  results: '{count} risultati'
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
