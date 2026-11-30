// The autocomplete (#9), as typeahead.js 0.11.1 with Bloodhound: the suggestions of one or
// more datasets in a menu attached to a text field. SuperSelect takes these methods; they
// work on the <input> of the autocomplete mode and on the text input of the tags (#8),
// where a suggestion becomes a tag. The field keeps its value: the autocomplete has no
// hidden element.
import { Bloodhound } from './bloodhound.js'
import { createLiveRegion } from '../dropdown/view.js'
import { addClasses, createDatasetNode, createDatasetText, createHint, createSuggestionMenu, createSuggestionNode, fillTemplate, highlightNode } from './view.js'

const CLASS_SHOW = 'super-select-show'
const CLASS_ACTIVE = 'super-select-active'
// Attributes of the <input> of the autocomplete that the instance changes and gives back.
export const AUTOCOMPLETE_ATTRIBUTES = Object.freeze(['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant', 'autocomplete', 'spellcheck'])
// Styles of the field copied to the hint, so that the two texts overlap.
const HINT_STYLES = ['font-family', 'font-size', 'font-style', 'font-weight', 'font-variant', 'letter-spacing', 'word-spacing', 'line-height', 'text-transform', 'text-indent', 'text-align', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'background-color']

const escape = text => text.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')

const isObject = value => typeof value === 'object' && value !== null

