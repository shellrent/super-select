// DOM of the tags (#8): the field with the list of tags and the text input. These
// functions only create nodes; value, events and keyboard stay in SuperSelect. The text
// of the tags and of their titles is always inserted as text, never as HTML.

const element = (name, className, attributes = {}) => {
  const node = document.createElement(name)
  if (className) node.className = className
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== null && value !== undefined && value !== false) node.setAttribute(key, value === true ? '' : value)
  }
  return node
}

/**
 * The field: a list of tags (`role="list"`, named by the label of the element and by
 * `labels.tagList`) followed by the text input, which has the name of the label.
 */
export const createTagsField = (ids, { placeholder, labels, block }) => {
  const field = element('div', `super-select-tags-field${block ? ' super-select-tags-block' : ''}`)
  const name = element('span', 'super-select-tags-name', { id: ids.tagListName, hidden: true })
  name.textContent = labels.tagList
  const list = element('ul', 'super-select-tag-list', {
    id: ids.tagList,
    'aria-labelledby': [ids.labelledBy, ids.tagListName].filter(Boolean).join(' '),
    'aria-label': ids.labelledBy ? null : [ids.label, labels.tagList].filter(Boolean).join(' ')
  })
  const input = element('input', 'super-select-tags-input', {
    type: 'text',
    id: ids.tagsInput,
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder,
    'aria-labelledby': ids.labelledBy || null,
    'aria-label': ids.labelledBy ? null : ids.label
  })
  field.append(name, list, input)
  return { field, list, input }
}

/** A tag: its text, its title and the classes of `tagClass`, with a button that removes it. */
export const createTagNode = ({ text, title, className }, labels) => {
  const tag = element('li', ['super-select-tag', ...className.split(/\s+/).filter(Boolean)].join(' '), { title })
  const label = element('span', 'super-select-tag-text')
  label.textContent = text
  const remove = element('button', 'super-select-tag-remove', {
    type: 'button',
    tabindex: '-1',
    'aria-label': labels.removeTag.replaceAll('{tag}', text)
  })
  remove.append(element('span', 'super-select-tag-remove-icon', { 'aria-hidden': 'true' }))
  tag.append(label, remove)
  return tag
}
