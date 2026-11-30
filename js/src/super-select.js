import * as Popper from '@popperjs/core'
import BaseComponent from './base-component.js'
import EventHandler from './dom/event-handler.js'
import { listenOutside, registerComponent } from './data-api.js'
import ListView from './dropdown/list.js'
import { describeOption, entriesFromResults, entryData, flattenOptions, getOptionData, readEntries, setOptionData, sortEntries } from './dropdown/model.js'
import { isTypeaheadKey, navigate, typeahead } from './dropdown/keyboard.js'
import { popperOptions } from './dropdown/position.js'
import { createClearButton, createLiveRegion, createMenu, createNotice, createToggle, fillLabel } from './dropdown/view.js'
import { captureFocus, restoreFocus } from './util/focus-state.js'
import { getElement } from './util/index.js'
import { getLabels, label, validateLabels } from './util/labels.js'
import { resolveMode } from './util/mode.js'
import { normalizeRemote, RemoteSearch } from './util/remote.js'
import { normalizeTags } from './tags/parse.js'
import { TagsMode } from './tags/tags-mode.js'
import { normalizeAutocomplete } from './autocomplete/options.js'
import { AUTOCOMPLETE_ATTRIBUTES, AutocompleteMode } from './autocomplete/autocomplete-mode.js'
import { createMatcher, filterEntries } from './util/search.js'
import { DefaultAllowlist } from './util/sanitizer.js'

/**
 * Constants
 */

const NAME = 'super-select'
const CLASS_SHOW = 'super-select-show'
const CLASS_DISABLED = 'super-select-disabled'
const CLASS_PLACEHOLDER = 'super-select-placeholder'
const PLACEHOLDER_ATTRIBUTE = 'data-super-select-placeholder'
const TYPEAHEAD_RESET = 800
const MAX_BUTTON_ITEMS = 50
const MIN_AUTO_ROWS = 3
// The number of results is announced once the typing pauses.
const ANNOUNCE_DELAY = 500
// How long the message of a limit reached stays at the bottom of the menu.
const NOTICE_DURATION = 1500
const COUNT_FORMAT = /^count\s*>\s*(\d+)$/
// The remote search loads the next page when the end of the results is this close (px),
// as the infinite scroll of select2.
const LOAD_MORE_MARGIN = 50
// Closing for these reasons never chooses the active option (`selectOnClose`).
const NO_SELECT_ON_CLOSE = new Set(['select', 'disabled', 'removed', 'reset'])

// Classes of the <select> that style a native field: they are not copied to the host,
// whose layout classes (grid, spacing, width) follow the <select> as in bootstrap-select.
// Sizes and validation states are read by later tasks (#5, #6).
const FIELD_CLASSES = new Set([
  'form-control', 'form-control-sm', 'form-control-lg', 'form-select', 'form-select-sm', 'form-select-lg',
  'custom-select', 'custom-select-sm', 'custom-select-lg', 'selectpicker', 'is-invalid', 'is-valid'
])

// The options of select2 (#7) keep its names where bootstrap-select has no equivalent;
// those of bootstrap-tagsinput are in the group `tags` (#8), those of typeahead.js and
// Bloodhound in the group `autocomplete` (#9).
const Default = {
  actionsBox: false,
  allowClear: false,
  allowList: DefaultAllowlist,
  autocomplete: null,
  closeOnSelect: null,
  container: false,
  countSelectedText: null,
  data: null,
  deselectAllText: null,
  display: false,
  doneButton: false,
  doneButtonText: null,
  dropdownAlignRight: false,
  dropdownAutoWidth: false,
  dropupAuto: true,
  fieldSize: null,
  header: false,
  hideDisabled: false,
  iconBase: '',
  labels: {},
  liveSearch: false,
  liveSearchNormalize: true,
  liveSearchPlaceholder: null,
  liveSearchStyle: 'contains',
  locale: 'default',
  matcher: null,
  maximumInputLength: 0,
  maxOptions: false,
  maxOptionsText: null,
  minimumInputLength: 0,
  minimumResultsForSearch: 0,
  mobile: false,
  multipleSeparator: ', ',
  noneResultsText: null,
  noneSelectedText: null,
  remote: null,
  sanitize: true,
  sanitizeFn: null,
  scrollAfterSelect: false,
  selectAllText: null,
  selectedTextFormat: 'values',
  selectOnClose: false,
  selectOnTab: false,
  showContent: true,
  showIcon: true,
  showSubtext: false,
  showTick: false,
  size: 'auto',
  sorter: null,
  style: '',
  tags: null,
  templateResult: null,
  templateSelection: null,
  tickIcon: null,
  title: null,
  virtualScroll: 600,
  width: false,
  windowPadding: 0
}

const DefaultType = {
  actionsBox: 'boolean',
  allowClear: 'boolean',
  allowList: 'object',
  autocomplete: '(null|boolean|object)',
  closeOnSelect: '(null|boolean)',
  container: '(string|element|boolean)',
  countSelectedText: '(null|string|function)',
  data: '(null|array)',
  deselectAllText: '(null|string)',
  display: '(boolean|string)',
  doneButton: 'boolean',
  doneButtonText: '(null|string)',
  dropdownAlignRight: '(boolean|string)',
  dropdownAutoWidth: 'boolean',
  dropupAuto: 'boolean',
  fieldSize: '(null|string)',
  header: '(boolean|string)',
  hideDisabled: 'boolean',
  iconBase: 'string',
  labels: 'object',
  liveSearch: 'boolean',
  liveSearchNormalize: 'boolean',
  liveSearchPlaceholder: '(null|string)',
  liveSearchStyle: 'string',
  locale: 'string',
  matcher: '(null|function)',
  maximumInputLength: 'number',
  maxOptions: '(boolean|number)',
  maxOptionsText: '(null|string|array|function)',
  minimumInputLength: 'number',
  minimumResultsForSearch: 'number',
  mobile: 'boolean',
  multipleSeparator: 'string',
  noneResultsText: '(null|string)',
  noneSelectedText: '(null|string)',
  remote: '(null|boolean|object)',
  sanitize: 'boolean',
  sanitizeFn: '(null|function)',
  scrollAfterSelect: 'boolean',
  selectAllText: '(null|string)',
  selectedTextFormat: 'string',
  selectOnClose: 'boolean',
  selectOnTab: 'boolean',
  showContent: 'boolean',
  showIcon: 'boolean',
  showSubtext: 'boolean',
  showTick: 'boolean',
  size: '(string|number|boolean)',
  sorter: '(null|function)',
  style: 'string',
  tags: '(null|boolean|object)',
  templateResult: '(null|function)',
  templateSelection: '(null|function)',
  tickIcon: '(null|string)',
  title: '(null|string)',
  virtualScroll: '(number|boolean)',
  width: '(boolean|string)',
  windowPadding: '(number|array)'
}

// The instances whose menu is open: one at a time.
const openInstances = new Set()

const invalid = (option, expected) => {
  throw new RangeError(`SUPER-SELECT: Option "${option}" must be ${expected}.`)
}

/**
 * Class definition
 */

class SuperSelect extends BaseComponent {
  constructor(element, config) {
    super(element, config)
    if (!this._element) {
      return
    }
    // The document listeners shared by every instance exist from the first one (#1).
    listenOutside()
    // The responses kept by `remote.cache`, for the whole life of the instance (#7).
    this._remoteCache = new Map()
    if (['dropdown', 'remote', 'tags', 'autocomplete'].includes(this.mode)) {
      // The interface lives in a new host that takes the place of the <select> (or of the
      // <input> of the tags) and contains it, hidden, as the source of the value (#2). The
      // <input> of the autocomplete stays visible in the host (#9).
      this._element = document.createElement('div')
      this._prepareSource()
    }
    this._renderView(this._config, null)
    if (this._hasView()) {
      this._trigger('rendered')
      // The tags present at the creation, as `itemAddedOnInit` of bootstrap-tagsinput (#8).
      for (const item of this._items ?? []) {
        if (!this._element) break
        this._trigger('tagAdded', { item, reason: 'initial', initial: true })
      }
      // As in bootstrap-select, `loaded` arrives after the current script, so that the
      // listeners added right after the creation receive it.
      setTimeout(() => {
        if (this._element) this._trigger('loaded')
      })
    }
  }

  // Getters
  static get Default() {
    return Default
  }

  static get DefaultType() {
    return DefaultType
  }

  static get NAME() {
    return NAME
  }

  // The instances whose menu is open, also for the methods of the autocomplete (#9).
  static get _openInstances() {
    return openInstances
  }

  /** 'dropdown', 'remote', 'tags' or 'autocomplete', from the element and the options. */
  get mode() {
    return this._source ? resolveMode(this._source, this._config) : null
  }

  // Public

