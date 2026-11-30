// Public ESM/CommonJS entry point: named exports only. Optional integrations live in
// separate entries that import this one.
import { startAutoInit } from './src/data-api.js'

export { default as SuperSelect } from './src/super-select.js'
export { init } from './src/data-api.js'
export { default as VERSION } from './src/version.js'

// After the component has been registered by the imports above (#1).
startAutoInit()
