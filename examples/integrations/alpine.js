import Alpine from 'alpinejs'
import { SuperSelect } from '@shellrent/super-select'
import '@shellrent/super-select/css'

Alpine.data('order', () => {
  // Keep the imperative instances outside Alpine's reactive proxy; the fields are in an
  // x-ignore block, so Alpine does not touch the markup the component builds.
  let instances = []
  let country
  let onChanged
  return {
    value: '',
    init() {
      country = this.$el.querySelector('#country')
      instances = [
        new SuperSelect(country, { liveSearch: true }),
        new SuperSelect(this.$el.querySelector('#labels'), { tags: true })
      ]
      onChanged = () => { this.value = country.value }
      country.addEventListener(SuperSelect.eventName('changed'), onChanged)
    },
    destroy() {
      country.removeEventListener(SuperSelect.eventName('changed'), onChanged)
      instances.forEach(instance => instance.dispose())
    }
  }
})
Alpine.start()
