# Requirements: parity with the original plugins

This document lists everything Super Select must be able to do, derived from the
sources and documentation of the original plugins at the versions used by the Manager
(`npm run originals` downloads them into `.cache/originals/`). It is the task
checklist: each row moves from **To do** to **Done** only when the feature is
implemented and proven by a test, with a reference to the test.

- **Parity of behavior, not of API.** Super Select does not copy jQuery names and the
  `.bs.select` namespace: `data-super-select-*` attributes, `<event>.super-select` events
  and the other conventions of the [project context](ai-project-context.md#goal-and-agreed-decisions).
  Where possible, option names stay those of bootstrap-select
  (`liveSearch`, `actionsBox`, `maxOptions`…), to ease migration.
- **Priority.** The *Manager* column marks with ✓ the features used today by the Shellrent
  Manager ([manager-shellrent#6017](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6017)):
  they come first. The others are still part of the full parity goal.
- **Intentional differences** from the original: *Notes* column, and final section.

Initial status of every row: **To do**.

## 1. Dropdown (bootstrap-select 1.13.14)

It is the reference for look and user experience: a button that looks like a form
field, a menu with the options, a check mark on the choices, search at the top, actions at the bottom.

### Options

| Original option | Behavior | Manager | Status | Notes |
| --- | --- | --- | --- | --- |
| `noneSelectedText` | Button text with no selection | ✓ (`data-none-selected-text`) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `noneResultsText` | No-results message, with `{0}` = searched text | ✓ | Done ([search.spec.js](../tests/browser/search.spec.js)) | Also accepts `{query}`; the searched text is always inserted as text |
| `countSelectedText` | "N items selected" text (function of chosen count and total) | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `maxOptionsText` | Limit-reached messages, total and per group | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `selectAllText`, `deselectAllText` | Action texts | ✓ | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `doneButton`, `doneButtonText` | Close button at the bottom of the menu | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `multipleSeparator` | Separator of the values on the button (default `, `) | | Done ([dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js)) | |
| `styleBase`, `style` | Button classes | ✓ (`btn-select`) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Theme `super-select-*` classes instead of `styleBase`; `style` adds classes |
| `size` | Menu height: `auto`, number of visible options, `false` | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | The field size is `fieldSize`; with `false` the menu still stays inside the window |
| `title` | Button text instead of the placeholder | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Also the `title` attribute of the select |
| `selectedTextFormat` | `values`, `static`, `count`, `count > N` | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `width` | `auto`, `fit`, CSS value, `false` | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `container` | Element to append the menu to | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Like the `container` option of Tick Tock Picker |
| `hideDisabled` | Hides disabled options | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `showSubtext` | Shows the `data-subtext` on the button too | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `showIcon` | Shows `data-icon` | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `showContent` | Uses `data-content` on the button too | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `dropupAuto` | Opens upward if there is no room below | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `header` | Menu header with a close button | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `liveSearch` | Search field in the menu | ✓ (`data-live-search`) | Done ([search.spec.js](../tests/browser/search.spec.js)) | Searches the text (or the HTML without tags), the subtext and the tokens, not the group label, like the original; results announced with `aria-live` |
| `liveSearchPlaceholder` | Placeholder of the search field | | Done ([search.spec.js](../tests/browser/search.spec.js)) | |
| `liveSearchNormalize` | Accent-insensitive search | | Done ([search.spec.js](../tests/browser/search.spec.js)) | On by default (decision of 2026-11-20) |
| `liveSearchStyle` | `contains` or `startsWith` | | Done ([search.spec.js](../tests/browser/search.spec.js)) | With `startsWith` each keyword of `data-tokens` counts on its own; in the original only the start of the whole attribute counts |
| `actionsBox` | "Select all" and "Deselect all" in multiple dropdowns | ✓ | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | They respect `maxOptions` and the group limits, unlike the original; there is also `Ctrl`+`A` |
| `iconBase`, `tickIcon`, `showTick` | Check mark icon, in single dropdowns too | ✓ (`icon`, `wb-check`) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Check mark as a theme SVG, replaceable icon |
| `template.caret` | Button arrow | | Done ([styles.test.js](../tests/unit/styles.test.js)) | Theme SVG, replaceable via `$dropdown-caret-icon` |
| `maxOptions` | Maximum number of chosen options, also per group (`data-max-options` on `optgroup`) | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `mobile` | Uses the device's native menu | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Only on touch devices (`pointer: coarse`) |
| `selectOnTab` | Tab chooses the highlighted option | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `dropdownAlignRight` | Right alignment, or `auto` | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `windowPadding` | Window margins not to cover (fixed navbar) | ✓ (`[66, 0, 0, 0]`) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `virtualScroll` | Virtual rendering beyond N options (default 600) | | Done ([search.spec.js](../tests/browser/search.spec.js)) | |
| `display` | Menu display mode (Popper static/dynamic) | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Popper 2 with the `fixed` strategy and top layer (Popover API); `'static'` without Popper |
| `sanitize`, `sanitizeFn`, `whiteList` | Sanitizing the HTML of the options | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | `whiteList` is called `allowList`, as in Bootstrap 5; the three options can only be set from JavaScript |

### Option and group attributes

| Original attribute | Behavior | Manager | Status |
| --- | --- | --- | --- |
| `data-content` | HTML of the option, in the menu and on the button | ✓ (`addHtmlOption()`) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `data-subtext` | Secondary text next to the option | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `data-icon` | Icon before the text | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `data-tokens` | Additional keywords for the search | | Done ([search.spec.js](../tests/browser/search.spec.js)) |
| `data-divider` | Divider between options | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `title` | Option text shown on the button | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `class`, `style` | Style of a single option | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `disabled` (option and `optgroup`) | Non-selectable options and groups | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `optgroup` `label` | Group header | ✓ (`addOptionGroup()`) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `optgroup` `data-max-options` | Per-group limit | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) |
| `optgroup` `data-subtext`, `data-icon` | Group text and icon | | Done ([dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js)) |
| `data-*` attributes of the select | Every option can be set from HTML | ✓ | Done ([identity.spec.js](../tests/browser/identity.spec.js), [dropdown.spec.js](../tests/browser/dropdown.spec.js)) |

### Methods

| Original method | Behavior | Manager | Status | Notes |
| --- | --- | --- | --- | --- |
| `val()` / `val(value)` | Reads or sets the value (also an array) | ✓ (`FormManager`, page scripts) | Done ([forms.spec.js](../tests/browser/forms.spec.js)) | Also fires native `input` and `change`; the original only `changed` |
| `selectAll()`, `deselectAll()` | Selects or deselects the visible options | ✓ | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `render()` | Redraws the button after changes to the select | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `refresh()` | Re-reads the options and state of the select | ✓ | Done ([forms.spec.js](../tests/browser/forms.spec.js)) | Does not re-read the `data-super-select-*` attributes: to change the configuration there is `update()` |
| `setStyle(classes, add/remove)` | Changes the button classes | | Done ([forms.spec.js](../tests/browser/forms.spec.js)) | |
| `mobile()` | Switches to the native menu | | Done ([dropdown-forms-dom.test.js](../tests/unit/dropdown-forms-dom.test.js)) | Like the `mobile` option: only on touch devices (`pointer: coarse`) |
| `toggle()` | Opens or closes the menu | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `show()`, `hide()` | In the original they show and hide **the whole field** | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | In Super Select `show()`/`hide()` open and close the **menu**; to hide the field, use CSS |
| `destroy()` | Removes the component and restores the select | ✓ | Done ([forms.spec.js](../tests/browser/forms.spec.js)) | `dispose()` |

### Events

| Original event | When | Manager | Status |
| --- | --- | --- | --- |
| `show`, `shown` | Menu opening, before and after (with `relatedTarget`) | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `hide`, `hidden` | Menu closing, before and after | ✓ (`hidden.bs.select` in a Presence filter) | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `loaded` | End of initialization | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `rendered` | After `render()` | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `refreshed` | After `refresh()` | | Done ([forms.spec.js](../tests/browser/forms.spec.js)) |
| `changed` | Selection change, with `clickedIndex`, `isSelected`, `previousValue` | | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `maxReached`, `maxReachedGrp` | Limit reached, total or per group | | Done ([multiple.spec.js](../tests/browser/multiple.spec.js)) |
| Native `change` | On the select at every change | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |

### Interaction

| Behavior | Manager | Status |
| --- | --- | --- |
| Keyboard: arrows, Home/End, PageUp/PageDown, Enter, Space, Esc, Tab, type-to-search | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Clicking outside closes; focus returns to the button | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Select inside modals, slide panels and tables with `overflow` without being clipped | ✓ | Done ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Reactivation on content loaded later (refresh of parts of the page) | ✓ | Done ([forms.spec.js](../tests/browser/forms.spec.js)) |
| Disabled field and disabled options | ✓ | Done ([forms.spec.js](../tests/browser/forms.spec.js), [dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Form validation (`required`, field error classes) | ✓ | Done ([forms.spec.js](../tests/browser/forms.spec.js)) |
| `sm` and `lg` sizes | ✓ | Done ([styles.spec.js](../tests/browser/styles.spec.js)) |

## 2. Remote search (select2 4.0.13)

With #7. The tests are [remote.test.js](../tests/unit/remote.test.js) (request engine),
[remote-dom.test.js](../tests/unit/remote-dom.test.js) (logic without layout) and
[remote.spec.js](../tests/browser/remote.spec.js) (Chromium, Firefox and WebKit). The
behavior is in the [interaction contract](interaction-contract.md#remote-search-remote-7).

### Options

| Original option | Behavior | Manager | Status | Notes |
| --- | --- | --- | --- | --- |
| `ajax.url` | Search URL (or function) | ✓ | Done | `remote.url`; also Bloodhound's `wildcard` |
| `ajax.delay` | Wait after typing | ✓ (300 ms) | Done | `remote.delay`; with `remote.rateLimitBy: 'throttle'` at most one request every `delay` |
| `ajax.data` | Request parameters (default `term`, `q`, `_type`, `page`) | ✓ (`term`) | Done | `term` is always present, empty on opening too |
| `ajax.processResults` | Adapts the response to `[{id, text}]`, with `pagination.more` | ✓ | Done | Without it, a plain list is also accepted: the Manager's format works without an adapter |
| `ajax.cache`, `ajax.dataType`, `ajax.transport` | Cache, format, custom transport | ✓ (`cache`, `json`) | Done | `fetch` with `AbortController`; `cache` keeps results in memory per instance (in jQuery it was the HTTP cache); JSON only, without `dataType`; `transport(request, success, failure)` receives the request already built |
| Headers and credentials | jQuery's `X-Requested-With`, additional headers | ✓ | Done | `remote.headers`, `remote.credentials` (`same-origin`), `remote.method`; `X-Requested-With: XMLHttpRequest` added for the same origin, like jQuery |
| Pagination | Loading the next page while scrolling the results | | Done | The `loadingMore` message sits below the listbox, it is not an option |
| `minimumInputLength`, `maximumInputLength` | Minimum and maximum length of the searched text | ✓ (minimum) | Done | |
| `minimumResultsForSearch` | Hides the search below N results | | Done | In the dropdown with `liveSearch`; in remote search the field is always needed |
| `maximumSelectionLength` | Maximum number of values in multiple selects | | Done | bootstrap-select's `maxOptions` is used, with its message; results stay visible so a choice can be removed |
| `placeholder`, `allowClear` | Placeholder and button to clear | ✓ | Done | The placeholder is bootstrap-select's `title`; `allowClear` in the dropdown too |
| `templateResult`, `templateSelection` | Rendering of results and selection, HTML included | ✓ (`html` in the results) | Done | HTML always passed through the sanitizer; in the dropdown too |
| `escapeMarkup` | Markup escaping | ✓ (disabled today) | Not needed | Replaced by the sanitizer: text is always text, HTML (`html` of the results, templates) is always sanitized |
| `matcher`, `sorter` | Filtering and sorting of local data | | Done | `matcher(params, data)` returns a truthy or falsy value, called for each option (not for groups) |
| `data` | Initial data from JS (`id`, `text`, `selected`, `disabled`, `children`) | ✓ (`data-data`) | Done | `data-super-select-data`; in the dropdown too |
| `tags`, `createTag`, `insertTag`, `tokenSeparators`, `tokenizer` | User-created values | | Done | In the tags mode (#8), where choices are chips: `tags.createTag`, `tags.insertTag` (position among the tags), `tags.tokenSeparators`, `tags.tokenizer(text, separators)` for pasted text |
| `closeOnSelect`, `selectOnClose`, `scrollAfterSelect` | Behavior after a choice | | Done | In the dropdown too; `closeOnSelect` defaults to the original of the mode |
| `dropdownParent` | Menu container (modals) | ✓ | Done | Same as `container`; the top layer makes it rarely necessary |
| `dropdownAutoWidth`, `width` | Width of the menu and of the field | ✓ (`width: 100%`) | Done | bootstrap-select's `width`; the remote menu is as wide as the field, with `dropdownAutoWidth` it follows the results |
| `language` | Texts: error, text too short or too long, loading, no results, searching, limit | ✓ | Done | Italian and English dictionaries included, texts replaceable with `labels`, like Tick Tock Picker |
| `dir`, `disabled`, `multiple`, `theme`, `debug` | Direction, state, theme | | Done | From the `<select>` (`dir`, `disabled`, `multiple`) and from the Super Select theme, with the dropdown view; `debug` is not needed |

### Methods and events

| Original | Behavior | Manager | Status |
| --- | --- | --- | --- |
| `open`, `close`, `destroy` | Opening, closing, destruction | | Done (`show`, `hide`, `dispose`) |
| `data` | Selected objects (`id`, `text` and additional data) | ✓ (`shopping-bag.js`) | Done (`data()`) |
| New options from scripts (`new Option(...)` + `change`) | Adding values from outside | | Done (`change` or `render()`) |
| `opening`, `open`, `closing`, `close` | Opening and closing, before and after | | Done (`show`, `shown`, `hide`, `hidden`) |
| `selecting`, `select`, `unselecting`, `unselect` | Choice and removal, before (cancelable) and after | | Done (`select`, `selected`, `unselect`, `unselected`) |
| `clearing`, `clear` | Clearing, before and after | | Done (`clear`, `cleared`) |
| Requests | Start, response, abort, error | | Done (cancelable `request`, `response`, `requestAbort`, `requestError`); select2 does not have these events |

## 3. Tags (bootstrap-tagsinput 0.7.1)

With #8. The options are in the `tags` group. The tests are [tags.test.js](../tests/unit/tags.test.js)
(pure logic), [tags-dom.test.js](../tests/unit/tags-dom.test.js) (without layout) and
[tags.spec.js](../tests/browser/tags.spec.js) (Chromium, Firefox and WebKit). The behavior is
in the [interaction contract](interaction-contract.md#tags-tags-8).

| Original | Behavior | Manager | Status | Notes |
| --- | --- | --- | --- | --- |
| `tagClass` | Tag classes (also a function of the item) | ✓ (badge with size and color) | Done | |
| `itemValue`, `itemText`, `itemTitle` | Tags as objects: value, text, title | ✓ (with suggestions) | Done | Field names or functions; without them, an object gives `value` or `id` and `text` or `label` (the original throws an error) |
| `freeInput` | Free tags or only from suggestions | ✓ | Done | With objects, free text requires `createTag`, just as the original forbids it; suggestions come with #9 |
| `addOnBlur` | Adds the text when the field loses focus | | Done | |
| `maxTags`, `maxChars` | Maximum number of tags and of characters per tag | ✓ (`maxTags`) | Done | The limit is announced and emits `maxReached` |
| `confirmKeys` | Keys that confirm the tag | ✓ (Enter, comma, space) | Done | With `KeyboardEvent.key` (`['Enter', ',']` by default); Enter does not submit the form |
| `delimiter`, `delimiterRegex` | Separator of the submitted value | ✓ (comma) | Done | The value is joined with `delimiter`; `delimiterRegex` also as text in the HTML |
| `cancelConfirmKeysOnEmpty` | Confirm keys do nothing on an empty field | ✓ | Done | |
| `onTagExists` | Reaction to a tag already present (highlight) | | Done | By default a 1 s highlight, without motion under `prefers-reduced-motion`, and an announcement |
| `trimValue` | Trims spaces | ✓ | Done | |
| `allowDuplicates` | Repeated tags | ✓ | Done | |
| `typeahead`, `typeaheadjs` | Suggestions while typing | ✓ | Done | The `autocomplete` option on tags (#9): a suggestion becomes a tag; with `freeInput: false` only from suggestions |
| On `<select multiple>` | Tags become the selected options | | Done | Initial tags from the chosen options (the original chooses them all); removing a tag deselects its option, and removes those created for tags |
| `add`, `remove`, `removeAll`, `refresh`, `items`, `focus`, `input`, `destroy` | Methods | ✓ (`add`, `remove`) | Done | `destroy` is `dispose()`; `refresh()` also re-reads the element's value |
| `beforeItemAdd`, `itemAdded`, `beforeItemRemove`, `itemRemoved`, `itemAddedOnInit` | Events; the `before*` ones are cancelable | | Done | `tagAdd` (cancelable) and `tagAdded`, `tagRemove` (cancelable) and `tagRemoved`; `itemAddedOnInit` is `tagAdded` with `initial: true` |
| Initial values | Tags present on load | ✓ (`data-tagsvalues`) | Done | From the element's value or from `tags.items` (values or objects); form reset restores them |
| Block tags | One tag per line (`setBlockTags` in the Manager) | ✓ | Done | `tags.block` |

## 4. Autocomplete (typeahead.js 0.11.1 and Bloodhound)

With #9. The options are in the `autocomplete` group: those of typeahead and, for each
dataset, those of Bloodhound. The tests are [autocomplete.test.js](../tests/unit/autocomplete.test.js)
(engine and options), [autocomplete-dom.test.js](../tests/unit/autocomplete-dom.test.js) (without
layout) and [autocomplete.spec.js](../tests/browser/autocomplete.spec.js) (Chromium, Firefox and
WebKit). The behavior is in the [interaction contract](interaction-contract.md#autocomplete-autocomplete-9).

| Original | Behavior | Manager | Status | Notes |
| --- | --- | --- | --- | --- |
| `minLength` | Minimum characters before suggestions | ✓ | Done | |
| `highlight` | Highlights the searched text in the suggestion | ✓ | Done | With text nodes, never HTML; accent-insensitive too |
| `hint` | Grayed-out completion in the field | ✓ | Done | Accepted with `Tab` or with the arrow toward the end; `autocomplete` event |
| `classNames` | Classes of the menu parts | | Done | Classes stay `super-select-*`; `classNames` adds classes, it does not replace them |
| Multiple datasets | Groups of suggestions from different sources, with `name` | | Done | `autocomplete.datasets`; each dataset is a group of the listbox |
| `source`, `async` | Synchronous or asynchronous source | ✓ | Done | `source` is a list or a `(query, sync, async)` function |
| `limit` | Maximum number of suggestions | ✓ (`Infinity` in tags) | Done | A positive integer |
| `display` / `displayKey` | Text shown and inserted | ✓ | Done | Only `display`; without it, an object gives `value`, `text` or `label`, and a `{ label, value }` shows `label` |
| `templates`: `notFound`, `pending`, `header`, `footer`, `suggestion` | Menu contents | | Done | Text, sanitized HTML or a node |
| `val`, `open`, `close`, `destroy` | Methods | | Done | `val`, `show`, `hide`, `dispose` |
| `active`, `idle`, `open`, `close`, `change`, `render`, `select`, `autocomplete`, `cursorchange`, `asyncrequest`, `asynccancel`, `asyncreceive` | Events | ✓ (`select`, like jQuery UI's `autocompleteselect`) | Done | Native `focus` and `blur`; `show`/`shown`/`hide`/`hidden`; native `change`; `rendered`; `select` (cancelable) and `selected`; `autocomplete`; `highlight`; `request`, `requestAbort`, `response` |
| Bloodhound `remote`: `url`, `wildcard`, `prepare`, `rateLimitBy`, `rateLimitWait`, `transform`, `transport` | Remote search with a wait (debounce or throttle) | ✓ (text appended to the URL, `transform`) | Done | Same engine as remote search; `delay` instead of `rateLimitWait` (default 0); without `wildcard` or `prepare` the text goes in `term` and `q` |
| Bloodhound `local`, `prefetch` (with `cache`, `ttl`, `thumbprint`) | Local data or data downloaded once and stored | | Done | localStorage read and written in a `try/catch` |
| Bloodhound `datumTokenizer`, `queryTokenizer`, `identify`, `sufficient`, `sorter` | Indexing and sorting | | Done | Tokenizers `'whitespace'`, `'nonword'`, `{ type, keys }` or functions; accent-insensitive matching too |
| "Forced selection" (`forceSelection` of `AutocompleteField`) | Text not chosen from the suggestions is cleared | ✓ | Done | On leaving the field, with `input` and `change` |

## 5. Common to all modes

| Requirement | Manager | Status |
| --- | --- | --- |
| Value always in the native element, native `input` and `change`, submit, `FormData`, reset | ✓ | Done: dropdown ([forms.spec.js](../tests/browser/forms.spec.js)), remote search ([remote.spec.js](../tests/browser/remote.spec.js)), tags ([tags.spec.js](../tests/browser/tags.spec.js)), autocomplete ([autocomplete.spec.js](../tests/browser/autocomplete.spec.js), [autocomplete-dom.test.js](../tests/unit/autocomplete-dom.test.js)) |
| Additional headers in requests (`X-Requested-With: XMLHttpRequest`) | ✓ | Done: remote search (#7), autocomplete and tag suggestions (#9) with the same engine |
| Italian and English texts included, replaceable with the `labels` option | ✓ | Done: every mode uses the `labels` ([labels.test.js](../tests/unit/labels.test.js) and the tests of each mode, in Italian) |
| Light and dark theme, Bootstrap variant, RTL | ✓ | Done: axe in both variants, light and dark, for each mode ([accessibility.spec.js](../tests/browser/accessibility.spec.js)); RTL entries compiled ([styles.test.js](../tests/unit/styles.test.js)); arrows reversed in RTL in tags and autocomplete |
| Accessibility: ARIA combobox, names, announcements, focus | ✓ | Done: combobox, names, announcements and focus tested for each mode; axe without violations |
| jQuery plugin `superSelect` in the optional adapter, registered automatically when jQuery is present, with events for jQuery listeners too; core without jQuery (final model of Tick Tock Picker's #8) | ✓ | Done (#10): every method of every mode, with return values and chaining, every event to jQuery and native handlers, cancelable events canceled from jQuery, with jQuery 4 and 3 on the three engines ([jquery.spec.js](../tests/browser/jquery.spec.js)); mappings in the [migration guide](migration.md) |

With M2 each mode has its own interface: the common rows are tested on all four.

## Intentional differences

Besides the notes in the tables:

- No dependency on jQuery, Bootstrap JS or Popper 1; native events. The jQuery plugin
  `superSelect` exists only when the optional adapter is loaded (`./jquery` or the
  `*.jquery.*` bundle). Compared to the original jQuery plugins (#10):
  - methods that read a value return the value of the first element, like jQuery's
    `.val()` (the originals return that of the last one); `input` returns the DOM element;
  - options passed to an already active element are not applied: there is `update`;
  - `dispose` does not remove the page's handlers, just as it does not remove native listeners;
  - the payload is on the event and also the second argument of jQuery handlers, `(event, payload)`;
  - a `select.super-select` handler receives only the library event, not the native
    `select` event of text selection.
- A single component with several modes, chosen by the element and the options
  (`remote`, `tags`, `autocomplete`), instead of four plugins.
- Own namespaces for classes, custom properties, attributes and events (`super-select`).
- Positioning uses Popper 2, like Tick Tock Picker; `container` (and select2's
  `dropdownParent`) become a single option.
- Icons are theme SVGs, not icon fonts.
- Dropdown (#2), compared to bootstrap-select:
  - focus stays on the button (ARIA combobox with `aria-activedescendant`) instead of
    moving to the menu;
  - with the menu closed, the arrows open it without moving the active option;
  - the menu is in the top layer (Popover API) with Popper's `fixed` strategy, instead
    of the `container`, to escape modals and tables;
  - the `show`/`hide` events carry `reason` besides `relatedTarget`;
  - a choice fires `input` besides `change`;
  - the `<select>` classes that give the look of a native field (`form-control`,
    `custom-select`…) are not passed to the container.
- Live search (#3), compared to bootstrap-select:
  - accent-insensitive by default (`liveSearchNormalize: true`);
  - with `startsWith` each keyword counts on its own;
  - the number of results is announced to screen readers;
  - in the virtual list the groups do not have `role="group"`, but the label and indented
    options.
- Theme (#6), compared to bootstrap-select with Bootstrap 4:
  - the button looks like `.form-control`, not `btn-light`;
  - the active option is `#0069d9` instead of `#007bff`, for AA contrast;
  - with `size: false` the menu stays inside the window and scrolls;
  - dividers are not announced and the name of options with HTML is the visible text.
- Forms and lifecycle (#5), compared to bootstrap-select:
  - `val(value)` fires native `input` and `change`;
  - there are `update()`, `enable()` and `disable()`;
  - the open menu closes if the field is removed from the page or disabled.
- Remote search (#7), compared to select2:
  - requests with `fetch` and `AbortController` instead of `$.ajax`; closing the menu
    aborts the pending request;
  - without `processResults` a response that is already a list is also accepted;
  - bootstrap-select names where the concept is the same: `title` (placeholder),
    `maxOptions` (`maximumSelectionLength`), `container` (`dropdownParent`), `width`;
  - at the `maxOptions` limit the results stay visible with the limit message,
    instead of only the `maximumSelected` message;
  - `escapeMarkup` does not exist: text always as text, HTML always sanitized, including
    that of templates;
  - events follow the Bootstrap model (`select`/`selected` instead of
    `selecting`/`select`) and there are request events, which select2 does not have;
  - "Select all" and the native `mobile` menu do not apply to remote search;
  - chips for the choices of the multiple select come with the tags mode (#8): until then the
    button shows the text of the choices, like the multiple dropdown.
- Tags (#8), compared to bootstrap-tagsinput:
  - the arrows move focus to the tag buttons, where `Backspace` and `Delete` remove them,
    instead of moving the text field between the tags; new tags go at the end (or where
    `insertTag` says);
  - `Backspace` removes the last tag only when the text field is empty;
  - the tag buttons have a name ("Remove …") and are not in the tab
    sequence; additions, removals, duplicates and the limit are announced;
  - pasted text with separators (line breaks included) becomes several tags;
  - `removeAll()` emits the events for each tag;
  - on a `<select multiple>` the unchosen options stay available and are not all
    chosen on creation.
- Autocomplete (#9), compared to typeahead.js and Bloodhound:
  - a single option group (`autocomplete`) with the datasets, which include the Bloodhound
    options: no `Bloodhound` object to create;
  - case-insensitive and accent-insensitive matching; tokenizers have a default (whitespace);
  - `Enter` with the menu open does not submit the form even without an active suggestion;
  - the choice and the accepted hint fire native `input` and `change`;
  - `classNames` adds classes; the component's classes stay `super-select-*`;
  - `remote` without `wildcard` or `prepare` sends the text as `term` and `q`;
  - the menu does not open without content, and `prefetch` data arriving while the field is in use
    updates the suggestions.
- Multiple dropdown (#4), compared to bootstrap-select:
  - "Select all" and `selectAll()` respect `maxOptions` and the group limits;
  - `Ctrl`+`A` chooses or removes all visible options;
  - the button name includes the number of choices and reaching the limit is announced;
  - the default text of the close button is "Done"/"Fatto" (in the original "Close").
