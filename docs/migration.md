# Migration guide from the original plugins

This guide translates into Super Select the calls of bootstrap-select 1.13.14, select2
4.0.13, bootstrap-tagsinput 0.7.1, typeahead.js 0.11.1 with Bloodhound, and the jQuery UI
autocomplete. Every row of the [requirements document](feature-parity.md) has a
counterpart or a noted difference here. The complete behavior is in the contracts of the
[component](component-contract.md), [interaction](interaction-contract.md),
[lifecycle](lifecycle-contract.md) and [theme](style-contract.md).

Super Select is **a single component** with four modes, chosen by the element and the
options: a `<select>` is a dropdown, with `remote` a remote search, an `<input>` or a
`<select multiple>` with `tags` a tags field, an `<input>` with `autocomplete` a field
with suggestions. It can be used in three equivalent ways:

- **HTML:** `data-super-select` activates the component, the `data-super-select-*`
  attributes and `data-super-select-config` (JSON) configure it. Activation is automatic
  on `DOMContentLoaded`; for content loaded later there is `init(root)`.
- **Native API:** `new SuperSelect(element, options)`, `SuperSelect.getInstance(element)`
  and `SuperSelect.getOrCreateInstance(element, options)`, then the instance methods.
- **jQuery:** loading the optional adapter (`@shellrent/super-select/jquery` or
  the `super-select.jquery.bundle.js` bundle) registers the `$.fn.superSelect` plugin
  automatically, and events also reach jQuery handlers.

## General rules

| Original | Super Select |
| --- | --- |
| `$(el).plugin(options)` | `$(el).superSelect(options)` or `new SuperSelect(el, options)` |
| `$(el).plugin('method', args)` | `$(el).superSelect('method', args)` or `SuperSelect.getInstance(el).method(args)` |
| `$(el).plugin(options)` called again on an already active element | The options are **not** applied; to change them use `$(el).superSelect('update', options)` or `instance.update(options)`. bootstrap-select merged them silently, select2 recreated the component |
| Getters (`val`, `data`, `items`, `input`) | Value of the **first** element, like jQuery's `.val()` (the originals returned the last one's); `undefined` on an empty collection. The other methods return the jQuery object |
| `destroy` | `dispose`: restores the element as it was. The page's event handlers stay registered (bootstrap-select and select2 removed those in their namespace) |
| Plugin `data-*` (`data-live-search`, `data-content`…) | `data-super-select-*` with the same name in kebab-case: `liveSearch` ↔ `data-super-select-live-search`. No aliases for the original attributes |
| Event `<name>.bs.select`, `select2:<name>`, `itemAdded`, `typeahead:<name>` | Event `<name>.super-select`, emitted on the element and bubbling up the DOM |
| Event data as handler arguments (`e, clickedIndex, isSelected, previousValue`) or in `e.params` | Event properties (`event.reason`, `event.previousValue`…); for jQuery handlers also as the second argument, `(event, payload)`. The `data` of `select`/`unselect`/`clear` is read from `payload.data`, because jQuery uses `event.data` for the `.on()` data |
| "Before" events cancelable with `e.preventDefault()` | Same, from both jQuery and native handlers |
| Texts with the `*Text` and `language` options | Italian and English dictionaries (`locale`) and the `labels` option, key by key; the bootstrap-select `*Text` options remain |
| jQuery `change` (`trigger('change')`) after changing the value from a script | Same: Super Select listens to the native `change`. Alternatively `val(value)`, which also fires `input` and `change` |

All the jQuery example code works identically without jQuery: just replace
`$(el).superSelect('method', …)` with `SuperSelect.getOrCreateInstance(el).method(…)` and
`.on('event.super-select', …)` with `addEventListener('event.super-select', …)`.

## Dropdown (bootstrap-select)

### Activation

```html
<!-- Before -->
<select class="selectpicker" data-live-search="true" data-none-selected-text="Scegli">…</select>
<script>$('.selectpicker').selectpicker({ actionsBox: true })</script>

<!-- After: HTML only -->
<select data-super-select data-super-select-live-search data-super-select-actions-box
  data-super-select-none-selected-text="Scegli">…</select>
```

