import * as Popper from '@popperjs/core'
import BaseComponent from './base-component.js'
import EventHandler from './dom/event-handler.js'
import { listenOutside, registerComponent } from './data-api.js'
import ListView from './dropdown/list.js'
import { flattenOptions, readEntries } from './dropdown/model.js'
import { isTypeaheadKey, navigate, typeahead } from './dropdown/keyboard.js'
import { popperOptions } from './dropdown/position.js'
import { createLiveRegion, createMenu, createNotice, createToggle, fillLabel } from './dropdown/view.js'
import { captureFocus, restoreFocus } from './util/focus-state.js'
import { getElement } from './util/index.js'
import { getLabels, label, validateLabels } from './util/labels.js'
import { resolveMode } from './util/mode.js'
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

// Classes of the <select> that style a native field: they are not copied to the host,
// whose layout classes (grid, spacing, width) follow the <select> as in bootstrap-select.
// Sizes and validation states are read by later tasks (#5, #6).
const FIELD_CLASSES = new Set([
  'form-control', 'form-control-sm', 'form-control-lg', 'form-select', 'form-select-sm', 'form-select-lg',
  'custom-select', 'custom-select-sm', 'custom-select-lg', 'selectpicker', 'is-invalid', 'is-valid'
])

// The options of the later modes are already typed, so that the mode can be resolved;
// their content is defined by the tasks that implement them (#7, #8, #9).
const Default = {
  actionsBox: false,
  allowList: DefaultAllowlist,
  autocomplete: null,
  container: false,
  countSelectedText: null,
  deselectAllText: null,
  display: false,
  doneButton: false,
  doneButtonText: null,
  dropdownAlignRight: false,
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
  maxOptions: false,
  maxOptionsText: null,
  mobile: false,
  multipleSeparator: ', ',
  noneResultsText: null,
  noneSelectedText: null,
  remote: null,
  sanitize: true,
  sanitizeFn: null,
  selectAllText: null,
  selectedTextFormat: 'values',
  selectOnTab: false,
  showContent: true,
  showIcon: true,
  showSubtext: false,
  showTick: false,
  size: 'auto',
  style: '',
  tags: null,
  tickIcon: null,
  title: null,
  virtualScroll: 600,
  width: false,
  windowPadding: 0
}