  /** Opens the menu. Returns false when it is already open, disabled or canceled. */
  show(reason = 'api') {
    if (this._acInput) {
      return this._acShow(reason)
    }
    if (!this._toggle || this._rendering || this._isShown() || this._isDisabled() || this._mobileActive) {
      return false
    }
    const event = this._trigger('show', { relatedTarget: this._toggle, reason })
    if (!this._element || event.defaultPrevented) {
      return false
    }
    for (const other of openInstances) {
      if (other !== this) other.hide('other')
    }
    this._setShown(true)
    this._resizePopup()
    this._createPopper()
    // With the live search the focus moves to the search field (#3).
    this._search?.focus({ preventScroll: true })
    if (this._remote) {
      // The remote search asks for the results at every opening, as select2 (#7).
      this._remoteQuery({ immediate: true })
    } else {
      this._setActive(this._initialActive(), { scroll: 'center' })
    }
    this._trigger('shown', { relatedTarget: this._toggle, reason })
    return true
  }

  /** Closes the menu. Returns false when it is already closed or canceled. */
  hide(reason = 'api') {
    if (this._acInput) {
      return this._acClose(reason)
    }
    if (!this._toggle || this._rendering || !this._isShown()) {
      return false
    }
    const event = this._trigger('hide', { relatedTarget: this._toggle, reason })
    if (!this._element || event.defaultPrevented) {
      return false
    }
    // `selectOnClose`, as select2: closing chooses the active option, if not chosen yet.
    if (this._config.selectOnClose && !NO_SELECT_ON_CLOSE.has(reason)) {
      const entry = this._options[this._active]
      if (entry?.option && !entry.option.selected) this._choose(this._active, 'close', { close: false })
      if (!this._element || !this._isShown()) {
        return Boolean(this._element)
      }
    }
    this._popper?.destroy()
    this._popper = null
    const searchHadFocus = this._search && this._search === document.activeElement
    this._setShown(false)
    this._clearSearch()
    if ((searchHadFocus || ['select', 'escape', 'close', 'toggle'].includes(reason)) && !this._mobileActive) {
      this._toggle.focus()
    }
    this._trigger('hidden', { relatedTarget: this._toggle, reason })
    return true
  }

  /** Opens or closes the menu. */
  toggle(reason = 'toggle') {
    return this._isShown() ? this.hide(reason) : this.show(reason)
  }

  /**
   * Selects the visible, enabled options of a multiple select (those of the search
   * results while a search is active), up to `maxOptions` and the limits of the groups,
   * with one `change` at the end. Returns whether the selection changed.
   */
  selectAll() {
    return this._changeAll(true)
  }

  /** Deselects the visible, enabled options of a multiple select, with one `change`. */
  deselectAll() {
    return this._changeAll(false)
  }

  /** Writes again the button (or the tags) from the element, then emits `rendered`. */
  render() {
    if (!this._hasView()) {
      return
    }
    if (this._tagsField) {
      this._renderTags()
    } else if (this._acView) {
      // The autocomplete has no button: its field and its attributes (review of M2).
      this._applyAutocompleteState()
    } else {
      this._renderToggle()
      this._syncOptions()
    }
    this._syncState()
    this._trigger('rendered')
  }

  /**
   * Tags (#8): adds an item, a string or an object. On an <input> a string with the
   * delimiter adds a tag for each value, as bootstrap-tagsinput. Returns whether a tag
   * was added; duplicates, `maxTags` and a canceled `tagAdd` add nothing.
   */
  add(item) {
    if (!this._tagsField || item === undefined || item === null) {
      return false
    }
    const options = this._config.tags
    const items = typeof item === 'string' && this._source.localName === 'input' ?
      item.split(options.delimiterRegex ?? options.delimiter) :
      [item]
    return this._addTags(items) > 0
  }

  /** Tags (#8): removes the tag of an item or of a value; returns whether it was removed. */
  remove(item) {
    if (!this._tagsField || item === undefined || item === null) {
      return false
    }
    const value = typeof item === 'object' ? this._tagAccess.value(item) : String(item)
    const index = this._items.findLastIndex(other => this._tagAccess.value(other) === value)
    return index !== -1 && this._removeTags([this._items[index]]) > 0
  }

  /** Tags (#8): removes every tag, with one `change`. */
  removeAll() {
    return this._tagsField ? this._removeTags([...this._items]) > 0 : false
  }

  /** Tags (#8): the items, in order (a copy). */
  items() {
    return this._tagsField ? [...this._items] : undefined
  }

  /** Tags (#8): the text input of the field. */
  input() {
    return this._tagsInput ?? null
  }

  /** Moves the focus to the field: the button, or the text input of the tags. */
  focus() {
    this._focusInput()
  }

  /**
   * Without arguments the value of the <select>: a string, or the list of values of a
   * multiple select. With a value (a list for a multiple select) chooses it, updates the
   * button and emits `input`, `change` and `changed`, as a choice from the menu.
   */
  val(value) {
    const select = this._source
    if (!this._element) {
      return undefined
    }
    if (value === undefined) {
      return this._values()
    }
    const previousValue = this._values()
    // The autocomplete writes the text without opening the suggestions (#9).
    if (this._acInput) this._acClose('api')
    if (this._tagsField && select.localName === 'input') {
      // The tags of an <input>: a list becomes the values joined by the delimiter.
      select.value = Array.isArray(value) ? value.map(String).join(this._config.tags.delimiter) : String(value)
    } else if (select.multiple) {
      const values = new Set((Array.isArray(value) ? value : [value]).map(String))
      for (const option of select.options) option.selected = values.has(option.value)
    } else {
      select.value = Array.isArray(value) ? String(value[0] ?? '') : String(value)
    }
    this._dispatchChange({ clickedIndex: null, isSelected: null, previousValue })
    return this._element ? this._values() : undefined
  }

  /**
   * The objects of the chosen options, as select2's data(): `id`, `text`, the additional
   * fields of the item of `data` or of the remote result that created the option,
   * `selected`, `disabled` and the `element`. Always a list, also on a single select.
   */
  data() {
    if (!this._element) {
      return undefined
    }
    if (this._tagsField) {
      return this.items()
    }
    if (this._acView) {
      // The autocomplete: the suggestion chosen last, if the field still shows it.
      return this._acSelectedDatum && this._source.value === this._acSelected ? [this._acSelectedDatum] : []
    }
    return this._chosen().map(option => getOptionData(option))
  }

  /**
   * Reads again options, groups and state of the <select> after changes made by a script
   * (options added or removed, `disabled`), then emits `refreshed`.
   */
  refresh() {
    if (!this._hasView() || this._rendering) {
      return false
    }
    this._closeIfDisabled()
    // The menu of the suggestions does not survive a new view (#9).
    if (this._acInput) this._acClose('refresh')
    // The tags follow the value of the element (#8), which keeps only their values.
    if (this._tagsField) {
      this._items = this._limitTags(this._readTags())
      this._writeTags()
    }
    this._renderView(this._config, null)
    if (this._element) this._trigger('refreshed')
    return true
  }

  /**
   * Changes part of the configuration, as in Tick Tock Picker. An invalid configuration
   * throws and leaves the instance as it was. The mode cannot change.
   */
  update(config = {}) {
    if (!this._element || this._rendering) {
      return false
    }
    const candidate = this._getUpdatedConfig(config)
    if (resolveMode(this._source, candidate) !== this.mode) {
      throw new TypeError('SUPER-SELECT: update() cannot change the mode; dispose the instance and create a new one.')
    }
    this._closeIfDisabled()
    if (this._acInput) this._acClose('update')
    // New options of `remote` may give other results for the same request.
    this._remoteCache.clear()
    // New items of `data` become options, as at the creation (review of M2).
    if (Object.hasOwn(config, 'data') && candidate.data && this.mode !== 'tags' && this.mode !== 'autocomplete') this._addData(candidate.data)
    this._renderView(candidate, null)
    // The tags follow the new options: limits, accessors and delimiter (review of M2).
    if (this._tagsField) {
      this._items = this._limitTags(this._items)
      this._writeTags()
      this._renderTags()
    }
    return true
  }

  /**
   * Classes of the button, as bootstrap-select's setStyle(): 'add' and 'remove' change
   * them, without the second argument they replace those of `style`.
   */
  setStyle(classes = this._config.style, action) {
    const target = this._toggle ?? this._tagsField
    if (!target) {
      return
    }
    const list = String(classes ?? '').split(/\s+/).filter(Boolean)
    const current = this._config.style.split(/\s+/).filter(Boolean)
    let next
    if (action === 'add') next = [...new Set([...current, ...list])]
    else if (action === 'remove') next = current.filter(name => !list.includes(name))
    else next = list
    target.classList.remove(...current)
    target.classList.add(...next)
    this._config = { ...this._config, style: next.join(' ') }
  }

