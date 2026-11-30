// Data API, on the model of Tick Tock Picker #24: init(root), initialization at
// DOMContentLoaded and the document listeners shared by every instance. Importing this
// module only records the component; the document listeners are added with the first
// instance, and the markup is initialized by init() or by startAutoInit().
import EventHandler from './dom/event-handler.js'

const ATTRIBUTE = 'data-super-select'
const NO_AUTO_INIT_ATTRIBUTE = 'data-super-select-no-auto-init'
const EVENT_KEY = '.super-select.data-api'

let component = null
let listening = false

/** Records the component created by the markup with `data-super-select`. */
export const registerComponent = Component => {
  component = Component
}

// A click or Tab outside an open menu closes it. The menus arrive with the dropdown (#2).
const dismissOutside = event => {
  component?.clearMenus?.(event)
}

/** Adds the shared document listeners once, when the first instance is created. */
export const listenOutside = () => {
  if (listening) {
    return
  }
  listening = true
  EventHandler.on(document, `click${EVENT_KEY}`, dismissOutside)
  EventHandler.on(document, `keyup${EVENT_KEY}`, dismissOutside)
}

// Elements, documents and fragments, also from another frame.
const isRoot = root => [Node.ELEMENT_NODE, Node.DOCUMENT_NODE, Node.DOCUMENT_FRAGMENT_NODE].includes(root?.nodeType) &&
  typeof root.querySelectorAll === 'function'

/**
 * Creates the missing instances for the elements with `data-super-select` inside root,
 * and for root itself when it has the attribute. Existing instances are kept, so calling
 * it again creates no duplicates. An element whose configuration is invalid does not stop
 * the others: the errors are thrown together at the end.
 */
export const init = (root = globalThis.document) => {
  if (typeof document === 'undefined') {
    throw new Error('Super Select requires a browser DOM to initialize the markup.')
  }
  if (!isRoot(root)) {
    throw new TypeError('init() expects a document, an element or a document fragment.')
  }
  if (!component) {
    return
  }
  const selector = `[${ATTRIBUTE}]`
  const elements = [...(root.nodeType === Node.ELEMENT_NODE && root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)]
  const errors = []
  for (const element of elements) {
    try {
      component.getOrCreateInstance(element)
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length === 1) {
    throw errors[0]
  }
  if (errors.length > 1) {
    throw new AggregateError(errors, `Super Select could not initialize ${errors.length} elements.`)
  }
}

const autoInitDisabled = () =>
  [document.documentElement, document.body].some(element => element?.hasAttribute(NO_AUTO_INIT_ATTRIBUTE))

/**
 * Initializes the document at DOMContentLoaded, or at once when the document has already
 * been parsed, unless `data-super-select-no-auto-init` is on <html> or <body>. Called by
 * the entry points after the component has been registered; nothing happens without a DOM.
 */
export const startAutoInit = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return
  }
  const run = () => {
    if (!autoInitDisabled()) {
      init(document)
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true })
  } else {
    run()
  }
}
