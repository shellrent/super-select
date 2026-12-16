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
  /** Remote search without text and without results. */
  noResults: string
  /** Remote search: request in progress, next page, error. */
  searching: string
  loadingMore: string
  errorLoading: string
  /** `{n}` characters still missing (`minimumInputLength`) or too many (`maximumInputLength`). */
  inputTooShortOne: string
  inputTooShort: string
  inputTooLongOne: string
  inputTooLong: string
  /** Name of the button of `allowClear`. */
  clear: string
  /** Tags: part of the name of the list of tags, after the label of the field. */
  tagList: string
  /** Tags: name of the button of a tag and announcements; `{tag}` is its text. */
  removeTag: string
  tagAdded: string
  tagRemoved: string
  tagExists: string
}

/** A tokenizer of Bloodhound: by name, on the fields of an object, or a function. */
export type SuperSelectTokenizer = 'whitespace' | 'nonword' | { type?: 'whitespace' | 'nonword', keys: string[] } | ((datum: unknown) => string[])

/** The context of the templates of a dataset. */
export interface SuperSelectTemplateContext {
  query: string
  suggestions: unknown[]
  dataset: string
}

/** A dataset of the autocomplete: typeahead.js with the options of Bloodhound. */
export interface SuperSelectDataset {
  name?: string | null
  /** A list (local data) or a function as typeahead. */
  source?: unknown[] | ((query: string, sync: (suggestions: unknown[]) => void, async: (suggestions: unknown[]) => void) => void) | null
  async?: boolean | null
  limit?: number
  /** Text written in the field. */
  display?: string | ((suggestion: unknown) => string) | null
  templates?: {
    notFound?: string | ((context: SuperSelectTemplateContext) => string | Node | null) | null
    pending?: string | ((context: SuperSelectTemplateContext) => string | Node | null) | null
    header?: string | ((context: SuperSelectTemplateContext) => string | Node | null) | null
    footer?: string | ((context: SuperSelectTemplateContext) => string | Node | null) | null
    suggestion?: ((suggestion: unknown) => string | Node | null) | null
  } | null
  local?: unknown[] | null
  prefetch?: string | {
    url: string
    cache?: boolean
    cacheKey?: string | null
    ttl?: number
    thumbprint?: string
    prepare?: ((request: { url: string, method: string, headers: Record<string, string>, credentials: RequestCredentials }) => object) | null
    transform?: ((response: unknown) => unknown[]) | null
    headers?: Record<string, string>
    credentials?: RequestCredentials
  } | null
  /** The engine of the remote search, with `prepare` and `transform` of Bloodhound. */
  remote?: string | (Omit<SuperSelectRemoteOptions, 'prepare'> & {
    prepare?: ((query: string, request: Omit<SuperSelectRequest, 'params' | 'signal'>) => object) | null
    transform?: ((response: unknown) => unknown[]) | null
  }) | null
  datumTokenizer?: SuperSelectTokenizer | null
  queryTokenizer?: SuperSelectTokenizer | null
  identify?: string | ((datum: unknown) => string) | null
  sufficient?: number
  sorter?: ((a: unknown, b: unknown) => number) | null
}

/** Options of the autocomplete; without `datasets` the group is the only dataset. */
export interface SuperSelectAutocompleteOptions extends SuperSelectDataset {
  minLength?: number
  highlight?: boolean
  hint?: boolean
  /** Empties a text not chosen from the suggestions when the field loses the focus. */
  forceSelection?: boolean
  /** Additional classes; the classes super-select-* stay. */
  classNames?: Partial<Record<'input' | 'hint' | 'menu' | 'dataset' | 'suggestion' | 'cursor' | 'highlight', string>> | null
  datasets?: SuperSelectDataset[] | null
}

/** A tag: a string, or an object read with `itemValue`, `itemText` and `itemTitle`. */
export type SuperSelectTagItem = string | Record<string, unknown>

