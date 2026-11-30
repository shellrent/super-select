// Optional jQuery adapter, on the model of Tick Tock Picker #8. The core has no knowledge
// of jQuery: everything that concerns it (plugin, event mirroring, jQuery objects, opt-out)
// lives in this module, which is used only when it is imported or loaded.
import { SuperSelect } from './index.esm.js'
import { setEventBridge } from './src/dom/event-handler.js'

const PLUGIN = 'superSelect'
const OPT_OUT_ATTRIBUTE = 'data-super-select-no-jquery'
// The public methods reachable through the plugin; they grow with the tasks (#10).
const METHODS = new Set(['add', 'deselectAll', 'disable', 'dispose', 'enable', 'focus', 'hide', 'mobile', 'refresh', 'remove', 'removeAll', 'render', 'selectAll', 'setStyle', 'show', 'toggle', 'update'])
const registrations = new WeakMap()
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
const bridge = (element, name, detail) => {
  if (!bridgedjQuery || optedOut()) return null
  const event = bridgedjQuery.Event(name, detail)
  bridgedjQuery(element).trigger(event)
  return {
    propagationStopped: event.isPropagationStopped(),
    immediatePropagationStopped: event.isImmediatePropagationStopped(),
    defaultPrevented: event.isDefaultPrevented(),
    preventDefault: () => event.preventDefault()
  }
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
  const registered = registrations.get($)
  if (registered && $.fn[PLUGIN] === registered) return
  const previous = $.fn[PLUGIN]
  const plugin = function (config, ...args) {
    if (typeof config === 'string' && !METHODS.has(config)) {
      throw new TypeError(`No method named "${config}"`)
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