```js
// After: from JavaScript
$('select.my-field').superSelect({ liveSearch: true, actionsBox: true }) // jQuery
SuperSelect.getOrCreateInstance(element, { liveSearch: true, actionsBox: true }) // native
```

### Options

The options have the bootstrap-select names; as attributes they become
`data-super-select-<name-in-kebab-case>`.

| bootstrap-select | Super Select |
| --- | --- |
| `noneSelectedText`, `noneResultsText`, `countSelectedText`, `maxOptionsText`, `selectAllText`, `deselectAllText`, `doneButtonText` | Same names; without them, the `labels` texts in the `locale` language. `noneResultsText` accepts `{0}` and `{query}`, always inserted as text |
| `doneButton`, `multipleSeparator`, `size`, `title`, `selectedTextFormat`, `width`, `container`, `hideDisabled`, `showSubtext`, `showIcon`, `showContent`, `dropupAuto`, `header`, `liveSearch`, `liveSearchPlaceholder`, `liveSearchStyle`, `actionsBox`, `maxOptions`, `selectOnTab`, `dropdownAlignRight`, `windowPadding`, `virtualScroll`, `mobile`, `sanitize`, `sanitizeFn` | Same names and values |
| `liveSearchNormalize` | Same name, but **enabled by default**: the search ignores accents. `false` for the original behavior |
| `liveSearchStyle: 'startsWith'` | Each word of `data-super-select-tokens` counts on its own (in the original only the start of the whole attribute) |
| `style`, `styleBase` | The button already looks like a form field (`.form-control`, not `btn-light`); `style` adds classes, `styleBase` does not exist. Classes like `btn-select` are no longer needed |
| `iconBase`, `tickIcon`, `showTick` | Same names; without `tickIcon` the check mark is the theme's SVG |
| `template.caret` | Theme SVG arrow, replaceable with the Sass variable `$dropdown-caret-icon` |
| `whiteList` | `allowList`, as in Bootstrap 5; it replaces the default list. The three sanitizer options can only be set from JavaScript |
| `display` (Popper 1) | `display: false` (default, Popper 2 with the `fixed` strategy and the top layer) or `'static'` |
| `container: 'body'` to escape modals and tables | Usually not needed: the menu is in the top layer and is not clipped by modals, tables and `overflow` |
| `size: false` | The menu still stays inside the window and scrolls |
| Field size (`input-sm`, `form-control-lg`…) | Bootstrap size classes read like the original, or `fieldSize: 'sm'` or `'lg'` |
| `mobile` | Only on touch devices (`pointer: coarse`) |

`actionsBox` and `selectAll()` respect `maxOptions` and the group limits (the original
ignored them); `Ctrl`+`A` selects or deselects all visible options.

### Option and group attributes

| bootstrap-select | Super Select |
| --- | --- |
| `data-content` | `data-super-select-content` (HTML passed through the sanitizer) |
| `data-subtext`, `data-icon`, `data-tokens`, `data-divider` | `data-super-select-subtext`, `-icon`, `-tokens`, `-divider` |
| Option `title`, `class`, `style`, `disabled` | Unchanged |
| `optgroup` with `label`, `disabled` | Unchanged |
| `optgroup` with `data-max-options`, `data-subtext`, `data-icon` | `data-super-select-max-options`, `-subtext`, `-icon` |
| `data-*` attributes of the `<select>` | `data-super-select-*`, or a JSON in `data-super-select-config` |

### Methods

| bootstrap-select | jQuery | Native API | Notes |
| --- | --- | --- | --- |
| `.selectpicker('val')` | `.superSelect('val')` | `instance.val()` | String or list |
| `.selectpicker('val', value)` | `.superSelect('val', value)` | `instance.val(value)` | Also fires native `input` and `change` (the original only `changed`) |
| `selectAll`, `deselectAll` | Same names | Same names | They respect the limits |
| `render`, `refresh` | Same names | Same names | `refresh` does not reread the `data-super-select-*` attributes: for options there is `update` |
| `setStyle(classes, 'add'/'remove')`, `mobile`, `toggle` | Same names | Same names | |
| `show`, `hide` | Same names | Same names | **They open and close the menu**; in the original they showed and hid the whole field. To hide the field, use CSS |
| `destroy` | `dispose` | `dispose()` | |
| — | `update`, `enable`, `disable`, `focus`, `data` | Same names | They did not exist |

