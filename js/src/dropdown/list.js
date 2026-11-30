// The listbox of the dropdown: every entry, or, with virtual scrolling (#3), only the rows
// in view plus a margin, as `virtualScroll` of bootstrap-select. Positions are the
// indices of the options among all the options of the <select> (`entry.position`).
import { createDivider, createGroupLabel, createOptionNode, renderList } from './view.js'

const CLASS_ACTIVE = 'super-select-active'
const CLASS_SELECTED = 'super-select-selected'
const OVERSCAN = 10

// The rows of a virtual list: group labels, options and dividers, one after the other.
const toRows = entries => entries.flatMap(entry => (entry.type === 'group' ?
  [{ type: 'label', entry }, ...entry.options.map(child => ({ type: child.type, entry: child, inGroup: true }))] :
  [{ type: entry.type, entry }]))

const outerHeight = node => {
  const style = getComputedStyle(node)
  return node.getBoundingClientRect().height + (Number.parseFloat(style.marginTop) || 0) + (Number.parseFloat(style.marginBottom) || 0)
}

export default class ListView {
  constructor(listbox, { config, ids, total }) {
    this._listbox = listbox
    this._config = config
    this._ids = ids
    // The menu never grows beyond the window (#6), so the listbox scrolls with any `size`.
    const { virtualScroll } = config
    this.virtual = virtualScroll === true || (virtualScroll !== false && total >= virtualScroll)
    this._nodes = new Map()
    this._heights = null
    this._active = -1
    this.positions = []
  }

  /**
   * Shows `entries` (all of them, or the result of a search) from the top; with
   * `keepScroll` where it was, for the next page of a remote search (#7).
   */
  render(entries, { keepScroll = false } = {}) {
    const options = entries.flatMap(entry => (entry.type === 'group' ? entry.options : [entry])).filter(entry => entry.type === 'option')
    this.positions = options.map(entry => entry.position)
    this._nodes.clear()
    this._first = this._last = undefined
    const scrollTop = this._listbox.scrollTop
    this._listbox.scrollTop = 0
    if (!this.virtual) {
      for (const [index, node] of renderList(this._listbox, entries, this._config, this._ids).entries()) {
        this._nodes.set(this.positions[index], node)
      }
      if (keepScroll) this._listbox.scrollTop = scrollTop
      this._markActive()
      return
    }
    this._rows = toRows(entries)
    this._setsize = options.length
    this._posinset = new Map(this.positions.map((position, index) => [position, index + 1]))
    this._layout()
    if (keepScroll) this._listbox.scrollTop = scrollTop
    this.update()
  }

  /** The rendered node of an option, or null. */
  node(position) {
    return this._nodes.get(position) ?? null
  }

  /** The height of an option, measured once the menu is visible. */
  rowHeight() {
    if (!this.virtual) return [...this._nodes.values()].find(node => node.offsetHeight)?.offsetHeight ?? 0
    this.measure()
    return this._heights.option
  }

  /** Measures the rows of a virtual list (needs a visible menu), then lays them out. */
  measure() {
    if (!this.virtual || this._heights?.option) return
    const samples = {
      option: createOptionNode({ type: 'option', index: -1, position: -1, text: 'M', className: '' }, this._config, { ...this._ids, option: `${this._ids.option}measure-` }),
      label: createGroupLabel({ id: 'measure', label: 'M' }, this._config, { ...this._ids, group: `${this._ids.group}measure-` }),
      divider: createDivider()
    }
    this._listbox.append(...Object.values(samples))
    this._heights = Object.fromEntries(Object.entries(samples).map(([name, node]) => [name, outerHeight(node)]))
    for (const node of Object.values(samples)) node.remove()
    this._layout()
    this.update()
  }

  _layout() {
    if (!this._rows) return
    const heights = this._heights ?? { option: 0, label: 0, divider: 0 }
    let top = 0
    this._tops = this._rows.map(row => {
      const start = top
      top += heights[row.type] ?? heights.option
      return start
    })
    this._total = top
    this._rowIndex = new Map(this._rows.map((row, index) => [row.type === 'option' ? row.entry.position : `row-${index}`, index]))
  }

