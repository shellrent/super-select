import '../scss/super-select.scss'
import './style.css'
import { SuperSelect, VERSION } from '../js/index.esm.js'

document.querySelector('[data-version]').textContent = `v${VERSION}`

// The entry point has already initialized the fields with data-super-select: each one
// shows the mode resolved from the element and the options.
for (const element of document.querySelectorAll('[data-super-select]')) {
  const mode = SuperSelect.getInstance(element)?.mode
  if (mode) element.closest('section')?.querySelector('h2')?.setAttribute('data-mode', mode)
}

const dialog = document.querySelector('[data-dialog]')
document.querySelector('[data-open-dialog]').addEventListener('click', () => dialog.showModal())
