// DOM of the dropdown: the toggle button, the menu, the options and the groups. These
// functions only create and fill nodes from the entries of model.js and the configuration;
// value, events and API stay in SuperSelect, so that a future native rendering
// (`appearance: base-select`, #13) can replace this file without changing them.
import { DefaultAllowlist, sanitizeHtml } from '../util/sanitizer.js'
import { entryData } from './model.js'

const element = (name, className, attributes = {}) => {
  const node = document.createElement(name)
  if (className) node.className = className
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== null && value !== undefined && value !== false) node.setAttribute(key, value === true ? '' : value)
  }
  return node
}

const classes = value => String(value ?? '').split(/\s+/).filter(Boolean)

/** HTML from the markup, always through the sanitizer unless `sanitize` is false. */
export const cleanHtml = (html, config) => (config.sanitize ?
  sanitizeHtml(html, config.allowList ?? DefaultAllowlist, config.sanitizeFn) :
  html)

const icon = (name, config) => element('i', [...classes(config.iconBase), ...classes(name), 'super-select-icon'].join(' '), { 'aria-hidden': 'true' })

// The tick of the selected options: the SVG of the theme, or the icon classes of
// `tickIcon` (with `iconBase`), as bootstrap-select does.
const tick = config => (config.tickIcon ?
  element('i', [...classes(config.iconBase), ...classes(config.tickIcon), 'super-select-tick'].join(' '), { 'aria-hidden': 'true' }) :
  element('span', 'super-select-tick', { 'aria-hidden': 'true' }))

/**
 * The label of an option or a group: the result of a template (`templateResult`,
 * `templateSelection`) when given, then HTML from `data-super-select-content` or from the
 * `html` of a remote result (sanitized), otherwise icon, text and subtext, always
 * inserted as text. A template receives the object of the option and returns a node, or
 * a string that is HTML and goes through the sanitizer; null keeps the default label.
 */
export const fillLabel = (target, entry, config, { html = true, showIcon = true, showSubtext = true, template = null } = {}) => {
  const { content, text, icon: iconName, subtext } = entry
  target.replaceChildren()
  if (template && (entry.option || entry.data)) {
    const rendered = template(entryData(entry))
    if (typeof Node === 'function' && rendered instanceof Node) {
      target.append(rendered)
      return
    }
    if (rendered !== null && rendered !== undefined && rendered !== false) {
      target.innerHTML = cleanHtml(String(rendered), config)
      return
    }
  }
  if (html && content) {
    target.innerHTML = cleanHtml(content, config)
    return
  }
  if (showIcon && iconName) target.append(icon(iconName, config), ' ')
  target.append(element('span', 'super-select-text'))
  target.lastChild.textContent = text
  if (showSubtext && subtext) {
    const small = element('small', 'super-select-subtext')
    small.textContent = subtext
    target.append(' ', small)
  }
}

/** The toggle button: role combobox, with the value and the caret. */
export const createToggle = ids => {
  const button = element('button', 'super-select-toggle', {
    type: 'button',
    id: ids.toggle,
    role: 'combobox',
    'aria-haspopup': 'listbox',
    'aria-expanded': 'false',
    'aria-controls': ids.listbox
  })
  button.append(element('span', 'super-select-value'), element('span', 'super-select-caret', { 'aria-hidden': 'true' }))
  return button
}

/** The menu: optional header with a close button, then the listbox. */
export const createMenu = (ids, config, labels) => {
  const menu = element('div', 'super-select-menu', { id: ids.menu })
  if (config.header) {
    const header = element('div', 'super-select-header')
    const title = element('span', 'super-select-header-text')
    title.textContent = config.header
    const close = element('button', 'super-select-close', { type: 'button', 'aria-label': labels.close })
    close.append(element('span', 'super-select-close-icon', { 'aria-hidden': 'true' }))
    header.append(title, close)
    menu.append(header)
  }
  if (config.liveSearch) {
    // The search field: an editable combobox that controls the listbox (#3).
    const search = element('div', 'super-select-search')
    search.append(element('input', 'super-select-search-input', {
      type: 'search',
      autocomplete: 'off',
      spellcheck: 'false',
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': 'false',
      'aria-controls': ids.listbox,
      'aria-label': labels.search,
      placeholder: config.liveSearchPlaceholder
    }))
    menu.append(search)
  }
  if (ids.multiple && config.actionsBox) {
    // "Select all" and "Deselect all" of a multiple select (#4).
    const actions = element('div', 'super-select-actions')
    for (const [action, text] of [['select-all', config.selectAllText ?? labels.selectAll], ['deselect-all', config.deselectAllText ?? labels.deselectAll]]) {
      const button = element('button', `super-select-action super-select-${action}`, { type: 'button', 'data-super-select-action': action })
      button.textContent = text
      actions.append(button)
    }
    menu.append(actions)
  }
  menu.append(element('div', 'super-select-listbox', {
    id: ids.listbox,
    role: 'listbox',
    tabindex: '-1',
    'aria-labelledby': ids.labelledBy || null,
    'aria-label': ids.labelledBy ? null : ids.label,
    'aria-multiselectable': ids.multiple ? 'true' : null
  }))
  // The messages of the search: no results and, in the remote search, the states of the
  // requests (#7).
  if (config.liveSearch) menu.append(element('div', 'super-select-message', { hidden: true }))
  if (ids.multiple && config.doneButton) {
    const done = element('div', 'super-select-done')
    const button = element('button', 'super-select-action super-select-done-button', { type: 'button', 'data-super-select-action': 'done' })
    button.textContent = config.doneButtonText ?? labels.done
    done.append(button)
    menu.append(done)
  }
  return menu
}

