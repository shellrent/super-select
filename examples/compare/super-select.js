import '../../scss/themes/bootstrap/bootstrap.scss'
import { SuperSelect, init } from '../../js/index.esm.js'
import { scenarioFromLocation, scenarios } from './scenarios.js'

const root = document.querySelector('[data-frame]')
root.innerHTML = `<form class="frame-fields">${scenarios[scenarioFromLocation()].superSelect}</form>
  <p class="frame-note">Tendina (#2), ricerca remota (#7) e tag (#8) hanno la loro interfaccia; l'autocompletamento arriva con il suo task. Sotto, la modalità di ogni campo.</p>
  <dl class="frame-modes" data-modes></dl>`

// The fields are added after the automatic initialization of the document: init() does it.
init(root)
const modes = root.querySelector('[data-modes]')
for (const element of root.querySelectorAll('[data-super-select]')) {
  const term = document.createElement('dt')
  term.textContent = `#${element.id}`
  const description = document.createElement('dd')
  description.textContent = SuperSelect.getInstance(element)?.mode ?? 'nessuna istanza'
  modes.append(term, description)
}
