import api from './index.umd.js'
import { registerJQuery } from './jquery.js'

// The jQuery UMD bundle exposes this object as `window.superSelectJQuery`.
export default { ...api, registerJQuery }