/** The button that empties the field (`allowClear`), outside the toggle button (#7). */
export const createClearButton = labels => {
  const button = element('button', 'super-select-clear', { type: 'button', tabindex: '-1', 'aria-label': labels.clear, title: labels.clear, hidden: true })
  button.append(element('span', 'super-select-clear-icon', { 'aria-hidden': 'true' }))
  return button
}

/** The message of a limit reached, shown at the bottom of the menu for a moment (#4). */
export const createNotice = text => {
  const notice = element('div', 'super-select-notice', { 'aria-hidden': 'true' })
  notice.textContent = text
  return notice
}

/** A polite live region, visually hidden, for the number of results of the search. */
export const createLiveRegion = () => element('div', 'super-select-live', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' })

/** An option of the listbox, with its position among the options of the menu. */
export const createOptionNode = (entry, config, ids) => {
  const node = element('div', ['super-select-option', ...classes(entry.className)].join(' '), {
    id: `${ids.option}${entry.index}`,
    role: 'option',
    'aria-selected': String(Boolean(entry.option?.selected)),
    'aria-disabled': entry.disabled ? 'true' : null,
    style: entry.style,
    'data-super-select-index': entry.index,
    'data-super-select-position': entry.position
  })
  if (entry.disabled) node.classList.add('super-select-disabled')
  if (entry.option?.selected) node.classList.add('super-select-selected')
  const label = element('span', 'super-select-option-label')
  fillLabel(label, entry, config, { showIcon: config.showIcon, template: config.templateResult })
  // The name is the visible text (WCAG 2.5.3), also of the sanitized HTML; HTML without
  // text (an image alone) takes the text of the option.
  if (!label.textContent.trim() && entry.text) node.setAttribute('aria-label', entry.text)
  node.append(label, tick(config))
  return node
}

// Only drawn: a listbox can contain options and groups, not separators.
export const createDivider = () => element('div', 'super-select-divider', { 'aria-hidden': 'true' })

/** The label of a group, referenced by the group or, in a virtual list, standing alone. */
export const createGroupLabel = (entry, config, ids) => {
  const label = element('div', 'super-select-group-label', { id: `${ids.group}${entry.id}`, role: 'presentation' })
  fillLabel(label, { text: entry.label, icon: entry.icon, subtext: entry.subtext }, config, { html: false, showIcon: config.showIcon })
  return label
}

/**
 * Fills the listbox with every entry, groups nested in `role="group"`. Returns the option
 * nodes in visual order.
 */
export const renderList = (listbox, entries, config, ids) => {
  const nodes = []
  const fragment = document.createDocumentFragment()
  for (const entry of entries) {
    if (entry.type === 'divider') {
      fragment.append(createDivider())
    } else if (entry.type === 'group') {
      const group = element('div', ['super-select-group', ...classes(entry.className)].join(' '), {
        role: 'group',
        'aria-labelledby': `${ids.group}${entry.id}`,
        'aria-disabled': entry.disabled ? 'true' : null
      })
      group.append(createGroupLabel(entry, config, ids))
      for (const child of entry.options) {
        if (child.type === 'divider') {
          group.append(createDivider())
        } else {
          const node = createOptionNode(child, config, ids)
          nodes.push(node)
          group.append(node)
        }
      }
      fragment.append(group)
    } else {
      const node = createOptionNode(entry, config, ids)
      nodes.push(node)
      fragment.append(node)
    }
  }
  listbox.replaceChildren(fragment)
  return nodes
}