  // The first row that ends below `offset`.
  _rowAt(offset) {
    let low = 0
    let high = this._rows.length - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (this._tops[middle + 1] <= offset) low = middle + 1
      else high = middle
    }
    return low
  }

  /** Renders the rows in view of a virtual list, after a scroll or a measure. */
  update() {
    if (!this.virtual || !this._rows) return
    const listbox = this._listbox
    // Before the first measure (menu never opened) only a first page of rows.
    let first = 0
    let last = Math.min(this._rows.length - 1, (OVERSCAN * 3) - 1)
    if (this._total > 0 && listbox.clientHeight > 0) {
      // The view is never taller than the window, also before the menu gets its height.
      const height = Math.min(listbox.clientHeight, globalThis.innerHeight || listbox.clientHeight)
      first = Math.max(0, this._rowAt(listbox.scrollTop) - OVERSCAN)
      last = Math.min(this._rows.length - 1, this._rowAt(listbox.scrollTop + height) + OVERSCAN)
    }
    if (first === this._first && last === this._last && listbox.childElementCount) return
    this._first = first
    this._last = last
    const scrollTop = listbox.scrollTop
    const fragment = document.createDocumentFragment()
    const spacer = height => {
      const node = document.createElement('div')
      node.className = 'super-select-spacer'
      node.setAttribute('aria-hidden', 'true')
      node.style.height = `${height}px`
      return node
    }
    this._nodes.clear()
    fragment.append(spacer(this._tops[first] ?? 0))
    for (let index = first; index <= last && index < this._rows.length; index++) {
      const row = this._rows[index]
      if (row.type === 'label') {
        fragment.append(createGroupLabel(row.entry, this._config, this._ids))
      } else if (row.type === 'divider') {
        fragment.append(createDivider())
      } else {
        const node = createOptionNode(row.entry, this._config, this._ids)
        node.setAttribute('aria-setsize', this._setsize)
        node.setAttribute('aria-posinset', this._posinset.get(row.entry.position))
        if (row.inGroup) node.classList.add('super-select-option-in-group')
        this._nodes.set(row.entry.position, node)
        fragment.append(node)
      }
    }
    const end = last + 1 < this._rows.length ? this._tops[last + 1] : this._total
    fragment.append(spacer(Math.max(0, this._total - end)))
    listbox.replaceChildren(fragment)
    listbox.scrollTop = scrollTop
    this._markActive()
  }

  /** Marks the active option (or none with -1). */
  setActive(position) {
    this.node(this._active)?.classList.remove(CLASS_ACTIVE)
    this._active = position
    this._markActive()
  }

  _markActive() {
    this.node(this._active)?.classList.add(CLASS_ACTIVE)
  }

  /** Scrolls the listbox, never the page, to show an option; returns its node. */
  reveal(position, block = 'nearest') {
    const listbox = this._listbox
    let top
    let height
    if (this.virtual) {
      const index = this._rowIndex?.get(position)
      if (index === undefined) return null
      top = this._tops[index]
      height = this._heights?.option ?? 0
    } else {
      const node = this.node(position)
      if (!node) return null
      const box = listbox.getBoundingClientRect()
      const rect = node.getBoundingClientRect()
      top = rect.top - box.top + listbox.scrollTop
      height = rect.height
    }
    if (block === 'center') {
      listbox.scrollTop = top - ((listbox.clientHeight - height) / 2)
    } else if (top < listbox.scrollTop) {
      listbox.scrollTop = top
    } else if (top + height > listbox.scrollTop + listbox.clientHeight) {
      listbox.scrollTop = top + height - listbox.clientHeight
    }
    this.update()
    return this.node(position)
  }

  /** Updates selection state of the rendered options from the <select>. */
  sync(options) {
    for (const [position, node] of this._nodes) {
      // A remote result without id has no option (review of M2).
      const selected = Boolean(options[position].option?.selected)
      node.classList.toggle(CLASS_SELECTED, selected)
      node.setAttribute('aria-selected', String(selected))
    }
  }
}
