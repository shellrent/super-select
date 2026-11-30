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

// The formats of the Manager that need a function (transform, templates) are created here.
new SuperSelect('[data-autocomplete-typeahead]', {
  autocomplete: {
    remote: { url: '/examples/api/typeahead/%QUERY', wildcard: '%QUERY', delay: 300, transform: response => response.cities },
    templates: {
      suggestion: city => {
        const node = document.createElement('span')
        node.textContent = `📍 ${city}`
        return node
      },
      pending: 'Ricerca in corso…'
    }
  }
})
new SuperSelect('[data-autocomplete-tags]', {
  tags: { itemValue: 'value', itemText: 'text', freeInput: false },
  autocomplete: { remote: { url: '/examples/api/tags/%QUERY', wildcard: '%QUERY', delay: 300, transform: response => response.regions } }
})
const dialog = document.querySelector('[data-dialog]')
document.querySelector('[data-open-dialog]').addEventListener('click', () => dialog.showModal())