export const AutocompleteMode = {
  /**
   * The menu of the suggestions for a text field. `input` is the field with the focus,
   * `anchor` the element the menu is attached to (the field, or the field of the tags).
   */
  _buildAutocomplete(labels, { input, anchor }) {
    const options = this._config.autocomplete
    const { classNames } = options
    this._acInput = input
    this._acAnchor = anchor
    this._acLabels = labels
    const { menu, listbox } = createSuggestionMenu(this._ids, classNames.menu)
    this._menu = menu
    this._acListbox = listbox
    this._acOpen = false
    this._acCursor = -1
    this._acSuggestions = []
    this._acToken = 0
    // A new region with every view: the one of the previous view goes away with it (review of M2).
    if (!this._tagsField) this._live = createLiveRegion()
    this._acHint = options.hint && this.mode === 'autocomplete' ? createHint(classNames.hint) : null
    // Every dataset has its source: a function as typeahead, or Bloodhound.
    this._acDatasets = options.datasets.map(dataset => {
      const display = this._datasetDisplay(dataset)
      const hooks = {
        onRequest: info => !this._trigger('request', { ...info, dataset: dataset.name }).defaultPrevented,
        onResponse: info => this._trigger('response', { ...info, dataset: dataset.name }),
        onAbort: info => this._trigger('requestAbort', { ...info, dataset: dataset.name }),
        onError: info => this._trigger('requestError', { ...info, dataset: dataset.name })
      }
      const engine = dataset.source ? null : new Bloodhound(dataset, {
        hooks,
        text: display,
        // Prefetched data arriving while the field is in use update the suggestions.
        onPrefetch: () => {
          if (this._element && this._acInput === document.activeElement && this._acMinLength(this._acQuery ?? '')) this._acUpdate(this._acQuery)
        }
      })
      return { options: dataset, display, engine, async: dataset.async ?? (engine ? engine.async : dataset.source.length > 2) }
    })
    // The nodes of the view, in the host (the menu moves to `container` when given).
    for (const node of [this._acHint, menu, this._live].filter(Boolean)) {
      if (!node.parentNode) this._element.append(node)
    }
  },

  // The text a suggestion writes in the field: `display` of the dataset; without it a
  // string, or `value`, `text`, `label` of an object (with the tags their text).
  _datasetDisplay({ display }) {
    if (typeof display === 'function') return datum => String(display(datum) ?? '')
    if (typeof display === 'string') return datum => String((isObject(datum) ? datum[display] : datum) ?? '')
    if (this._tagsField) return datum => this._tagAccess.text(datum)
    return datum => String((isObject(datum) ? (datum.value ?? datum.text ?? datum.label) : datum) ?? '')
  },

  _bindAutocomplete() {
    const { EVENT_KEY } = this.constructor
    const input = this._acInput
    this._listen(input, `input${EVENT_KEY}`, () => this._acHandleInput())
    this._listen(input, `focus${EVENT_KEY}`, () => {
      if (!this._acOpen && this._acMinLength(input.value)) this._acUpdate(input.value)
    })
    this._listen(input, `blur${EVENT_KEY}`, () => {
      this._acClose('blur')
      this._acForceSelection()
    })
    if (this.mode === 'autocomplete') {
      this._listen(input, `keydown${EVENT_KEY}`, event => this._acKeydown(event))
      this._listen(input, `select${EVENT_KEY}`, () => this._acUpdateHint())
    }
    // The focus stays in the field: a click on a suggestion chooses it.
    this._listen(this._menu, `mousedown${EVENT_KEY}`, event => event.preventDefault())
    this._listen(this._menu, `click${EVENT_KEY}`, event => {
      const node = event.target.closest('.super-select-suggestion')
      const index = this._acSuggestions.findIndex(suggestion => suggestion.node === node)
      if (index !== -1) this._acSelect(index, 'click')
    })
    // The reset of the form closes the menu; the field gets back its value.
    if (input.form) {
      this._scope.listenNative(input.form, 'reset', () => {
        this._acClose('reset')
        this._scope.timeout(() => {
          if (!this._element) return
          this._acQuery = input.value
          this._acSelected = input.value
          this._acSelectedDatum = null
          this._acUpdateHint()
        }, 0)
      })
    }
  },

  _acMinLength(query) {
    return query.length >= this._config.autocomplete.minLength
  },

  _acHandleInput() {
    const input = this._acInput
    // A value written by the component (selection, val()) is not a new query.
    if (this._pendingChange) {
      this._acQuery = input.value
      this._acSelected = input.value
      // A value written by val() is not a suggestion: data() no longer returns the old one.
      this._acSelectedDatum = null
      return
    }
    this._acQuery = input.value
    if (this._acMinLength(input.value)) {
      this._acUpdate(input.value)
    } else {
      this._acEmpty()
      this._acClose('input')
    }
  },

  /**
   * Asks every dataset for the suggestions of `query`. The sync results arrive at once,
   * the async ones (remote, async sources) later and are added below them up to `limit`,
   * as typeahead; an answer to an older query is ignored.
   */
  _acUpdate(query) {
    const token = ++this._acToken
    this._acQuery = query
    const states = this._acDatasets.map(dataset => ({ dataset, sync: [], async: [], pending: dataset.async }))
    this._acStates = states
    let started = false
    for (const state of states) {
      const { dataset } = state
      const sync = list => {
        if (token !== this._acToken || !this._element) return
        state.sync = Array.isArray(list) ? list : []
        if (started) this._acRender(token)
      }
      const async = list => {
        if (token !== this._acToken || !this._element) return
        state.async = Array.isArray(list) ? list : []
        state.pending = false
        // An answer before the other datasets (a cache) waits for them (review of M2).
        if (started) this._acRender(token)
      }
      if (dataset.engine) dataset.engine.search(query, sync, async)
      else dataset.options.source(query, sync, async)
    }
    started = true
    this._acRender(token)
  },

  // Draws the datasets: suggestions with header and footer, `pending` while the async
  // ones are coming, `notFound` without suggestions; the menu opens when it has content.
  _acRender(token) {
    if (token !== this._acToken || !this._element) return
    const { classNames, highlight } = this._config.autocomplete
    const query = this._acQuery
    const listbox = this._acListbox
    const previous = this._acCursor === -1 ? null : this._acSuggestions[this._acCursor]?.datum
    listbox.replaceChildren()
    this._acSuggestions = []
    let pending = false
    for (const state of this._acStates) {
      const { dataset } = state
      const { templates, limit, name } = dataset.options
      const items = [...state.sync, ...state.async].slice(0, limit)
      pending ||= state.pending
      const group = createDatasetNode(dataset.options, classNames.dataset)
      const context = { query, suggestions: items, dataset: name }
      const text = (kind, template) => {
        const node = createDatasetText(kind, `${this._ids.menu}-${name}-${kind}`)
        return fillTemplate(node, typeof template === 'function' ? template(context) : template, this._config) ? node : null
      }
      if (items.length) {
        const header = templates.header ? text('header', templates.header) : null
        if (header) {
          group.append(header)
          group.setAttribute('aria-labelledby', header.id)
        }
        for (const datum of items) {
          const index = this._acSuggestions.length
          const node = createSuggestionNode(`${this._ids.option}${index}`, classNames.suggestion)
          // The content in one label: the option is a flex row, its pieces must not split.
          const label = document.createElement('span')
          label.className = 'super-select-option-label'
          node.append(label)
          if (!(templates.suggestion && fillTemplate(label, templates.suggestion(datum), this._config))) {
            // The `label` of an item `{ label, value }` is shown, its value is written in the field.
            label.textContent = isObject(datum) && datum.label !== undefined ? String(datum.label) : dataset.display(datum)
          }
          if (highlight) highlightNode(label, query, classNames.highlight)
          if (!node.textContent.trim()) node.setAttribute('aria-label', dataset.display(datum))
          this._acSuggestions.push({ datum, dataset, node, value: dataset.display(datum) })
          group.append(node)
        }
        const footer = templates.footer ? text('footer', templates.footer) : null
        if (footer) group.append(footer)
      } else if (state.pending && templates.pending) {
        const node = text('pending', templates.pending)
        if (node) group.append(node)
      } else if (!state.pending && templates.notFound) {
        const node = text('notFound', templates.notFound)
        if (node) group.append(node)
      }
      if (group.childElementCount) listbox.append(group)
    }
    // The active suggestion stays active if it is still there.
    this._acCursor = previous === null ? -1 : this._acSuggestions.findIndex(suggestion => suggestion.datum === previous)
    this._acMarkCursor()
    this._trigger('rendered', { query, suggestions: this._acSuggestions.map(suggestion => suggestion.datum) })
    if (!this._element) return
    const focused = this._acInput === document.activeElement
    if (listbox.childElementCount && focused) this._acShow('input')
    else if (!listbox.childElementCount) this._acClose('empty')
    this._acUpdateHint()
    this._popper?.update()
    const count = this._acSuggestions.length
    if (focused) {
      this._announce(count ? this._resultsText(count) : this._label(pending ? 'searching' : 'noResults'))
    }
  },

  _acEmpty() {
    this._acToken++
    this._acSuggestions = []
    this._acCursor = -1
    this._acListbox.replaceChildren()
    for (const dataset of this._acDatasets) dataset.engine?.cancel()
    this._acUpdateHint()
  },

  _acIsOpen() {
    return Boolean(this._acOpen)
  },

  /** Opens the menu (`show`, cancelable); false without suggestions or when disabled. */
  _acShow(reason = 'api') {
    if (this._acOpen) return true
    if (this._isDisabled() || !this._acListbox.childElementCount) {
      // show() without suggestions asks for them; the menu opens when they arrive.
      if (reason === 'api' && !this._isDisabled() && this._acMinLength(this._acInput.value)) this._acUpdate(this._acInput.value)
      return this._acOpen
    }
    const event = this._trigger('show', { relatedTarget: this._acInput, reason })
    if (!this._element || event.defaultPrevented) return false
    for (const other of this.constructor._openInstances) {
      if (other !== this) other.hide('other')
    }
    this._acOpen = true
    this.constructor._openInstances.add(this)
    // As the dropdown: a field removed from the page closes its menu (review of M2).
    if (typeof MutationObserver === 'function') {
      this._acWatcher = new MutationObserver(() => {
        if (!this._element?.isConnected) this._acClose('removed')
      })
      this._acWatcher.observe(document.documentElement, { childList: true, subtree: true })
    }
    this._menu.classList.add(CLASS_SHOW)
    this._hostState.className(CLASS_SHOW, true)
    this._acInput.setAttribute('aria-expanded', 'true')
    if (this._usesTopLayer()) this._menu.showPopover()
    this._createPopper()
    this._trigger('shown', { relatedTarget: this._acInput, reason })
    return true
  },

  /** Closes the menu (`hide`, cancelable) and gives back the text typed. */
  _acClose(reason = 'api') {
    if (!this._acOpen) return false
    const event = this._trigger('hide', { relatedTarget: this._acInput, reason })
    if (!this._element || event.defaultPrevented) return false
    this._acOpen = false
    this.constructor._openInstances.delete(this)
    this._acWatcher?.disconnect()
    this._acWatcher = null
    this._popper?.destroy()
    this._popper = null
    this._menu.classList.remove(CLASS_SHOW)
    this._hostState.className(CLASS_SHOW, false)
    if (this._usesTopLayer() && this._menu.matches(':popover-open')) this._menu.hidePopover()
    this._acInput.setAttribute('aria-expanded', 'false')
    // As typeahead: the text of the field goes back to the query typed.
    if (this._acCursor !== -1 && reason !== 'select') this._acInput.value = this._acQuery
    this._acCursor = -1
    this._acMarkCursor()
    if (this._acHint) this._acHint.value = ''
    // A menu left empty while the remote suggestions are coming closes, but their requests
    // go on and open it again: as typeahead, only a new query or an empty field stops them.
    if (reason !== 'empty') {
      for (const dataset of this._acDatasets) dataset.engine?.cancel()
    }
    this._trigger('hidden', { relatedTarget: this._acInput, reason })
    return true
  },

  /**
   * Keys of the field: the arrows move between the suggestions of every dataset (and open
   * the menu), Enter chooses without submitting the form, Escape closes and gives back the
   * text typed, Tab chooses the active suggestion or accepts the hint, the arrow towards
   * the end accepts the hint. Returns whether the key was used.
   */
  _acKeydown(event) {
    if (event.isComposing || this._isDisabled()) return false
    const { key } = event
    const open = this._acOpen
    const input = this._acInput
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        if (this._acMinLength(input.value)) this._acUpdate(input.value)
        if (!this._acOpen) this._acShow('keyboard')
        return true
      }
      this._acMoveCursor(key === 'ArrowDown' ? 1 : -1)
      return true
    }
    if (key === 'Enter' && open) {
      if (this._acCursor !== -1) {
        event.preventDefault()
        this._acSelect(this._acCursor, 'keyboard')
        return true
      }
      // The form is never submitted with the menu open; in the tags the text typed may
      // still become a tag (review of M2).
      this._acClose('keyboard')
      event.preventDefault()
      return !this._tagsField
    }
    if (key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      this._acClose('escape')
      return true
    }
    if (key === 'Tab' && !event.shiftKey) {
      if (open && this._acCursor !== -1) {
        event.preventDefault()
        this._acSelect(this._acCursor, 'keyboard')
        return true
      }
      if (this._acHint?.value && this._acAutocomplete()) {
        event.preventDefault()
        return true
      }
      return false
    }
    const toEnd = this._direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    if (key === toEnd && this._acHint?.value && this._acCaretAtEnd()) {
      this._acAutocomplete()
      return true
    }
    return false
  },

  _acCaretAtEnd() {
    const input = this._acInput
    return input.selectionStart === input.value.length && input.selectionEnd === input.value.length
  },

  // The active suggestion (`highlight`, cancelable, as `cursorchange`): the field shows
  // its text; past the ends no suggestion is active and the field shows the query.
  _acMoveCursor(delta) {
    const count = this._acSuggestions.length
    if (!count) return
    let next = this._acCursor + delta
    if (next >= count) next = -1
    if (next < -1) next = count - 1
    const suggestion = this._acSuggestions[next] ?? null
    const event = this._trigger('highlight', { suggestion: suggestion?.datum ?? null, dataset: suggestion?.dataset.options.name ?? null })
    if (!this._element || event.defaultPrevented) return
    this._acCursor = next
    this._acMarkCursor()
    this._acInput.value = suggestion ? suggestion.value : this._acQuery
    this._acUpdateHint()
  },

  _acMarkCursor() {
    const { cursor } = this._config.autocomplete.classNames
    for (const [index, { node }] of this._acSuggestions.entries()) {
      const active = index === this._acCursor
      node.classList.toggle(CLASS_ACTIVE, active)
      if (cursor) for (const name of cursor.split(/\s+/).filter(Boolean)) node.classList.toggle(name, active)
      node.setAttribute('aria-selected', String(active))
    }
    const active = this._acSuggestions[this._acCursor]?.node
    if (active) {
      this._acInput.setAttribute('aria-activedescendant', active.id)
      active.scrollIntoView?.({ block: 'nearest' })
    } else {
      this._acInput.removeAttribute('aria-activedescendant')
    }
  },

  /**
   * Chooses a suggestion (`select` cancelable, then `selected`): in the field its text,
   * with input and change; in the tags a new tag.
   */
  _acSelect(index, reason) {
    const suggestion = this._acSuggestions[index]
    if (!suggestion) return false
    const payload = { suggestion: suggestion.datum, dataset: suggestion.dataset.options.name, reason }
    const event = this._trigger('select', payload)
    if (!this._element || event.defaultPrevented) return false
    const input = this._acInput
    this._acClose('select')
    // A `hide` canceled keeps the menu open: the choice does not happen (review of M2).
    if (!this._element || this._acOpen) return false
    if (this._tagsField) {
      input.value = ''
      this._acQuery = ''
      this._acEmpty()
      this._addTags([suggestion.datum], { reason: 'suggestion' })
    } else {
      this._acWrite(suggestion.value)
      this._acSelectedDatum = suggestion.datum
    }
    if (this._element) this._trigger('selected', payload)
    return true
  },

  // Writes the field and emits input and change, as a choice.
  _acWrite(value) {
    const input = this._acInput
    input.value = value
    this._acQuery = value
    this._acSelected = value
    this._dispatchChange({ clickedIndex: null, isSelected: null, previousValue: null })
  },

  // `autocomplete` (cancelable): the hint becomes the text of the field.
  _acAutocomplete() {
    const top = this._acSuggestions[0]
    if (!top || this._acInput.value === top.value) return false
    const payload = { suggestion: top.datum, dataset: top.dataset.options.name }
    const event = this._trigger('autocomplete', payload)
    if (!this._element || event.defaultPrevented) return false
    this._acWrite(top.value)
    this._acSelectedDatum = top.datum
    if (this._acHint) this._acHint.value = ''
    this._acUpdate(top.value)
    return true
  },

  // The hint: the rest of the first suggestion when it starts with the text typed and the
  // caret is at the end, without overflow, as typeahead.
  _acUpdateHint() {
    const hint = this._acHint
    if (!hint) return
    const input = this._acInput
    const top = this._acSuggestions[0]
    const value = input.value
    let text = ''
    if (this._acOpen && top && this._acCursor === -1 && value.trim() && this._acCaretAtEnd() && input.scrollWidth <= input.clientWidth) {
      const match = new RegExp(`^(?:${escape(value.replace(/^\s+/, '').replace(/\s{2,}/g, ' '))})(.+$)`, 'i').exec(top.value)
      if (match) text = value + match[1]
    }
    hint.value = text
  },

  // `forceSelection` of the autocomplete of the Manager: a text that does not come from a
  // suggestion is emptied when the field loses the focus.
  _acForceSelection() {
    const input = this._acInput
    if (this.mode !== 'autocomplete' || !this._config.autocomplete.forceSelection) return
    if (input.value && input.value !== this._acSelected) {
      this._acSelectedDatum = null
      this._acWrite('')
    }
  },

  // The field of the autocomplete: combobox attributes, and the hint behind it with the
  // same box and font (copied from the field, whose background becomes transparent).
  _applyAutocompleteState() {
    const input = this._acInput
    const options = this._config.autocomplete
    input.setAttribute('role', 'combobox')
    input.setAttribute('aria-autocomplete', this._acHint ? 'both' : 'list')
    input.setAttribute('aria-expanded', String(this._acOpen))
    input.setAttribute('aria-controls', this._ids.listbox)
    if (this.mode !== 'autocomplete') return
    input.setAttribute('autocomplete', 'off')
    input.setAttribute('spellcheck', 'false')
    addClasses(input, options.classNames.input)
    if (this._acHint && input.isConnected) {
      input.classList.remove('super-select-autocomplete-input')
      const style = getComputedStyle(input)
      for (const name of HINT_STYLES) this._acHint.style.setProperty(name, style.getPropertyValue(name))
      this._acHint.style.setProperty('border-style', 'solid')
      this._acHint.style.setProperty('border-color', 'transparent')
      input.classList.add('super-select-autocomplete-input')
    }
  }
}
