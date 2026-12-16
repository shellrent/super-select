import { SuperSelect } from '@shellrent/super-select'
import '@shellrent/super-select/css'

const country = document.querySelector('#country')
const instances = [
  new SuperSelect(country, { liveSearch: true }),
  new SuperSelect('#labels', { tags: true })
]
country.addEventListener(SuperSelect.eventName('changed'), () => {
  document.querySelector('#value').textContent = country.value
})
document.querySelector('#order').addEventListener('submit', event => event.preventDefault())
if (import.meta.hot) import.meta.hot.dispose(() => instances.forEach(instance => instance.dispose()))
