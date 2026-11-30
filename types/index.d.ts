/** Package version, taken from package.json at build time. */
export declare const VERSION: string

/** The mode chosen from the element and the options: there is no `mode` option. */
export type SuperSelectMode = 'dropdown' | 'remote' | 'tags' | 'autocomplete'

/** Interface texts; every key can be replaced with the `labels` option. */
export interface SuperSelectLabels {
  noneSelected: string
  /** `{query}` is the searched text. */
  noneResults: string
  selectAll: string
  deselectAll: string
  done: string
  close: string
  /** Accessible name of the search field. */
  search: string
  resultsOne: string
  /** `{count}` is the number of results. */
  results: string
  /** `{count}` chosen of `{total}`. */
  countSelectedOne: string
  countSelected: string
  /** `{n}` is the limit. */
  maxOptionsOne: string
  maxOptions: string
  maxOptionsGroupOne: string
  maxOptionsGroup: string
}

/** Elements and attributes allowed in the HTML of the options, as in Bootstrap. */
export type SuperSelectAllowList = Record<string, Array<string | RegExp>>

/**
 * Options. The groups of the later modes (`remote`, `tags`, `autocomplete`) choose the
 * mode; their content is defined by the tasks that implement them.
 */
export interface SuperSelectOptions {
  /** BCP 47 tag of the interface texts, or 'default' for the language of the runtime. */
  locale?: string
  labels?: Partial<SuperSelectLabels>
  /** Remote search on a <select> (select2). */
  remote?: boolean | Record<string, unknown> | null
  /** Tags on an <input> or a <select multiple> (bootstrap-tagsinput). */
  tags?: boolean | Record<string, unknown> | null
  /** Suggestions on an <input>, or for the tags (typeahead.js and Bloodhound). */
  autocomplete?: boolean | Record<string, unknown> | null
  /** Text of the button without a choice; default from `labels.noneSelected`. */
  noneSelectedText?: string | null
  /** Placeholder of the button; default from the `title` attribute of the <select>. */
  title?: string | null
  /** Size of the field; otherwise the Bootstrap size classes of the <select> or of a parent input group. */
  fieldSize?: 'sm' | 'lg' | null
  /** Additional classes of the button. */
  style?: string
  /** false (theme), 'auto' (widest option), 'fit' (text of the button) or a CSS width. */
  width?: false | 'auto' | 'fit' | string
  /** Visible rows of the menu: 'auto' (room left in the window), a number, or false. */
  size?: 'auto' | number | false
  /** Header of the menu, with a close button. */
  header?: string | boolean
  /** Aligns the menu to the end of the field; 'auto' to the side with room. */
  dropdownAlignRight?: boolean | 'auto'
  /** Opens upward when there is more room above. */
  dropupAuto?: boolean
  /** Margins of the window that the menu does not cover: one number or [top, right, bottom, left]. */
  windowPadding?: number | number[]
  /** 'static' places the menu below the field without Popper; false or 'dynamic' uses Popper. */
  display?: false | 'static' | 'dynamic'
  /** Element (or selector, or true for <body>) that receives the menu. */
  container?: string | Element | boolean
  /** HTML of `data-super-select-content` also on the button. */
  showContent?: boolean
  /** Icons of `data-super-select-icon`. */
  showIcon?: boolean
  /** Subtext of the chosen option also on the button. */
  showSubtext?: boolean
  /** Tick on the selected option of a single select (always on a multiple one). */
  showTick?: boolean
  /** Hides the disabled options. */
  hideDisabled?: boolean
  /** Classes prepended to the icons. */
  iconBase?: string
  /** Icon classes of the tick in place of the SVG of the theme. */
  tickIcon?: string | null
  /** Native menu of the device on touch screens. */
  mobile?: boolean
  /** Tab chooses the active option before leaving the field. */
  selectOnTab?: boolean
  /** Search field at the top of the menu. */
  liveSearch?: boolean
  liveSearchPlaceholder?: string | null
  /** Compares without accents (default true). */
  liveSearchNormalize?: boolean
  liveSearchStyle?: 'contains' | 'startsWith'
  /** Message without results; `{0}` (or `{query}`) is the searched text. Default from `labels.noneResults`. */
  noneResultsText?: string | null
  /** Draws only the visible rows from this number of options; true always, false never. */
  virtualScroll?: number | boolean
  /** Multiple select: 'values', 'static', 'count' or 'count > N'. */
  selectedTextFormat?: string
  /** Text of the count; `{0}` (or `{count}`) chosen, `{1}` (or `{total}`) options. */
  countSelectedText?: string | ((selected: number, total: number) => string) | null
  /** Most options chosen in a multiple select; the groups use `data-super-select-max-options`. */
  maxOptions?: number | false
  /** Message of the limit, `{n}` = limit: one text, [total, group] or a function of the two limits. */
  maxOptionsText?: string | [string, string] | ((total: number | false, group: number) => [string, string]) | null
  /** "Select all" and "Deselect all" in the menu of a multiple select. */
  actionsBox?: boolean
  selectAllText?: string | null
  deselectAllText?: string | null
  /** Close button at the bottom of the menu of a multiple select. */
  doneButton?: boolean
  doneButtonText?: string | null
  /** Separator of the chosen options of a multiple select on the button. */
  multipleSeparator?: string
  /** Sanitizes the HTML of the options (only from JavaScript). */
  sanitize?: boolean
  /** Sanitizer in place of the built-in one (only from JavaScript). */
  sanitizeFn?: ((html: string) => string) | null
  /** Allowed elements and attributes (only from JavaScript). */
  allowList?: SuperSelectAllowList
}

