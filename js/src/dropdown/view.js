// DOM of the dropdown: the toggle button, the menu, the options and the groups. These
// functions only create and fill nodes from the entries of model.js and the configuration;
// value, events and API stay in SuperSelect, so that a future native rendering
// (`appearance: base-select`, #13) can replace this file without changing them.
import { DefaultAllowlist, sanitizeHtml } from '../util/sanitizer.js'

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
 * The label of an option or a group: HTML from `data-super-select-content` (sanitized),
 * otherwise icon, text and subtext, always inserted as text.
 */
export const fillLabel = (target, { content, text, icon: iconName, subtext }, config, { html = true, showIcon = true, showSubtext = true } = {}) => {
  target.replaceChildren()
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
  menu.append(element('div', 'super-select-listbox', {
    id: ids.listbox,
    role: 'listbox',
    tabindex: '-1',
    'aria-labelledby': ids.labelledBy || null,
    'aria-label': ids.labelledBy ? null : ids.label,
    'aria-multiselectable': ids.multiple ? 'true' : null
  }))
  return menu
}

const optionNode = (entry, config, ids) => {
  const node = element('div', ['super-select-option', ...classes(entry.className)].join(' '), {
    id: `${ids.option}${entry.index}`,
    role: 'option',
    'aria-selected': 'false',
    'aria-disabled': entry.disabled ? 'true' : null,
    // The text of the option, never its HTML, gives the accessible name.
    'aria-label': entry.content ? entry.text : null,
    style: entry.style,
    'data-super-select-index': entry.index
  })
  if (entry.disabled) node.classList.add('super-select-disabled')
  const label = element('span', 'super-select-option-label')
  fillLabel(label, entry, config, { showIcon: config.showIcon })
  node.append(label, tick(config))
  return node
}

const dividerNode = () => element('div', 'super-select-divider', { role: 'separator' })

/**
 * Fills the listbox with the entries. Returns the option nodes in visual order, which
 * the keyboard navigation and the selection use.
 */
export const renderList = (listbox, entries, config, ids) => {
  const nodes = []
  const fragment = document.createDocumentFragment()
  for (const entry of entries) {
    if (entry.type === 'divider') {
      fragment.append(dividerNode())
    } else if (entry.type === 'group') {
      const labelId = `${ids.group}${entry.id}`
      const group = element('div', ['super-select-group', ...classes(entry.className)].join(' '), {
        role: 'group',
        'aria-labelledby': labelId,
        'aria-disabled': entry.disabled ? 'true' : null
      })
      const label = element('div', 'super-select-group-label', { id: labelId, role: 'presentation' })
      fillLabel(label, { text: entry.label, icon: entry.icon, subtext: entry.subtext }, config, { html: false, showIcon: config.showIcon })
      group.append(label)
      for (const child of entry.options) {
        if (child.type === 'divider') {
          group.append(dividerNode())
        } else {
          const node = optionNode(child, config, ids)
          nodes.push(node)
          group.append(node)
        }
      }
      fragment.append(group)
    } else {
      const node = optionNode(entry, config, ids)
      nodes.push(node)
      fragment.append(node)
    }
  }
  listbox.replaceChildren(fragment)
  return nodes
}
