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
// A statement that starts with `import.meta` is a syntax error for CodeQL.
const hot = import.meta.hot
if (hot) hot.dispose(() => instances.forEach(instance => instance.dispose()))
