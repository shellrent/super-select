/// <reference types="jquery" />
import type { SuperSelect, SuperSelectData, SuperSelectEventMap, SuperSelectOptions, SuperSelectTagItem } from './index.js'

/** The payload of an event, without the members of `Event`. */
export type SuperSelectPayload<Name extends keyof SuperSelectEventMap> = Omit<SuperSelectEventMap[Name], keyof Event>

/** A jQuery event of Super Select: the payload is on the event and is the second argument of the handler. */
export type JQuerySuperSelectEvent<Name extends keyof SuperSelectEventMap, Element = HTMLElement> =
  JQuery.TriggeredEvent<Element> & SuperSelectPayload<Name>

/**
 * `$.fn.superSelect`: every public method of `SuperSelect` (#10). The methods that read a
 * value (`val()` without arguments, `data`, `items`, `input`) return the one of the first
 * element, `undefined` on an empty collection; the others return the jQuery object.
 */
export interface JQuerySuperSelectPlugin {
  (this: JQuery, method: 'val'): string | string[] | undefined
  (this: JQuery, method: 'data'): SuperSelectData[] | SuperSelectTagItem[] | undefined
  (this: JQuery, method: 'items'): SuperSelectTagItem[] | undefined
  (this: JQuery, method: 'input'): HTMLInputElement | null | undefined
  (this: JQuery, ...args:
    | [options?: SuperSelectOptions]
    | [method: 'val', value: string | number | Array<string | number>]
    | [method: 'show' | 'hide' | 'toggle', reason?: string]
    | [method: 'render' | 'refresh' | 'mobile' | 'selectAll' | 'deselectAll' | 'enable' | 'disable' | 'dispose' | 'removeAll' | 'focus']
    | [method: 'add' | 'remove', item: SuperSelectTagItem]
    | [method: 'update', options?: SuperSelectOptions]
    | [method: 'setStyle', classes?: string, action?: 'add' | 'remove']
  ): JQuery
  Constructor: typeof SuperSelect
  noConflict(): JQuerySuperSelectPlugin
}

/** Registers `$.fn.superSelect` on a jQuery instance that is not `window.jQuery`. */
export function registerJQuery(jQuery: JQueryStatic): void

declare global {
  interface JQuery<TElement = HTMLElement> {
    on<Name extends keyof SuperSelectEventMap>(events: Name, handler: (this: TElement, event: JQuerySuperSelectEvent<Name, TElement>, payload: SuperSelectPayload<Name>) => unknown): this
    one<Name extends keyof SuperSelectEventMap>(events: Name, handler: (this: TElement, event: JQuerySuperSelectEvent<Name, TElement>, payload: SuperSelectPayload<Name>) => unknown): this
    superSelect: JQuerySuperSelectPlugin
  }
}
