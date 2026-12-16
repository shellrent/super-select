// The concatenated vendor.js defines window.jQuery, window.Popper and window.superSelectJQuery;
// the adapter registered $.fn.superSelect by itself.
const $ = window.jQuery
const { SuperSelect } = window.superSelectJQuery
$('#country').superSelect({ liveSearch: true })
$('#labels').superSelect({ tags: true })
$('#country').on(SuperSelect.eventName('changed'), function () {
  $('#value').text($(this).val())
})
$('#order').on('submit', event => event.preventDefault())
