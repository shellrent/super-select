// Reads the <select> into the entries of the menu, as bootstrap-select 1.13 does in
// buildData: options, groups and dividers, with the data attributes of Super Select.
// Only reads the DOM: the rendering is in view.js.
const ATTRIBUTE = 'data-super-select-'

const data = (element, name) => element.getAttribute(`${ATTRIBUTE}${name}`)

// An option attribute that is only present or absent: empty or any value but "false".
const flag = (element, name) => {
  const value = data(element, name)
  return value !== null && value !== 'false'
}

const isDivider = option => flag(option, 'divider')

// The object of each option, as select2 keeps it: the item of `data` or of a remote result
// that created the option, with its additional fields (#7).
const optionData = new WeakMap()

/** Links an <option> to the object it comes from (an item of `data` or a remote result). */
export const setOptionData = (option, item) => {
  optionData.set(option, item)
}

/**
 * The object of an option, as select2's data(): the stored item with its additional
 * fields, or `{ id, text }` read from the option, with `selected`, `disabled` and the
 * `element` itself.
 */
export const getOptionData = option => {
  const item = optionData.get(option)
  const text = option.textContent.trim()
  return {
    ...(item ?? {}),
    id: option.value,
    text: item?.text === undefined ? text : String(item.text),
    ...(option.title ? { title: option.title } : {}),
    disabled: option.disabled,
    selected: option.selected,
    element: option
  }
}

/** Icon, text, subtext and HTML of an option, for the menu and for the button. */
export const describeOption = option => {
  const item = optionData.get(option)
  return {
    text: option.textContent.trim(),
    title: option.getAttribute('title'),
    content: data(option, 'content') ?? (item?.html === undefined || item.html === null ? null : String(item.html)),
    subtext: data(option, 'subtext'),
    icon: data(option, 'icon'),
    tokens: data(option, 'tokens')
  }
}

/**
 * The entries of a <select>, in order: `{ type: 'option' }`, `{ type: 'divider' }` and
 * `{ type: 'group', options }` with the options and dividers of an <optgroup>.
 * Options with `hidden` and those in `skip` are left out, disabled ones too with
 * `hideDisabled`; a group without options is left out. Dividers separate a group from
 * the entries around it, never twice in a row.
 */
export const readEntries = (select, { hideDisabled = false, skip = null } = {}) => {
  const entries = []
  let position = 0
  let groupId = 0
  // A disabled <optgroup> disables its options, as in the native <select>.
  const disabled = (option, group) => option.disabled || Boolean(group?.disabled)
  const visible = (option, group = null) => !option.hidden && option !== skip && !(hideDisabled && disabled(option, group))

  const optionEntry = (option, group) => ({
    type: 'option',
    option,
    index: option.index,
    position: position++,
    ...describeOption(option),
    className: [option.className, group?.className].filter(Boolean).join(' '),
    style: option.getAttribute('style'),
    disabled: disabled(option, group),
    group: group?.id ?? null
  })

  const pushDivider = list => {
    if (list.length && list.at(-1).type !== 'divider') list.push({ type: 'divider' })
  }

  let afterGroup = false
  for (const child of select.children) {
    if (child.localName === 'optgroup') {
      const options = [...child.children].filter(node => node.localName === 'option' && visible(node, child))
      if (!options.some(option => !isDivider(option))) continue
      const group = {
        type: 'group',
        id: ++groupId,
        label: child.label,
        subtext: data(child, 'subtext'),
        icon: data(child, 'icon'),
        className: child.className,
        disabled: child.disabled,
        options: []
      }
      for (const option of options) {
        if (isDivider(option)) pushDivider(group.options)
        else group.options.push(optionEntry(option, group))
      }
      while (group.options.at(-1)?.type === 'divider') group.options.pop()
      pushDivider(entries)
      entries.push(group)
      afterGroup = true
    } else if (child.localName === 'option' && visible(child)) {
      if (isDivider(child)) {
        pushDivider(entries)
        continue
      }
      if (afterGroup) pushDivider(entries)
      afterGroup = false
      entries.push(optionEntry(child, null))
    }
  }
  while (entries.at(-1)?.type === 'divider') entries.pop()
  return entries
}

/** The options of the entries, in visual order. */
export const flattenOptions = entries => entries.flatMap(entry => (entry.type === 'group' ? entry.options : [entry]))
  .filter(entry => entry.type === 'option')

const itemText = item => String(item.text ?? item.id ?? '').trim()

/**
 * The entries of remote results in the format of select2 (`{ id, text, html, disabled,
 * children }` plus any other field), numbered from `start`. `optionFor(item)` gives the
 * <option> of a result: the one already in the <select> with the same value, or a new one
 * that enters the <select> only when chosen. An item without `id` and without children
 * is shown but cannot be chosen.
 */
export const entriesFromResults = (items, { start = 0, groupStart = 0, optionFor }) => {
  let position = start
  let groupId = groupStart
  const optionEntry = (item, group) => {
    const selectable = item.id !== undefined && item.id !== null
    const option = selectable ? optionFor(item) : null
    const current = position++
    return {
      type: 'option',
      option,
      index: current,
      position: current,
      text: itemText(item),
      title: item.title ?? null,
      content: item.html === undefined || item.html === null ? null : String(item.html),
      subtext: null,
      icon: null,
      tokens: null,
      className: '',
      style: null,
      disabled: !selectable || Boolean(item.disabled) || Boolean(group?.disabled),
      group: group?.id ?? null,
      data: item
    }
  }
  const entries = []
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    if (Array.isArray(item.children)) {
      const group = { type: 'group', id: ++groupId, label: itemText(item), subtext: null, icon: null, className: '', disabled: Boolean(item.disabled), options: [], data: item }
      for (const child of item.children) {
        if (child && typeof child === 'object') group.options.push(optionEntry(child, group))
      }
      if (group.options.length) entries.push(group)
    } else {
      entries.push(optionEntry(item, null))
    }
  }
  return { entries, position, groupId }
}

// The object that `matcher`, `sorter` and the templates receive for an entry.
export const entryData = entry => (entry.type === 'group' ?
  { ...(entry.data ?? {}), text: entry.label, children: entry.options.filter(child => child.type === 'option').map(child => entryData(child)) } :
  (entry.data ? { ...entry.data, disabled: entry.disabled, selected: Boolean(entry.option?.selected), element: entry.option?.isConnected ? entry.option : null } : getOptionData(entry.option)))

/**
 * The entries in the order of `sorter(items, params)`, as select2's sorter: it receives
 * the objects of the options and of the groups (with `children`) and returns them in the
 * new order, possibly fewer. Dividers are left out.
 */
export const sortEntries = (entries, sorter, params) => {
  const byData = new Map()
  const toData = entry => {
    const item = entryData(entry)
    byData.set(item, entry)
    if (entry.type === 'group') {
      item.children = entry.options.filter(child => child.type === 'option').map(child => {
        const childData = entryData(child)
        byData.set(childData, child)
        return childData
      })
    }
    return item
  }
  const sorted = sorter(entries.filter(entry => entry.type !== 'divider').map(entry => toData(entry)), params)
  if (!Array.isArray(sorted)) return entries
  return sorted.flatMap(item => {
    const entry = byData.get(item)
    if (!entry) return []
    if (entry.type !== 'group') return [entry]
    const options = (Array.isArray(item.children) ? item.children : []).map(child => byData.get(child)).filter(child => child?.type === 'option')
    return options.length ? [{ ...entry, options }] : []
  })
}
