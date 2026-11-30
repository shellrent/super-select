// Text comparison shared by the keyboard search of the dropdown (#2) and the live search
// (#3): case-insensitive, and without accents when `accents` is false, like
// `liveSearchNormalize` of bootstrap-select and the matcher of select2.
const DIACRITICS = /\p{Diacritic}/gu
const TAGS = /<[^>]*>/g
const SPACES = /\s+/

/** The text to compare: lower case, without accents unless `accents` is true. */
export const foldText = (text, { accents = false } = {}) => {
  const lower = String(text ?? '').toLocaleLowerCase()
  return accents ? lower : lower.normalize('NFD').replace(DIACRITICS, '').normalize('NFC')
}

/** Whether `text` starts with `query`, after folding both. */
export const startsWithText = (text, query, options) => foldText(text, options).trimStart().startsWith(foldText(query, options))

/**
 * The texts of an option that the live search compares, as bootstrap-select 1.13: its
 * text, or the HTML of `data-super-select-content` without tags, then the subtext and
 * every keyword of `data-super-select-tokens`. The label of the group is not searched.
 */
export const searchTexts = ({ text, content, subtext, tokens }) => [
  content ? content.replace(TAGS, '') : text,
  subtext,
  ...String(tokens ?? '').split(SPACES)
].map(value => String(value ?? '').trim()).filter(Boolean)

/**
 * A test for the options: `contains` finds the query anywhere in a text, `startsWith`
 * at the start of a text or of a keyword. `normalize` ignores accents. An empty query
 * finds everything. The folded texts are cached on the entry.
 */
export const createMatcher = (query, { style = 'contains', normalize = true } = {}) => {
  const options = { accents: !normalize }
  const folded = foldText(query, options).trim()
  if (!folded) return () => true
  const key = normalize ? 'searchFolded' : 'searchFoldedAccents'
  const test = style === 'startsWith' ? text => text.startsWith(folded) : text => text.includes(folded)
  return entry => {
    entry[key] ??= searchTexts(entry).map(text => foldText(text, options))
    return entry[key].some(test)
  }
}

// Dividers only between visible entries, never two in a row.
const tidy = list => {
  const kept = list.filter((entry, index) => entry.type !== 'divider' || list[index - 1]?.type !== 'divider')
  while (kept[0]?.type === 'divider') kept.shift()
  while (kept.at(-1)?.type === 'divider') kept.pop()
  return kept
}

/**
 * The entries of the menu (model.js) that contain the options accepted by `matches`:
 * groups keep their label while one of their options matches, dividers stay only
 * between the entries that remain.
 */
export const filterEntries = (entries, matches) => tidy(entries.flatMap(entry => {
  if (entry.type === 'option') return matches(entry) ? [entry] : []
  if (entry.type === 'group') {
    const options = tidy(entry.options.filter(item => item.type === 'divider' || matches(item)))
    return options.some(item => item.type === 'option') ? [{ ...entry, options }] : []
  }
  return [entry]
}))