### Events

| bootstrap-select | Super Select | Payload |
| --- | --- | --- |
| `show.bs.select`, `shown.bs.select`, `hide.bs.select`, `hidden.bs.select` | `show`, `shown`, `hide`, `hidden` `.super-select` | `relatedTarget` and also `reason` |
| `loaded.bs.select`, `rendered.bs.select`, `refreshed.bs.select` | `loaded`, `rendered`, `refreshed` | |
| `changed.bs.select` (`e, clickedIndex, isSelected, previousValue`) | `changed.super-select` | `clickedIndex`, `isSelected`, `previousValue`; for jQuery handlers also `(event, payload)` |
| `maxReached.bs.select`, `maxReachedGrp.bs.select` | `maxReached`, `maxReachedGrp` | |
| Native `change` | Same, preceded by `input` | |

### Interaction

Keyboard, outside click, disabled field, validation (`required`, `is-invalid` classes),
sizes and menus inside modals and tables work without code. The differences:

- focus stays on the button (ARIA combobox with `aria-activedescendant`) instead of moving
  to the menu; with the menu closed the arrows open it without moving the active option;
- the open menu closes if the field is removed from the page or disabled;
- the button name includes the number of selections, and reaching the limit is announced;
- in the virtual list, groups are labels followed by indented options;
- the close button says "Fatto"/"Done" (in the original "Close");
- the active option is `#0069d9`, for AA contrast.

## Remote search (select2)

```js
// Before
$('select').select2({
  ajax: { url: '/customers/search', dataType: 'json', delay: 300, cache: true,
    processResults: data => ({ results: data }) },
  placeholder: 'Cerca', allowClear: true, minimumInputLength: 2
})

// After
$('select').superSelect({
  remote: { url: '/customers/search', delay: 300, cache: true },
  title: 'Cerca', allowClear: true, minimumInputLength: 2
})
```

```html
<!-- After, HTML only -->
<select name="customer" title="Cerca" data-super-select data-super-select-allow-clear
  data-super-select-minimum-input-length="2"
  data-super-select-remote='{"url": "/customers/search", "delay": 300, "cache": true}'></select>
```

### Options