const DefaultType = {
  actionsBox: 'boolean',
  allowList: 'object',
  autocomplete: '(null|boolean|object)',
  container: '(string|element|boolean)',
  countSelectedText: '(null|string|function)',
  deselectAllText: '(null|string)',
  display: '(boolean|string)',
  doneButton: 'boolean',
  doneButtonText: '(null|string)',
  dropdownAlignRight: '(boolean|string)',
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
  maxOptions: '(boolean|number)',
  maxOptionsText: '(null|string|array|function)',
  mobile: 'boolean',
  multipleSeparator: 'string',
  noneResultsText: '(null|string)',
  noneSelectedText: '(null|string)',
  remote: '(null|boolean|object)',
  sanitize: 'boolean',
  sanitizeFn: '(null|function)',
  selectAllText: '(null|string)',
  selectedTextFormat: 'string',
  selectOnTab: 'boolean',
  showContent: 'boolean',
  showIcon: 'boolean',
  showSubtext: 'boolean',
  showTick: 'boolean',
  size: '(string|number|boolean)',
  style: 'string',
  tags: '(null|boolean|object)',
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
    if (this.mode === 'dropdown') {
      // The interface lives in a new host that takes the place of the <select> and
      // contains it, hidden, as the source of the value (#2).
      this._element = document.createElement('div')
      this._prepareSource()
    }
    this._renderView(this._config, null)
    if (this._toggle) {
      this._trigger('rendered')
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

  /** 'dropdown', 'remote', 'tags' or 'autocomplete', from the element and the options. */
  get mode() {
    return this._source ? resolveMode(this._source, this._config) : null
  }

  // Public

  /** Opens the menu. Returns false when it is already open, disabled or canceled. */
  show(reason = 'api') {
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
    this._setActive(this._initialActive(), { scroll: 'center' })
    this._trigger('shown', { relatedTarget: this._toggle, reason })
    return true
  }

  /** Closes the menu. Returns false when it is already closed or canceled. */
  hide(reason = 'api') {
    if (!this._toggle || this._rendering || !this._isShown()) {
      return false
    }
    const event = this._trigger('hide', { relatedTarget: this._toggle, reason })
    if (!this._element || event.defaultPrevented) {
      return false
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

  /** Writes again the button from the <select>, then emits `rendered`. */
  render() {
    if (!this._toggle) {
      return
    }
    this._renderToggle()
    this._syncOptions()
    this._syncState()
    this._trigger('rendered')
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
    if (select.multiple) {
      const values = new Set((Array.isArray(value) ? value : [value]).map(String))
      for (const option of select.options) option.selected = values.has(option.value)
    } else {
      select.value = Array.isArray(value) ? String(value[0] ?? '') : String(value)
    }
    this._dispatchChange({ clickedIndex: null, isSelected: null, previousValue })
    return this._element ? this._values() : undefined
  }

  /**
   * Reads again options, groups and state of the <select> after changes made by a script
   * (options added or removed, `disabled`), then emits `refreshed`.
   */
  refresh() {
    if (!this._toggle || this._rendering) {
      return false
    }
    this._closeIfDisabled()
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
    this._renderView(candidate, null)
    return true
  }

  /**
   * Classes of the button, as bootstrap-select's setStyle(): 'add' and 'remove' change
   * them, without the second argument they replace those of `style`.
   */
  setStyle(classes = this._config.style, action) {
    if (!this._toggle) {
      return
    }
    const list = String(classes ?? '').split(/\s+/).filter(Boolean)
    const current = this._config.style.split(/\s+/).filter(Boolean)
    let next
    if (action === 'add') next = [...new Set([...current, ...list])]
    else if (action === 'remove') next = current.filter(name => !list.includes(name))
    else next = list
    this._toggle.classList.remove(...current)
    this._toggle.classList.add(...next)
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
    return { ...validateLabels(config), container }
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

  _isShown() {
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
    if (!this._toggle) {
      return
    }
    const select = this._source
    const disabled = this._isDisabled()
    if (disabled && this._isShown()) this.hide('disabled')
    this._toggle.disabled = disabled
    this._hostState.className(CLASS_DISABLED, disabled)
    const invalid = select.classList.contains('is-invalid') || (this._reportedInvalid && !select.validity.valid)
    this._hostState.className('super-select-is-invalid', invalid)
    this._hostState.className('super-select-is-valid', !invalid && select.classList.contains('is-valid'))
    if (invalid) this._toggle.setAttribute('aria-invalid', 'true')
    else this._toggle.removeAttribute('aria-invalid')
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
      labelledBy,
      label: select.getAttribute('aria-label'),
      multiple: select.multiple
    }
    this._mobileActive = this._config.mobile && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    this._active = -1
    this._typeahead = ''
  }

  _buildView() {
    if (this.mode !== 'dropdown') {
      this._toggle = null
      this._menu = null
      return
    }
    const labels = getLabels(this._config)
    this._toggle = createToggle(this._ids)
    this._toggle.classList.add(...this._config.style.split(/\s+/).filter(Boolean))
    // On a multiple select the name of the button includes the number of chosen items, from
    // a hidden element: aria-labelledby reads it anyway.
    this._count = this._source.multiple ? Object.assign(document.createElement('span'), { id: this._ids.count, className: 'super-select-count', hidden: true }) : null
    if (this._ids.labelledBy) this._toggle.setAttribute('aria-labelledby', [this._ids.labelledBy, this._count?.id].filter(Boolean).join(' '))
    else if (this._ids.label) this._toggle.setAttribute('aria-label', this._ids.label)
    this._menu = createMenu(this._ids, this._config, labels)
    // Without a number of rows (`size: 'auto'` or false) the menu fits the room left in
    // the window (position.js) and scrolls inside.
    this._menu.classList.toggle('super-select-fit-window', !Number.isInteger(this._config.size))
    this._menu.classList.toggle('super-select-show-tick', this._source.multiple || this._config.showTick)
    this._listbox = this._menu.querySelector('[role="listbox"]')
    this._search = this._menu.querySelector('.super-select-search-input')
    this._noResults = this._menu.querySelector('.super-select-no-results')
    this._entries = readEntries(this._source, { hideDisabled: this._config.hideDisabled, skip: this._placeholderOption })
    this._options = flattenOptions(this._entries)
    this._list = new ListView(this._listbox, { config: this._config, ids: this._ids, total: this._options.length })
    this._list.render(this._entries)
    this._live = this._config.liveSearch || this._source.multiple ? createLiveRegion() : null
    // The message of the browser for a <select> that is not valid (`required`), linked to the button.
    this._feedback = Object.assign(document.createElement('div'), { id: `${this._uid}-feedback`, className: 'super-select-feedback', hidden: true })
    this._toggle.setAttribute('aria-describedby', [this._source.getAttribute('aria-describedby'), this._feedback.id].filter(Boolean).join(' '))
    this._element.append(...[this._toggle, this._count, this._menu, this._live, this._feedback].filter(Boolean))
  }

  // The host takes the place of the <select> the first time and keeps it inside,
  // hidden and out of the tab order; dispose() gives it back (`_releaseInputs`).
  _attachInputs() {
    const select = this._source
    if (!this._toggle || this._element.contains(select)) {
      return
    }
    this._sourceAttributes = ['tabindex', 'aria-hidden'].map(name => [name, select.getAttribute(name)])
    this._sourceHadClass = select.classList.contains('super-select-native')
    select.before(this._element)
    this._element.prepend(select)
    select.classList.add('super-select-native')
  }

  _releaseInputs() {
    const select = this._source
    if (!this._element || this._element === select || !this._element.contains(select)) {
      this._restoreSource()
      return
    }
    this._element.before(select)
    this._element.remove()
    if (!this._sourceHadClass) select.classList.remove('super-select-native')
    if (!select.classList.length) select.removeAttribute('class')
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
    if (!this._toggle) {
      return
    }
    const state = this._hostState
    const select = this._source
    state.className('super-select', true)
    state.className('super-select-dropdown', true)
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
        if (value === null) select.removeAttribute(name)
        else select.setAttribute(name, value)
      }
    } else {
      // `tabindex` and `autofocus` of the <select> pass to the button.
      const tabindex = this._sourceAttributes?.find(([name]) => name === 'tabindex')?.[1]
      if (tabindex !== null && tabindex !== undefined) this._toggle.setAttribute('tabindex', tabindex)
      this._toggle.autofocus = select.hasAttribute('autofocus')
      select.tabIndex = -1
      select.setAttribute('aria-hidden', 'true')
    }
    this._syncState()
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
    if (width === 'auto' && host.isConnected) {
      this._menu.classList.add('super-select-measure')
      const menuWidth = this._menu.offsetWidth
      this._menu.classList.remove('super-select-measure')
      host.style.width = `${Math.max(menuWidth, this._toggle.offsetWidth)}px`
    }
  }

  _bindView() {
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
    }, { passive: true })
    if (this._search) {
      this._listen(this._search, `input${EVENT_KEY}`, () => this._filter())
      this._listen(this._search, `keydown${EVENT_KEY}`, event => this._handleSearchKeydown(event))
    }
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
          this.render()
        }, 0)
      })
    }
    this._scope.listenNative(this._source, 'focus', () => {
      if (!this._mobileActive) this._toggle.focus()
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
      this._choose(position, 'select')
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
      } else if (isTypeaheadKey(event) && this.show('keyboard')) {
        event.preventDefault()
        if (this._search) {
          // The first character starts the search, as typing it in the field.
          this._search.value = key
          this._filter()
        } else {
          this._typeaheadKey(key)
        }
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
    if (entry && !(this._source.multiple && entry.option.selected)) this._choose(this._active, 'select', { close: false })
    if (this._element) this.hide('select')
  }

  // Ctrl+A (Cmd+A) on a multiple select, as in the listbox pattern of ARIA.
  _isSelectAllKey(event) {
    return this._source.multiple && (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'a'
  }

  // Selects all the visible options, or deselects them when they are all selected.
  _toggleAll() {
    const all = this._list.positions.filter(position => !this._options[position].disabled)
    if (all.every(position => this._options[position].option.selected)) this.deselectAll()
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
    const selected = positions.find(position => this._options[position].option.selected && !this._options[position].disabled)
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
    const query = this._search.value
    const matches = createMatcher(query, { style: this._config.liveSearchStyle, normalize: this._config.liveSearchNormalize })
    this._list.render(query.trim() ? filterEntries(this._entries, matches) : this._entries)
    const { positions, enabled } = this._visible()
    this._setActive(positions[enabled.indexOf(true)] ?? -1)
    const empty = query.trim() !== '' && positions.length === 0
    this._noResults.hidden = !empty
    this._noResults.textContent = empty ? this._noResultsText(query) : ''
    this._popper?.update()
    this._announce(empty ? this._noResults.textContent : this._resultsText(positions.length))
  }

  _noResultsText(query) {
    const quoted = `"${query.trim()}"`
    return this._label('noneResults', 'noneResultsText').replaceAll('{0}', quoted).replaceAll('{query}', quoted)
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
    this._noResults.hidden = true
    if (this._search.value) {
      this._search.value = ''
      this._list.render(this._entries)
    }
  }

  // Chooses an option as a click or a key does: updates the <select>, emits input,
  // change and `changed`, and closes a single select.
  _choose(position, reason, { close = true } = {}) {
    const entry = this._options[position]
    const select = this._source
    if (!entry || entry.disabled || this._isDisabled()) {
      return
    }
    const { option } = entry
    // An option removed by a script while the menu is open: nothing to choose until refresh().
    if (!select.contains(option)) {
      return
    }
    const previousValue = this._values()
    this._setActive(position)
    if (select.multiple && !option.selected && !this._makeRoom(option)) {
      return
    }
    const changed = select.multiple || !option.selected
    option.selected = select.multiple ? !option.selected : true
    if (changed) {
      this._dispatchChange({ clickedIndex: option.index, isSelected: option.selected, previousValue })
    }
    // A listener of the change may have disposed the instance.
    if (!this._element) {
      return
    }
    // A multiple select stays open, unless `maxOptions` is 1, as in bootstrap-select.
    if (close && (!select.multiple || this._config.maxOptions === 1)) {
      this.hide(reason)
    }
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
   * Before selecting `option` on a multiple select: with a limit of 1 (total or of the
   * group) the new choice replaces the old one; with a higher limit reached the option is
   * not selected, a message appears and `maxReached`/`maxReachedGrp` are emitted.
   */
  _makeRoom(option) {
    const select = this._source
    const max = this._config.maxOptions
    const total = [...select.selectedOptions].filter(item => item !== this._placeholderOption)
    const group = this._groupLimit(option)
    const fullTotal = max !== false && total.length >= max
    const fullGroup = group !== null && group.selected.length >= group.max
    // Replacing the choice of a group with a limit of 1 does not change the total.
    if (fullGroup && group.max === 1) {
      for (const item of group.selected) item.selected = false
      return true
    }
    if (fullTotal && max === 1) {
      for (const item of total) item.selected = false
      return true
    }
    if (fullTotal || fullGroup) {
      this._limitReached(fullTotal, fullGroup ? group.max : null)
      return false
    }
    return true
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
    if (!this._toggle || !select.multiple || this._isDisabled()) {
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
    this._renderToggle()
    this._syncOptions()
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
    const chosen = [...select.selectedOptions].filter(option => option !== this._placeholderOption && !(this._config.hideDisabled && option.disabled))
    const entries = new Map(this._options.map(entry => [entry.option, entry]))
    const format = this._config.selectedTextFormat
    const countText = this._countText(chosen.length, this._options.length)
    if (this._count) this._count.textContent = countText
    value.replaceChildren()
    // `selectedTextFormat`: 'static' always shows the placeholder, 'count' the number of
    // choices from two, 'count > N' from N + 1, as in bootstrap-select.
    const limit = format === 'count' ? 1 : Number(COUNT_FORMAT.exec(format)?.[1] ?? Number.POSITIVE_INFINITY)
    const showCount = select.multiple && chosen.length > limit
    for (const [count, option] of (format === 'static' || showCount ? [] : chosen.slice(0, MAX_BUTTON_ITEMS)).entries()) {
      if (count) value.append(this._config.multipleSeparator)
      const entry = entries.get(option) ?? { text: option.textContent.trim() }
      const part = document.createElement('span')
      part.className = 'super-select-value-item'
      if (option.title) {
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
    this._popper = Popper.createPopper(this._toggle, this._menu, options)
    this._popper.forceUpdate()
  }

  // After a re-render with the menu open (refresh, update).
  _syncVisibleView() {
    // Popper was prepared on the new nodes before they entered the page: its scroll
    // listeners are attached again to the scrollable ancestors of the field.
    this._popper?.setOptions(options => options)
    this._setActive(this._initialActive(), { scroll: 'center' })
  }

  _captureFocus() {
    return captureFocus(this._element, this._menu)
  }

  _restoreFocus(state) {
    return restoreFocus(this._element, this._menu, state)
  }

  _focusInput() {
    this._toggle?.focus()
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

registerComponent(SuperSelect)

export default SuperSelect
