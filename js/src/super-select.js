import * as Popper from '@popperjs/core'
import BaseComponent from './base-component.js'
import EventHandler from './dom/event-handler.js'
import { listenOutside, registerComponent } from './data-api.js'
import { flattenOptions, readEntries } from './dropdown/model.js'
import { isTypeaheadKey, navigate, typeahead } from './dropdown/keyboard.js'
import { popperOptions } from './dropdown/position.js'
import { createMenu, createToggle, fillLabel, renderList } from './dropdown/view.js'
import { captureFocus, restoreFocus } from './util/focus-state.js'
import { getElement } from './util/index.js'
import { getLabels, label, validateLabels } from './util/labels.js'
import { resolveMode } from './util/mode.js'
import { DefaultAllowlist } from './util/sanitizer.js'

/**
 * Constants
 */

const NAME = 'super-select'
const CLASS_SHOW = 'super-select-show'
const CLASS_ACTIVE = 'super-select-active'
const CLASS_SELECTED = 'super-select-selected'
const CLASS_DISABLED = 'super-select-disabled'
const CLASS_PLACEHOLDER = 'super-select-placeholder'
const PLACEHOLDER_ATTRIBUTE = 'data-super-select-placeholder'
const TYPEAHEAD_RESET = 800
const MAX_BUTTON_ITEMS = 50
const MIN_AUTO_ROWS = 3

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
  allowList: DefaultAllowlist,
  autocomplete: null,
  container: false,
  display: false,
  dropdownAlignRight: false,
  dropupAuto: true,
  header: false,
  hideDisabled: false,
  iconBase: '',
  labels: {},
  locale: 'default',
  mobile: false,
  multipleSeparator: ', ',
  noneSelectedText: null,
  remote: null,
  sanitize: true,
  sanitizeFn: null,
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
  width: false,
  windowPadding: 0
}