/** Options of the tags: those of bootstrap-tagsinput, with the user values of select2. */
export interface SuperSelectTagsOptions {
  /** Initial tags in place of the value of the element (values or objects). */
  items?: SuperSelectTagItem[] | null
  /** Field or function of the value of an object; default `value`, then `id`. */
  itemValue?: string | ((item: SuperSelectTagItem) => unknown) | null
  /** Field or function of the text; default `text`, then `label`, then the value. */
  itemText?: string | ((item: SuperSelectTagItem) => unknown) | null
  /** Field or function of the title of the tag. */
  itemTitle?: string | ((item: SuperSelectTagItem) => unknown) | null
  /** Additional classes of a tag. */
  tagClass?: string | ((item: SuperSelectTagItem) => string) | null
  /** Free text becomes a tag (strings; with objects only through `createTag`). */
  freeInput?: boolean
  /** The text becomes a tag when the field loses the focus. */
  addOnBlur?: boolean
  maxTags?: number | null
  /** The text becomes a tag when it reaches this length. */
  maxChars?: number | null
  /** Values of `KeyboardEvent.key` that confirm a tag; default Enter and comma. */
  confirmKeys?: string[]
  /** Separator of the values of an <input>. */
  delimiter?: string
  /** Splits the value of an <input> in place of `delimiter`. */
  delimiterRegex?: RegExp | string | null
  /** The confirm keys keep their normal effect on an empty field. */
  cancelConfirmKeysOnEmpty?: boolean
  /** Reaction to a tag already present; default a short highlight. */
  onTagExists?: ((item: SuperSelectTagItem, tag: HTMLElement) => void) | null
  trimValue?: boolean
  allowDuplicates?: boolean
  /** Characters that split the typed and pasted text, as select2. */
  tokenSeparators?: string[]
  /** Splits a pasted text into the texts of the tags. */
  tokenizer?: ((text: string, separators: string[]) => string[]) | null
  /** Builds the item of a text, or refuses it with null (select2). */
  createTag?: ((params: { term: string }) => SuperSelectTagItem | null) | null
  /** Places a new item in the list (select2); default at the end. */
  insertTag?: ((items: SuperSelectTagItem[], tag: SuperSelectTagItem) => void) | null
  /** One tag per line. */
  block?: boolean
}

/** An item of `data` or of a remote result, as in select2; other fields are kept. */
export interface SuperSelectItem {
  id?: string | number
  text?: string
  /** HTML of the result, always sanitized. */
  html?: string
  title?: string
  disabled?: boolean
  selected?: boolean
  /** A group of items. */
  children?: SuperSelectItem[]
  [field: string]: unknown
}

/** The object of a chosen option, as select2's data(). */
export interface SuperSelectData extends SuperSelectItem {
  id: string
  text: string
  selected: boolean
  disabled: boolean
  element: HTMLOptionElement | null
}

/** Parameters of a query of the remote search, as in select2. */
export interface SuperSelectQueryParams {
  term: string
  _type: 'query' | 'query:append'
  page?: number
}

/** The results of a response, in the format of select2. */
export interface SuperSelectResults {
  results: SuperSelectItem[]
  pagination?: { more?: boolean }
}

/** The request that `remote.transport` makes. */
export interface SuperSelectRequest {
  url: string
  method: string
  headers: Record<string, string>
  credentials: RequestCredentials
  body: string | null
  params: SuperSelectQueryParams
  signal: AbortSignal
}