/** Payload of the events, as properties of the event. */
export interface SuperSelectToggleEvent extends Event {
  readonly relatedTarget: HTMLButtonElement
  /** 'api', 'click', 'keyboard', 'select', 'escape', 'tab', 'outside', 'close', 'toggle' or 'other'. */
  readonly reason: string
}

export interface SuperSelectChangedEvent extends Event {
  /** Index of the chosen option in the <select>, or null for a change made by a script. */
  readonly clickedIndex: number | null
  readonly isSelected: boolean | null
  readonly previousValue: string | string[] | null
}

export interface SuperSelectEventMap {
  'show.super-select': SuperSelectToggleEvent
  'shown.super-select': SuperSelectToggleEvent
  'hide.super-select': SuperSelectToggleEvent
  'hidden.super-select': SuperSelectToggleEvent
  'loaded.super-select': Event
  'rendered.super-select': Event
  'refreshed.super-select': Event
  'changed.super-select': SuperSelectChangedEvent
  'maxReached.super-select': Event
  'maxReachedGrp.super-select': Event
}

export type SuperSelectElement = HTMLSelectElement | HTMLInputElement | string

export class SuperSelect {
  constructor(element: SuperSelectElement, options?: SuperSelectOptions)
  static readonly NAME: 'super-select'
  static readonly DATA_KEY: 'super-select'
  static readonly EVENT_KEY: '.super-select'
  static readonly VERSION: string
  static readonly Default: Readonly<Required<SuperSelectOptions>>
  static clearMenus(event: Event): void
  static readonly DefaultType: Readonly<Record<keyof SuperSelectOptions, string>>
  static getInstance(element: SuperSelectElement): SuperSelect | null
  static getOrCreateInstance(element: SuperSelectElement, options?: SuperSelectOptions): SuperSelect
  static eventName<Name extends string>(name: Name): `${Name}.super-select`
  /** 'dropdown', 'remote', 'tags' or 'autocomplete'; null after dispose(). */
  readonly mode: SuperSelectMode | null
  /** Opens the menu; false when already open, disabled or canceled. */
  show(reason?: string): boolean
  /** Closes the menu; false when already closed or canceled. */
  hide(reason?: string): boolean
  toggle(reason?: string): boolean
  /** Selects the visible, enabled options of a multiple select within the limits; one `change`. */
  selectAll(): boolean
  /** Deselects the visible, enabled options of a multiple select; one `change`. */
  deselectAll(): boolean
  /** The value: a string, or the values of a multiple select. */
  val(): string | string[] | undefined
  /** Chooses a value (a list for a multiple select); emits input, change and changed. */
  val(value: string | number | Array<string | number>): string | string[] | undefined
  /** Reads again options, groups and state of the <select>; emits `refreshed`. */
  refresh(): boolean
  /** Changes part of the configuration; an invalid one throws and changes nothing. */
  update(options?: SuperSelectOptions): boolean
  /** Classes of the button: 'add', 'remove', or replaces those of `style`. */
  setStyle(classes?: string, action?: 'add' | 'remove'): void
  /** Native menu of the device on touch screens, as the `mobile` option. */
  mobile(): boolean
  enable(): boolean
  /** Disables the field and closes the menu. */
  disable(): boolean
  /** Writes again the button from the <select> and emits `rendered`. */
  render(): void
  dispose(): void
}

/**
 * Creates the missing instances for the elements with `data-super-select` inside root
 * (and root itself). Throws the error of an invalid element, or an AggregateError.
 */
export function init(root?: Document | Element | DocumentFragment): void
