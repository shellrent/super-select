# Migrating the Manager

Internal document: how the current uses of the original plugins in the Shellrent Manager
map to Super Select. It is not part of the npm package; the public
[migration guide](migration.md) describes the general mapping. Context and constraints
are in the [project context](ai-project-context.md#use-in-the-manager).

## Examples

The examples come from the current uses in the Manager (manager-shellrent#6017). Today
`PluginHandler.js` activates each plugin with a selector; with Super Select the partials can
write the attributes directly, and `PluginHandler.active(el)` becomes `init(el)`.

### Dropdown with search and HTML in options (`SelectField`)

```js
// Before (PluginHandler.js)
findElement(element, '.my-selectpicker').addClass('selectpicker').selectpicker({
  style: 'btn-select waves-effect waves-classic', iconBase: 'icon', tickIcon: 'wb-check',
  actionsBox: true, noneResultsText: l10n.pluginHandler.selectPickerNoneResultsText,
  selectAllText: l10n.pluginHandler.selectPickerSelectAllText,
  deselectAllText: l10n.pluginHandler.selectPickerDeselectAllText, windowPadding: [66, 0, 0, 0]
})
```

```html
<!-- After (select.volt): the texts come from locale and labels, the look from the theme -->
<select name="operator" class="form-control" data-super-select data-super-select-actions-box
  data-super-select-live-search data-super-select-none-selected-text="Scegli un operatore"
  data-super-select-window-padding="[66, 0, 0, 0]" data-super-select-icon-base="icon"
  data-super-select-tick-icon="wb-check">
  <option value="7" data-super-select-content="&lt;span class=&quot;text-success&quot;&gt;Mario&lt;/span&gt;">Mario</option>
</select>
```

`addHtmlOption()` writes `data-super-select-content` instead of `data-content`;
`activeSearchBar()` writes `data-super-select-live-search`.

### Value from script (`FormManager`, page scripts)

```js
// Before
element.selectpicker('val', value)
$(form).find('.selectpicker').selectpicker('val', '')
const hostingId = $(".selectpicker[name='hosting']").selectpicker('val')

// After: same shape with the plugin…
element.superSelect('val', value)
$(form).find('select[data-super-select]').superSelect('val', '')
const hostingId = $("select[name='hosting']").superSelect('val')
// …or without jQuery
SuperSelect.getOrCreateInstance(element).val(value)
```

`FormManager` can recognize the fields with `SuperSelect.getInstance(el)` instead of
`hasClass('selectpicker')`. Form reset restores the initial value automatically.

### Filter that submits the form on close (Presence)

```js
// Before: newDataEvent('hidden.bs.select', 'FormManager.submit', ['s': 'select'])
// After: the same handler, with the new name
newDataEvent('hidden.super-select', 'FormManager.submit', ['s': 'select'])
```

Cathedral binds handlers with jQuery's `on(event, selector, handler)`: with the adapter
loaded the event arrives as is, delegated too.

### Remote search (`SelectSourceField`)

```js
// Before (PluginHandler.js)
$(this).select2({
  ajax: { url: config.url, dataType: 'json', delay: 300, cache: true,
    processResults: data => ({ results: data }) },
  placeholder: config.placeholder, allowClear: config.allowClear, minimumInputLength: config.length,
  escapeMarkup: markup => markup,
  templateResult: data => data.html || data.text, templateSelection: data => data.html || data.text
})
```

```html
<!-- After (select_source.volt): [{id, text, html}] response without adapters,
     X-Requested-With added automatically, html cleaned by the sanitizer -->
<select name="server" title="Cerca un server" data-super-select data-super-select-allow-clear
  data-super-select-minimum-input-length="1" data-super-select-width="100%"
  data-super-select-remote='{"url": "/do_operation/server_search/0/0", "delay": 300, "cache": true}'
  data-super-select-data='[{"id": "12", "text": "srv1.example.com", "selected": true}]'></select>
```

`templateSelection` with `html` is needed only if the closed field must also show the HTML
(for example the results with only `html`, without `text`, of the contact search):

```js
$('select[name="contact"]').superSelect({ templateSelection: data => data.html ?? data.text })
```

### Selection data (`shopping-bag.js`)

```js
// Before
const dataSource = ownerForm.find('select').first().select2('data')[0]
$(this).data('select2').trigger('select', { data: { id: dataSource.id, text: dataSource.text } })

// After: public data(); a value is selected with val() (or with an option and change)
const dataSource = ownerForm.find('select').first().superSelect('data')[0]
const target = $(this)
if (!target.find(`option[value="${CSS.escape(dataSource.id)}"]`).length) target.append(new Option(dataSource.text, dataSource.id))
target.superSelect('val', dataSource.id)
```

### Tags with suggestions (`TagsinputField`)

```js
// Before (PluginHandler.js)
thisone.tagsinput({
  tagClass: 'label animation-fade ' + tagsConfig.tagClasses, confirmKeys: [13, 44, 188, 32],
  trimValue: true, cancelConfirmKeysOnEmpty: true, maxTags: tagsConfig.maxTags,
  freeInput: false, itemValue: 'id', itemText: 'label',
  typeaheadjs: [{ minLength: 2, highlight: true, hint: false }, { display: 'label', limit: Infinity,
    source: new Bloodhound({ remote: { url: '/server_structure/search_brand/%QUERY', wildcard: '%QUERY',
      rateLimitBy: 'debounce', rateLimitWait: 100, transform: results => results.data } }) }]
})
thisone.tagsinput('input').on('keypress', /* Enter becomes a comma */)
$.each(values, (key, value) => thisone.tagsinput('add', value))
```

```js
// After
thisone.superSelect({
  tags: {
    tagClass: 'badge badge-md badge-primary', confirmKeys: ['Enter', ',', ' '], trimValue: true,
    cancelConfirmKeysOnEmpty: true, maxTags: tagsConfig.maxTags, freeInput: false,
    itemValue: 'id', itemText: 'label', items: values, block: tagsConfig.block
  },
  autocomplete: { minLength: 2, highlight: true, hint: false, limit: Infinity, display: 'label',
    remote: { url: '/server_structure/search_brand/%QUERY', wildcard: '%QUERY', delay: 100,
      transform: response => response.data } }
})
```

The `keypress` handler (Enter confirms the tag and does not submit the form), the `add`
loop for the initial values (`items`, or the value of the `<input>`) and the handler for
the remove buttons in the side panels are no longer needed. The submitted value is still a
comma-separated string.

### Autocomplete with forced selection (`AutocompleteField`)

```js
// Before (PluginHandler.js)
thisone.autocomplete({ source: data.url, minLength: data.length,
  change: (event, ui) => { if (data.forceSelection && !ui.item) thisone.val('') } })
```

```html
<!-- After (autocomplete.volt) -->
<input name="person_city" data-super-select
  data-super-select-autocomplete='{"remote": "/autocomplete/geo_city", "minLength": 2, "forceSelection": true, "hint": false}'>
```

Cathedral's handler on `autocompleteselect` becomes a handler of `selected.super-select`
(after the selection, with the text already in the field). The payload arrives as the last
argument, as the jQuery UI `ui` object did before:

```js
// Before: addDataEvent(new DataEvent('autocompleteselect', 'SignupController.fetchCityData'))
function fetchCityData(event, handler, autocompleteData) {
  const params = autocompleteData.pop()
  new AjaxCaller('/signup/city/' + params.item.label, { /* … */ })
}

// After: addDataEvent(new DataEvent('selected.super-select', 'SignupController.fetchCityData'))
function fetchCityData(event, handler, autocompleteData) {
  const { suggestion } = autocompleteData.pop()
  const city = typeof suggestion === 'string' ? suggestion : suggestion.label
  new AjaxCaller('/signup/city/' + city, { /* … */ })
}
```

### Typeahead field (`TypeaheadField`)

```html
<!-- After: {data: [strings]} response with the text appended to the URL -->
<input name="brand" data-super-select data-super-select-autocomplete='{"minLength": 2, "highlight": true,
  "remote": {"url": "/do_operation/search_brand/%QUERY", "wildcard": "%QUERY", "delay": 150}}'>
```

The `transform` function cannot be written in an attribute: if the response is an object
(`{ data: […] }`), the field is created from JavaScript with `remote.transform`, as in the
tags examples.

### Content loaded later

```js
// Before
PluginHandler.active($('#slide-panel'))
// After
superSelect.init(document.getElementById('slide-panel')) // UMD; with ESM: import { init } from '@shellrent/super-select'
```