/** Options of the remote search: those of `ajax` in select2, `wildcard` and `rateLimitBy` from Bloodhound. */
export interface SuperSelectRemoteOptions {
  /** URL, or a function of the parameters that returns it. */
  url?: string | ((params: SuperSelectQueryParams) => string)
  /** Text of the URL replaced by the encoded search text; without `data` no parameters are added. */
  wildcard?: string | null
  /** Wait after typing, in milliseconds (default 0). */
  delay?: number
  /** 'debounce' (default) waits for a pause, 'throttle' sends at most one request every `delay`. */
  rateLimitBy?: 'debounce' | 'throttle'
  /** Parameters of the request; default `{ term, _type, page, q }`. */
  data?: ((params: SuperSelectQueryParams) => Record<string, unknown> | string) | null
  /** Default 'GET'; other methods send the parameters as a form. */
  method?: string
  /** Additional headers; `X-Requested-With: XMLHttpRequest` is added to the same origin. */
  headers?: Record<string, string>
  credentials?: RequestCredentials
  /** Adapts the response to `{ results, pagination: { more } }`; without it the response is a list or already has `results`. */
  processResults?: ((response: unknown, params: SuperSelectQueryParams) => SuperSelectResults | SuperSelectItem[]) | null
  /** Changes the request of a query (Bloodhound): returns the request to send. */
  prepare?: ((params: SuperSelectQueryParams, request: Omit<SuperSelectRequest, 'params' | 'signal'>) => object) | null
  /** Makes the request in place of `fetch`; the return value may have `abort()`. */
  transport?: ((request: SuperSelectRequest, success: (response: unknown) => void, failure: (error?: unknown) => void) => { abort?: () => void } | void) | null
  /** Keeps the results of every request for the life of the instance. */
  cache?: boolean
}

/** Elements and attributes allowed in the HTML of the options, as in Bootstrap. */
export type SuperSelectAllowList = Record<string, Array<string | RegExp>>

