// Optional jQuery adapter, on the model of Tick Tock Picker #8. The core has no knowledge
// of jQuery: everything that concerns it (plugin, event mirroring, jQuery objects, opt-out)
// lives in this module, which is used only when it is imported or loaded.
import { SuperSelect } from './index.esm.js'
import { setEventBridge } from './src/dom/event-handler.js'

const PLUGIN = 'superSelect'
const OPT_OUT_ATTRIBUTE = 'data-super-select-no-jquery'
// Every public method of every mode (#10). Those that read a value return the one of the
// first element, as `.val()` of jQuery; the others return the jQuery object.
const METHODS = new Set(['add', 'data', 'deselectAll', 'disable', 'dispose', 'enable', 'focus', 'hide', 'input', 'items', 'mobile', 'refresh', 'remove', 'removeAll', 'render', 'selectAll', 'setStyle', 'show', 'toggle', 'update', 'val'])
const GETTERS = new Set(['data', 'input', 'items'])
const isGetter = (method, args) => GETTERS.has(method) || (method === 'val' && args[0] === undefined)
const registrations = new WeakMap()
const NAMESPACE = 'super-select'
// Marks the jQuery events of the bridge (they have no default action of the element) and
// the hooks of the adapter in `$.event.special`.
const BRIDGED = Symbol('super-select bridge')
const NAMESPACED = Symbol('super-select namespace')
let bridgedjQuery = null

const optedOut = () => Boolean(document.body?.hasAttribute(OPT_OUT_ATTRIBUTE))
const isjQuery = value => Boolean(value?.fn?.jquery) && typeof value.Event === 'function'

// jQuery objects in the options (for example a future `container`) become the DOM element
// they wrap, because the core accepts only elements and selectors.
const unwrap = config => {
  if (!config || typeof config !== 'object') return {}
  return Object.fromEntries(Object.entries(config).map(([key, value]) => [key, value?.jquery ? value[0] : value]))
}
const unwrapArgument = value => {
  if (value?.jquery) return value[0]
  return value && Object.getPrototypeOf(value) === Object.prototype ? unwrap(value) : value
}

// Mirrors every namespaced library event as a jQuery event before the native dispatch,
// with the same semantics as Bootstrap: jQuery handlers can cancel the event or stop it.
// The payload is on the event, as for the native listeners, and is also the second
// argument of the handlers, `(event, payload)`: jQuery replaces `event.data` with the data
// of `.on()`, so the `data` of `select`, `unselect` and `clear` is read from there.
const bridge = (element, name, detail) => {
  if (!bridgedjQuery || optedOut()) return null
  const event = bridgedjQuery.Event(name, detail)
  event[BRIDGED] = true
  // The type without the namespace, which jQuery separates only inside trigger().
  keepDefaultAction(bridgedjQuery, element, name.split('.')[0])
  bridgedjQuery(element).trigger(event, [{ ...detail }])
  return {
    propagationStopped: event.isPropagationStopped(),
    immediatePropagationStopped: event.isImmediatePropagationStopped(),
    defaultPrevented: event.isDefaultPrevented(),
    preventDefault: () => event.preventDefault()
  }
}

const specialOf = ($, type) => $.event.special[type] ?? ($.event.special[type] = {})

// jQuery's trigger() calls the method of the element with the name of the event, after
// the handlers: `select.super-select` would call `input.select()` and select the text of
// the field. A `_default` hook skips it for the events of the bridge only, and keeps any
// hook the page already has for the other events of that type.
const keepDefaultAction = ($, element, type) => {
  if (typeof element[type] !== 'function') return
  const special = specialOf($, type)
  if (special[BRIDGED]) return
  const original = special._default
  special._default = function (event, ...rest) {
    if (event?.[BRIDGED]) return true
    return original ? original.call(this, event, ...rest) : false
  }
  special[BRIDGED] = true
}

// Names of the library events that are also native events. jQuery gives a native event to
// every handler of its type, namespaced or not: a handler of `select.super-select` would
// run also when the user selects text in an <input>. A `handle` hook keeps the events
// without a namespace away from the handlers of the `super-select` namespace only.
const NATIVE_NAMES = ['select']
const keepNamespace = ($, type) => {
  const special = specialOf($, type)
  if (special[NAMESPACED]) return
  const original = special.handle
  special.handle = function (event, ...rest) {
    const namespaces = event.handleObj?.namespace?.split('.') ?? []
    if (!event.namespace && namespaces.includes(NAMESPACE)) return undefined
    return (original ?? event.handleObj.handler).call(this, event, ...rest)
  }
  special[NAMESPACED] = true
}

/**
 * Registers `$.fn.superSelect` on a jQuery instance. Called automatically for
 * window.jQuery; call it explicitly for an instance that is not global.
 */
export function registerJQuery($) {
  if (!isjQuery($)) {
    throw new TypeError('A jQuery instance is required.')
  }
  if (typeof document === 'undefined') {
    throw new Error('The jQuery adapter requires a browser DOM.')
  }
  if (optedOut()) return
  bridgedjQuery = $
  setEventBridge(bridge)
  for (const type of NATIVE_NAMES) keepNamespace($, type)
  const registered = registrations.get($)
  if (registered && $.fn[PLUGIN] === registered) return
  const previous = $.fn[PLUGIN]
  // `$(el).superSelect(options)` creates the instances; on an element that already has one
  // the options are not applied (as Tick Tock Picker): `update` changes the configuration.
  const plugin = function (config, ...args) {
    if (typeof config === 'string' && !METHODS.has(config)) {
      throw new TypeError(`No method named "${config}"`)
    }
    if (typeof config === 'string' && isGetter(config, args)) {
      return this.length ? SuperSelect.getOrCreateInstance(this[0])[config]() : undefined
    }
    return this.each(function () {
      const instance = SuperSelect.getOrCreateInstance(this, unwrap(config))
      if (typeof config === 'string') instance[config](...args.map(unwrapArgument))
    })
  }
  plugin.Constructor = SuperSelect
  plugin.noConflict = () => {
    if ($.fn[PLUGIN] === plugin) $.fn[PLUGIN] = previous
    return plugin
  }
  $.fn[PLUGIN] = plugin
  registrations.set($, plugin)
}

// Loading the adapter in a page that already has jQuery registers the plugin; if jQuery
// is added later in the same page load, the registration happens at DOMContentLoaded.
const registerGlobal = () => {
  if (isjQuery(window.jQuery)) registerJQuery(window.jQuery)
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  registerGlobal()
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerGlobal, { once: true })
  }
}
