/// <reference types="jquery" />
import type { SuperSelect, SuperSelectOptions, SuperSelectTagItem } from './index.js'

export interface JQuerySuperSelectPlugin {
  (this: JQuery, ...args: [options?: SuperSelectOptions] | [method: 'show' | 'hide' | 'toggle', reason?: string] | [method: 'render' | 'refresh' | 'mobile' | 'selectAll' | 'deselectAll' | 'enable' | 'disable' | 'dispose' | 'removeAll' | 'focus'] | [method: 'add' | 'remove', item: SuperSelectTagItem] | [method: 'update', options?: SuperSelectOptions] | [method: 'setStyle', classes?: string, action?: 'add' | 'remove']): JQuery
  Constructor: typeof SuperSelect
  noConflict(): JQuerySuperSelectPlugin
}

/** Registers `$.fn.superSelect` on a jQuery instance that is not `window.jQuery`. */
export function registerJQuery(jQuery: JQueryStatic): void

declare global {
  interface JQuery {
    superSelect: JQuerySuperSelectPlugin
  }
}
