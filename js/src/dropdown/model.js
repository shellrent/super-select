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
    text: option.textContent.trim(),
    title: option.getAttribute('title'),
    content: data(option, 'content'),
    subtext: data(option, 'subtext'),
    icon: data(option, 'icon'),
    tokens: data(option, 'tokens'),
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
