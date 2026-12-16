import $ from 'jquery'
import { registerJQuery } from '@shellrent/super-select/jquery'
import { SuperSelect } from '@shellrent/super-select'
registerJQuery($)
$('#country').superSelect({ liveSearch: true }).superSelect('val', 'it').superSelect('refresh')
$('#labels').superSelect('add', 'web').superSelect('update', { tags: { maxTags: 3 } })
const value: string | string[] | undefined = $('#country').superSelect('val')
const constructor: typeof SuperSelect = $.fn.superSelect.Constructor
const plugin = $.fn.superSelect.noConflict()
plugin.call($('#country'), 'hide', 'custom')
$('#country').on('changed.super-select', (event, payload) => {
  const previous: string | string[] | null = event.previousValue
  const same: string | string[] | null = payload.previousValue
  void [previous, same]
})
$('#labels').one(SuperSelect.eventName('tagAdded'), event => void event.item)
// @ts-expect-error Only public instance methods are allowed.
$('#country').superSelect('_render')
// @ts-expect-error Unknown update options.
$('#country').superSelect('update', { search: true })
void [value, constructor]