  /**
   * Switches to the native menu of the device, as bootstrap-select's mobile(): the same as
   * the `mobile` option, which applies on touch screens (`pointer: coarse`).
   */
  mobile() {
    return this._toggle ? this.update({ mobile: true }) : false
  }

  /** Enables the <select> and its button. */
  enable() {
    return this._setDisabled(false)
  }

  /** Disables the <select> and its button; an open menu closes. */
  disable() {
    return this._setDisabled(true)
  }

  dispose() {
    openInstances.delete(this)
    this._watcher?.disconnect()
    clearTimeout(this._typeaheadTimer)
    clearTimeout(this._announceTimer)
    clearTimeout(this._noticeTimer)
    clearTimeout(this._existsTimer)
    this._acWatcher?.disconnect()
    super.dispose()
  }

  // Private
  _validateConfig(config) {
    resolveMode(this._source, config)
    const { size, display, dropdownAlignRight, width } = config
    if (size !== 'auto' && size !== false && !(Number.isInteger(size) && size > 0)) invalid('size', '"auto", false or a positive integer')
    if (![false, 'static', 'dynamic'].includes(display)) invalid('display', 'false, "static" or "dynamic"')
    if (![true, false, 'auto'].includes(dropdownAlignRight)) invalid('dropdownAlignRight', 'true, false or "auto"')
    if (width === true) invalid('width', 'false, "auto", "fit" or a CSS width')
    if (![null, 'sm', 'lg'].includes(config.fieldSize)) invalid('fieldSize', 'null, "sm" or "lg"')
    if (!['contains', 'startsWith'].includes(config.liveSearchStyle)) invalid('liveSearchStyle', '"contains" or "startsWith"')
    if (!['values', 'static', 'count'].includes(config.selectedTextFormat) && !COUNT_FORMAT.test(config.selectedTextFormat)) {
      invalid('selectedTextFormat', '"values", "static", "count" or "count > N"')
    }
    if (config.maxOptions !== false && !(Number.isInteger(config.maxOptions) && config.maxOptions > 0)) invalid('maxOptions', 'false or a positive integer')
    if (typeof config.virtualScroll === 'number' && !(Number.isInteger(config.virtualScroll) && config.virtualScroll > 0)) invalid('virtualScroll', 'true, false or a positive integer')
    if (Array.isArray(config.windowPadding) && (config.windowPadding.length > 4 || config.windowPadding.some(side => typeof side !== 'number'))) {
      invalid('windowPadding', 'a number or an array of up to four numbers')
    }
    const container = config.container === true ? document.body : (config.container ? getElement(config.container) : false)
    if (config.container && !container) invalid('container', 'an element, a selector of an existing element, true or false')
    for (const name of ['minimumInputLength', 'maximumInputLength']) {
      if (!(Number.isInteger(config[name]) && config[name] >= 0)) invalid(name, 'a non-negative integer')
    }
    if (!Number.isInteger(config.minimumResultsForSearch) && config.minimumResultsForSearch !== Number.POSITIVE_INFINITY) {
      invalid('minimumResultsForSearch', 'an integer (negative hides the search)')
    }
    if (config.data?.some(item => typeof item !== 'object' || item === null || Array.isArray(item))) invalid('data', 'null or a list of objects')
    const on = value => value === true || (typeof value === 'object' && value !== null)
    const remote = on(config.remote) ? normalizeRemote(config.remote) : null
    const tags = on(config.tags) ? normalizeTags(config.tags) : null
    const autocomplete = on(config.autocomplete) ? normalizeAutocomplete(config.autocomplete) : null
    return { ...validateLabels(config), container, remote, tags, autocomplete }
  }

  // The attribute `title` of the <select> is the placeholder, as in bootstrap-select;
  // the markup and JavaScript come after it.
  _inputDefaults() {
    const title = this._source.getAttribute('title')
    return title === null ? {} : { title }
  }

  _isPopup() {
    return Boolean(this._toggle)
  }

  // An instance with an interface: the dropdown and the remote search (a button) or the
  // tags (a field); the autocomplete has none yet (#9).
  _hasView() {
    return Boolean(this._toggle || this._tagsField || this._acView)
  }

  _isShown() {
    if (this._acInput) return this._acIsOpen()
    return Boolean(this._toggle && this._element?.classList.contains(CLASS_SHOW))
  }

  // Before a new view: the re-render keeps an open menu open, so a field disabled in the
  // meantime closes it first.
  _closeIfDisabled() {
    if (this._isShown() && this._isDisabled()) this.hide('disabled')
  }

  // A disabled <select>, also inside a disabled <fieldset>.
  _isDisabled() {
    return this._source.matches(':disabled')
  }

  _setDisabled(disabled) {
    if (!this._element) {
      return false
    }
    this._source.disabled = disabled
    this._syncState()
    return true
  }

  // The state of the <select> on the button: disabled (also by a <fieldset>), the
  // validation classes of the application and the validity of the form.
  _syncState() {
    const select = this._source
    if (this._acView) {
      // The field of the autocomplete reports its own validity; only the state of the host.
      const disabled = this._isDisabled()
      if (disabled && this._isShown()) this.hide('disabled')
      this._hostState.className(CLASS_DISABLED, disabled)
      return
    }
    const control = this._toggle ?? this._tagsInput
    if (!control) {
      return
    }
    const disabled = this._isDisabled()
    if (disabled && this._isShown()) this.hide('disabled')
    control.disabled = disabled
    for (const button of this._tagList?.querySelectorAll('.super-select-tag-remove') ?? []) button.disabled = disabled
    this._hostState.className(CLASS_DISABLED, disabled)
    if (this._clearButton) {
      this._clearButton.hidden = disabled || !this._hasValue()
      this._hostState.className('super-select-clear-visible', !this._clearButton.hidden)
    }
    const invalid = select.classList.contains('is-invalid') || (this._reportedInvalid && !select.validity.valid)
    this._hostState.className('super-select-is-invalid', invalid)
    this._hostState.className('super-select-is-valid', !invalid && select.classList.contains('is-valid'))
    if (invalid) control.setAttribute('aria-invalid', 'true')
    else control.removeAttribute('aria-invalid')
    if (!invalid || !this._reportedInvalid) this._reportedInvalid = false
    this._feedback.hidden = !this._reportedInvalid
    this._feedback.textContent = this._reportedInvalid ? select.validationMessage : ''
  }

  _trigger(name, payload) {
    return EventHandler.trigger(this._eventTarget(), this.constructor.eventName(name), payload)
  }

  _label(key, option) {
    return label(this._config, key, option)
  }

  // Changes to the <select> and to its labels made once, before the first render, and
  // undone by dispose(): the placeholder option of `title` and the ids of the labels.
  _prepareSource() {
    const select = this._source
    // An instance that replaces another one on the same element takes over the label ids
    // and the placeholder option it created, which the dispose of the old one would remove.
    const previous = this._previousInstance
    this._ownedIds = previous?._ownedIds ?? []
    if (previous) previous._ownedIds = []
    for (const [index, node] of [...select.labels].entries()) {
      if (!node.id) {
        node.id = `${this._uid}-label-${index}`
        this._ownedIds.push(node)
      }
    }
    if (this.mode === 'tags') {
      this._initialTags()
      return
    }
    if (this.mode === 'autocomplete') {
      // The field of the autocomplete is its value: what it contains counts as chosen.
      this._acSelected = select.value
      return
    }
    this._addData(this._config.data)
    if (previous?._placeholderOption && this._config.title !== null && !select.multiple) {
      this._placeholderOption = previous._placeholderOption
      previous._placeholderOption = null
      return
    }
    // With `title`, a single select without a choice starts on an empty option, as the
    // title option of bootstrap-select: the form sends an empty value and the reset goes
    // back to it. A choice written in the markup (`selected`) or made by a script before
    // the creation (not the first option) is kept.
    if (this._config.title !== null && !select.multiple) {
      const keep = [...select.options].some(option => option.defaultSelected) || select.selectedIndex > 0
      const option = document.createElement('option')
      option.value = ''
      option.hidden = true
      option.setAttribute(PLACEHOLDER_ATTRIBUTE, '')
      select.prepend(option)
      if (!keep) select.selectedIndex = 0
      this._placeholderOption = option
    }
  }

  /**
   * `data`, as in select2: the items become options of the <select> (groups with
   * `children` become <optgroup>), those with `selected` are chosen and also restored by
   * the reset of the form. An option with the same value is not added again, but it gets
   * the item, whose additional fields data() returns.
   */
  _addData(items) {
    const select = this._source
    const add = (item, parent, group = null) => {
      if (Array.isArray(item.children)) {
        let optgroup = null
        const container = () => {
          if (!optgroup) {
            optgroup = document.createElement('optgroup')
            optgroup.label = String(item.text ?? '')
            optgroup.disabled = Boolean(item.disabled)
            parent.append(optgroup)
          }
          return optgroup
        }
        for (const child of item.children) {
          if (child && typeof child === 'object') add(child, null, container)
        }
        return
      }
      if (item.id === undefined || item.id === null) {
        return
      }
      const value = String(item.id)
      let option = [...select.options].find(node => node.value === value)
      if (!option) {
        option = new Option(String(item.text ?? item.id), value)
        option.disabled = Boolean(item.disabled)
        if (item.title) option.title = String(item.title)
        ;(group ? group() : parent).append(option)
      }
      setOptionData(option, item)
      if (item.selected) {
        option.defaultSelected = true
        option.selected = true
      }
    }
    for (const item of items ?? []) add(item, select)
  }

