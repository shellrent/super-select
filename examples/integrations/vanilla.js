// A page without a bundler: the UMD bundle (with Popper) exposes window.superSelect.
const { SuperSelect } = window.superSelect
const country = document.querySelector('#country')
const instances = [
  new SuperSelect(country, { liveSearch: true }),
  new SuperSelect('#labels', { tags: true })
]
country.addEventListener(SuperSelect.eventName('changed'), () => {
  document.querySelector('#value').textContent = country.value
})
document.querySelector('#order').addEventListener('submit', event => event.preventDefault())
window.addEventListener('pagehide', () => instances.forEach(instance => instance.dispose()), { once: true })
