import $ from 'jquery'
import { SuperSelect } from '@shellrent/super-select'
import { registerJQuery } from '@shellrent/super-select/jquery'
import '@shellrent/super-select/css'

// jQuery is not global in a module bundle: register the plugin on this instance.
registerJQuery($)
const country = $('#country').superSelect({ liveSearch: true })
const labels = $('#labels').superSelect({ tags: true })
country.on(SuperSelect.eventName('changed'), (event, payload) => {
  $('#value').text(country.val())
  void payload.previousValue
})
$('#order').on('submit', event => event.preventDefault())
if (import.meta.hot) import.meta.hot.dispose(() => {
  country.off(SuperSelect.EVENT_KEY)
  country.add(labels).superSelect('dispose')
})
