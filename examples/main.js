import '../scss/super-select.scss'
import './style.css'
import { SuperSelect, VERSION, init } from '../js/index.esm.js'

document.querySelector('[data-version]').textContent = `v${VERSION}`

// The long list is filled by script, then initialized again with init().
const long = document.querySelector('[data-long-list]')
SuperSelect.getInstance(long)?.dispose()
long.append(...Array.from({ length: 5000 }, (_, index) => new Option(`Option ${index + 1}`, String(index + 1))))
init(long.parentElement)

// The entry point has already initialized the fields with data-super-select: each one
// shows the mode resolved from the element and the options.
for (const element of document.querySelectorAll('[data-super-select]')) {
  const mode = SuperSelect.getInstance(element)?.mode
  if (mode) element.closest('section')?.querySelector('h2')?.setAttribute('data-mode', mode)
}

const dialog = document.querySelector('[data-dialog]')
document.querySelector('[data-open-dialog]').addEventListener('click', () => dialog.showModal())
