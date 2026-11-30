/// <reference types="jquery" />
import type { SuperSelect, SuperSelectOptions } from './index.js'

export interface JQuerySuperSelectPlugin {
  (this: JQuery, ...args: [options?: SuperSelectOptions] | [method: 'show' | 'hide' | 'toggle', reason?: string] | [method: 'render' | 'selectAll' | 'deselectAll' | 'dispose']): JQuery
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
