# Interaction contract

This document describes keyboard, mouse, ARIA, opening and positioning of the dropdown
(#2), live search and long lists (#3), and the multiple dropdown (#4), as verified by the
tests. Identity, configuration and events are in the
[component contract](component-contract.md); classes and tokens in the
[theme contract](style-contract.md). Value from script, field state and resources are in the
[lifecycle contract](lifecycle-contract.md).

## Structure

A `<select>` in `dropdown` mode is moved into a new `div.super-select` container that takes
its place. The container holds, in order:

1. the original `<select>`, hidden and out of the tab order, which remains the source of
   the value;
2. the button (`button.super-select-toggle`);
3. the menu (`div.super-select-menu`), with the optional header and the listbox.

The classes of the `<select>` move to the container, for grid and spacing layouts, except
those that give the look of a native field: `form-control`, `form-select`,
`custom-select`, their sizes, `selectpicker`, `is-invalid`, `is-valid`. Sizes and
validation states will be read by #5 and #6.

On the `<select>`, while the instance is active:

- `class="super-select-native"`;
- `tabindex="-1"`;
- `aria-hidden="true"`.

Focus that reaches the `<select>`, for example by clicking its `<label>`, moves to the
button. `dispose()` puts the `<select>` back where it was, with its original attributes, and
removes the container, the menu (also from an external `container`), the listeners and the
Popper instance.

## ARIA

It follows the [combobox "select-only"](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/) pattern:
focus always stays on the button, and the active option is indicated by `aria-activedescendant`.

| Element | Role and attributes |
| --- | --- |
| Button | `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` (the listbox), `aria-activedescendant` (when the menu is open) |
| Button name | `aria-labelledby` with the `<label>` elements of the `<select>` (labels without an `id` get one, removed by `dispose`), otherwise the `aria-labelledby` or `aria-label` of the `<select>`; `aria-describedby` is copied |
| Listbox | `role="listbox"`, same name as the button, `aria-multiselectable="true"` on multiple selects |
| Option | `role="option"`, `aria-selected`, `aria-disabled` on disabled ones; for options with HTML (`data-super-select-content`) the name is the option text (`aria-label`), never the HTML |
| Group | `role="group"` with `aria-labelledby` pointing to the label, `aria-disabled` if the `optgroup` is disabled |
| Separator | Graphical only (`aria-hidden="true"`): a listbox contains options and groups, not separators |
| Header | Close button named by `labels.close` |

## Mouse

- Clicking the button opens and closes the menu.
- Clicking an option chooses it; on the single dropdown it closes the menu and moves focus
  back to the button.
- Clicking a disabled option, a group label or a separator does nothing and leaves the
  menu open.
- The option under the pointer becomes the active one, except disabled ones.
- Clicking outside the field and the menu closes it (`reason: 'outside'`), with the
  document listeners shared by all instances (#1).
- Only one menu is open at a time: opening another closes the previous one (`reason: 'other'`).

If an external button opens the menu from a `click` handler, it must stop the click's
propagation: otherwise the document listener treats it as an outside click and closes it again.

## Keyboard

Keys on the button with the menu closed:

| Key | Effect |
| --- | --- |
| `↓`, `↑`, `Enter`, `Space` | Opens the menu; the active option is the chosen one, or the first enabled one |
| `Home`, `End` | Opens the menu on the first or last enabled option |
| Letters and digits | Open the menu and go to the option that starts with them |

Keys with the menu open:

| Key | Effect |
| --- | --- |
| `↓`, `↑` | Next or previous enabled option; from the last one it wraps to the first and vice versa, as in bootstrap-select |
| `Home`, `End` | First or last enabled option |
| `PageDown`, `PageUp` | Ten enabled options forward or back, stopping at the ends |
| `Enter`, `Space` | Chooses the active option; the single dropdown closes, the multiple one stays open |
| `Alt`+`↑` | Chooses the active option and closes; on the multiple dropdown it adds it, without removing it if already chosen |
| `Esc` | Closes without choosing and moves focus back to the button. The event does not propagate: a modal dialog around the field stays open |
| `Tab` | Closes without choosing and lets focus move on; with `selectOnTab` it first chooses the active option |
| Letters and digits | Type-ahead search (see below) |

Type-ahead search works like this:

- the characters typed within 800 ms form the search text, compared with the start of the
  text of the enabled options, ignoring case and accents;
- the same letter repeated moves to the next match, wrapping back to the first;
- `Space` counts as a character while a search is in progress.

Disabled options are always skipped. The active option has the `super-select-active`
class; the listbox scrolls to show it, without scrolling the page.

Difference from bootstrap-select: with the menu closed, the arrows open the menu without
moving the active option, as in the ARIA pattern; bootstrap-select opens and already moves
to the next option.

## Live search (`liveSearch`)

- **Field.** At the top of the menu, below the optional header, there is an
  `input type="search"` with the placeholder from `liveSearchPlaceholder`. It is an
  editable combobox: `role="combobox"`, `aria-autocomplete="list"`, `aria-controls`
  pointing to the listbox, `aria-expanded`, name from `labels.search`.
- **Focus.** On opening, focus goes into the field and stays there:
  - `aria-activedescendant` moves from the button to the field;
  - clicks on options do not move it;
  - on closing it returns to the button.
- **What is searched**, as in bootstrap-select 1.13 (verified against its source):
  - the option text, or the HTML of `data-super-select-content` without tags;
  - the subtext;
  - the words of `data-super-select-tokens`.

  The group label is not searched. Disabled options remain among the results.
- **Matching:**
  - case-insensitive and, with `liveSearchNormalize` (on by default, unlike the
    original), accent-insensitive;
  - `liveSearchStyle: 'contains'` (default) searches anywhere, `'startsWith'` at the
    start of the text, the subtext or a keyword;
  - empty text, or whitespace only, shows everything.
- **Results:**
  - groups with at least one result remain, with their label, and so do separators
    between the remaining items, never two in a row nor at the start or end;
  - the first enabled result becomes the active option, as in the original, so `Enter`
    chooses it;
  - with no results, `noneResultsText` appears: `{0}` or `{query}` become the search
    text in quotes, always inserted as text.
- **Announcement.** A polite `role="status"` region (`aria-live="polite"`) announces "N
  results" or the no-results message 500 ms after the last keystroke, not on every
  keystroke. On closing, the announcement text is cleared.
- **On closing** the search is cleared, and on reopening the menu shows all options
  again.

Keys in the search field:

| Key | Effect |
| --- | --- |
| Characters, `Home`, `End`, left and right arrows | Type and move the caret in the field |
| `↓`, `↑`, `PageDown`, `PageUp` | Move the active option among the results, as in the menu |
| `Enter` | Chooses the active option without submitting the form; the single dropdown closes |
| `Alt`+`↑` | Chooses and closes |
| `Esc` | Closes and moves focus back to the button |
| `Tab` | Closes (with `selectOnTab` it first chooses) and moves focus back to the button, from which `Tab` continues to the next field |

With the menu closed, a letter on the button opens the menu and starts the search with
that letter.

## Long lists (`virtualScroll`)

With at least `virtualScroll` options (default 600, as in the original), or with
`virtualScroll: true`, the listbox renders only the rows in view plus ten above and below.
The others are replaced by two `aria-hidden` spacers.

- **Heights.** Options, group labels and separators have uniform heights, measured on the
  first opening.
- **ARIA.** Options have `aria-setsize` (the visible options) and `aria-posinset`. Groups
  become labels followed by their indented options, without `role="group"`.
- **Keyboard and scrolling.** Keyboard, `aria-activedescendant` and scrolling bring any
  option into view, including the last one. If scrolling moves the active option outside
  the rendered rows, `aria-activedescendant` is removed and comes back when the row
  reappears: it never points to an element that does not exist.
- **When it is not used.** With `virtualScroll: false` rendering is the normal one.
- **Performance**, verified with 5,000 options: opening and filtering stay under 100 ms
  on Chromium (250 ms on Firefox and WebKit, thresholds set for CI).

## Multiple dropdown

- **Choices.** Click, `Enter` and `Space` add or remove the active option and the menu
  stays open. With `maxOptions: 1` the new choice replaces the previous one and the menu
  closes, as in the original. The check mark is always visible on chosen options. The form
  submits multiple values with the same `name`.
- **Button name.** It is the label followed by the count (`labels.countSelected`, for
  example "Services 2 items selected"), from a hidden element read by
  `aria-labelledby`. The option count excludes hidden options and, with `hideDisabled`,
  disabled ones.
- **Button text** (`selectedTextFormat`):
  - `values`: the texts separated by `multipleSeparator`, at most 50;
  - `static`: the placeholder (`title` or `noneSelectedText`);
  - `count`: the count when there are at least two choices;
  - `count > N`: the count when there are more than N choices.

  With no choices the placeholder appears, with the `super-select-placeholder` class.
- **Limits.** `maxOptions` applies to the whole `<select>`, `data-super-select-max-options`
  to an `optgroup`.
  - Once the limit is reached, the option is not chosen: the `maxOptionsText` message
    appears for 1.5 seconds at the bottom of the menu and is announced by the `aria-live`
    region. Then `maxReached` or `maxReachedGrp` fires, without change events.
  - A group with limit 1 behaves like a single choice within the group: the new option
    replaces the previous one, even when the total limit is reached, because the total
    does not change.
- **Actions.** With `actionsBox`, "Select all" and "Deselect all" act:
  - on the visible options, that is on the results if a search is active, and enabled ones;
  - with a single `change`.

  After the click, focus stays in the search field or on the button. Unlike the original,
  "Select all" respects `maxOptions` and the group limits: it chooses options in order
  while there is room, then emits `maxReached`/`maxReachedGrp` once.
- **`Ctrl`+`A`** (`Cmd`+`A` on Mac), as in the listbox pattern, chooses all visible options
  or, if they are all chosen already, removes them. In the search field it applies only
  when the field is empty: otherwise it selects the text.
- **Closing.** With `doneButton`, a button at the bottom of the menu closes it
  (`reason: 'done'`).

## Remote search (`remote`, #7)

Remote search has the dropdown interface, with the search field always present, and asks
the server for options while typing, as in select2 4.0.13. The options are in the
[component contract](component-contract.md#html-attributes-and-configuration).

- **Requests.**
  - On opening, a request starts immediately with the field text (empty, or the letter
    typed on the closed button), as in select2.
  - Typed text waits for `delay` (`debounce`, or `throttle` with `rateLimitBy`).
  - A new search immediately aborts the request in progress (`AbortController`): only the
    last response arrives. Closing the menu and `dispose()` also abort the request.
  - Below `minimumInputLength` or above `maximumInputLength` no request starts.
- **Menu states**, in the message below the options (`data-super-select-state`), from the
  `labels`:
  - `searching` while the request is in progress, with the previous results still visible;
  - `noneResults` (with the search text) or `noResults` (without text) if the response is
    empty;
  - `errorLoading` for network errors, HTTP errors, invalid JSON or unknown format;
  - `inputTooShort`/`inputTooLong` with the number of missing or extra characters;
  - `loadingMore` while the next page is loading.
- **Accessibility.** The field is an editable combobox with `aria-autocomplete="list"` and
  `aria-activedescendant`; field and listbox have `aria-busy="true"` during the request.
  The `role="status"` region announces the number of results and the error, length and
  no-results states, 500 ms after the last keystroke.
- **Results.**
  - They are select2's `{ id, text }` objects, with `disabled`, `html`, `title` and
    `children` (a group with a label); additional fields stay in the object.
  - A result without `id` is shown but cannot be chosen.
  - The HTML of `html` and the HTML returned by `templateResult` go through the
    sanitizer; text is always inserted as text.
  - The first chosen option becomes active, otherwise the first result, as select2's
    `highlightFirstItem`.
  - The menu is as wide as the field and long results wrap; with `dropdownAutoWidth` it
    follows the width of the results.
  - On closing, the results are cleared; reopening requests again (with `cache` the
    response comes from memory).
- **Pagination.** If the response has `pagination.more`, when scrolling gets within 50px
  of the end of the results, or the results do not fill the menu, the request for the next
  page (`page` + 1, `_type: 'query:append'`) starts without waiting; the new results are
  appended at the bottom and the scroll position stays where it was.
- **Choice.** The chosen result becomes an `<option>` of the `<select>`, with its object
  (read by `data()`), then `input`, `change`, `changed` and `selected` fire. Options chosen
  earlier stay in the `<select>`, not chosen, as in select2.
  - The single dropdown closes after the choice; the multiple one too, as in select2,
    unless `closeOnSelect: false` or a click with `Ctrl` (`Cmd`).
  - In the multiple dropdown, an already chosen result is removed with a click
    (`unselect`, `unselected`), and `maxOptions` limits the choices with the message and
    event of the multiple dropdown. The results stay visible even at the limit, because the
    menu is the only way to remove a choice until the chips of #8 exist; select2 instead
    shows only the message.
  - "Select all", `Ctrl`+`A`, `selectAll()` and the native `mobile` menu do not apply to
    remote search: the results are not options of the `<select>`.
- **Initial values.** The `<option selected>` already present and the `data` items with
  `selected`; the button shows them without requests.

## Tags (`tags`, #8)

A text `<input>` or a `<select multiple>` with the `tags` option becomes a list of tags, as
in bootstrap-tagsinput 0.7.1, with select2's user-created values.

- **Structure.** The native element stays in the container, hidden and out of the tab
  order, and always holds the value. The visible field has:
  - a list (`<ul>`) with the tags, named by the field label plus `labels.tagList`;
  - for each tag the text (always as text), the title from `itemTitle`, the classes from
    `tagClass` and a "Remove …" button (`labels.removeTag`);
  - a text field, with the label's name, the element's `placeholder` (or `title`) and the
    validity message in `aria-describedby`.

  A click on the empty space of the field, or on the label, moves focus into the text
  field.
- **Value.** On an `<input>`, the tag values joined by `delimiter`; on a
  `<select multiple>`, the chosen options, created if missing. Each change fires `input`,
  `change` and `changed`, only once even when several tags are added together.
- **Initial values.** From `tags.items`, or from the `<input>` value (split with
  `delimiter` or `delimiterRegex`) or from the chosen options, without duplicates and up to
  `maxTags`. For each one, `tagAdded` fires with `initial: true`.
- **Input.**
  - The keys of `confirmKeys` and `tokenSeparators` confirm the text, without being typed
    into the field; Enter does not submit the form. With an empty field they do nothing,
    unless `cancelConfirmKeysOnEmpty`.
  - With `maxChars` the text becomes a tag when it reaches that length.
  - With `addOnBlur` the text becomes a tag when the field loses focus.
  - Pasted text with separators (`tokenSeparators`, `delimiter`, the confirm keys that type
    a character, line breaks) becomes several tags; `tokenizer` splits the text in a custom
    way.
  - `createTag` builds the item from the text, or rejects it with `null`; `insertTag`
    decides where the new item goes. With objects (`itemValue`), free text becomes a tag
    only with `createTag`.
- **Checks.** Empty text (or whitespace only) does not become a tag; `trimValue` trims
  whitespace on both sides. A tag already present is not added (unless
  `allowDuplicates`): the existing tag is highlighted for one second (without motion with
  `prefers-reduced-motion`), or `onTagExists` is called. Beyond `maxTags` nothing is added,
  the container has `super-select-tags-max` and `maxReached` fires. Additions, removals,
  duplicates and the limit are announced by the `role="status"` region.

Keys:

| Where | Key | Effect |
| --- | --- | --- |
| Empty text field | `Backspace` | Removes the last tag |
| Empty text field | `←` (`→` in RTL) | Moves focus to the button of the last tag |
| Tag button | `←`, `→` | Previous or next tag; after the last one it returns to the text field |
| Tag button | `Backspace`, `Delete` | Removes the tag and moves focus to the previous or next one |
| Tag button | `Enter`, `Space`, click | Removes the tag and returns to the text field; the click does not take focus away from the field, so the typed text stays |
| Tag button | `Esc`, `Home`, a character | Returns to the text field |

Tag buttons are not in the tab sequence: they are reached with the arrows, and `Tab` moves
from the text field to the next field.

- **Events.** `tagAdd` and `tagRemove` are cancelable; after the change `tagAdded` and
  `tagRemoved` fire, with `item` and `reason`. `removeAll()` emits them for each tag.
- **Forms.** `FormData` and submission use the native element; form reset restores the
  tags from creation; with `required` and no tags, submission is blocked and the text field
  receives focus and shows the error; `disabled` disables the field and the buttons.

## Autocomplete (`autocomplete`, #9)

A text `<input>` with the `autocomplete` option suggests values while typing, as
typeahead.js 0.11.1 with Bloodhound. Tags with `autocomplete` use the same suggestions.

- **Structure.** The field remains the application's own, visible, with its classes and
  its value: a container wraps it (block-level if the field is) with the hint behind it and
  the suggestion menu, in the top layer like the dropdown. The field becomes an editable
  combobox: `role="combobox"`, `aria-autocomplete` (`both` with the hint, otherwise
  `list`), `aria-expanded`, `aria-controls` pointing to the listbox,
  `aria-activedescendant`, and `autocomplete="off"`. `dispose()` restores the field's
  attributes and classes.
- **Suggestions.**
  - From `minLength` characters, each dataset provides its suggestions: synchronous ones
    immediately, then asynchronous ones (remote, or from a source with `async`) below them,
    up to `limit`. A response to an old search is ignored.
  - Bloodhound searches the local data (`local`, `prefetch`) for words that start with each
    search word, ignoring case and accents; below `sufficient` results it asks the server,
    without duplicates (`identify`).
  - Each dataset is a listbox group with the `super-select-dataset-<name>` class, the
    header (which gives it its name) and the footer; without suggestions it shows
    `pending` while waiting, then `notFound`. The menu opens only when there is content and
    only with focus in the field.
  - A `{ label, value }` item shows `label` and writes `value`.
  - With `highlight` the search words are in `<strong class="super-select-highlight">`,
    built with text nodes.
  - The `role="status"` region announces the number of suggestions, "Searching…" or
    "No results found" 500 ms after the last keystroke.
- **Choice.** A click or `Enter` on an active suggestion chooses it: `select`
  (cancelable), the text in the field with `input` and `change`, then `selected`; in tags
  the suggestion becomes a tag and the text field is cleared. With `forceSelection`, text
  that does not come from a suggestion is cleared on leaving the field.
- **Hint.** With the caret at the end and the menu open, the field shows in gray the rest
  of the first suggestion when it starts with the typed text (a copy of the field, behind
  it, with the same font and the same box).

Keys in the field:

| Key | Effect |
| --- | --- |
| `↓`, `↑` | Open the menu; with the menu open they move among the suggestions of all datasets (`highlight`), and the field shows the text of the active suggestion; beyond the ends the typed text returns |
| `Enter` | Chooses the active suggestion; with the menu open it never submits the form (in tags, with no active suggestion, the text becomes a tag) |
| `Esc` | Closes the menu and restores the typed text |
| `Tab` | Chooses the active suggestion or accepts the hint (`autocomplete`); otherwise leaves the field |
| `→` (`←` in RTL) with the caret at the end | Accepts the hint |

- **Menu.** Like the dropdown, it closes if the field leaves the page; a `hide` canceled
  during a choice prevents it. A menu left without content while remote suggestions are
  arriving closes, but the request continues and the response reopens it; as in
  typeahead, the request is aborted only by a new search, by the field going below
  `minLength`, or by closing through `Esc`, leaving the field, a choice, a reset or
  `hide()`.
- **Methods and events.** `val(text)` writes the text without opening the suggestions,
  `show()` and `hide()` open and close the menu (`show`, `shown`, `hide`, `hidden`),
  `rendered` fires after each render with `query` and `suggestions`. Requests emit the
  events of the #7 engine with the dataset name. Form reset closes the menu.

## select2 options for choosing (`allowClear`, `closeOnSelect`, `selectOnClose`)

They apply to the dropdown and to remote search.

- **`allowClear`.** A button with a cross, inside the field before the arrow, clears the
  field when it has a value: the single dropdown returns to the placeholder (or to no
  option without `title`), the multiple one to no choice. First `clear` (cancelable) fires,
  then `input`, `change`, `changed` and `cleared`. The button is not in the tab sequence
  (`Delete` and `Backspace` on the closed button do the same, as in select2), is named by
  `labels.clear`, does not move focus away from the button and disappears if the field is
  disabled.
- **`closeOnSelect`.** `true` closes after each choice, `false` leaves the menu open; the
  default follows the original of the mode.
- **`selectOnClose`.** On closing, except when it is closed by a choice, a reset, disabling
  or removal of the field, the active option not yet chosen is chosen
  (`reason: 'close'`).
- **`scrollAfterSelect`.** After a choice with the menu open, the first chosen option
  becomes active again, as in select2.
- **Choice events.** In every mode, choosing from the menu emits `select` (cancelable,
  before the change) and `selected` (after `changed`); in the multiple dropdown removal
  emits `unselect` and `unselected`. A reached limit does not emit `select`.

## Choice and native events

Choosing with mouse or keyboard updates `option.selected` of the `<select>`, then fires
native `input` and `change`, which bubble up the DOM. The component's `change` listener
updates the button and the options and emits `changed.super-select`. Choosing the
already chosen option of a single dropdown again does not fire change events.

A click on an option that a script removed from the `<select>` while the menu is open
chooses nothing and fires no events, until `refresh()` is called.

A script that changes the value and fires `change` gets the same update, with
`clickedIndex`, `isSelected` and `previousValue` set to `null`. Without `change` the
button stays as it was until `render()` is called, as in the original.

## Forms

- The `<label for>` of the `<select>` names the button, and clicking the label focuses
  it; `tabindex` and `autofocus` move to the button.
- Value, submission, `FormData`, reset and `disabled` (also from a `<fieldset>`) are those
  of the `<select>`.
- With `required`, submitting without a value is blocked by the browser: the button
  receives focus and shows the error, with the message linked by `aria-describedby`.

Details are in the [lifecycle contract](lifecycle-contract.md#forms).

## Opening, positioning and clipping

- **Event order.** `show()`, `hide()` and `toggle()` return `true` if they acted. `show`
  and `hide` are cancelable; afterwards `shown` and `hidden` fire. A disabled `<select>`
  does not open.
- **Top layer.** The menu is positioned by Popper with the `fixed` strategy. Where the
  browser supports the Popover API it becomes a `manual` popover and sits in the top
  layer: it is not clipped by containers with `overflow`, tables, transforms or modal
  `<dialog>` windows, and stays above them. Without the Popover API, the `fixed` strategy
  still avoids clipping by ancestors with `overflow`, but not by ancestors with
  `transform`.
- **Popper.** The menu is at least as wide as the button, 2px away from it.
  - With `dropupAuto` it opens upward when there is no room below.
  - With `dropdownAlignRight: true` it aligns to the end of the field; with `'auto'` it
    chooses the side with room.
  - In RTL the alignment is reversed.
  - `windowPadding` (a number or `[top, right, bottom, left]`) sets the window margins not
    to cover, for example a fixed bar.
- **Menu height (`size`).** With `'auto'` the menu takes at most the space left in the
  window, with at least three rows, and the listbox scrolls. With a number it shows that
  many rows. With `false` it has no row limit, but still stays within the window space
  and scrolls. In any case the menu does not exceed the window height.
- **`display: 'static'`.** No Popper and no top layer: the menu sits below the field,
  absolutely positioned inside the container.
- **`container`.** Moves the menu into the given element (`true` = `<body>`). The theme
  tokens and the field's direction are applied to it; `dispose()` removes it.
- **`mobile`.** On touch devices (`pointer: coarse`) the `<select>` covers the button and
  opens the native menu; the button leaves the tab order and `show()` returns `false`.

## Verification

| Area | Regressions | Limit |
| --- | --- | --- |
| Structure, ARIA, button text, placeholder, mouse, keyboard, events, options, clipping and modals, basic multiple, `dispose` | [dropdown.spec.js](../tests/browser/dropdown.spec.js) | Does not replace testing with assistive technologies |
| WCAG 2.2 AA with axe, light and dark, in both variants | [accessibility.spec.js](../tests/browser/accessibility.spec.js) | |
| Navigation and type-ahead search as pure functions | [dropdown-keyboard.test.js](../tests/unit/dropdown-keyboard.test.js) | |
| Popper options (fallback placements, margins, sizes) | [dropdown-position.test.js](../tests/unit/dropdown-position.test.js) | The on-screen result is verified in dropdown.spec.js |
| Reading the `<select>`, nodes, option validation, choice and `dispose` in jsdom | [dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js) | No layout |
| Search: filter, searched fields, accents, `startsWith`, tokens, no results, keyboard in the field, announcement, multiple | [search.spec.js](../tests/browser/search.spec.js) | |
| Multiple: choices with the menu open, `FormData`, text formats, name with the count, limits with messages and events, actions with and without search, a single `change`, `Ctrl`+`A` | [multiple.spec.js](../tests/browser/multiple.spec.js), [dropdown-multiple-dom.test.js](../tests/unit/dropdown-multiple-dom.test.js) | |
| Text matching, searched fields, filtering of groups and separators | [dropdown-keyboard.test.js](../tests/unit/dropdown-keyboard.test.js) | Pure logic |
| Long lists: rendered rows, `aria-setsize`/`aria-posinset`, last option by keyboard and by scrolling, performance with 5,000 options | [search.spec.js](../tests/browser/search.spec.js), [dropdown-list-dom.test.js](../tests/unit/dropdown-list-dom.test.js) | Time thresholds are loose for CI stability |
| Tags: options, splitting of value and text, separators, object accessors, duplicates | [tags.test.js](../tests/unit/tags.test.js) | Pure logic |
| Tags without layout: structure and names, confirm keys, limits, duplicates, `maxChars`, canceled events, `Backspace` and arrows (also RTL), paste and separators, `addOnBlur`, `createTag`/`insertTag`, objects, initial events, `val`/`change`/`refresh`/reset, `disabled`, `required`, `<select multiple>` | [tags-dom.test.js](../tests/unit/tags-dom.test.js) | |
| Tags on the three engines: real keys and forms, removal and arrows, paste, limits, objects and `<select multiple>` with methods and events, reset and `required`, field height, block-level tags, jQuery plugin, axe | [tags.spec.js](../tests/browser/tags.spec.js), [jquery.spec.js](../tests/browser/jquery.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js) | Paste uses a synthetic event: the system clipboard is not accessible on all engines |
| Autocomplete without layout: structure and attributes, `minLength`, highlighting, arrows and `Esc`, choice and events, hint, sanitized datasets and templates, stale responses, request surviving the emptied menu, `display` and `{ label, value }`, announcements, `forceSelection`, menu and events, requests and `prefetch`, tag suggestions | [autocomplete-dom.test.js](../tests/unit/autocomplete-dom.test.js), [autocomplete.test.js](../tests/unit/autocomplete.test.js) | |
| Autocomplete on the three engines: typing, arrows, `Enter` without form submission, `Esc`, click, hint and its box, multiple datasets, aborted requests, response reopening the emptied menu, `forceSelection`, the response formats of typeahead.js, jQuery UI autocomplete and the tag suggestions, axe | [autocomplete.spec.js](../tests/browser/autocomplete.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js) | |
| Request engine: options, parameters, URL, `wildcard`, headers, debounce and throttle, abort, cache, adapters, transport, errors | [remote.test.js](../tests/unit/remote.test.js) | Mocked `fetch` |
| Remote search: requests, states and messages, lengths, choice and `data()`, events, pagination, groups and templates, initial values and reset, multiple with limit, `allowClear`, `closeOnSelect`/`selectOnClose`/`scrollAfterSelect`, `refresh`/`update`/`dispose` with a request in progress; `matcher`, `sorter`, `minimumResultsForSearch`, `data` and templates in the dropdown | [remote-dom.test.js](../tests/unit/remote-dom.test.js) | No layout: pagination always follows |
| Remote search on the three engines: typing and keyboard, `FormData`, lengths and states, aborted request, headers and parameters, errors, pagination by scrolling, sanitized HTML, menu width, initial values, `allowClear`, multiple with limit, `dispose`, `?term=` routes with `[{id, text, html}]` responses | [remote.spec.js](../tests/browser/remote.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js) | Server mocked with `page.route` and with `examples/mock-api.mjs` |