/** Options. The groups `remote`, `tags` and `autocomplete` choose the mode. */
export interface SuperSelectOptions {
  /** BCP 47 tag of the interface texts, or 'default' for the language of the runtime. */
  locale?: string
  labels?: Partial<SuperSelectLabels>
  /** Remote search on a <select> (select2); `url` or `transport` is required. */
  remote?: SuperSelectRemoteOptions | null
  /** Tags on an <input> or a <select multiple> (bootstrap-tagsinput). */
  tags?: boolean | SuperSelectTagsOptions | null
  /** Suggestions on an <input>, or for the tags (typeahead.js and Bloodhound). */
  autocomplete?: SuperSelectAutocompleteOptions | null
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
  /** Items added as options, as in select2; `selected` chooses them. */
  data?: SuperSelectItem[] | null
  /** Remote search: characters needed before a request, and most characters (0 = no limit). */
  minimumInputLength?: number
  maximumInputLength?: number
  /** Live search only from this number of options; negative never. */
  minimumResultsForSearch?: number
  /** Live search: returns a truthy value for the options to keep. */
  matcher?: ((params: { term: string }, data: SuperSelectData) => unknown) | null
  /** Order of the options shown (and of the remote results). */
  sorter?: ((items: SuperSelectData[], params: { term: string }) => SuperSelectData[]) | null
  /** Label of an option in the menu: text and HTML (sanitized) or a node; null keeps the default. */
  templateResult?: ((data: SuperSelectData) => string | Node | null) | null
  /** Label of a chosen option on the button. */
  templateSelection?: ((data: SuperSelectData) => string | Node | null) | null
  /** Button that empties the field, also with Delete or Backspace. */
  allowClear?: boolean
  /** Closes after a choice; default: as the original (bootstrap-select keeps a multiple select open, select2 does not). */
  closeOnSelect?: boolean | null
  /** Closing the menu chooses the active option. */
  selectOnClose?: boolean
  /** After a choice the first chosen option becomes active again. */
  scrollAfterSelect?: boolean
  /** Remote search: the menu follows the width of the results, not of the field. */
  dropdownAutoWidth?: boolean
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

/** `select`, `selected`, `unselect`, `unselected` (the first and third cancelable). */
export interface SuperSelectSelectEvent extends Event {
  readonly data: SuperSelectData
  readonly reason: string
}

/** `tagAdd`, `tagRemove` (cancelable), `tagAdded` (with `initial` for the tags of the creation), `tagRemoved`. */
export interface SuperSelectTagEvent extends Event {
  readonly item: SuperSelectTagItem
  /** 'keyboard', 'paste', 'blur', 'click', 'api' or 'initial'. */
  readonly reason: string
  readonly initial?: boolean
}

/** Autocomplete: `select` (cancelable), `selected`, `autocomplete` (cancelable), `highlight` (cancelable). */
export interface SuperSelectSuggestionEvent extends Event {
  readonly suggestion: unknown
  readonly dataset: string | null
  readonly reason?: string
}

/** `clear` (cancelable) and `cleared`. */
export interface SuperSelectClearEvent extends Event {
  readonly data: SuperSelectData[]
}

/** The events of the requests also report the dataset of the autocomplete that made them. */
interface SuperSelectRemoteEvent extends Event {
  readonly params: SuperSelectQueryParams
  /** Autocomplete: the name of the dataset; absent in the remote search. */
  readonly dataset?: string | null
}

/** `request` (cancelable): the request about to start. */
export interface SuperSelectRequestEvent extends SuperSelectRemoteEvent {
  readonly url: string
  readonly method: string
  readonly headers: Record<string, string>
  readonly credentials: RequestCredentials
  readonly body: string | null
}

export interface SuperSelectResponseEvent extends SuperSelectRemoteEvent {
  readonly results: SuperSelectItem[]
  readonly pagination: { more: boolean }
  readonly cached: boolean
  /** The response of the server; null from the cache. */
  readonly response: unknown
}

export interface SuperSelectRequestErrorEvent extends SuperSelectRemoteEvent {
  /** 'network', 'http', 'parse', 'format', 'transport' or 'request'. */
  readonly reason: string
  readonly status: number | null
  readonly error: Error
}

/** `rendered`: after creation and `render()`; the autocomplete adds the query and its suggestions. */
export interface SuperSelectRenderedEvent extends Event {
  readonly query?: string
  readonly suggestions?: unknown[]
}

export interface SuperSelectEventMap {
  'show.super-select': SuperSelectToggleEvent
  'shown.super-select': SuperSelectToggleEvent
  'hide.super-select': SuperSelectToggleEvent
  'hidden.super-select': SuperSelectToggleEvent
  'loaded.super-select': Event
  'rendered.super-select': SuperSelectRenderedEvent
  'refreshed.super-select': Event
  'changed.super-select': SuperSelectChangedEvent
  'maxReached.super-select': Event
  'maxReachedGrp.super-select': Event
  'select.super-select': SuperSelectSelectEvent | SuperSelectSuggestionEvent
  'selected.super-select': SuperSelectSelectEvent | SuperSelectSuggestionEvent
  'unselect.super-select': SuperSelectSelectEvent
  'unselected.super-select': SuperSelectSelectEvent
  'clear.super-select': SuperSelectClearEvent
  'cleared.super-select': SuperSelectClearEvent
  'request.super-select': SuperSelectRequestEvent
  'response.super-select': SuperSelectResponseEvent
  'requestAbort.super-select': SuperSelectRemoteEvent
  'requestError.super-select': SuperSelectRequestErrorEvent
  'autocomplete.super-select': SuperSelectSuggestionEvent
  'highlight.super-select': SuperSelectSuggestionEvent
  'tagAdd.super-select': SuperSelectTagEvent
  'tagAdded.super-select': SuperSelectTagEvent
  'tagRemove.super-select': SuperSelectTagEvent
  'tagRemoved.super-select': SuperSelectTagEvent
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
  /** The objects of the chosen options, as select2's data(): always a list; the items of the tags. */
  data(): SuperSelectData[] | SuperSelectTagItem[] | undefined
  /** Tags: adds an item (a string with the delimiter adds more tags); true if added. */
  add(item: SuperSelectTagItem): boolean
  /** Tags: removes the tag of an item or of a value. */
  remove(item: SuperSelectTagItem): boolean
  removeAll(): boolean
  /** Tags: the items, in order; undefined in the other modes. */
  items(): SuperSelectTagItem[] | undefined
  /** Tags: the text input; null in the other modes. */
  input(): HTMLInputElement | null
  /** Moves the focus to the button or to the text input of the tags. */
  focus(): void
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

declare global {
  /** Types the payload of `addEventListener(SuperSelect.eventName('changed'), …)`. */
  interface HTMLElementEventMap extends SuperSelectEventMap {}
}
