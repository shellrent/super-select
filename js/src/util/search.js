// Text comparison shared by the keyboard search of the dropdown (#2) and, later, by the
// live search (#3): case-insensitive, and without accents when `accents` is false, like
// `liveSearchNormalize` of bootstrap-select and the matcher of select2.
const DIACRITICS = /\p{Diacritic}/gu

/** The text to compare: lower case, without accents unless `accents` is true. */
export const foldText = (text, { accents = false } = {}) => {
  const lower = String(text ?? '').toLocaleLowerCase()
  return accents ? lower : lower.normalize('NFD').replace(DIACRITICS, '').normalize('NFC')
}

/** Whether `text` starts with `query`, after folding both. */
export const startsWithText = (text, query, options) => foldText(text, options).trimStart().startsWith(foldText(query, options))