const DefaultType = {
  allowList: 'object',
  autocomplete: '(null|boolean|object)',
  container: '(string|element|boolean)',
  display: '(boolean|string)',
  dropdownAlignRight: '(boolean|string)',
  dropupAuto: 'boolean',
  header: '(boolean|string)',
  hideDisabled: 'boolean',
  iconBase: 'string',
  labels: 'object',
  locale: 'string',
  mobile: 'boolean',
  multipleSeparator: 'string',
  noneSelectedText: '(null|string)',
  remote: '(null|boolean|object)',
  sanitize: 'boolean',
  sanitizeFn: '(null|function)',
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
    this._setShown(false)
    if (['select', 'escape', 'close', 'toggle'].includes(reason) && !this._mobileActive) {
      this._toggle.focus()
    }
    this._trigger('hidden', { relatedTarget: this._toggle, reason })
    return true
  }

  /** Opens or closes the menu. */
  toggle(reason = 'toggle') {
    return this._isShown() ? this.hide(reason) : this.show(reason)
  }

  /** Writes again the button from the <select>, then emits `rendered`. */
  render() {
    if (!this._toggle) {
      return
    }
    this._renderToggle()
    this._syncOptions()
    this._trigger('rendered')
  }

  dispose() {
    openInstances.delete(this)
    clearTimeout(this._typeaheadTimer)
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

  _isDisabled() {
    return this._source.disabled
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
    this._ownedIds = []
    for (const [index, node] of [...select.labels].entries()) {
      if (!node.id) {
        node.id = `${this._uid}-label-${index}`
        this._ownedIds.push(node)
      }
    }
    // With `title`, a single select without a choice written in the markup starts on an
    // empty option, as the title option of bootstrap-select: the form sends an empty
    // value and the reset goes back to it.
    if (this._config.title !== null && !select.multiple) {
      const hasDefault = [...select.options].some(option => option.defaultSelected)
      const option = document.createElement('option')
      option.value = ''
      option.hidden = true
      option.setAttribute(PLACEHOLDER_ATTRIBUTE, '')
      select.prepend(option)
      if (!hasDefault) select.selectedIndex = 0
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
    if (this._ids.labelledBy) this._toggle.setAttribute('aria-labelledby', this._ids.labelledBy)
    else if (this._ids.label) this._toggle.setAttribute('aria-label', this._ids.label)
    if (this._source.hasAttribute('aria-describedby')) this._toggle.setAttribute('aria-describedby', this._source.getAttribute('aria-describedby'))
    this._menu = createMenu(this._ids, this._config, labels)
    // With `size: 'auto'` the menu fits the room left in the window (position.js).
    this._menu.classList.toggle('super-select-size-auto', this._config.size === 'auto')
    this._menu.classList.toggle('super-select-show-tick', this._source.multiple || this._config.showTick)
    this._listbox = this._menu.querySelector('[role="listbox"]')
    this._entries = readEntries(this._source, { hideDisabled: this._config.hideDisabled, skip: this._placeholderOption })
    this._options = flattenOptions(this._entries)
    this._optionNodes = renderList(this._listbox, this._entries, this._config, this._ids)
    this._element.append(this._toggle, this._menu)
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
    state.className(CLASS_DISABLED, this._isDisabled())
    for (const name of select.classList) {
      if (!FIELD_CLASSES.has(name) && name !== 'super-select-native') state.className(name, true)
    }
    if (this._mobileActive) {
      // The native menu of the device: the <select> covers the button and gets the taps.
      this._toggle.tabIndex = -1
      this._toggle.setAttribute('aria-hidden', 'true')
    } else {
      select.tabIndex = -1
      select.setAttribute('aria-hidden', 'true')
    }
    this._toggle.disabled = this._isDisabled()
    if (this._config.container) {
      this._menu.dir = this._direction
    }
    this._applyWidth()
    this._renderToggle()
    this._syncOptions()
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
    // The focus stays on the button: clicks in the menu must not move it.
    this._listen(this._menu, `mousedown${EVENT_KEY}`, event => {
      if (event.button === 0) event.preventDefault()
    })
    this._listen(this._menu, `click${EVENT_KEY}`, event => this._handleMenuClick(event))
    this._listen(this._listbox, `mousemove${EVENT_KEY}`, event => {
      const node = event.target.closest?.('[role="option"]')
      const position = this._optionNodes.indexOf(node)
      if (position !== -1 && position !== this._active && !this._options[position].disabled) this._setActive(position)
    })
    this._scope.listenNative(this._source, 'change', () => this._handleChange())
    this._scope.listenNative(this._source, 'focus', () => {
      if (!this._mobileActive) this._toggle.focus()
    })
  }

  _handleMenuClick(event) {
    if (event.target.closest('.super-select-close')) {
      this.hide('close')
      return
    }
    const node = event.target.closest('[role="option"]')
    const position = this._optionNodes.indexOf(node)
    if (position !== -1 && !this._options[position].disabled) {
      this._choose(position, 'select')
    } else {
      this._toggle.focus()
    }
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
          this._setActive(navigate(this._enabled(), this._active, key))
        }
      } else if (isTypeaheadKey(event) && this.show('keyboard')) {
        event.preventDefault()
        this._typeaheadKey(key)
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
      if (this._active !== -1) this._choose(this._active, 'select')
      else this.hide('select')
    } else if (key === 'Enter' || (key === ' ' && !this._typeahead)) {
      event.preventDefault()
      if (this._active !== -1) this._choose(this._active, 'select')
    } else if (navigate(this._enabled(), this._active, key) !== null) {
      event.preventDefault()
      this._setActive(navigate(this._enabled(), this._active, key))
    } else if (isTypeaheadKey(event)) {
      event.preventDefault()
      this._typeaheadKey(key)
    }
  }

  _typeaheadKey(key) {
    clearTimeout(this._typeaheadTimer)
    this._typeahead += key
    this._typeaheadTimer = setTimeout(() => {
      this._typeahead = ''
    }, TYPEAHEAD_RESET)
    const position = typeahead(this._options.map(option => option.text), this._enabled(), this._typeahead, this._active)
    if (position !== -1) this._setActive(position)
  }

  _enabled() {
    return this._options.map(option => !option.disabled)
  }

  // The active option at opening: the selected one, otherwise the first enabled one.
  _initialActive() {
    const selected = this._options.findIndex(option => option.option.selected && !option.disabled)
    return selected === -1 ? this._enabled().indexOf(true) : selected
  }

  _setActive(position, { scroll = 'nearest' } = {}) {
    this._optionNodes[this._active]?.classList.remove(CLASS_ACTIVE)
    this._active = position
    const node = this._optionNodes[position]
    if (!node) {
      this._toggle.removeAttribute('aria-activedescendant')
      return
    }
    node.classList.add(CLASS_ACTIVE)
    this._toggle.setAttribute('aria-activedescendant', node.id)
    this._scrollIntoView(node, scroll)
  }

  // Scrolls the listbox only, never the page.
  _scrollIntoView(node, block) {
    const listbox = this._listbox
    const box = listbox.getBoundingClientRect()
    const rect = node.getBoundingClientRect()
    const top = rect.top - box.top + listbox.scrollTop
    if (block === 'center') {
      listbox.scrollTop = top - ((listbox.clientHeight - rect.height) / 2)
    } else if (rect.top < box.top) {
      listbox.scrollTop = top
    } else if (rect.bottom > box.top + listbox.clientHeight) {
      listbox.scrollTop = top + rect.height - listbox.clientHeight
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
    const previousValue = select.multiple ? [...select.selectedOptions].map(item => item.value) : select.value
    const changed = select.multiple || !option.selected
    if (select.multiple) {
      option.selected = !option.selected
    } else {
      option.selected = true
    }
    this._setActive(position)
    if (changed) {
      this._pendingChange = { clickedIndex: option.index, isSelected: option.selected, previousValue }
      select.dispatchEvent(new Event('input', { bubbles: true }))
      select.dispatchEvent(new Event('change', { bubbles: true }))
      this._pendingChange = null
    }
    if (close && !select.multiple && this._element) {
      this.hide(reason)
    }
  }

  // Every change of the <select>, from the menu or from a script that dispatches
  // `change`, updates the button and emits `changed`, as in bootstrap-select.
  _handleChange() {
    const payload = this._pendingChange ?? { clickedIndex: null, isSelected: null, previousValue: null }
    this._renderToggle()
    this._syncOptions()
    this._trigger('changed', payload)
  }

  _syncOptions() {
    for (const [position, entry] of this._options.entries()) {
      const selected = entry.option.selected
      const node = this._optionNodes[position]
      node.classList.toggle(CLASS_SELECTED, selected)
      node.setAttribute('aria-selected', String(selected))
    }
  }

  // The text of the button, as bootstrap-select's render(): the chosen options (their
  // `title`, their HTML with `showContent`, or icon, text and subtext), otherwise the
  // placeholder from `title` or `noneSelectedText`.
  _renderToggle() {
    const select = this._source
    const value = this._toggle.querySelector('.super-select-value')
    const chosen = [...select.selectedOptions].filter(option => option !== this._placeholderOption && !(this._config.hideDisabled && option.disabled))
    const entries = new Map(this._options.map(entry => [entry.option, entry]))
    value.replaceChildren()
    for (const [count, option] of chosen.slice(0, MAX_BUTTON_ITEMS).entries()) {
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
    if (chosen.length > MAX_BUTTON_ITEMS) value.append('...')
    const empty = !chosen.length
    if (empty) {
      value.textContent = this._config.title ?? this._label('noneSelected', 'noneSelectedText')
    }
    this._toggle.classList.toggle(CLASS_PLACEHOLDER, select.multiple ? empty : (empty || select.value === ''))
    this._toggle.title = value.textContent.trim()
  }

  _setShown(shown) {
    this._hostState.className(CLASS_SHOW, shown)
    this._menu.classList.toggle(CLASS_SHOW, shown)
    this._toggle.setAttribute('aria-expanded', String(shown))
    if (shown) {
      openInstances.add(this)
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
    const row = this._optionNodes.find(node => node.offsetHeight)?.offsetHeight
    if (!row) return
    if (Number.isInteger(size) && this._options.length > size) {
      style.setProperty('--super-select-listbox-max-height', `${row * size}px`)
    } else if (size === 'auto' && this._options.length > MIN_AUTO_ROWS) {
      style.setProperty('--super-select-listbox-min-height', `${row * MIN_AUTO_ROWS}px`)
    }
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
      if (path.includes(instance._element) || path.includes(instance._menu)) {
        continue
      }
      instance.hide(event.type === 'keyup' ? 'tab' : 'outside')
    }
  }
}

registerComponent(SuperSelect)

export default SuperSelect
