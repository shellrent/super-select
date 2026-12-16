# Lifecycle contract

This document describes value from script, updates, field state and resources of the
dropdown (#5), as verified by the tests. Identity, configuration and events are in the
[component contract](component-contract.md); keyboard, ARIA and forms in the
[interaction contract](interaction-contract.md). The `remote`, `tags` and
`autocomplete` modes will extend this contract with their tasks.

## Principle

The original `<select>` is the source of the value. The component does not keep a copy of the value:
it reads `option.selected` when it renders the button and the options, and writes only
`option.selected` when the user or a script makes a selection. Submission, `FormData`, reset,
`disabled` and `required` therefore work as for the native `<select>`.

## Methods

| Method | Behavior |
| --- | --- |
| `val()` | The value: a string, or the list of values of a multiple select; `undefined` after `dispose()` |
| `val(value)` | Selects the value (a list for the multiple, where values that do not exist are ignored; on the single select a value that does not exist leaves the `<select>` without a selection, like `select.value`), updates the button and options, dispatches `input`, `change` and `changed` with `previousValue`; returns the new value |
| `render()` | Rewrites the button, the option state and the field state from the `<select>`; emits `rendered` |
| `refresh()` | Rebuilds the button and the menu, reading options, groups, dividers and state again; an open menu stays open, with the selected option active; emits `refreshed` |
| `update(options)` | Merges the options with the current ones and rebuilds the view. An invalid configuration throws `TypeError` or `RangeError` and leaves the instance as it was; a mode change is rejected (`TypeError`) |
| `setStyle(classes, 'add' \| 'remove')` | Adds or removes button classes; without a second argument it replaces those of `style`. The change enters the configuration and persists after `refresh()` and `update()` |
| `mobile()` | Like `update({ mobile: true })`: the device's native menu on touch screens, like the bootstrap-select method |
| `enable()`, `disable()` | Change `disabled` of the `<select>` and update the button; `disable()` closes the open menu |
| `data()` | The objects of the selected options, with the additional fields of the remote results and of `data`; `undefined` after `dispose()` |
| `dispose()` | Closes, aborts the remote request in progress (without `requestAbort`), removes the container, button, menu (also from an external `container`), `aria-live` regions, messages, listeners, timers, observer and Popper instance; puts the `<select>` back where it was with its original attributes and classes. It is repeatable; afterwards, `getOrCreateInstance` creates a new instance |

With the menu open, `refresh()` and `update()` leave it open, reattach Popper to the
scrolling ancestors and close it if the `<select>` has been disabled in the meantime. A
listener of `input`, `change` or `changed` can call `dispose()`: the component stops
without errors. `refresh()` does not reread the `data-super-select-*` attributes: to change the configuration
use `update()`. The `title` placeholder (the empty option added at creation) stays
the one created at the start.

With tags (#8) `val(value)` also accepts a list, joined by the delimiter on an
`<input>`; a `change` dispatched by a script, `val()` and `refresh()` reread the tags from
the element value, keeping the objects of the values already present, and write back
to the element the kept values (without duplicates, within `maxTags`). `update({ tags })` applies
the new delimiter, limits and accessors to the existing tags. `render()` redraws the
tags. Form reset restores the tags present at creation. `dispose()` leaves the value
in the element; the options created for the tags of a `<select multiple>` stay as long as they are
selected.

`update({ data })` adds the new items of `data` as options, as at creation.

With autocomplete (#9) the value is the field text: `val(text)` writes it without
opening the suggestions and considers it selected for `forceSelection` (after `val()` and after
reset `data()` is empty); `render()` reapplies the field attributes; `refresh()`, `update()` and
disabling close the menu; `dispose()` restores the field's attributes and classes and
stops the requests and the `prefetch` in progress.

In remote search a new rendering with the menu open (`refresh()`, `update()`)
aborts the request of the previous view and makes a new one with an empty search
field; `update()` also clears the response `cache`. The options created from the selected
results and from `data` stay in the `<select>` even after `dispose()`: they hold the value.

## Changes made by script

The component does not observe the `<select>` for the value. A script that changes `select.value`
or the options must do one of these things:

- dispatch `change` on the `<select>`: the button updates and `changed` is emitted with the
  payload set to `null`;
- call `render()` (only the button and the state) or `refresh()` (the options too);
- use `val(value)`.

Otherwise the button shows the previous value, as in the original. The same applies to
the `is-invalid`/`is-valid` classes and to `disabled` changed by script while the menu is closed.

The only DOM observation is active **only while the menu is open**: if the field leaves the page,
for example because a part of the page is reloaded, or is disabled
(also by a `<fieldset>`), the menu closes (`reason: 'removed'` or `'disabled'`).
Without this check Popper would lose its reference and the menu would remain at the top
left above the page.

## Field state

- **Disabled.** Determined by `disabled` of the `<select>` or of a `<fieldset>` that contains it
  (`:disabled`). The button is `disabled`, the container has `super-select-disabled`, the menu
  does not open and the value is not submitted.
- **Native validation.** With `required` and no value, submission is blocked by the browser,
  which flags the `<select>`: its native `invalid` event puts the field in an error state.
  - The container gets `super-select-is-invalid` and the button `aria-invalid="true"`.
  - The browser message (`validationMessage`) appears in
    `.super-select-feedback`, linked to the button with `aria-describedby`.
  - Focus moves to the button.
  - A valid selection removes the error.
- **Application classes.** `is-invalid` and `is-valid` on the `<select>` become
  `super-select-is-invalid` and `super-select-is-valid` on the container, at creation and on
  every `render()`, `refresh()` and `change`.
- **Tab order.** `tabindex` and `autofocus` of the `<select>` move to the button;
  the `<select>` has `tabindex="-1"` while the instance is active.

## Forms

- **Submission.** `FormData` and the submission contain the value of the `<select>`, one for the single select
  and one for each selection of the multiple (`name[]`).
- **Reset.** Form reset (button or `form.reset()`) returns the `<select>` to its initial
  selections. The component updates the button and options right after the browser reset and
  closes the menu. A reset canceled with `preventDefault()` changes nothing.
  - With the `title` placeholder, reset returns to the placeholder.
  - The listener is on the form the `<select>` belongs to at creation: after
    moving it to another form, `refresh()` is needed.

## Resources

The resources of a view are in a `ResourceScope`: listeners on the button, menu, search
field, `<select>` and form, and the timers. They are released on every new view (`refresh`,
`update`) and with `dispose()`.

- The listeners on the document are the shared ones from #1 (`click` and `keyup`).
- Popper adds its `scroll` and `resize` listeners only while the menu is open.
- The DOM observer exists only while the menu is open.
- Remote search has at most one request in progress and one wait timer, canceled by
  a new search, by closing the menu, by a new view and by `dispose()`.

After opening, closing and `dispose()` the listeners on `document` and `window` return to
the initial ones.

## Verification

| Area | Regressions |
| --- | --- |
| `val`, `refresh` with the menu open, valid and rejected `update`, `setStyle`, `enable`/`disable` and `fieldset`, `FormData`, reset (also with `title`), `required`, state classes, `tabindex` and `autofocus`, content reloaded with `init`, field removed with the menu open, leftover listeners, `dispose` with the menu open and `container`, re-creation | [forms.spec.js](../tests/browser/forms.spec.js) |
| The same cases without layout, observer with the menu open, canceled reset, `mobile()` | [dropdown-forms-dom.test.js](../tests/unit/dropdown-forms-dom.test.js) |
| Tags: `val`, `change` from script, `refresh`, reset, `required`, `disabled`, `dispose` | [tags-dom.test.js](../tests/unit/tags-dom.test.js), [tags.spec.js](../tests/browser/tags.spec.js) |
| Remote search: new request after `refresh` and `update` with the `cache`, `dispose` with a request in progress, reset to the initial values | [remote-dom.test.js](../tests/unit/remote-dom.test.js), [remote.spec.js](../tests/browser/remote.spec.js) |
| Regressions from the M2 review: `limit: Infinity`, `display: 'static'` of autocomplete, remote result without `id`, `data()` after `val()` and reset, tag removed with the mouse while typing, `Enter` in tags with the suggestions open, tag value written back after `val`/`refresh`/`update`, `aria-live` region after `refresh`, `render()` of autocomplete, suggestions added with `update()`, immediate asynchronous response, `update({ data })`, `select` object of a remote result, canceled `hide` and removed field | [m2-regressions-dom.test.js](../tests/unit/m2-regressions-dom.test.js), [tags.spec.js](../tests/browser/tags.spec.js) |
| Regressions from the M1 review: `refresh`/`update` with a disabled field, `dispose` inside a listener, `title` placeholder with a value already selected, replaced instance, Popper after a new rendering, both limits in "Select all", `Alt`+`↑` on the multiple, removed option, `aria-activedescendant` in the virtual list | [dropdown-regressions-dom.test.js](../tests/unit/dropdown-regressions-dom.test.js) |
