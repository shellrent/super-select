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
}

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
}

export type SuperSelectElement = HTMLSelectElement | HTMLInputElement | string

export class SuperSelect {
  constructor(element: SuperSelectElement, options?: SuperSelectOptions)
  static readonly NAME: 'super-select'
  static readonly DATA_KEY: 'super-select'
  static readonly EVENT_KEY: '.super-select'
  static readonly VERSION: string
  static readonly Default: Readonly<Required<SuperSelectOptions>>
  static readonly DefaultType: Readonly<Record<keyof SuperSelectOptions, string>>
  static getInstance(element: SuperSelectElement): SuperSelect | null
  static getOrCreateInstance(element: SuperSelectElement, options?: SuperSelectOptions): SuperSelect
  static eventName<Name extends string>(name: Name): `${Name}.super-select`
  /** 'dropdown', 'remote', 'tags' or 'autocomplete'; null after dispose(). */
  readonly mode: SuperSelectMode | null
  dispose(): void
}

/**
 * Creates the missing instances for the elements with `data-super-select` inside root
 * (and root itself). Throws the error of an invalid element, or an AggregateError.
 */
export function init(root?: Document | Element | DocumentFragment): void