  _prepareView() {
    const select = this._source
    const uid = this._uid
    const labelledBy = [...select.labels].map(node => node.id).join(' ') || select.getAttribute('aria-labelledby')
    this._ids = {
      toggle: `${uid}-toggle`,
      menu: `${uid}-menu`,
      listbox: `${uid}-listbox`,
      option: `${uid}-option-`,
      group: `${uid}-group-`,
      count: `${uid}-count`,
      tagList: `${uid}-tags`,
      tagListName: `${uid}-tags-name`,
      tagsInput: `${uid}-input`,
      labelledBy,
      label: select.getAttribute('aria-label'),
      multiple: select.multiple
    }
    this._remote = this.mode === 'remote'
    this._acView = this.mode === 'autocomplete'
    // The native menu of the device has only the options already in the <select>: it
    // does not apply to the remote search and to the tags.
    this._mobileActive = this.mode === 'dropdown' && this._config.mobile && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    this._active = -1
    this._typeahead = ''
    this._remoteState = null
  }

  _buildView() {
    this._toggle = null
    this._menu = null
    this._tagsField = null
    this._tagsInput = null
    this._acInput = null
    // Properties of the view that the release of the previous one must not find on this
    // view: a key missing before the render would keep the new value (review of M2).
    this._acDatasets = null
    this._acHint = null
    this._live = null
    this._remoteSearch = null
    const labels = getLabels(this._config)
    if (this.mode === 'tags') {
      this._buildTagsView(labels)
      // The suggestions of the tags (#9) are attached to their field.
      if (this._config.autocomplete) this._buildAutocomplete(labels, { input: this._tagsInput, anchor: this._tagsField })
      return
    }
    if (this.mode === 'autocomplete') {
      this._buildAutocomplete(labels, { input: this._source, anchor: this._source })
      return
    }
    if (this.mode !== 'dropdown' && this.mode !== 'remote') {
      return
    }
    const remote = this._remote
    // The remote search starts without options: they come from the server at the opening.
    const entries = remote ? [] : readEntries(this._source, { hideDisabled: this._config.hideDisabled, skip: this._placeholderOption })
    const searchable = remote || (this._config.liveSearch && this._searchAllowed(entries))
    this._toggle = createToggle(this._ids)
    this._toggle.classList.add(...this._config.style.split(/\s+/).filter(Boolean))
    // On a multiple select the name of the button includes the number of chosen items, from
    // a hidden element: aria-labelledby reads it anyway.
    this._count = this._source.multiple ? Object.assign(document.createElement('span'), { id: this._ids.count, className: 'super-select-count', hidden: true }) : null
    if (this._ids.labelledBy) this._toggle.setAttribute('aria-labelledby', [this._ids.labelledBy, this._count?.id].filter(Boolean).join(' '))
    else if (this._ids.label) this._toggle.setAttribute('aria-label', this._ids.label)
    // "Select all" works on the options of the <select>: not in the remote search.
    this._menu = createMenu(this._ids, { ...this._config, liveSearch: searchable, actionsBox: this._config.actionsBox && !remote }, labels)
    // The remote search keeps the width of the field while the results change, unless
    // `dropdownAutoWidth`, as select2.
    this._menu.classList.toggle('super-select-menu-field-width', remote && !this._config.dropdownAutoWidth)
    // Without a number of rows (`size: 'auto'` or false) the menu fits the room left in
    // the window (position.js) and scrolls inside.
    this._menu.classList.toggle('super-select-fit-window', !Number.isInteger(this._config.size))
    this._menu.classList.toggle('super-select-show-tick', this._source.multiple || this._config.showTick)
    this._listbox = this._menu.querySelector('[role="listbox"]')
    this._search = this._menu.querySelector('.super-select-search-input')
    this._message = this._menu.querySelector('.super-select-message')
    this._entries = entries
    this._options = flattenOptions(this._entries)
    // The results of a remote search are not known in advance: the list is virtual only
    // with `virtualScroll: true`.
    this._list = new ListView(this._listbox, { config: this._config, ids: this._ids, total: remote ? 0 : this._options.length })
    this._list.render(this._visibleEntries(''))
    this._live = searchable || this._source.multiple ? createLiveRegion() : null
    this._clearButton = this._config.allowClear ? createClearButton(labels) : null
    this._remoteSearch = remote ?
      new RemoteSearch(this._config.remote, {
        onRequest: info => !this._trigger('request', info).defaultPrevented,
        onResponse: info => this._trigger('response', info),
        onAbort: info => this._trigger('requestAbort', info),
        onError: info => this._trigger('requestError', info)
      }, this._remoteCache) :
      null
    // The message of the browser for a <select> that is not valid (`required`), linked to the button.
    this._feedback = Object.assign(document.createElement('div'), { id: `${this._uid}-feedback`, className: 'super-select-feedback', hidden: true })
    this._toggle.setAttribute('aria-describedby', [this._source.getAttribute('aria-describedby'), this._feedback.id].filter(Boolean).join(' '))
    this._element.append(...[this._toggle, this._clearButton, this._count, this._menu, this._live, this._feedback].filter(Boolean))
  }

  // `minimumResultsForSearch`, as select2: the live search only from that number of
  // options; a negative number never shows it.
  _searchAllowed(entries) {
    const minimum = this._config.minimumResultsForSearch
    return minimum >= 0 && flattenOptions(entries).length >= minimum
  }

  // The requests of a view end with it (refresh, update, dispose).
  _disposeChildren() {
    this._remoteSearch?.dispose()
    for (const dataset of this._acDatasets ?? []) dataset.engine?.dispose()
  }

  // The host takes the place of the <select> the first time and keeps it inside,
  // hidden and out of the tab order; dispose() gives it back (`_releaseInputs`).
  _attachInputs() {
    const select = this._source
    if (!this._hasView() || this._element.contains(select)) {
      return
    }
    // The attributes and the classes that the instance changes, given back by dispose().
    const names = this._acView ? AUTOCOMPLETE_ATTRIBUTES : ['tabindex', 'aria-hidden']
    this._sourceAttributes = [...names, 'class'].map(name => [name, select.getAttribute(name)])
    // Inside the host the field becomes a grid item: its own display is read before (#9).
    this._sourceDisplay = select.isConnected ? getComputedStyle(select).display : 'inline-block'
    select.before(this._element)
    this._element.prepend(select)
    // The <input> of the autocomplete stays the visible field (#9).
    if (!this._acView) select.classList.add('super-select-native')
  }

  _releaseInputs() {
    const select = this._source
    if (!this._element || this._element === select || !this._element.contains(select)) {
      this._restoreSource()
      return
    }
    this._element.before(select)
    this._element.remove()
    for (const [name, value] of this._sourceAttributes) {
      if (value === null) select.removeAttribute(name)
      else select.setAttribute(name, value)
    }
    this._restoreSource()
  }

  _restoreSource() {
    for (const node of this._ownedIds || []) node.removeAttribute('id')
    if (this._placeholderOption) {
      const selected = this._placeholderOption.selected
      this._placeholderOption.remove()
      // Without the placeholder the <select> falls back on its own default choice.
      if (selected && !this._source.multiple) this._source.selectedIndex = Math.max(0, [...this._source.options].findIndex(option => option.defaultSelected))
    }
  }

