# Component identity and wiring contract

This document describes the runtime contract of `SuperSelect` verified by the tests:
identity, instances, HTML attributes, configuration, modes, events, initialization
and optional jQuery. The features to replicate are in the [requirements document](feature-parity.md);
decisions, status and open issues are in the [project context](ai-project-context.md).
Keyboard, ARIA, mouse and positioning are in the [interaction contract](interaction-contract.md);
classes and tokens in the [theme contract](style-contract.md); value from script, forms and
resources in the [lifecycle contract](lifecycle-contract.md). The distribution
contract comes with #11.

Today the `dropdown` mode has its own interface (#2): button and menu like
bootstrap-select, single and multiple (#4), with live search and long lists (#3). The
`remote`, `tags` and `autocomplete` modes do not have an interface yet: the element
stays the native control until their tasks (#7, #8, #9).

## Identity, instances and exports

| Class | `NAME` | `DATA_KEY` | `EVENT_KEY` | Optional jQuery plugin |
| --- | --- | --- | --- | --- |
| `SuperSelect` | `super-select` | `super-select` | `.super-select` | `superSelect` |

`BaseComponent` derives `DATA_KEY` from `NAME`, `EVENT_KEY` from `DATA_KEY` and
`eventName(name)` by appending `EVENT_KEY`: `SuperSelect.eventName('show')` is
`show.super-select`. Tick Tock Picker uses `tick-tock.<NAME>`; here the library prefix
and the `NAME` are the same, so the key is just the `NAME`. `VERSION` comes from
`package.json` through `js/src/version.js`.

`getInstance(elementOrSelector)` returns the registered instance or `null`;
`getOrCreateInstance(elementOrSelector, config)` returns the existing one (without
applying the given configuration) or creates one. `dispose()` removes the registration
and clears the instance: it can be called more than once, and a later creation uses a new
instance. The constructor called directly on an element that already has an instance
replaces it, destroying the previous one after preparing the new one. A selector that
matches no element produces an object without an element, as in Bootstrap and Tick Tock
Picker.

Only one component per element is allowed: if another class (for example a
subclass with a different `NAME`) has already registered the element, construction throws
`TypeError` before modifying the DOM.

Allowed elements: `<select>` (single or `multiple`) and `<input>` of type `text`,
`search`, `email`, `url` and `tel`. With other elements, or with an invalid combination of
options (see [Modes](#modes)), construction throws `TypeError` without touching
the DOM and without registering the instance. Without a DOM (for example in Node) the import works,
while construction and `init()` throw an explicit error.

The ESM and CommonJS entry points export `SuperSelect`, `init` and `VERSION`, as named
exports only; the UMD build exposes the same object as `window.superSelect`. The
jQuery adapter module exports `registerJQuery`; the jQuery UMD bundle exposes
`window.superSelectJQuery` with the core API and `registerJQuery`.

## HTML attributes and configuration

`data-super-select` activates the component; `data-super-select-*` and
`data-super-select-config` (JSON) configure it. There are no aliases for the
bootstrap-select attributes (`data-live-search`, `data-content`…).

```html
<select name="country"
  data-super-select
  data-super-select-config='{"locale":"it-IT","labels":{"noneSelected":"Scegli un paese"}}'
  data-super-select-locale="en-US">…</select>
```

Precedence, from lowest to highest, is the same as in Tick Tock Picker:

1. component defaults;
2. JSON object in `data-super-select-config`;
3. individual `data-super-select-*` attributes;
4. object passed from JavaScript.

`Manipulator` converts names to camelCase (`liveSearch` ↔ `data-super-select-live-search`)
and normalizes values: `true`/`false`, numbers, JSON; the string `null` becomes `null`.

**Empty attribute.** As with HTML boolean attributes, an attribute without a value
indicates that the option is present: `<input data-super-select data-super-select-tags>`
turns on `tags`. The value depends on the declared type of the option: `true` if it accepts a
boolean or is not declared; otherwise `null` if it accepts `null`, or the empty string
if it accepts only strings. For other options (for example `labels`) the empty attribute
fails the type check. In JSON an empty string stays an empty string.

**Invalid JSON.** `data-super-select-config` must contain a JSON object. Missing or
empty means `{}`; text that is not JSON (for example with single quotes) or JSON that is not
an object (array, string, number, `null`) throws `TypeError` with the name
of the attribute and the reason, without creating the instance. With `init` the error is added to
those of the other elements.

`data-super-select` (without a suffix) and `data-super-select-config` do not become options.
The sanitizer options (`sanitize`, `allowList`, `sanitizeFn`) are excluded from
both HTML forms and can only be set from JavaScript.

Type checking and validation (modes and labels) happen on the final object:
an HTML value of the wrong type can be replaced by a valid JavaScript option. If
the final value is still wrong, construction fails without registering the instance.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `locale` | `string` | `'default'` | Language of the labels: a BCP 47 tag or `'default'` (runtime language). An invalid tag throws `RangeError` |
| `labels` | `object` | `{}` | Labels that replace those of the dictionary, key by key |
| `remote` | `null`, `object` | `null` | Remote search on `<select>` (#7): the request options, see below. Turned on without `url` or `transport` throws `RangeError` |
| `tags` | `null`, `boolean`, `object` | `null` | Tags on `<input>` or `<select multiple>` (#8): the bootstrap-tagsinput options, see below |
| `autocomplete` | `null`, `object` | `null` | Suggestions on `<input>` or in tags (#9): the typeahead.js and Bloodhound options, see below. Turned on without a source throws `RangeError` |

Dropdown options (#2), with the bootstrap-select names; the behavior is in the
[interaction contract](interaction-contract.md).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `noneSelectedText` | `null`, `string` | `null` | Button text with no selection; `null` uses `labels.noneSelected` |
| `title` | `null`, `string` | `title` attribute of the `<select>` | Button placeholder; on a single select without `selected` in the markup it adds a hidden empty option (see below) |
| `style` | `string` | `''` | Additional button classes |
| `width` | `false`, `string` | `false` | `false` (theme, 100%), `'auto'` (widest option), `'fit'` (button text) or a CSS width |
| `size` | `'auto'`, `number`, `false` | `'auto'` | Visible rows: space left in the window, a positive integer or no limit |
| `header` | `false`, `string` | `false` | Menu header with a close button |
| `dropdownAlignRight` | `boolean`, `'auto'` | `false` | Menu aligned to the end of the field, or to the side with space |
| `dropupAuto` | `boolean` | `true` | Opens upward when there is no space below |
| `windowPadding` | `number`, `number[]` | `0` | Window margins not to cover, up to four sides |
| `display` | `false`, `'static'`, `'dynamic'` | `false` | `'static'` positions the menu without Popper or the top layer |
| `container` | `false`, `true`, selector, element | `false` | Element that receives the menu; `true` = `<body>` |
| `showContent` | `boolean` | `true` | HTML of `data-super-select-content` on the button too |
| `showIcon` | `boolean` | `true` | Icons of `data-super-select-icon` |
| `showSubtext` | `boolean` | `false` | Subtext of the selected option on the button too (single only) |
| `showTick` | `boolean` | `false` | Check mark on the selected option of the single select (always on the multiple) |
| `hideDisabled` | `boolean` | `false` | Hides disabled options and groups |
| `iconBase` | `string` | `''` | Classes prepended to icons |
| `tickIcon` | `null`, `string` | `null` | Check mark classes instead of the theme SVG |
| `mobile` | `boolean` | `false` | Native menu on touch devices |
| `selectOnTab` | `boolean` | `false` | `Tab` selects the active option before leaving |
| `multipleSeparator` | `string` | `', '` | Separator of the multiple selections on the button |
| `selectedTextFormat` | `string` | `'values'` | Multiple: `'values'` (the texts), `'static'` (always the placeholder), `'count'` (the count from two selections), `'count > N'` (the count above N) |
| `countSelectedText` | `null`, `string`, `function` | `null` | Count text: `{0}` (or `{count}`) selections, `{1}` (or `{total}`) options; a function `(selected, total)` from JavaScript only; `null` uses `labels.countSelected`/`countSelectedOne` |
| `maxOptions` | `false`, `number` | `false` | Maximum number of selections of the multiple; on groups `data-super-select-max-options` |
| `maxOptionsText` | `null`, `string`, `array`, `function` | `null` | Limit message, `{n}` = limit: a text, `[total, group]` or a function `(total limit, group limit)` that returns the two texts |
| `actionsBox` | `boolean` | `false` | "Select all" and "Deselect all" in the menu of the multiple |
| `selectAllText`, `deselectAllText` | `null`, `string` | `null` | Action texts; `null` uses the `labels` |
| `doneButton` | `boolean` | `false` | Close button at the bottom of the menu of the multiple |
| `doneButtonText` | `null`, `string` | `null` | Close button text; `null` uses `labels.done` |
| `liveSearch` | `boolean` | `false` | Search field at the top of the menu (#3) |
| `liveSearchPlaceholder` | `null`, `string` | `null` | Search field placeholder |
| `liveSearchNormalize` | `boolean` | `true` | Accent-insensitive search; on by default, unlike the original |
| `liveSearchStyle` | `'contains'`, `'startsWith'` | `'contains'` | Where the searched text must be |
| `noneResultsText` | `null`, `string` | `null` | No-results message, `{0}` = searched text; `null` uses `labels.noneResults` |
| `virtualScroll` | `number`, `boolean` | `600` | Number of options from which the list renders only the visible rows; `true` always, `false` never |
| `sanitize` | `boolean` | `true` | Sanitizing of option HTML (JavaScript only) |
| `sanitizeFn` | `null`, `function` | `null` | Sanitizing function instead of the built-in one (JavaScript only) |
| `allowList` | `object` | Bootstrap elements and attributes | Allowed elements and attributes; replaces the default list (JavaScript only) |

select2 options (#7), with its names where bootstrap-select has no equivalent. They apply
to remote search and, unless stated otherwise, to the dropdown too.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `minimumInputLength` | `number` | `0` | Remote search only: characters required before a request; below that, the menu says how many are missing |
| `maximumInputLength` | `number` | `0` | Remote search only: maximum characters, `0` for no limit; above that, the menu says how many are in excess |
| `minimumResultsForSearch` | `number` | `0` | Dropdown with `liveSearch` only: the search field appears from that number of options; negative never |
| `matcher` | `null`, `function` | `null` | Dropdown only: `(params, data)` instead of the live search; keeps the options for which it returns a truthy value |
| `sorter` | `null`, `function` | `null` | `(items, params)`: order of the top-level items (options and groups with `children`) and of the remote results; it can return fewer |
| `templateResult` | `null`, `function` | `null` | Label of an option in the menu: receives the option object and returns a node or an HTML string, always passed through the sanitizer; `null` keeps the default label |
| `templateSelection` | `null`, `function` | `null` | The same for the selections on the button |
| `data` | `null`, `array` | `null` | Items `{ id, text, selected, disabled, title, children, … }` added as options (groups as `optgroup`); with `selected` they are selected and reset returns to them. An option with the same value is not duplicated but receives the object, with the additional fields |
| `allowClear` | `boolean` | `false` | Button that clears the field, also with `Delete` or `Backspace` on the closed button |
| `closeOnSelect` | `null`, `boolean` | `null` | Closing after a selection; `null` like the original: the multiple dropdown stays open (bootstrap-select), remote search always closes (select2) |
| `selectOnClose` | `boolean` | `false` | Closing selects the active option, if it is not already selected |
| `scrollAfterSelect` | `boolean` | `false` | After a selection with the menu open, the first selected option becomes active again |
| `dropdownAutoWidth` | `boolean` | `false` | Remote search only: the menu follows the width of the results instead of that of the field |

`maxOptions` also applies to multiple remote search (`maximumSelectionLength` in
select2), `title` is the placeholder (`placeholder`) and `container` the menu container
(`dropdownParent`): the bootstrap-select names are used where the concept is the same.

**`remote`.** The select2 `ajax` options, with Bloodhound's `wildcard` and `rateLimitBy`.
An unknown option or a disallowed value throws `RangeError` with the name
(`remote.delay`); `update({ remote })` replaces the whole group.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string`, `function` | `null` | URL, or a function of the parameters that returns it |
| `wildcard` | `null`, `string` | `null` | Text of the URL replaced by the encoded search text; without `data` no parameters are added |
| `delay` | `number` | `0` | Wait in milliseconds after typing; opening and the next page do not wait |
| `rateLimitBy` | `'debounce'`, `'throttle'` | `'debounce'` | `debounce` waits for a pause; `throttle` sends at most one request every `delay` |
| `data` | `null`, `function` | `null` | `(params)` → request parameters (object or already encoded string); by default `{ term, _type, page, q }` like select2 |
| `method` | `string` | `'GET'` | With a method other than `GET` the parameters go in the body as a form |
| `headers` | `object` | `{}` | Additional headers; a same-origin request gets `X-Requested-With: XMLHttpRequest`, as jQuery did, if not already set |
| `credentials` | `'omit'`, `'same-origin'`, `'include'` | `'same-origin'` | `fetch` credentials |
| `processResults` | `null`, `function` | `null` | `(response, params)` → `{ results, pagination: { more } }` or a list; without it, the response must be a list or already have `results` |
| `transport` | `null`, `function` | `null` | `(request, success, failure)` instead of `fetch`; `request` has URL, method, headers, body, `params` and `signal`; the returned value can have `abort()` |
| `cache` | `boolean` | `false` | Results in memory for the lifetime of the instance (cleared by `update()`): the same request is not repeated |

**`tags`.** The bootstrap-tagsinput options and the user-created values of select2
(#8). `true` (including the empty attribute) turns on tags with the defaults. An unknown option
or a disallowed value throws `RangeError` with the name (`tags.maxTags`); `update({ tags })`
replaces the whole group. Functions can only be passed from JavaScript.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `null`, `array` | `null` | Initial tags (values or objects) instead of the element value, like `data-tagsvalues` in the Manager |
| `itemValue`, `itemText`, `itemTitle` | `null`, field, `function` | `null` | Value, text and title of an object; without them, an object gives `value` or `id` and `text` or `label`, a string is both value and text (on a `<select>` the text is that of its option) |
| `tagClass` | `null`, `string`, `function` | `null` | Additional tag classes, also as a function of the item |
| `freeInput` | `boolean` | `true` | Typed text becomes a tag; with `itemValue` only through `createTag` |
| `addOnBlur` | `boolean` | `true` | The text becomes a tag when the field loses focus |
| `maxTags`, `maxChars` | `null`, `number` | `null` | Maximum number of tags; length at which the text becomes a tag |
| `confirmKeys` | `string[]` | `['Enter', ',']` | `KeyboardEvent.key` values that confirm the tag (the Manager adds `' '`) |
| `delimiter` | `string` | `','` | Separator of the values of an `<input>` |
| `delimiterRegex` | `null`, `RegExp`, `string` | `null` | Splits the value of an `<input>` instead of `delimiter` |
| `cancelConfirmKeysOnEmpty` | `boolean` | `false` | With an empty field the confirm keys have their normal effect (Enter submits the form) |
| `onTagExists` | `null`, `function` | `null` | `(item, tag)` for a tag already present; by default a short highlight |
| `trimValue`, `allowDuplicates` | `boolean` | `false` | Trims spaces on both sides; allows repeated tags |
| `tokenSeparators` | `string[]` | `[]` | Characters that split typed and pasted text, like select2 |
| `tokenizer` | `null`, `function` | `null` | `(text, separators)` → tag texts, for pasted text |
| `createTag` | `null`, `function` | `null` | `({ term })` → tag item, or `null` to reject the text (select2) |
| `insertTag` | `null`, `function` | `null` | `(items, tag)` inserts the new item into a copy of the list (select2); by default at the end |
| `block` | `boolean` | `false` | One tag per line |

**`autocomplete`.** The typeahead.js 0.11.1 options and, for each dataset, the
Bloodhound options (#9). Without `datasets` the group itself is the only dataset; with `datasets` the
dataset options go inside them. An unknown option or a disallowed value
throws `RangeError` with the path (`autocomplete.datasets[0].limit`); `update({
autocomplete })` replaces the whole group. Functions can only be passed from JavaScript.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `minLength` | `number` | `1` | Characters before the suggestions |
| `highlight` | `boolean` | `false` | Highlights the searched words in the suggestions (`super-select-highlight`) |
| `hint` | `boolean` | `true` | Gray completion behind the field (autocomplete mode only) |
| `forceSelection` | `boolean` | `false` | On leaving the field, clears text that does not come from a suggestion (`AutocompleteField`) |
| `classNames` | `null`, `object` | `null` | Additional classes of `input`, `hint`, `menu`, `dataset`, `suggestion`, `cursor`, `highlight` |
| `datasets` | `null`, `array` | `null` | The datasets, each with the options of the following table |

| Dataset option | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `null`, `string` | `dataset-<n>` | Name, also in the `super-select-dataset-<name>` class and in the events |
| `source` | `null`, `array`, `function` | `null` | A list (local data) or `(query, sync, async)` like typeahead |
| `async` | `null`, `boolean` | `null` | Whether asynchronous results arrive; by default from the source |
| `limit` | `number` | `5` | Maximum number of suggestions; also `Infinity`, like the Manager's tags |
| `display` | `null`, field, `function` | `null` | Text written in the field; without it, a string or `value`, `text`, `label` of an object (in tags the tag text) |
| `templates` | `null`, `object` | `null` | `notFound`, `pending`, `header`, `footer` (HTML text or a function of `{ query, suggestions, dataset }`) and `suggestion` (a function of the suggestion); HTML always sanitized, or a node |
| `local` | `null`, `array` | `null` | Indexed local data |
| `prefetch` | `null`, `string`, `object` | `null` | URL downloaded once, or `{ url, cache, cacheKey, ttl, thumbprint, prepare, transform, headers, credentials }` (cached in localStorage for one day) |
| `remote` | `null`, `string`, `object` | `null` | URL or the options of the `remote` engine (#7) with Bloodhound's `prepare(query, request)` and `transform(response)`; `cache` on by default |
| `datumTokenizer`, `queryTokenizer` | `null`, `'whitespace'`, `'nonword'`, `{ type, keys }`, `function` | `null` | Words of the data and of the query; by default the whitespace of the displayed text |
| `identify` | `null`, field, `function` | `null` | Identity of a datum, for duplicates between local and remote; by default the JSON of the datum |
| `sufficient` | `number` | `5` | Below this number of local results the server is queried |
| `sorter` | `null`, `function` | `null` | Comparison to sort local results |

The parameters of a search are `{ term, _type: 'query' }` and, for the next page,
`{ term, _type: 'query:append', page }`, as in select2; `term` is always a string,
empty on opening. Without `processResults` the Manager format, `GET <url>?term=`
with the response `[{ id, text, html }]`, works as is.

Disallowed values of `size`, `display`, `dropdownAlignRight`, `width` (`true`),
`windowPadding`, `liveSearchStyle`, `virtualScroll`, `selectedTextFormat`, `maxOptions`,
`minimumInputLength`, `maximumInputLength`, `minimumResultsForSearch` and `data`
throw `RangeError`, as does a
`container` that does not exist.

### Option and group attributes

| Attribute | Effect |
| --- | --- |
| `data-super-select-content` | HTML of the option in the menu, and on the button with `showContent`; always passed through the sanitizer |
| `data-super-select-subtext` | Secondary text, in the menu and with `showSubtext` on the button; on `optgroup` elements too |
| `data-super-select-icon` | Classes of an icon before the text (with `iconBase`); on `optgroup` elements too |
| `data-super-select-divider` | The option becomes a divider (present, or with any value except `false`) |
| `data-super-select-tokens` | Additional search keywords, separated by spaces |
| `data-super-select-max-options` (on `optgroup` elements) | Maximum number of selections in the group, on a multiple select |
| `title` | Text of the option on the button |
| `class`, `style` | Copied to the menu option; the `optgroup` classes pass to its options |
| `disabled`, `hidden` | Options that are disabled (also by a disabled `optgroup`) or excluded from the menu |

Dividers also separate a group from the neighboring items, never two in a row, as in
bootstrap-select. Text, subtexts, group labels and `title` values are always
inserted as text.

**`title` placeholder.** On a single `<select>` with `title` (option or attribute) the
component prepends an `<option value="" hidden data-super-select-placeholder>`, like
the title option of bootstrap-select. It selects it if no option is `selected` in the markup
and a script has not already selected an option other than the first: the button shows the title,
the form submits an empty value and reset returns to it. `dispose()` removes it and, if it was selected,
returns to the default selection of the `<select>`. An instance that replaces another on the
same element inherits the placeholder option and the `id` values given to the labels, so the value and
the button name stay.
Undeclared options are kept but not checked.

### Labels

The included dictionaries are English and Italian, chosen from the language of `locale` (`it`,
`it-IT`, `it-CH` → Italian; the others → English). `labels` replaces individual keys;
an unknown key or a value that is not a non-empty string throws `RangeError`.
An explicit option with the name used by the original (for example `noneSelectedText`), when
the task that introduces it declares it, takes precedence over the dictionary. Placeholders have a name
(`{query}`), not a position as in bootstrap-select (`{0}`). The keys grow with the
tasks: today they are `noneSelected`, `noneResults`, `selectAll`, `deselectAll`, `done`, `close`,
`search`, `resultsOne`, `results` (`{count}`), `countSelectedOne`, `countSelected`
(`{count}`, `{total}`), `maxOptionsOne`, `maxOptions`, `maxOptionsGroupOne`,
`maxOptionsGroup` (`{n}`) and, with remote search, `noResults` (no results without
search text), `searching`, `loadingMore`, `errorLoading`, `inputTooShortOne`,
`inputTooShort`, `inputTooLongOne`, `inputTooLong` (`{n}` missing or excess characters) and
`clear` (name of the `allowClear` button); with tags `tagList` (name of the list, after the
field label), `removeTag`, `tagAdded`, `tagRemoved` and `tagExists` (`{tag}` is the text). The Italian remote search texts do not
copy those of select2 (for example "Inserisci almeno 2 caratteri" instead of "Per
favore inserisci 2 o più caratteri").

## Modes

The mode is derived from the element and the options, without a `mode` option
(`resolveMode`, decision of 2026-11-20). An option is on if it is `true` or an
object, off if it is `false`, `null` or missing. The read-only `mode` property
of the instance returns the mode (`null` after `dispose`).

| Element | Options | Mode |
| --- | --- | --- |
| `<select>`, single or multiple | none | `dropdown` |
| `<select>`, single or multiple | `remote` | `remote` |
| `<select multiple>` | `tags` (also with `autocomplete`), like bootstrap-tagsinput on a select | `tags` |
| Text `<input>` | `tags` (also with `autocomplete`, which provides the tag suggestions) | `tags` |
| Text `<input>` | `autocomplete` | `autocomplete` |

Combinations rejected with `TypeError`: `tags` on a single `<select>`; `tags` together with
`remote` (remote tag suggestions come from `autocomplete`); `autocomplete` on a
`<select>` without `tags`; `remote` on an `<input>` (remote autocomplete is configured
in `autocomplete`); an `<input>` without `tags` or `autocomplete`.

## Events

The library events are named `<event>.super-select`, start from the element on
which the instance is created (`<select>` or `<input>`), bubble up the DOM and are cancelable;
the payload is a property of the event (`event.reason`), not `event.detail`. They are listened to
with `addEventListener(SuperSelect.eventName('…'), …)`.

| Event | When | Payload |
| --- | --- | --- |
| `show`, `shown` | Before (cancelable) and after the menu opens | `relatedTarget` (the button), `reason` |
| `hide`, `hidden` | Before (cancelable) and after closing | `relatedTarget`, `reason` |
| `loaded` | After creation, at the end of the script that created it, as in bootstrap-select | |
| `rendered` | After creation and after `render()` | |
| `refreshed` | After `refresh()` | |
| `changed` | After every `change` of the `<select>`, from the menu or from a script | `clickedIndex`, `isSelected`, `previousValue` (string or list), all `null` for a `change` dispatched by a script; with `selectAll()`/`deselectAll()` only `previousValue` |
| `maxReached`, `maxReachedGrp` | A selection, or "Select all", stops at the total or group limit | |
| `select`, `selected` | Before (cancelable) and after selecting an option from the menu, after `changed` | `data` (option object, like `data()`, also for a remote result not yet in the `<select>`: `id` as a string and `element` the option that will enter it), `reason` |
| `unselect`, `unselected` | Before (cancelable) and after removing a selection from the menu of the multiple | `data`, `reason` |
| `clear`, `cleared` | Before (cancelable) and after clearing with `allowClear` | `data`: list of the removed objects |
| `select`, `selected` (autocomplete) | Before (cancelable) and after selecting a suggestion | `suggestion`, `dataset`, `reason` |
| `autocomplete` | Autocomplete: the hint becomes the field text (cancelable) | `suggestion`, `dataset` |
| `highlight` | Autocomplete: the active suggestion changes (cancelable), like `cursorchange` | `suggestion` (or `null`), `dataset` |
| `rendered` (autocomplete) | After every rendering of the suggestions | `query`, `suggestions` |
| `tagAdd`, `tagAdded` | Tags: before (cancelable) and after adding a tag; `tagAdded` also arrives for the tags present at creation, during construction | `item`, `reason` (`'keyboard'`, `'paste'`, `'blur'`, `'api'`, `'initial'`), `initial` |
| `tagRemove`, `tagRemoved` | Tags: before (cancelable) and after removing a tag | `item`, `reason` (`'keyboard'`, `'click'`, `'api'`) |
| `request` | Remote search and autocomplete (with `dataset`): before a request (cancelable: the menu stays without a message) | `params`, `url`, `method`, `headers`, `body`, `credentials` |
| `response` | Remote search: response read, also from the cache | `params`, `results`, `pagination`, `cached`, `response` (server JSON, `null` from the cache) |
| `requestAbort` | Remote search: request aborted by a new search or by closing the menu (not by `dispose()`) | `params` |
| `requestError` | Remote search: request error | `params`, `reason` (`'network'`, `'http'`, `'parse'`, `'format'`, `'transport'`, `'request'`), `status`, `error` |

Here the select2 events follow the Bootstrap model: `opening`/`open` and
`closing`/`close` become `show`/`shown` and `hide`/`hidden`, `selecting`/`select` become
`select`/`selected`, `unselecting`/`unselect` become `unselect`/`unselected`,
`clearing`/`clear` become `clear`/`cleared`. `val()`, `selectAll()` and
`deselectAll()` do not emit the selection events, like `val()` in select2.

`reason` is:

- `'api'` for a method call;
- `'click'` and `'keyboard'` for opening;
- `'select'`, `'escape'`, `'tab'`, `'outside'`, `'close'`, `'done'`, `'toggle'`, `'other'` (another menu opens), `'reset'`, `'disabled'` and `'removed'` for closing;
- `'select'`, `'tab'` (`selectOnTab`) and `'close'` (`selectOnClose`) for the selection events.

### Methods

| Method | Effect |
| --- | --- |
| `show(reason?)`, `hide(reason?)`, `toggle(reason?)` | Open and close the **menu** (the suggestions menu too: without suggestions `show()` requests them and the menu opens when they arrive) and return `true` if they acted. Unlike bootstrap-select, where `show()` and `hide()` show and hide the whole field |
| `render()` | Rewrites the button and the option state from the `<select>`, then emits `rendered` |
| `val(value?)`, `refresh()`, `update(options)`, `setStyle(classes, action?)`, `enable()`, `disable()`, `mobile()` | Value and updates from script, described in the [lifecycle contract](lifecycle-contract.md) |
| `selectAll()`, `deselectAll()` | On the multiple they select or deselect the visible options (the results of an active search) that are enabled, within the limits, with a single `change`; they return `true` if the selection changed, `false` on a single select and in remote search |
| `add(item)`, `remove(item)`, `removeAll()` | Tags: add or remove tags (`remove` accepts the item or the value; on an `<input>` a string with the delimiter adds multiple tags), with a single `change`; they return `true` if the value changed, `false` in the other modes |
| `items()`, `input()`, `focus()` | Tags: copy of the items and the text field (`undefined` and `null` in the other modes); `focus()` moves focus to the button or the text field |
| `data()` | The objects of the selected options, like select2's `data()`: `id`, `text`, the additional fields of the `data` item or of the remote result, `selected`, `disabled` and `element` (the `<option>`). Always a list, even on the single select; with tags the items |
| `dispose()` | Destroys the instance and restores the `<select>` as it was |
| `SuperSelect.clearMenus(event)` | Closes the open menus on a click or a `Tab` outside; used by the document listener |

`EventHandler` handles namespaces as dot-separated tokens: removing
`.super-select.base` preserves `.super-select.extra` and `.application`; the same callback
can have independent registrations in multiple namespaces, and a `one()` listener removes
only its own. The registry uses `WeakMap`. Each view registers listeners and timers in a
`ResourceScope`, which on release removes only its own resources.

`EventHandler` offers a single extension point, `setEventBridge(bridge)`: the bridge
receives the element, name and payload of every namespaced event before native dispatch and
can return `propagationStopped`, `immediatePropagationStopped`, `defaultPrevented` and
`preventDefault()` to keep the other event system in sync. The core does not know where it
forwards them; the jQuery adapter uses it.

## Initialization from HTML

Modeled on tick-tock-picker#24. The import registers the component without touching the DOM.
On `DOMContentLoaded`, or immediately if the document has already been parsed (scripts
that are `module`, `defer` or loaded later), the entry point initializes the elements with
`data-super-select`, without waiting for images and other resources of the `load` event.
`data-super-select-no-auto-init` on `<html>` or `<body>` disables this initialization.

`init(root = document)` creates the missing instances for the elements with `data-super-select`
inside `root` (document, element or fragment) and for `root` itself if it has the attribute.
Existing instances stay unchanged: calling it again does not create duplicates and does not
modify the DOM. It is used for content added later (for example via ajax), because there
is no DOM observer. An invalid element does not stop the others: at the end `init`
throws its error, or an `AggregateError` with all the errors. With an argument
that is not a node it throws `TypeError`.

Global listeners: on import the library registers no listeners on `document` or `window`,
apart from the one-time `DOMContentLoaded` listener when the document is still
loading. The first instance adds a `click` and a `keyup` listener to the document,
shared by all instances, which close the open menus on an outside click or on Tab
(#2); later instances add no more.

## Optional jQuery

Final model of tick-tock-picker#8. The core contains no jQuery code: a test searches
for the string `jquery` in the core sources and in the compiled bundles, chunks included. Without
the adapter, the presence of `window.jQuery` changes nothing: no plugin and no jQuery events.

The adapter is `@shellrent/super-select/jquery` (source `js/jquery.js`) or the
`super-select.jquery.bundle.js` bundle. Loaded in a page with `window.jQuery`,
it registers `$.fn.superSelect` immediately; if jQuery arrives later, it registers it on
`DOMContentLoaded`. `registerJQuery($)` registers it on a non-global instance; the
registration is idempotent and throws `TypeError` if the argument is not jQuery.
`data-super-select-no-jquery` on the `<body>` prevents registration and event forwarding.

The plugin accepts `$(el).superSelect(config)` and `$(el).superSelect('method', ...args)`,
exposes `Constructor` (the class) and `noConflict()`, which restores the previous plugin and
returns the interface.

- **Creation.** `$(el).superSelect(config)` creates the missing instances with
  `getOrCreateInstance`. On an element that already has an instance the options are **not**
  applied, as in Tick Tock Picker: to change the configuration there is `update`.
- **Methods.** All public methods of every mode: `show`, `hide`, `toggle`,
  `render`, `refresh`, `update`, `setStyle`, `enable`, `disable`, `mobile`, `selectAll`,
  `deselectAll`, `val`, `data`, `add`, `remove`, `removeAll`, `items`, `input`, `focus`,
  `dispose`. Private or unknown methods throw `TypeError`. jQuery objects in
  options and arguments become the DOM element they contain.
- **Return values.** Methods that read a value (`val()` without arguments, `data`,
  `items`, `input`) return that of the first element, like jQuery's `.val()`, and
  `undefined` on an empty collection; `input` returns the DOM element. The others
  return the jQuery object for chaining, even when the core method
  returns a boolean.

With the adapter, every library event reaches the jQuery listeners once and the
native listeners once, the former first, with the same payload:

- the payload is on the event, as for native listeners, and is also the second argument
  of jQuery handlers, `(event, payload)`. jQuery replaces `event.data` with the data
  passed to `.on()`: the `data` of `select`, `unselect` and `clear` is read from `payload.data`;
- `preventDefault()` works from both sides; `stopPropagation()` in a jQuery listener
  stops native bubbling;
- a `select.super-select` handler receives only the library event, not the native
  `select` event of text selection in an `<input>`, which jQuery would give to every
  handler of that type; and the library event does not call `input.select()`, as
  `trigger()` would with the method that has the event's name. For both, the
  adapter adds hooks in `$.event.special.select` (`handle` and `_default`),
  which act only on the handlers and events of the `super-select` namespace and call the
  hooks the page already had;
- `dispose()` removes the component's handlers: after that no more events arrive. The page's
  handlers, jQuery and native, stay registered and receive the events of a new
  instance on the same element.

## Base code

`BaseComponent`, `EventHandler`, `Data`, `Manipulator`, `SelectorEngine`, `Config`,
`ResourceScope`, `HostState`, the sanitizer and the utilities of `util/index.js` are taken from
Tick Tock Picker (originally from Bootstrap, MIT, with the attributions in the files) and adapted to the
`super-select` namespace, pending the shared package (tick-tock-picker#28). The
behavior differences from Tick Tock Picker are noted in the
[context](ai-project-context.md#base-code-taken-from-tick-tock-picker).

## Contract verification

| Area | Reference regressions | Verification limit |
| --- | --- | --- |
| Modes and combination errors | [mode.test.js](../tests/unit/mode.test.js) | Pure logic, on objects instead of elements |
| Precedence, normalization, empty attribute, types, invalid JSON, sanitizer options, instance registry | [config.test.js](../tests/unit/config.test.js) | Simulated elements; empty attribute and invalid JSON also in the browser in data-api.spec.js |
| Labels and languages | [labels.test.js](../tests/unit/labels.test.js) | Current keys only |
| Namespaces, `one()`, events and bridge | [event-handler.test.js](../tests/unit/event-handler.test.js) | On `EventTarget`, without a DOM |
| Listeners and timers of a view | [resource-scope.test.js](../tests/unit/resource-scope.test.js) | |
| Exports, identity, absence of jQuery in the core sources, option types | [public-api.test.js](../tests/unit/public-api.test.js) | The declarations are not compiled: type tests come with #11 |
| Instances, `dispose`, replacement, one component per element, errors without DOM changes, configuration from HTML, base code in the browser | [identity.spec.js](../tests/browser/identity.spec.js) | |
| `init(root)`, `DOMContentLoaded` before a slow image (ESM and UMD), opt-out on `<html>`/`<body>`, collected errors, global listeners only from the first instance | [data-api.spec.js](../tests/browser/data-api.spec.js) | Does not observe the DOM: content added later requires `init` |
| Adapter with jQuery 4 and 3, core that ignores jQuery, `registerJQuery`, `noConflict`, opt-out, bridge, bundle with jQuery loaded later; every method of every mode with return values and chaining, every event to jQuery and native listeners with the payload, every cancelable event canceled from jQuery, `select` without text selection, `dispose`; the other suites without jQuery | [jquery.spec.js](../tests/browser/jquery.spec.js) | jQuery 3 is the latest 3.x that satisfies `^3.7.1` (the `jquery3` devDependency) |
| UMD bundles (minified too, with and without Popper), Popper external in the modules and included in the `.bundle` files, CommonJS in Node, absence of jQuery in the core bundles | [distribution.spec.js](../tests/browser/distribution.spec.js) | |
| Dropdown options, option attributes, events and methods | [dropdown.spec.js](../tests/browser/dropdown.spec.js), [dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js) | See the interaction contract |
| Development page and comparison page without originals | [smoke.spec.js](../tests/browser/smoke.spec.js) | The comparison with the originals is a manual tool, outside CI |
