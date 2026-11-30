// DOM of the autocomplete (#9): the hint behind the field, the menu with the datasets and
// the highlight of the searched text. Templates return text, HTML (always sanitized) or a
// node; the highlight works on text nodes only, never with innerHTML.
import { cleanHtml } from '../dropdown/view.js'
import { foldText } from '../util/search.js'

const element = (name, className, attributes = {}) => {
  const node = document.createElement(name)
  if (className) node.className = className
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== null && value !== undefined && value !== false) node.setAttribute(key, value === true ? '' : value)
  }
  return node
}

const classes = value => String(value ?? '').split(/\s+/).filter(Boolean)

/** Adds the classes of `classNames` to a node. */
export const addClasses = (node, value) => {
  const list = classes(value)
  if (list.length) node.classList.add(...list)
  return node
}

/**
 * Fills a node with a template: a node is appended, a string is HTML (sanitized), null
 * or undefined leave the node empty. Returns whether the template gave something.
 */
export const fillTemplate = (target, rendered, config) => {
  if (typeof Node === 'function' && rendered instanceof Node) {
    target.append(rendered)
    return true
  }
  if (rendered === null || rendered === undefined || rendered === false || rendered === '') return false
  target.innerHTML = cleanHtml(String(rendered), config)
  return true
}

// The folded text and, for every character of it, the index in the original text: the
// accents of a decomposed text are dropped when folding.
const foldWithMap = text => {
  let folded = ''
  const map = []
  for (const [index, char] of [...text].entries()) {
    const part = foldText(char)
    for (const piece of part) {
      folded += piece
      map.push(index)
    }
  }
  return { folded, map, chars: [...text] }
}

/**
 * Wraps the parts of the text nodes of `root` that match the words of `query` in
 * `<strong class="super-select-highlight">`, without case and accents, as the highlight
 * of typeahead.
 */
export const highlightNode = (root, query, className = '') => {
  const words = [...new Set(foldText(query).split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length)
  if (!words.length) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    const { folded, map, chars } = foldWithMap(node.data)
    const ranges = []
    for (const word of words) {
      let from = folded.indexOf(word)
      while (from !== -1) {
        const start = map[from]
        const end = map[from + word.length - 1] + 1
        if (!ranges.some(range => start < range.end && end > range.start)) ranges.push({ start, end })
        from = folded.indexOf(word, from + word.length)
      }
    }
    if (!ranges.length) continue
    ranges.sort((a, b) => a.start - b.start)
    const fragment = document.createDocumentFragment()
    let last = 0
    for (const { start, end } of ranges) {
      if (start > last) fragment.append(chars.slice(last, start).join(''))
      const strong = element('strong', ['super-select-highlight', ...classes(className)].join(' '))
      strong.textContent = chars.slice(start, end).join('')
      fragment.append(strong)
      last = end
    }
    if (last < chars.length) fragment.append(chars.slice(last).join(''))
    node.replaceWith(fragment)
  }
}

/** The hint: a copy of the field behind it, never focused nor read. */
export const createHint = className => addClasses(element('input', 'super-select-hint', {
  type: 'text',
  tabindex: '-1',
  readonly: true,
  'aria-hidden': 'true',
  autocomplete: 'off',
  spellcheck: 'false'
}), className)

/** The menu of the suggestions with its listbox. */
export const createSuggestionMenu = (ids, className) => {
  const menu = addClasses(element('div', 'super-select-menu super-select-autocomplete-menu super-select-fit-window', { id: ids.menu }), className)
  const listbox = element('div', 'super-select-listbox', {
    id: ids.listbox,
    role: 'listbox',
    'aria-labelledby': ids.labelledBy || null,
    'aria-label': ids.labelledBy ? null : ids.label
  })
  menu.append(listbox)
  return { menu, listbox }
}

/** A group of the listbox for a dataset, with its name in the classes as in typeahead. */
export const createDatasetNode = (dataset, className) => addClasses(element('div', `super-select-dataset super-select-dataset-${dataset.name}`, { role: 'group' }), className)

/** A text of a dataset (header, footer, pending, not found): drawn, not an option. */
export const createDatasetText = (kind, id) => element('div', `super-select-dataset-${kind}`, { role: 'presentation', id })

/** A suggestion: an option of the listbox. */
export const createSuggestionNode = (id, className) => addClasses(element('div', 'super-select-option super-select-suggestion', { id, role: 'option', 'aria-selected': 'false' }), className)