  _applyHostState() {
    if (!this._hasView()) {
      return
    }
    const state = this._hostState
    const select = this._source
    const tags = Boolean(this._tagsField)
    // The control with the focus: the button, or the text input of the tags.
    const control = this._toggle ?? this._tagsInput
    state.className('super-select', true)
    if (this._acView) {
      // The host of the autocomplete wraps the field: block when the field is (#9).
      state.className('super-select-autocomplete', true)
      state.className('super-select-autocomplete-block', this._sourceDisplay === 'block')
      // `display: 'static'` places the menu below the field without Popper, as the dropdown.
      state.className('super-select-static', this._config.display === 'static')
      this._syncState()
      this._applyAutocompleteState()
      if (this._config.container) this._menu.dir = this._direction
      return
    }
    state.className('super-select-dropdown', !tags)
    state.className('super-select-tags', tags)
    state.className('super-select-remote', this._remote)
    state.className('super-select-clearable', Boolean(this._clearButton))
    state.className('super-select-show-tick', select.multiple || this._config.showTick)
    state.className('super-select-static', this._config.display === 'static')
    state.className('super-select-mobile', this._mobileActive)
    for (const name of select.classList) {
      if (!FIELD_CLASSES.has(name) && name !== 'super-select-native') state.className(name, true)
    }
    const size = this._fieldSize()
    state.className('super-select-sm', size === 'sm')
    state.className('super-select-lg', size === 'lg')
    if (this._mobileActive) {
      // The native menu of the device: the <select> covers the button and gets the taps,
      // with its own tabindex and accessibility, also after update() or mobile().
      this._toggle.tabIndex = -1
      this._toggle.setAttribute('aria-hidden', 'true')
      for (const [name, value] of this._sourceAttributes ?? []) {
        if (name === 'class') continue
        if (value === null) select.removeAttribute(name)
        else select.setAttribute(name, value)
      }
    } else {
      // `tabindex` and `autofocus` of the element pass to the button or to the text input.
      const tabindex = this._sourceAttributes?.find(([name]) => name === 'tabindex')?.[1]
      if (tabindex !== null && tabindex !== undefined) control.setAttribute('tabindex', tabindex)
      control.autofocus = select.hasAttribute('autofocus')
      select.tabIndex = -1
      select.setAttribute('aria-hidden', 'true')
    }
    this._syncState()
    if (tags) {
      this._renderTags()
      this._applyWidth()
      if (this._acInput) {
        this._applyAutocompleteState()
        if (this._config.container) this._menu.dir = this._direction
      }
      return
    }
    if (this._config.container) {
      this._menu.dir = this._direction
    }
    this._applyWidth()
    this._renderToggle()
    this._syncOptions()
  }

  // `fieldSize`, otherwise the size classes of Bootstrap 4 and 5 on the <select> or on a
  // parent input group, as bootstrap-select reads them.
  _fieldSize() {
    if (this._config.fieldSize) return this._config.fieldSize
    const select = this._source
    for (const size of ['sm', 'lg']) {
      if (['form-control', 'form-select', 'custom-select'].some(name => select.classList.contains(`${name}-${size}`)) || select.closest(`.input-group-${size}`)) {
        return size
      }
    }
    return null
  }

  // `width`: false leaves it to the theme, 'fit' fits the text of the button, 'auto' the
  // widest option, any other value is a CSS width.
  _applyWidth() {
    const { width } = this._config
    const host = this._element
    host.classList.toggle('super-select-width-fit', width === 'fit')
    host.classList.toggle('super-select-width-auto', width === 'auto')
    host.style.width = width && width !== 'fit' && width !== 'auto' ? width : ''
    if (width === 'auto' && host.isConnected && this._menu) {
      this._menu.classList.add('super-select-measure')
      const menuWidth = this._menu.offsetWidth
      this._menu.classList.remove('super-select-measure')
      host.style.width = `${Math.max(menuWidth, this._toggle.offsetWidth)}px`
    }
  }

  _bindView() {
    if (this._tagsField) {
      this._bindTags()
      if (this._acInput) this._bindAutocomplete()
      this._bindSource()
      return
    }
    if (this._acView) {
      // The field of the autocomplete is its own value: no listener of change (#9).
      this._bindAutocomplete()
      return
    }
    if (!this._toggle) {
      return
    }
    const { EVENT_KEY } = this.constructor
    this._listen(this._toggle, `click${EVENT_KEY}`, () => {
      this.toggle('click')
    })
    this._listen(this._toggle, `keydown${EVENT_KEY}`, event => this._handleKeydown(event))
    // Space is handled on keydown: its click on keyup must not toggle the menu again.
    this._listen(this._toggle, `keyup${EVENT_KEY}`, event => {
      if (event.key === ' ') event.preventDefault()
    })
    // The focus stays on the button, or on the search field: clicks in the menu must not move it.
    this._listen(this._menu, `mousedown${EVENT_KEY}`, event => {
      if (event.button === 0 && event.target !== this._search) event.preventDefault()
    })
    this._listen(this._menu, `click${EVENT_KEY}`, event => this._handleMenuClick(event))
    this._listen(this._listbox, `mousemove${EVENT_KEY}`, event => {
      const position = this._positionOf(event.target)
      if (position !== -1 && position !== this._active && !this._options[position].disabled) this._setActive(position, { scroll: false })
    })
    this._scope.listenNative(this._listbox, 'scroll', () => {
      this._list.update()
      // In a virtual list the active option may leave the drawn rows: aria-activedescendant
      // never points to a missing element.
      this._setActive(this._active, { scroll: false })
      this._loadMoreIfNeeded()
    }, { passive: true })
    if (this._clearButton) {
      // The focus stays on the button of the field.
      this._listen(this._clearButton, `mousedown${EVENT_KEY}`, event => event.preventDefault())
      this._listen(this._clearButton, `click${EVENT_KEY}`, () => {
        this._clearValue()
        if (this._element && !this._mobileActive) this._toggle.focus()
      })
    }
    if (this._search) {
      this._listen(this._search, `input${EVENT_KEY}`, () => this._filter())
      this._listen(this._search, `keydown${EVENT_KEY}`, event => this._handleSearchKeydown(event))
    }
    this._bindSource()
  }

  // The listeners on the native element and on its form, the same in every mode.
  _bindSource() {
    this._scope.listenNative(this._source, 'change', () => this._handleChange())
    // Native validation: the browser blocks the submit and reports on the <select>;
    // the button shows the error and gets the focus.
    this._scope.listenNative(this._source, 'invalid', () => {
      this._reportedInvalid = true
      this._syncState()
    })
    // The reset of the form changes the <select> without `change`: the button follows
    // after the browser has restored the options.
    if (this._source.form) {
      this._scope.listenNative(this._source.form, 'reset', event => {
        this._scope.timeout(() => {
          if (event.defaultPrevented || !this._element) return
          this.hide('reset')
          this._reportedInvalid = false
          // The tags go back to those of the creation (#8).
          if (this._tagsField) this._resetTags()
          this.render()
        }, 0)
      })
    }
    this._scope.listenNative(this._source, 'focus', () => {
      if (!this._mobileActive) this._focusInput()
    })
  }

  _handleMenuClick(event) {
    if (event.target.closest('.super-select-close')) {
      this.hide('close')
      return
    }
    const action = event.target.closest('[data-super-select-action]')?.getAttribute('data-super-select-action')
    if (action === 'done') {
      this.hide('done')
      return
    }
    if (action) {
      if (action === 'select-all') this.selectAll()
      else this.deselectAll()
      if (this._element) this._focusOwner().focus()
      return
    }
    if (event.target === this._search) {
      return
    }
    const position = this._positionOf(event.target)
    if (position !== -1 && !this._options[position].disabled) {
      // In the remote search Ctrl (Cmd) keeps the menu open, as in select2.
      this._choose(position, 'select', { keepOpen: this._remote && (event.ctrlKey || event.metaKey) })
    } else {
      this._focusOwner().focus()
    }
  }

  // The position of the option that contains a node, or -1.
  _positionOf(target) {
    const node = target.closest?.('[role="option"]')
    return node && this._listbox.contains(node) ? Number(node.getAttribute('data-super-select-position')) : -1
  }

  // The element with the focus while the menu is open: the search field or the button.
  _focusOwner() {
    return this._search && this._isShown() ? this._search : this._toggle
  }

