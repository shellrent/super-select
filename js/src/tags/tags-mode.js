// The tags mode (#8), as bootstrap-tagsinput 0.7.1 with the user values of select2: the
// methods that SuperSelect takes when the element has the option `tags`. The items live
// in `this._items` for the whole life of the instance; the native element always holds
// their values (an <input> joined by `delimiter`, the chosen options of a <select multiple>).
import { createTagNode, createTagsField } from './view.js'
import { createAccessors, findItem, hasSeparator, joinValues, separatorsOf, splitText, splitValue } from './parse.js'

// The object of the options created for a tag of a <select multiple>.
const tagItems = new WeakMap()
// How long a tag already present stays highlighted (`onTagExists`).
const EXISTS_DURATION = 1000
// Separators of a pasted text, besides those of the options.
const LINE_BREAKS = ['\r\n', '\n', '\r']

const printable = event => [...event.key].length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey

export const TagsMode = {
  // The accessors of the items; on a <select> a string shows the text of its option.
  _makeTagAccess() {
    const access = createAccessors(this._config.tags)
    const source = this._source
    if (source.localName === 'select' && !this._config.tags.itemText) {
      const { text } = access
      access.text = item => (typeof item === 'string' ? ([...source.options].find(option => option.value === item)?.textContent.trim() || item) : text(item))
    }
    return access
  },

  // The items at the creation: `tags.items`, otherwise the value of the element.
  _initialTags() {
    this._tagAccess = this._makeTagAccess()
    this._createdOptions = new Set()
    this._items = []
    const { items } = this._config.tags
    this._items = this._limitTags(items ? items.map(item => this._normalizeTag(item)) : this._readTags())
    this._initialItems = [...this._items]
    this._writeTags()
  },

  _normalizeTag(item) {
    return typeof item === 'string' && this._config.tags.trimValue ? item.trim() : item
  },

  // Without empty values, without duplicates (unless `allowDuplicates`), up to `maxTags`.
  _limitTags(list) {
    const { allowDuplicates, maxTags } = this._config.tags
    const value = this._tagAccess.value
    const kept = []
    for (const item of list) {
      if (value(item).trim() === '') continue
      if (!allowDuplicates && findItem(kept, value(item), value) !== -1) continue
      kept.push(item)
    }
    return maxTags ? kept.slice(0, maxTags) : kept
  },

  // The items of the values in the element, keeping the objects of those already known.
  _readTags() {
    const source = this._source
    const value = this._tagAccess.value
    const values = source.localName === 'select' ?
      [...source.selectedOptions].map(option => option.value) :
      splitValue(source.value, this._config.tags)
    const known = [...(this._items ?? [])]
    return values.map(text => {
      const index = findItem(known, text, value)
      if (index !== -1) return known.splice(index, 1)[0]
      const option = source.localName === 'select' ? [...source.options].find(node => node.value === text) : null
      return (option && tagItems.get(option)) ?? text
    })
  },

  // Writes the values of the items in the element, without events.
  _writeTags() {
    const source = this._source
    const { value, text } = this._tagAccess
    const values = this._items.map(item => value(item))
    if (source.localName !== 'select') {
      source.value = joinValues(values, this._config.tags.delimiter)
      return
    }
    const wanted = new Set(values)
    for (const option of [...source.options]) {
      option.selected = wanted.has(option.value)
      if (option.selected) wanted.delete(option.value)
    }
    // A value without an option gets one, as bootstrap-tagsinput does.
    for (const item of this._items) {
      if (!wanted.has(value(item))) continue
      wanted.delete(value(item))
      const option = new Option(text(item), value(item), false, true)
      tagItems.set(option, item)
      this._createdOptions.add(option)
      source.append(option)
    }
    for (const option of this._createdOptions) {
      if (!option.selected) {
        option.remove()
        this._createdOptions.delete(option)
      }
    }
  },

  // Writes the element and emits input and change; the change listener draws the tags.
  _pushTags(previousValue) {
    this._writeTags()
    this._pushingTags = true
    this._dispatchChange({ clickedIndex: null, isSelected: null, previousValue })
    if (this._element) this._pushingTags = false
  },

  // The field of the tags in the host, in place of the button of the dropdown.
  _buildTagsView(labels) {
    const options = this._config.tags
    this._tagAccess = this._makeTagAccess()
    this._labels = labels
    const placeholder = this._source.getAttribute('placeholder') ?? this._config.title
    const { field, list, input } = createTagsField(this._ids, { placeholder, labels, block: options.block })
    this._tagsField = field
    this._tagList = list
    this._tagsInput = input
    this._tagsField.classList.add(...this._config.style.split(/\s+/).filter(Boolean))
    this._live = Object.assign(document.createElement('div'), { className: 'super-select-live' })
    this._live.setAttribute('role', 'status')
    this._live.setAttribute('aria-live', 'polite')
    this._live.setAttribute('aria-atomic', 'true')
    this._feedback = Object.assign(document.createElement('div'), { id: `${this._uid}-feedback`, className: 'super-select-feedback', hidden: true })
    input.setAttribute('aria-describedby', [this._source.getAttribute('aria-describedby'), this._feedback.id].filter(Boolean).join(' '))
    this._renderTags()
    this._element.append(field, this._live, this._feedback)
  },

  _renderTags() {
    const { value, text, title, tagClass } = this._tagAccess
    const disabled = this._isDisabled()
    this._tagList.replaceChildren(...this._items.map((item, index) => {
      const node = createTagNode({ text: text(item), title: title(item), className: tagClass(item) }, this._labels)
      node.setAttribute('data-super-select-tag-index', String(index))
      node.setAttribute('data-super-select-value', value(item))
      node.querySelector('button').disabled = disabled
      return node
    }))
    const { maxTags } = this._config.tags
    this._hostState?.className('super-select-tags-max', Boolean(maxTags) && this._items.length >= maxTags)
  },

  _bindTags() {
    const { EVENT_KEY } = this.constructor
    const input = this._tagsInput
    // The focus stays in the text input: blur (addOnBlur) would redraw the tags before the
    // click reaches the button (review of M2).
    this._listen(this._tagsField, `mousedown${EVENT_KEY}`, event => {
      if (event.target.closest('.super-select-tag-remove')) event.preventDefault()
    })
    this._listen(this._tagsField, `click${EVENT_KEY}`, event => {
      const remove = event.target.closest('.super-select-tag-remove')
      if (remove && this._tagList.contains(remove)) {
        this._removeTags([this._tagAt(remove)], 'click')
        if (this._element) input.focus()
      } else if (!event.target.closest('.super-select-tag') && event.target !== input && !this._isDisabled()) {
        // A click on the empty part of the field writes in it.
        input.focus()
      }
    })
    this._listen(input, `keydown${EVENT_KEY}`, event => this._handleTagsKeydown(event))
    this._listen(input, `input${EVENT_KEY}`, () => this._handleTagsInput())
    this._listen(input, `paste${EVENT_KEY}`, event => this._handleTagsPaste(event))
    this._listen(input, `blur${EVENT_KEY}`, () => {
      const options = this._config.tags
      // With the suggestions the text is not added on blur, as bootstrap-tagsinput with typeahead.
      if (options.addOnBlur && input.value && this._canCreateTag() && !this._config.autocomplete) this._commitText([input.value], 'blur')
    })
    this._listen(this._tagList, `keydown${EVENT_KEY}`, event => this._handleTagKeydown(event))
  },

  // The item of a node of the list.
  _tagAt(node) {
    return this._items[Number(node.closest('.super-select-tag').getAttribute('data-super-select-tag-index'))]
  },

  // Free text becomes a tag with `freeInput` (strings) or with `createTag` (any item).
  _canCreateTag() {
    const { createTag, freeInput, itemValue } = this._config.tags
    return Boolean(createTag) || (freeInput && !itemValue)
  },

  // The tags of some texts typed or pasted; the text input is emptied.
  _commitText(texts, reason) {
    const { createTag, trimValue } = this._config.tags
    const items = []
    for (const raw of texts) {
      const term = trimValue ? String(raw).trim() : String(raw)
      if (!term.trim()) continue
      // `createTag` of select2 builds the item, or refuses the text with null.
      const item = createTag ? createTag({ term }) : term
      if (item !== null && item !== undefined) items.push(item)
    }
    this._tagsInput.value = ''
    return this._addTags(items, { reason })
  },

  /**
   * Adds the items in order: empty values, duplicates (with `onTagExists`) and the items
   * beyond `maxTags` are left out, `tagAdd` can cancel one. One `change` for all of them,
   * then a `tagAdded` for each. Returns the number of tags added.
   */
  _addTags(candidates, { reason = 'api' } = {}) {
    const { allowDuplicates, maxTags, insertTag } = this._config.tags
    const { value } = this._tagAccess
    const previousValue = this._values()
    const added = []
    for (const candidate of candidates) {
      const item = this._normalizeTag(candidate)
      const itemValue = value(item)
      if (itemValue.trim() === '') continue
      if (maxTags && this._items.length >= maxTags) {
        this._tagLimit()
        break
      }
      const existing = allowDuplicates ? -1 : findItem(this._items, itemValue, value)
      if (existing !== -1) {
        this._tagExists(item, existing)
        continue
      }
      const event = this._trigger('tagAdd', { item, reason })
      if (!this._element) return added.length
      if (event.defaultPrevented) continue
      if (insertTag) {
        // `insertTag` of select2 places the new item in a copy of the list.
        const next = [...this._items]
        insertTag(next, item)
        const valid = next.length === this._items.length + 1 && next.includes(item) && this._items.every(old => next.includes(old))
        this._items = valid ? next : [...this._items, item]
      } else {
        this._items.push(item)
      }
      added.push(item)
    }
    if (!added.length) return 0
    this._pushTags(previousValue)
    if (!this._element) return added.length
    const { text } = this._tagAccess
    this._announce(added.map(item => this._label('tagAdded').replaceAll('{tag}', text(item))).join(' '), 0)
    for (const item of added) {
      this._trigger('tagAdded', { item, reason, initial: false })
      if (!this._element) break
    }
    return added.length
  },

  // Removes the items, each after a cancelable `tagRemove`; one `change`, then `tagRemoved`.
  _removeTags(items, reason = 'api') {
    const previousValue = this._values()
    const removed = []
    for (const item of items) {
      const event = this._trigger('tagRemove', { item, reason })
      if (!this._element) return removed.length
      if (event.defaultPrevented) continue
      const index = this._items.lastIndexOf(item)
      if (index === -1) continue
      this._items.splice(index, 1)
      removed.push(item)
    }
    if (!removed.length) return 0
    this._pushTags(previousValue)
    if (!this._element) return removed.length
    const { text } = this._tagAccess
    this._announce(removed.map(item => this._label('tagRemoved').replaceAll('{tag}', text(item))).join(' '), 0)
    for (const item of removed) {
      this._trigger('tagRemoved', { item, reason })
      if (!this._element) break
    }
    return removed.length
  },

  _tagLimit() {
    const { maxTags } = this._config.tags
    this._announce(this._label(maxTags === 1 ? 'maxOptionsOne' : 'maxOptions').replaceAll('{n}', String(maxTags)), 0)
    this._trigger('maxReached')
  },

  // `onTagExists`, by default a short highlight of the tag already present.
  _tagExists(item, index) {
    const node = this._tagList.children[index]
    const { onTagExists } = this._config.tags
    if (onTagExists) {
      onTagExists(item, node)
    } else if (node) {
      node.classList.remove('super-select-tag-exists')
      // Restarts the animation of a tag highlighted again.
      void node.offsetWidth
      node.classList.add('super-select-tag-exists')
      clearTimeout(this._existsTimer)
      this._existsTimer = setTimeout(() => node.classList.remove('super-select-tag-exists'), EXISTS_DURATION)
    }
    this._announce(this._label('tagExists').replaceAll('{tag}', this._tagAccess.text(this._items[index])), 0)
  },

  _handleTagsKeydown(event) {
    const options = this._config.tags
    const input = this._tagsInput
    const { key } = event
    if (event.isComposing || this._isDisabled()) return
    // The suggestions (#9) take the keys of their menu first.
    if (this._acInput && this._acKeydown(event)) return
    const confirm = options.confirmKeys.includes(key) || options.tokenSeparators.includes(key)
    if (confirm && !event.ctrlKey && !event.metaKey && !event.altKey && this._canCreateTag()) {
      if (!input.value) {
        // On an empty field the keys confirm nothing; without cancelConfirmKeysOnEmpty
        // they do nothing else either (Enter does not submit the form).
        if (!options.cancelConfirmKeysOnEmpty) event.preventDefault()
        return
      }
      event.preventDefault()
      this._commitText([input.value], 'keyboard')
    } else if (options.maxChars && printable(event) && input.value.length >= options.maxChars && this._canCreateTag()) {
      // `maxChars`: the text becomes a tag when it reaches the limit, as bootstrap-tagsinput.
      event.preventDefault()
      this._commitText([input.value.slice(0, options.maxChars)], 'keyboard')
    } else if (key === 'Backspace' && !input.value && this._items.length) {
      event.preventDefault()
      this._removeTags([this._items.at(-1)], 'keyboard')
    } else if (key === (this._direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft') && !input.value && this._items.length) {
      event.preventDefault()
      this._focusTag(this._items.length - 1)
    }
  },

  // Text with the separators of select2 (`tokenSeparators`), typed with an input method or
  // written by a script: the complete pieces become tags, the last one stays.
  _handleTagsInput() {
    const options = this._config.tags
    const input = this._tagsInput
    if (!options.tokenSeparators.length || !hasSeparator(input.value, options.tokenSeparators) || !this._canCreateTag()) return
    const pieces = input.value.split(new RegExp(options.tokenSeparators.map(separator => separator.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')).join('|')))
    const rest = pieces.pop()
    this._commitText(pieces, 'keyboard')
    if (this._element) input.value = rest
  },

  // A pasted text with separators (or `tokenizer`) becomes more tags.
  _handleTagsPaste(event) {
    const options = this._config.tags
    const input = this._tagsInput
    const text = event.clipboardData?.getData('text') ?? ''
    const separators = [...separatorsOf(options), ...LINE_BREAKS]
    if (!this._canCreateTag() || (!options.tokenizer && !hasSeparator(text, separators))) return
    event.preventDefault()
    const full = input.value.slice(0, input.selectionStart ?? input.value.length) + text + input.value.slice(input.selectionEnd ?? input.value.length)
    const pieces = options.tokenizer ? options.tokenizer(full, separators) : splitText(full, separators)
    this._commitText(Array.isArray(pieces) ? pieces : [full], 'paste')
  },

  // Keys on the button of a tag: the arrows move between the tags and back to the text
  // input, Backspace and Delete remove the tag, Escape goes back to the text input.
  _handleTagKeydown(event) {
    const button = event.target.closest('.super-select-tag-remove')
    if (!button) return
    const index = [...this._tagList.children].indexOf(button.closest('.super-select-tag'))
    const rtl = this._direction === 'rtl'
    const previous = rtl ? 'ArrowRight' : 'ArrowLeft'
    const next = rtl ? 'ArrowLeft' : 'ArrowRight'
    const { key } = event
    if (key === previous) {
      event.preventDefault()
      this._focusTag(Math.max(0, index - 1))
    } else if (key === next) {
      event.preventDefault()
      this._focusTag(index + 1)
    } else if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault()
      const item = this._items[index]
      if (this._removeTags([item], 'keyboard') && this._element) {
        this._focusTag(key === 'Backspace' ? index - 1 : index)
      }
    } else if (key === 'Escape' || key === 'Home' || key === 'End' || printable(event)) {
      if (key !== 'Home' && !printable(event)) event.preventDefault()
      this._tagsInput.focus()
    }
  },

  // The button of a tag, or the text input past the ends of the list.
  _focusTag(index) {
    const button = index >= 0 ? this._tagList.children[index]?.querySelector('.super-select-tag-remove') : null
    if (button && !button.disabled) button.focus()
    else this._tagsInput.focus()
  },

  // The reset of the form gives back the tags of the creation.
  _resetTags() {
    this._items = [...this._initialItems]
    this._writeTags()
    this._renderTags()
  }
}