| select2 | Super Select | Notes |
| --- | --- | --- |
| `ajax.url`, `ajax.delay`, `ajax.data`, `ajax.processResults`, `ajax.cache`, `ajax.transport` | `remote.url`, `remote.delay`, `remote.data`, `remote.processResults`, `remote.cache`, `remote.transport` | `fetch` with `AbortController` instead of `$.ajax`; `cache` keeps the results in memory per instance; `transport(request, success, failure)` receives the request already prepared |
| `ajax.dataType` | — | JSON only |
| `ajax` headers and `xhrFields` | `remote.headers`, `remote.credentials`, `remote.method` | `X-Requested-With: XMLHttpRequest` is added automatically to same-origin requests, as jQuery did: server routes that check it work without changes |
| `processResults` for a response that is already a list | Not needed: a `[{ id, text }]` list is accepted as is | |
| `term`, `q`, `_type`, `page` parameters | Same; `term` is always present, empty on open too | |
| Bloodhound `wildcard`, `rateLimitBy`, `prepare` | `remote.wildcard`, `remote.rateLimitBy`, `remote.prepare` | Valid here too |
| Pagination with `pagination.more` | Same | The "loading more results" message is below the listbox |
| `minimumInputLength`, `maximumInputLength` | Same names | |
| `minimumResultsForSearch` | Same name | Applies to the dropdown with `liveSearch`; in remote search the search field is always present |
| `placeholder` | `title` (also the `title` attribute of the `<select>`) | |
| `allowClear` | Same name | Also in the dropdown |
| `maximumSelectionLength` | `maxOptions` | At the limit the results stay visible with the message, so that a selection can be removed |
| `templateResult`, `templateSelection` | Same names | The returned HTML always goes through the sanitizer; also in the dropdown |
| `escapeMarkup` | — | Not needed: text is always text, HTML (results' `html`, templates) is always sanitized. A `{ id, text, html }` result shows `html` without a template |
| `matcher`, `sorter` | Same names | For local data; `matcher(params, data)` returns true or false for each option |
| `data` | `data` (`data-super-select-data` attribute) | Also in the dropdown |
| `tags`, `createTag`, `insertTag`, `tokenSeparators`, `tokenizer` | In the `tags` group: `tags.createTag`, `tags.insertTag`, `tags.tokenSeparators`, `tags.tokenizer` | In tags mode the selections are chips |
| `closeOnSelect`, `selectOnClose`, `scrollAfterSelect` | Same names | Also in the dropdown; `closeOnSelect` defaults to the original of each mode |
| `dropdownParent` | `container` | The top layer makes it rarely necessary, even in modals |
| `width`, `dropdownAutoWidth` | Same names | `width` with the bootstrap-select values (`'100%'`, `'auto'`, `'fit'`) |
| `language` | `locale` and `labels` | Italian and English dictionaries included |
| `dir`, `disabled`, `multiple` | Attributes of the `<select>` | |
| `theme` | Super Select theme (`data-super-select-theme`, Bootstrap variant) | |
| `debug` | — | Not needed |

### Methods and events

| select2 | jQuery | Native API | Notes |
| --- | --- | --- | --- |
| `.select2('open')`, `('close')`, `('destroy')` | `.superSelect('show')`, `('hide')`, `('dispose')` | `show()`, `hide()`, `dispose()` | |
| `.select2('data')` | `.superSelect('data')` | `data()` | List of `{ id, text, … }` with the result's extra fields, also on the single dropdown |
| `$(el).append(new Option(…)).trigger('change')` | Same | Same | Or `render()` |
| `$(el).val(value).trigger('change')` | Same, or `.superSelect('val', value)` | `val(value)` | |
| `select2:opening`, `open`, `closing`, `close` | `show`, `shown`, `hide`, `hidden` `.super-select` | | Bootstrap model: before (cancelable) and after |
| `select2:selecting`, `select` (`e.params.data`) | `select`, `selected` (`event.data`, or `payload.data` in jQuery) | | `select` is cancelable |
| `select2:unselecting`, `unselect` | `unselect`, `unselected` | | |
| `select2:clearing`, `clear` | `clear`, `cleared` | | `data`: the removed objects |
| — | `request` (cancelable), `response`, `requestAbort`, `requestError` | | The requests; select2 had no events |

Other differences: closing the menu aborts the pending request; "Select all" and the
native `mobile` menu do not apply to remote search.

## Tags (bootstrap-tagsinput)

```html
<!-- Before -->
<input data-role="tagsinput" value="web,mail">

<!-- After -->
<input name="labels" value="web,mail" data-super-select
  data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true}'>
```

```js
// Before
$('input').tagsinput({ maxTags: 5, confirmKeys: [13, 44, 32] })
// After
$('input').superSelect({ tags: { maxTags: 5, confirmKeys: ['Enter', ',', ' '] } })
```

### Options

| bootstrap-tagsinput | Super Select (`tags.*`) | Notes |
| --- | --- | --- |
| `tagClass` (string or function) | `tagClass` | The classes are added to `super-select-tag` |
| `itemValue`, `itemText`, `itemTitle` | Same names | Field names or functions; without them, an object gives `value` or `id` and `text` or `label` (the original threw an error) |
| `freeInput` | `freeInput` | With objects, free text requires `createTag` |
| `addOnBlur`, `maxTags`, `maxChars`, `trimValue`, `allowDuplicates`, `cancelConfirmKeysOnEmpty`, `onTagExists`, `delimiter`, `delimiterRegex` | Same names | `maxTags` announces the limit and emits `maxReached`; the `onTagExists` highlight respects `prefers-reduced-motion` |
| `confirmKeys` with key codes (`[13, 44, 188, 32]`) | `confirmKeys` with `KeyboardEvent.key` values (`['Enter', ',', ' ']`) | Default `['Enter', ',']`; Enter does not submit the form |
| `typeahead`, `typeaheadjs` | `autocomplete` (see below) | A suggestion becomes a tag; with `freeInput: false` only from suggestions |
| Initial values (`value`, or a `data-*` attribute read by the page) | The element's value, or `tags.items` (values or objects) | Form reset restores them |
| Block tags (one tag per line) | `tags.block` | |
| — | `tokenSeparators`, `tokenizer`, `createTag`, `insertTag` | From select2 |
| On `<select multiple>` | Same | The initial tags are the selected options (the original selected all of them); removing a tag deselects its option |

### Methods and events

| bootstrap-tagsinput | jQuery | Native API | Notes |
| --- | --- | --- | --- |
| `.tagsinput('add', item)`, `('remove', item)`, `('removeAll')` | `.superSelect('add', item)`, … | `add(item)`, `remove(item)`, `removeAll()` | `remove` accepts the item or the value; `removeAll` emits the events of every tag |
| `.tagsinput('items')` | `.superSelect('items')` | `items()` | Copy of the items |
| `.tagsinput('input')` | `.superSelect('input')` | `input()` | Returns the DOM element, not a jQuery object: `$(… 'input')` to use it with jQuery |
| `.tagsinput('focus')`, `('refresh')`, `('destroy')` | `focus`, `refresh`, `dispose` | Same names | `refresh` also rereads the element's value |
| `beforeItemAdd`, `itemAdded` | `tagAdd` (cancelable), `tagAdded` `.super-select` | | `item`, `reason` |
| `beforeItemRemove`, `itemRemoved` | `tagRemove` (cancelable), `tagRemoved` | | |
| `itemAddedOnInit` | `tagAdded` with `initial: true` | | |

Interaction differences: the arrows move focus to the tag buttons, where `Backspace` and
`Delete` remove them, instead of moving the text field between tags; new tags go at the
end (or where `insertTag` says); `Backspace` removes the last tag only when the field is
empty; the buttons have a name ("Remove …") and are not in the tab sequence; pasted text
with separators, line breaks included, becomes several tags; additions, removals,
duplicates and the limit are announced.

## Autocomplete (typeahead.js and Bloodhound, jQuery UI autocomplete)

The typeahead options and, for each dataset, the Bloodhound options go in the
`autocomplete` group: no `Bloodhound` object is created. With a single dataset its options
go directly in the group; with several datasets in `autocomplete.datasets`.

```js
// Before
$('input').typeahead({ minLength: 2, highlight: true, hint: true }, {
  display: 'label', limit: 10,
  source: new Bloodhound({
    datumTokenizer: Bloodhound.tokenizers.obj.whitespace('label'),
    queryTokenizer: Bloodhound.tokenizers.whitespace,
    remote: { url: '/cities/%QUERY', wildcard: '%QUERY', rateLimitWait: 150,
      transform: response => response.data }
  })
})

// After
$('input').superSelect({ autocomplete: {
  minLength: 2, highlight: true, hint: true, display: 'label', limit: 10,
  datumTokenizer: { type: 'whitespace', keys: ['label'] },
  remote: { url: '/cities/%QUERY', wildcard: '%QUERY', delay: 150, transform: response => response.data }
} })
```

### Options

| Original | Super Select (`autocomplete.*`) | Notes |
| --- | --- | --- |
| typeahead `minLength`, `highlight`, `hint` | Same names | Highlighting uses text nodes, never HTML, and ignores accents; the hint is accepted with `Tab` or with the arrow toward the end |
| typeahead `classNames` | `classNames` | Adds classes; the `super-select-*` ones remain |
| Several datasets (`typeahead(options, d1, d2)`) with `name` | `datasets: [d1, d2]` | Each dataset is a group of the listbox |
| dataset `source`, `async` | Same names | `source` is a list or a `(query, sync, async)` function |
| dataset `limit` | `limit` | Positive integer or `Infinity` |
| dataset `display`, `displayKey` | `display` | Without it, an object gives `value`, `text` or `label`; a `{ label, value }` shows `label` and writes `value` |
| dataset `templates` (`notFound`, `pending`, `header`, `footer`, `suggestion`) | Same names | Text, sanitized HTML or a node |
| Bloodhound `local`, `prefetch` (`cache`, `ttl`, `thumbprint`) | Same names in the dataset | localStorage read and written in a `try/catch` |
| Bloodhound `remote` (`url`, `wildcard`, `prepare`, `transform`, `rateLimitBy`, `transport`) | `remote` in the dataset, on the same engine as remote search | `rateLimitWait` is called `delay` (default 0); without `wildcard` or `prepare` the text goes in `term` and `q`; `remote.cache` enabled by default; `X-Requested-With` added automatically |
| Bloodhound `datumTokenizer`, `queryTokenizer` | Same names | `'whitespace'`, `'nonword'`, `{ type, keys }` instead of `Bloodhound.tokenizers.obj.*`, or a function; default the whitespace of the displayed text |
| Bloodhound `identify`, `sufficient`, `sorter` | Same names | |
| `new Bloodhound(…)` used on its own (`engine.search(…)`) | — | Super Select does not expose the engine: for a search without a component use `fetch` |
| jQuery UI `source: url` | `remote: url` | Same `?term=` request and same response (strings or `{ label, value }`) |
| jQuery UI `minLength` | `minLength` | |
| Forced selection (a custom wrapper around typeahead.js) | `forceSelection` | Text not chosen from the suggestions is cleared on leaving the field, with `input` and `change` |

### Methods and events

| Original | Super Select | Notes |
| --- | --- | --- |
| `.typeahead('val')`, `('val', text)` | `.superSelect('val')`, `('val', text)` | `val(text)` does not open the suggestions |
| `.typeahead('open')`, `('close')`, `('destroy')` | `show`, `hide`, `dispose` | |
| — | `data()` | The last chosen suggestion, if the field still shows it |
| `typeahead:active`, `typeahead:idle` | Native `focus` and `blur` | |
| `typeahead:open`, `typeahead:close` | `show`, `shown`, `hide`, `hidden` `.super-select` | |
| `typeahead:change` | Native `change` | |
| `typeahead:render` | `rendered` | `query`, `suggestions` |
| `typeahead:select`, jQuery UI `autocompleteselect` | `select` (cancelable, before writing the text) and `selected` (after) | `suggestion`, `dataset`, `reason`; where jQuery UI gave `ui.item` there is `payload.suggestion` |
| `typeahead:autocomplete` | `autocomplete` (cancelable) | |
| `typeahead:cursorchange` | `highlight` (cancelable) | |
| `typeahead:asyncrequest`, `asynccancel`, `asyncreceive` | `request`, `requestAbort`, `response` | With `dataset` |

Differences: `Enter` with the menu open never submits the form; the selection and the
accepted hint fire native `input` and `change`; the menu opens only with content and with
focus in the field; `prefetch` data that arrives while the field is in use updates the
suggestions; a menu left empty while remote suggestions are arriving closes without
aborting the request.

## Common requirements

| Requirement | How to get it |
| --- | --- |
| Value in the native element, `input` and `change`, submission, `FormData`, reset | Automatic in all modes: the original element stays in the DOM, hidden, with the value |
| `X-Requested-With: XMLHttpRequest` | Added automatically to same-origin requests; `headers` for the others |
| Texts in Italian and English | `locale` (or the page language) and `labels` |
| Light and dark theme, Bootstrap variant, RTL | CSS `@shellrent/super-select/css` or `/css/bootstrap` (and the `/rtl` variants), `data-super-select-theme` attribute (`light`, `dark`, `auto`); colors from Sass variables or `--super-select-*` custom properties |
| Accessibility | ARIA combobox, names, announcements and focus with no extra code |
| jQuery | Optional adapter: `$.fn.superSelect`, events to jQuery handlers. Without the adapter, the presence of jQuery changes nothing |

General differences: no dependency on jQuery, Bootstrap JS or Popper 1; a single
component instead of four plugins; `super-select` namespace for classes, custom
properties, attributes and events; theme SVG icons instead of icon fonts.