  _handleKeydown(event) {
    if (this._mobileActive || this._isDisabled()) {
      return
    }
    const { key } = event
    const shown = this._isShown()
    if (!shown) {
      if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key)) {
        event.preventDefault()
        if (this.show('keyboard') && (key === 'Home' || key === 'End')) {
          this._setActive(this._navigate(key))
        }
      } else if ((key === 'Delete' || key === 'Backspace') && this._clearButton) {
        // `allowClear`: the keys that empty the closed field, as in select2.
        event.preventDefault()
        this._clearValue()
      } else if (isTypeaheadKey(event)) {
        // The first character starts the search, as typing it in the field: the remote
        // search sends it with the request of the opening.
        if (this._search) this._search.value = key
        if (!this.show('keyboard')) {
          if (this._search) this._search.value = ''
          return
        }
        event.preventDefault()
        if (!this._search) this._typeaheadKey(key)
        else if (!this._remote) this._filter()
      }
      return
    }
    if (key === 'Escape') {
      event.preventDefault()
      // A modal around the field must not close with the menu.
      event.stopPropagation()
      this.hide('escape')
    } else if (key === 'Tab') {
      if (this._config.selectOnTab && this._active !== -1) this._choose(this._active, 'tab', { close: false })
      this.hide('tab')
    } else if (key === 'ArrowUp' && event.altKey) {
      event.preventDefault()
      this._chooseAndClose()
    } else if (this._isSelectAllKey(event)) {
      event.preventDefault()
      this._toggleAll()
    } else if (key === 'Enter' || (key === ' ' && !this._typeahead)) {
      event.preventDefault()
      if (this._active !== -1) this._choose(this._active, 'select')
    } else if (this._navigate(key) !== null) {
      event.preventDefault()
      this._setActive(this._navigate(key))
    } else if (isTypeaheadKey(event)) {
      event.preventDefault()
      this._typeaheadKey(key)
    }
  }

  // Keys in the search field: the field keeps the focus and the text keys, the arrows and
  // the page keys move the active option (#3).
  _handleSearchKeydown(event) {
    const { key } = event
    if (key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.hide('escape')
    } else if (key === 'Tab') {
      if (this._config.selectOnTab && this._active !== -1) this._choose(this._active, 'tab', { close: false })
      // The focus goes back to the button, and the Tab continues from there.
      this.hide('tab')
    } else if (key === 'Enter') {
      event.preventDefault()
      if (this._active !== -1) this._choose(this._active, 'select')
    } else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(key) && !event.altKey) {
      event.preventDefault()
      const position = this._navigate(key)
      if (position !== null) this._setActive(position)
    } else if (key === 'ArrowUp' && event.altKey) {
      event.preventDefault()
      this._chooseAndClose()
    } else if (this._isSelectAllKey(event) && !this._search.value) {
      // With text in the field Ctrl+A selects the text, as usual.
      event.preventDefault()
      this._toggleAll()
    }
  }

  // Alt+ArrowUp: chooses the active option (on a multiple select it adds it, never removes
  // it) and closes, as in the combobox pattern of ARIA.
  _chooseAndClose() {
    const entry = this._options[this._active]
    if (entry && !(this._source.multiple && entry.option?.selected)) this._choose(this._active, 'select', { close: false })
    if (this._element) this.hide('select')
  }

  // Ctrl+A (Cmd+A) on a multiple select, as in the listbox pattern of ARIA.
  _isSelectAllKey(event) {
    return this._source.multiple && (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'a'
  }

  // Selects all the visible options, or deselects them when they are all selected.
  _toggleAll() {
    const all = this._list.positions.filter(position => !this._options[position].disabled)
    if (all.every(position => this._options[position].option?.selected)) this.deselectAll()
    else this.selectAll()
  }

  // The visible options and whether each one can become active.
  _visible() {
    const positions = this._list.positions
    return { positions, enabled: positions.map(position => !this._options[position].disabled) }
  }

  // The position after a navigation key among the visible options, or null.
  _navigate(key) {
    const { positions, enabled } = this._visible()
    const index = navigate(enabled, positions.indexOf(this._active), key)
    return index === null ? null : (positions[index] ?? -1)
  }

  _typeaheadKey(key) {
    clearTimeout(this._typeaheadTimer)
    this._typeahead += key
    this._typeaheadTimer = setTimeout(() => {
      this._typeahead = ''
    }, TYPEAHEAD_RESET)
    const { positions, enabled } = this._visible()
    const index = typeahead(positions.map(position => this._options[position].text), enabled, this._typeahead, positions.indexOf(this._active))
    if (index !== -1) this._setActive(positions[index])
  }

  // The active option at opening: the selected one, otherwise the first enabled one.
  _initialActive() {
    const { positions, enabled } = this._visible()
    const selected = positions.find(position => this._options[position].option?.selected && !this._options[position].disabled)
    return selected ?? positions[enabled.indexOf(true)] ?? -1
  }

  // The active option, shown in the listbox and referenced by aria-activedescendant on
  // the element with the focus.
  _setActive(position, { scroll = 'nearest' } = {}) {
    this._active = position
    this._list.setActive(position)
    const node = position === -1 ? null : (scroll ? this._list.reveal(position, scroll) : this._list.node(position))
    for (const owner of [this._toggle, this._search].filter(Boolean)) {
      if (node && owner === this._focusOwner()) owner.setAttribute('aria-activedescendant', node.id)
      else owner.removeAttribute('aria-activedescendant')
    }
  }

  // Filters the options with the text of the search field, as bootstrap-select's live
  // search: the first enabled result becomes active, the number of results is announced.
  _filter() {
    if (this._remote) {
      this._remoteQuery()
      return
    }
    const query = this._search.value
    this._list.render(this._visibleEntries(query))
    const { positions, enabled } = this._visible()
    this._setActive(positions[enabled.indexOf(true)] ?? -1)
    const empty = query.trim() !== '' && positions.length === 0
    this._showMessage(empty ? 'noneResults' : null)
    this._announce(empty ? this._message.textContent : this._resultsText(positions.length))
  }

  // The entries shown for a query: those found by the live search, or by `matcher`, in
  // the order of `sorter` (select2).
  _visibleEntries(query) {
    const { matcher, sorter } = this._config
    let entries = this._entries
    if (query.trim()) {
      const matches = matcher ?
        entry => Boolean(matcher({ term: query }, entryData(entry))) :
        createMatcher(query, { style: this._config.liveSearchStyle, normalize: this._config.liveSearchNormalize })
      entries = filterEntries(entries, matches)
    }
    return sorter ? sortEntries(entries, sorter, { term: query }) : entries
  }

  _noResultsText(query) {
    if (!query.trim()) return this._label('noResults')
    const quoted = `"${query.trim()}"`
    return this._label('noneResults', 'noneResultsText').replaceAll('{0}', quoted).replaceAll('{query}', quoted)
  }

  /**
   * The message under the options: no results and, in the remote search, the states of
   * the requests (searching, error, text too short or too long, loading of the next page).
   * Without a key the message disappears.
   */
  _showMessage(key, count = 0) {
    const message = this._message
    if (!key) {
      message.hidden = true
      message.textContent = ''
      message.removeAttribute('data-super-select-state')
    } else {
      message.hidden = false
      message.textContent = key === 'noneResults' ?
        this._noResultsText(this._search.value) :
        this._label(count === 1 && ['inputTooShort', 'inputTooLong'].includes(key) ? `${key}One` : key).replaceAll('{n}', String(count))
      message.setAttribute('data-super-select-state', key)
    }
    this._popper?.update()
  }

  /**
   * A query of the remote search with the text of the search field (#7): within the
   * limits of length it asks the server, otherwise it says how many characters are
   * missing or too many. With `append` it asks for the next page of the same text.
   */
  _remoteQuery({ immediate = false, append = false } = {}) {
    const state = this._remoteState
    if (append && !state) return
    const term = append ? state.term : this._search.value
    const { minimumInputLength: minimum, maximumInputLength: maximum } = this._config
    if (!append && (term.length < minimum || (maximum > 0 && term.length > maximum))) {
      this._remoteSearch.abort()
      this._remoteState = null
      this._setBusy(false)
      this._showResults([])
      const short = term.length < minimum
      this._showMessage(short ? 'inputTooShort' : 'inputTooLong', short ? minimum - term.length : term.length - maximum)
      this._announce(this._message.textContent)
      return
    }
    const page = append ? state.page + 1 : 1
    const params = append ? { term, _type: 'query:append', page } : { term, _type: 'query' }
    this._remoteState = { term, page, more: false, loading: true, groupId: append ? state.groupId : 0 }
    this._setBusy(true)
    this._showMessage(append ? 'loadingMore' : 'searching')
    // The text typed waits for `delay`; the opening and the next page do not, as select2.
    this._remoteSearch.query(params, result => this._receive(result, params, append), { immediate: immediate || append })
  }

  // The answer to a query of the remote search.
  _receive(result, params, append) {
    const state = this._remoteState
    if (!this._element || !this._isShown() || !state) return
    state.loading = false
    this._setBusy(false)
    if (result.canceled) {
      this._showMessage(null)
      return
    }
    if (result.error) {
      if (!append) this._showResults([])
      this._showMessage('errorLoading')
      this._announce(this._message.textContent)
      return
    }
    const select = this._source
    const existing = new Map([...select.options].filter(option => option !== this._placeholderOption).map(option => [option.value, option]))
    const items = this._config.sorter ? (this._config.sorter(result.results, params) ?? []) : result.results
    const { entries, groupId } = entriesFromResults(items, {
      start: append ? this._options.length : 0,
      groupStart: state.groupId,
      // The option already in the <select>, or a new one that enters it when chosen.
      optionFor: item => existing.get(String(item.id)) ?? new Option(String(item.text ?? item.id), String(item.id))
    })
    state.groupId = groupId
    state.more = result.pagination.more
    this._showResults(append ? [...this._entries, ...entries] : entries, { keepScroll: append })
    const empty = !this._options.length
    this._showMessage(empty ? 'noneResults' : null)
    this._setActive(append ? this._active : this._initialActive(), { scroll: append ? false : 'nearest' })
    this._announce(empty ? this._message.textContent : this._resultsText(this._options.length))
    this._loadMoreIfNeeded()
  }

  _showResults(entries, { keepScroll = false } = {}) {
    // New results replace the active option too: aria-activedescendant never points to a
    // result that is gone (the next page keeps it).
    if (!keepScroll) this._setActive(-1)
    this._entries = entries
    this._options = flattenOptions(entries)
    this._list.render(entries, { keepScroll })
    if (this._isShown()) this._resizePopup()
  }

  // The next page when the results are scrolled to their end, or do not fill the menu.
  _loadMoreIfNeeded() {
    const state = this._remoteState
    if (!state?.more || state.loading || !this._isShown()) return
    const listbox = this._listbox
    if (listbox.scrollTop + listbox.clientHeight >= listbox.scrollHeight - LOAD_MORE_MARGIN) {
      this._remoteQuery({ append: true })
    }
  }

  // `aria-busy` on the search field and on the listbox while a request is in progress.
  _setBusy(busy) {
    for (const node of [this._search, this._listbox]) {
      if (busy) node.setAttribute('aria-busy', 'true')
      else node.removeAttribute('aria-busy')
    }
  }

  _resultsText(count) {
    return count === 1 ? this._label('resultsOne') : this._label('results').replaceAll('{count}', String(count))
  }

  // One announcement when the typing pauses, not one per key.
  _announce(text, delay = ANNOUNCE_DELAY) {
    clearTimeout(this._announceTimer)
    this._announceTimer = setTimeout(() => {
      if (this._live) this._live.textContent = text
    }, delay)
  }

  // The search starts empty at every opening, as in bootstrap-select.
  _clearSearch() {
    if (!this._search) return
    clearTimeout(this._announceTimer)
    this._live.textContent = ''
    this._showMessage(null)
    if (this._remote) {
      // The results of the remote search belong to one opening: the next asks again.
      this._remoteSearch.abort()
      this._remoteState = null
      this._setBusy(false)
      this._search.value = ''
      this._showResults([])
      return
    }
    if (this._search.value) {
      this._search.value = ''
      this._list.render(this._visibleEntries(''))
    }
  }

  /**
   * Chooses an option as a click or a key does: `select` or `unselect` before (cancelable),
   * then the <select> changes, with input, change and `changed`, then `selected` or
   * `unselected`; the menu closes as `closeOnSelect` says. A result of the remote search
   * enters the <select> as an <option> when chosen.
   */
  _choose(position, reason, { close = true, keepOpen = false } = {}) {
    const entry = this._options[position]
    const select = this._source
    if (!entry?.option || entry.disabled || this._isDisabled()) {
      return
    }
    const { option } = entry
    const attached = select.contains(option)
    // An option removed by a script while the menu is open: nothing to choose until refresh().
    if (!attached && !entry.data) {
      return
    }
    const previousValue = this._values()
    this._setActive(position)
    const selecting = !select.multiple || !option.selected
    if (selecting && option.selected) {
      if (close && this._closesOnSelect(keepOpen)) this.hide(reason)
      return
    }
    const replaced = select.multiple && selecting ? this._roomFor(option) : []
    if (!replaced) {
      return
    }
    // The object of the option, as data(): a remote result gets its item first (review of M2).
    if (!attached) setOptionData(option, entry.data)
    const before = this._trigger(selecting ? 'select' : 'unselect', { data: getOptionData(option), reason })
    if (!this._element || before.defaultPrevented) {
      return
    }
    if (!attached) select.append(option)
    for (const item of replaced) item.selected = false
    option.selected = selecting
    this._dispatchChange({ clickedIndex: option.index, isSelected: option.selected, previousValue })
    // A listener of the change may have disposed the instance.
    if (!this._element) {
      return
    }
    this._trigger(selecting ? 'selected' : 'unselected', { data: getOptionData(option), reason })
    if (!this._element) {
      return
    }
    if (close && this._closesOnSelect(keepOpen)) {
      this.hide(reason)
    } else if (this._config.scrollAfterSelect && this._isShown()) {
      // `scrollAfterSelect`, as select2: back to the first chosen option, or the first one.
      this._setActive(this._initialActive())
    }
  }

  // `closeOnSelect`, or the original: bootstrap-select keeps a multiple select open (unless
  // `maxOptions` is 1), select2 closes after every choice.
  _closesOnSelect(keepOpen) {
    if (keepOpen) return false
    const { closeOnSelect } = this._config
    if (closeOnSelect !== null) return closeOnSelect
    return !this._source.multiple || this._remote || this._config.maxOptions === 1
  }

  // The chosen options, without the placeholder.
  _chosen() {
    return [...this._source.selectedOptions].filter(option => option !== this._placeholderOption)
  }

  // A value that `allowClear` can remove.
  _hasValue() {
    const select = this._source
    return this._chosen().length > 0 && (select.multiple || select.value !== '')
  }

  /**
   * Empties the field (`allowClear`): `clear` before (cancelable) with the objects of the
   * chosen options, then the <select> goes back to the placeholder, or to no option, with
   * input, change and `changed`, then `cleared`.
   */
  _clearValue() {
    const select = this._source
    if (!this._toggle || this._isDisabled() || !this._hasValue()) {
      return false
    }
    const data = this._chosen().map(option => getOptionData(option))
    const event = this._trigger('clear', { data })
    if (!this._element || event.defaultPrevented) {
      return false
    }
    const previousValue = this._values()
    if (select.multiple) {
      for (const option of this._chosen()) option.selected = false
    } else if (this._placeholderOption) {
      this._placeholderOption.selected = true
    } else {
      select.selectedIndex = -1
    }
    this._dispatchChange({ clickedIndex: null, isSelected: null, previousValue })
    if (this._element) this._trigger('cleared', { data })
    return true
  }

  _values() {
    const select = this._source
    return select.multiple ? [...select.selectedOptions].map(item => item.value) : select.value
  }

  _dispatchChange(payload) {
    const select = this._source
    this._pendingChange = payload
    select.dispatchEvent(new Event('input', { bubbles: true }))
    select.dispatchEvent(new Event('change', { bubbles: true }))
    this._pendingChange = null
  }

  // The selected options of the <optgroup> of an option and its `data-super-select-max-options`.
  _groupLimit(option) {
    const group = option.parentElement?.localName === 'optgroup' ? option.parentElement : null
    const max = Number(group?.getAttribute('data-super-select-max-options'))
    return group && Number.isInteger(max) && max > 0 ? { group, max, selected: [...group.children].filter(item => item.selected && item !== this._placeholderOption) } : null
  }

  /**
   * Before selecting `option` on a multiple select: the options to deselect. With a limit
   * of 1 (total or of the group) the new choice replaces the old one; with a higher limit
   * reached the result is null, a message appears and `maxReached`/`maxReachedGrp` are
   * emitted.
   */
  _roomFor(option) {
    const max = this._config.maxOptions
    const total = this._chosen()
    const group = this._groupLimit(option)
    const fullTotal = max !== false && total.length >= max
    const fullGroup = group !== null && group.selected.length >= group.max
    // Replacing the choice of a group with a limit of 1 does not change the total.
    if (fullGroup && group.max === 1) {
      return group.selected
    }
    if (fullTotal && max === 1) {
      return total
    }
    if (fullTotal || fullGroup) {
      this._limitReached(fullTotal, fullGroup ? group.max : null)
      return null
    }
    return []
  }

  // The message of `maxOptionsText` ({n} = the limit) and the events of a limit reached.
  _limitReached(total, groupMax) {
    const messages = []
    if (total) messages.push(this._maxText(0, this._config.maxOptions))
    if (groupMax !== null) messages.push(this._maxText(1, groupMax))
    this._notice(messages.join(' '))
    if (total) this._trigger('maxReached')
    if (groupMax !== null) this._trigger('maxReachedGrp')
  }

  // `maxOptionsText` as in bootstrap-select: a string, [total, group] or a function of the
  // two limits that returns them; otherwise the labels, singular or plural.
  _maxText(index, limit) {
    const option = this._config.maxOptionsText
    const max = this._config.maxOptions
    const value = typeof option === 'function' ? option(max, limit)[index] : (Array.isArray(option) ? option[index] : option)
    const key = `maxOptions${index ? 'Group' : ''}${limit === 1 ? 'One' : ''}`
    return String(value ?? this._label(key)).replaceAll('{n}', String(limit))
  }

  // Shows a message at the bottom of the menu for a moment and announces it.
  _notice(text) {
    clearTimeout(this._noticeTimer)
    this._menu.querySelector('.super-select-notice')?.remove()
    const notice = createNotice(text)
    this._menu.append(notice)
    this._noticeTimer = setTimeout(() => notice.remove(), NOTICE_DURATION)
    this._announce(text, 0)
  }

  // selectAll() and deselectAll(): the visible, enabled options, within the limits.
  _changeAll(selected) {
    const select = this._source
    if (!this._toggle || !select.multiple || this._isDisabled() || this._remote) {
      return false
    }
    const previousValue = this._values()
    let changed = false
    let stopped = null
    for (const position of this._list.positions) {
      const { option, disabled } = this._options[position]
      if (disabled || option.selected === selected) continue
      if (selected) {
        const max = this._config.maxOptions
        const group = this._groupLimit(option)
        const fullTotal = max !== false && select.selectedOptions.length >= max
        const fullGroup = group !== null && group.selected.length >= group.max
        if (fullTotal || fullGroup) {
          // Both limits can stop options: each one is reported once.
          stopped = { total: Boolean(stopped?.total || fullTotal), group: stopped?.group ?? (fullGroup ? group.max : null) }
          continue
        }
      }
      option.selected = selected
      changed = true
    }
    if (changed) {
      this._dispatchChange({ clickedIndex: null, isSelected: null, previousValue })
    }
    if (stopped && this._element) {
      this._limitReached(stopped.total, stopped.group)
    }
    return changed
  }

  // Every change of the <select>, from the menu or from a script that dispatches
  // `change`, updates the button and emits `changed`, as in bootstrap-select.
  _handleChange() {
    const payload = this._pendingChange ?? { clickedIndex: null, isSelected: null, previousValue: null }
    if (this._tagsField) {
      // A change made by a script (or by val()) gives the tags of the new value; the element
      // gets back the values kept (without duplicates, within maxTags) (review of M2).
      if (!this._pushingTags) {
        this._items = this._limitTags(this._readTags())
        this._writeTags()
      }
      this._renderTags()
    } else {
      this._renderToggle()
      this._syncOptions()
    }
    this._syncState()
    this._trigger('changed', payload)
  }

  _syncOptions() {
    this._list.sync(this._options)
  }

  // The text of the button, as bootstrap-select's render(): the chosen options (their
  // `title`, their HTML with `showContent`, or icon, text and subtext), otherwise the
  // placeholder from `title` or `noneSelectedText`.
  _renderToggle() {
    const select = this._source
    const value = this._toggle.querySelector('.super-select-value')
    const chosen = this._chosen().filter(option => !(this._config.hideDisabled && option.disabled))
    const entries = new Map(this._options.map(entry => [entry.option, entry]))
    const format = this._config.selectedTextFormat
    // In the remote search the total is the options in the <select>, not the results.
    const countText = this._countText(chosen.length, this._remote ? [...select.options].filter(option => option !== this._placeholderOption).length : this._options.length)
    if (this._count) this._count.textContent = countText
    value.replaceChildren()
    // `selectedTextFormat`: 'static' always shows the placeholder, 'count' the number of
    // choices from two, 'count > N' from N + 1, as in bootstrap-select.
    const limit = format === 'count' ? 1 : Number(COUNT_FORMAT.exec(format)?.[1] ?? Number.POSITIVE_INFINITY)
    const showCount = select.multiple && chosen.length > limit
    for (const [count, option] of (format === 'static' || showCount ? [] : chosen.slice(0, MAX_BUTTON_ITEMS)).entries()) {
      if (count) value.append(this._config.multipleSeparator)
      const entry = entries.get(option) ?? { option, ...describeOption(option) }
      const part = document.createElement('span')
      part.className = 'super-select-value-item'
      if (this._config.templateSelection) {
        fillLabel(part, entry, this._config, { html: this._config.showContent, showIcon: this._config.showIcon, template: this._config.templateSelection })
      } else if (option.title) {
        part.textContent = option.title
      } else {
        fillLabel(part, entry, this._config, {
          html: this._config.showContent,
          showIcon: this._config.showIcon,
          showSubtext: this._config.showSubtext && !select.multiple
        })
      }
      value.append(part)
    }
    if (chosen.length > MAX_BUTTON_ITEMS && !showCount && format !== 'static') value.append('...')
    const empty = !chosen.length
    if (showCount) {
      value.textContent = countText
    } else if (empty || format === 'static') {
      value.textContent = this._config.title ?? this._label('noneSelected', 'noneSelectedText')
    }
    this._toggle.classList.toggle(CLASS_PLACEHOLDER, select.multiple ? empty : (empty || select.value === ''))
    this._toggle.title = value.textContent.trim()
  }

  // `countSelectedText`: a string or a function of the chosen and the total options, with
  // {0} and {1} as in bootstrap-select (or {count} and {total}); otherwise the labels.
  _countText(count, total) {
    const option = this._config.countSelectedText
    const text = typeof option === 'function' ? option(count, total) : (option ?? this._label(count === 1 ? 'countSelectedOne' : 'countSelected'))
    return String(text).replaceAll('{0}', count).replaceAll('{count}', count).replaceAll('{1}', total).replaceAll('{total}', total)
  }

  _setShown(shown) {
    this._hostState.className(CLASS_SHOW, shown)
    this._menu.classList.toggle(CLASS_SHOW, shown)
    this._toggle.setAttribute('aria-expanded', String(shown))
    this._search?.setAttribute('aria-expanded', String(shown))
    this._watcher?.disconnect()
    this._watcher = null
    if (shown) {
      openInstances.add(this)
      // Only while the menu is open: a field removed from the page or disabled (also by a
      // <fieldset>) closes it, otherwise the menu would stay without its field.
      if (typeof MutationObserver === 'function') {
        this._watcher = new MutationObserver(() => {
          if (!this._element?.isConnected) this.hide('removed')
          else if (this._isDisabled()) this._syncState()
        })
        this._watcher.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] })
      }
      if (this._usesTopLayer()) this._menu.showPopover()
    } else {
      openInstances.delete(this)
      if (this._usesTopLayer() && this._menu.matches(':popover-open')) this._menu.hidePopover()
      this._setActive(-1)
    }
  }

  // The top layer (Popover API) keeps the menu above modals and out of the clipping of
  // tables and containers with `overflow`; without it the `fixed` strategy of Popper
  // does most of the same.
  _usesTopLayer() {
    if (this._config.display === 'static' || typeof this._menu.showPopover !== 'function') {
      return false
    }
    if (!this._menu.hasAttribute('popover')) this._menu.popover = 'manual'
    return true
  }

  // Before positioning: the number of visible rows (`size`), from the height of an option.
  _resizePopup() {
    const { size } = this._config
    const style = this._menu.style
    style.removeProperty('--super-select-menu-available-height')
    style.removeProperty('--super-select-listbox-max-height')
    style.removeProperty('--super-select-listbox-min-height')
    const row = this._list.rowHeight()
    if (row) {
      if (Number.isInteger(size) && this._options.length > size) {
        style.setProperty('--super-select-listbox-max-height', `${row * size}px`)
      } else if (size === 'auto' && this._options.length > MIN_AUTO_ROWS) {
        style.setProperty('--super-select-listbox-min-height', `${row * MIN_AUTO_ROWS}px`)
      }
    }
    this._list.update()
    this._popper?.update()
  }

  _createPopper() {
    if (this._config.display === 'static') {
      return
    }
    const options = popperOptions({
      dropupAuto: this._config.dropupAuto,
      alignRight: this._config.dropdownAlignRight,
      windowPadding: this._config.windowPadding,
      rtl: this._direction === 'rtl'
    })
    // The menu of the autocomplete is attached to its field (#9).
    this._popper = Popper.createPopper(this._toggle ?? this._acAnchor, this._menu, options)
    this._popper.forceUpdate()
  }

  // After a re-render with the menu open (refresh, update).
  _syncVisibleView() {
    // Popper was prepared on the new nodes before they entered the page: its scroll
    // listeners are attached again to the scrollable ancestors of the field.
    this._popper?.setOptions(options => options)
    if (this._remote) this._remoteQuery({ immediate: true })
    else this._setActive(this._initialActive(), { scroll: 'center' })
  }

  _captureFocus() {
    return captureFocus(this._element, this._menu)
  }

  _restoreFocus(state) {
    return restoreFocus(this._element, this._menu, state)
  }

  _focusInput() {
    ;(this._toggle ?? this._tagsInput ?? this._acInput)?.focus()
  }

  // Static

  /** Closes the open menus on a click or a Tab outside them (document listeners, #1). */
  static clearMenus(event) {
    if (event.button === 2 || (event.type === 'keyup' && event.key !== 'Tab')) {
      return
    }
    for (const instance of [...openInstances]) {
      const path = event.composedPath()
      // A field removed from the page closes its menu, also in an external `container`.
      if (instance._element.isConnected && (path.includes(instance._element) || path.includes(instance._menu))) {
        continue
      }
      instance.hide(event.type === 'keyup' ? 'tab' : 'outside')
    }
  }
}

// The tags mode keeps its methods in tags/tags-mode.js (#8), the autocomplete in
// autocomplete/autocomplete-mode.js (#9).
Object.assign(SuperSelect.prototype, TagsMode, AutocompleteMode)

registerComponent(SuperSelect)

export default SuperSelect
