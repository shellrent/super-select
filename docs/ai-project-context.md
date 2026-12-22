# Project context and state for AI agents

This document collects decisions, work status and open issues, so that agents can pick
up the work without depending on a chat history. Operating instructions are in
[AGENTS.md](../AGENTS.md); commands and build output in the
[README](../README.md); the features to replicate in the [requirements document](feature-parity.md).

## Goal and agreed decisions

Super Select replaces four jQuery plugins, in the Shellrent Manager and in other
projects, with a JavaScript component without jQuery. It comes from the Manager frontend
roadmap ([manager-shellrent#6003](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6003)):
[#6195](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6195)
describes the component, [#6017](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6017)
its adoption in the Manager.

- **Why our own component.** bootstrap-select is well liked and used everywhere in the
  Manager: HTML in the options, both in the menu and on the button; live search; a
  polished, convenient look. Tom Select was tried and did not convince. select2 is needed
  when there are many options, searched via ajax. The two side-by-side boxes UX of
  multi-select is not liked: in the Manager it becomes a multiple dropdown.
- **Goal:** **fully** replicate bootstrap-select 1.13.14 and include select2
  4.0.13 (remote search), bootstrap-tagsinput 0.7.1 (tags) and typeahead.js 0.11.1 with
  Bloodhound (autocomplete). A single component with several modes.
- Package `@shellrent/super-select`, initial version `0.0.1`.
- Author: Tobia Zanarella. License: MIT, with `LICENSE` in the root.
- Public repository [shellrent/super-select](https://github.com/shellrent/super-select)
  on GitHub, default branch `main`; until 2026-12-16 it was on the internal GitLab
  (`shellrent-library/super-select`), see the decisions of 2026-12-16.
- **Public distribution** on the npm registry, organization `shellrent`:
  `publishConfig.access: public`, release from tags with trusted publishing and staged
  publishing (README, "Release").
- **Structure and style like Tick Tock Picker:** sources in `js/` and `scss/`, build with
  Rollup and Sass (`build/`), standalone theme with `!default` Sass variables and
  `--super-select-*` custom properties, default, Bootstrap and RTL variants, Vitest and
  Playwright tests, CI with build, tests on the three engines and publishing from tags.
- **Developed in vibe coding** by different people: the rules live in
  `AGENTS.md` and in these documents, not in the memory of a chat.
- **Original plugins available for study:** `npm run originals` downloads a copy into
  `.cache/originals/` for studying them. The behavior is replicated with our own code,
  following the standards of this repository (see `AGENTS.md`, "Original plugins").
- **Technical rules** already decided in manager-shellrent#6195: native element as the
  source of the value, native events, menu not clipped by modals and tables, ARIA
  combobox pattern, HTML only from the server and passed through the sanitizer, separate
  rendering part so that `appearance: base-select` can be adopted later.

### Decisions of 2026-11-20

Made by the maintainer after the repository was initialized. No proposals remain open.

| Topic | Decision |
| --- | --- |
| Identity | Class `SuperSelect`, `NAME = 'super-select'`, UMD global `window.superSelect` |
| HTML attributes | `data-super-select` activates the component; `data-super-select-*` and `data-super-select-config` (JSON) configure it; on options `data-super-select-content`, `-subtext`, `-icon`, `-tokens`, `-divider`. No aliases of the bootstrap-select attributes: the Manager updates its partials |
| Events | Like Tick Tock Picker: `<event>.super-select`, payload as event properties, `show`, `hide` and the "before" events cancelable. Cathedral, in the Manager, will be detached from jQuery (manager-shellrent#6025): it places no constraints on the names |
| jQuery | The final model of Tick Tock Picker's [#8](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/8) (confirmed on 2026-11-30, replaces registration inside the core): core without jQuery code, with only the `setEventBridge` extension point; optional adapter `js/jquery.js` (entry `./jquery`, bundle `*.jquery.*`) that registers the `superSelect` plugin by itself if `window.jQuery` is present, opt-out `data-super-select-no-jquery`, `registerJQuery($)`, events also delivered to jQuery listeners, no mandatory dependency |
| Initialization | The model of Tick Tock Picker's [#24](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/24): `init(root)`, automatic on `DOMContentLoaded`, opt-out `data-super-select-no-auto-init`, global listeners on the first instance |
| Positioning | Like Tick Tock Picker: Popper (`@popperjs/core`) as a peer dependency, UMD `.bundle` bundle that includes it, `container` option. The use of the top layer (Popover API) is evaluated in the menu task |
| Base code | Taken from Tick Tock Picker and adapted, without the dead code of its [#7](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/7). Later it becomes an external package shared by the two projects, with a small refactor of Tick Tock Picker too ([tick-tock-picker#28](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/28)) |
| Option names | Those of bootstrap-select where the concept is the same (`liveSearch`, `actionsBox`, `maxOptions`, `selectedTextFormat`…); those of select2, tagsinput and typeahead for the other modes, grouped (`remote`, `tags`, `autocomplete`) |
| Modes | Chosen from the element and the options, without a `mode` option: `<select>` = dropdown; with `remote` = remote search; `<input>` or `<select multiple>` with `tags` = tags (like tagsinput on a select); with `autocomplete` = autocomplete |
| Accent-insensitive search | On by default (`liveSearchNormalize: true`), unlike the original |
| Field size | `fieldSize` option (`'sm'`, `'lg'`), in addition to the Bootstrap size classes read as in the original; `size` remains the number of options visible in the menu, as in bootstrap-select |

### Decisions made with M1

Proposed in GitLab merge requests !2 to !6 and confirmed by the maintainer on 2026-11-30.

| Topic | Decision |
| --- | --- |
| Top layer | The menu uses Popper's `fixed` strategy and, where the Popover API is available, becomes a `manual` popover in the top layer. This is needed for modal `<dialog>` elements, modals with `transform` (Bootstrap 4 during the animation), tables and containers with `overflow`: the `fixed` strategy alone does not escape an ancestor with `transform`. Without the Popover API only `fixed` is used. `display: 'static'` uses neither Popper nor the top layer. `container` remains available but is no longer needed to escape clipping |
| Focus | "Select-only" combobox pattern: focus stays on the button, the active option is indicated by `aria-activedescendant`. With search (#3) focus goes into the search field, editable combobox |
| Look and keyboard (#2) | The button looks like a form field, not like `btn-light`. With the menu closed, the arrows open it without moving the active option, as in the ARIA pattern |
| Structure | The `<select>` is moved inside a container that takes its place; its layout classes move to the container, those of a native field do not (list in the [interaction contract](interaction-contract.md#structure)) |
| `allowList` | Bootstrap 5 name instead of `whiteList`; it replaces the default list, as in Bootstrap |
| Long lists (#3) | The listbox is in `dropdown/list.js`: normal or virtual rendering with rows of uniform height measured on first open, window never taller than the browser window. Since #6 the virtual list applies with any `size`. In the virtual list groups become labels followed by the options, without `role="group"`. With `liveSearchStyle: 'startsWith'` each word of `data-super-select-tokens` counts on its own. Generous time thresholds in the tests for CI (100 ms on Chromium) |
| Multiple limits (#4) | "Select all" and `selectAll()` respect `maxOptions` and the group limits (the original ignores them); a group with limit 1 replaces the choice even when the total limit has been reached. `Ctrl`+`A` selects or deselects all visible options, because the action buttons cannot be reached with `Tab`. The close button says "Done"/"Fatto" (in the original "Close") |
| Value from script (#5) | `refresh()` does not re-read the `data-super-select-*` attributes: to change the configuration there is `update()`. `val` goes through the jQuery plugin with #10, together with the other methods that return a value |
| DOM observation (#5) | No value observer: a script that changes the `<select>` fires `change` or calls `render`/`refresh`/`val`, as in the original. Only while the menu is open does a `MutationObserver` close the menu if the field leaves the page or is disabled, otherwise Popper would leave the menu without a reference |
| Theme (#6) | The Bootstrap variant takes the values of Bootstrap 4.6 (the Manager), with the active option `#0069d9` for AA contrast. Component tokens are changed on the host or on the external menu, semantic tokens on any ancestor. The menu never exceeds the window, even with `size: false`, and the virtual list applies with any `size`. No reference screenshots in the suite: fonts and antialiasing differ between CI and local machines, and the visual comparison is done in the comparison page. Bootstrap 4 is not a devDependency (its peer dependencies require jQuery 3): the coexistence test with 4.6 uses the copy from `npm run originals` and is skipped in CI |
| Fixes found with #6 | Component tokens that referred to themselves (menu border, actions background), now forbidden by a test; separators with `role="separator"` inside the listbox, now only graphical; names of options with HTML different from the visible text, now the same |
| DOM logic tests | jsdom as the Vitest environment only for the files that declare it (`// @vitest-environment jsdom`): the unit coverage thus also includes the DOM logic, while layout and real input remain in the Playwright tests |

### Decisions made with M2

Proposed in GitLab merge requests !7, !8 and !9 and confirmed by the maintainer on 2026-11-30.

| Topic | Decision |
| --- | --- |
| Names in remote search (#7) | The bootstrap-select names where the concept is the same: `title` (placeholder, select2's `placeholder`), `maxOptions` (`maximumSelectionLength`), `container` (`dropdownParent`), `width`. The other options have the select2 names; those of `ajax` are in the `remote` group |
| Request delay | A single name, `delay` (default 0, as in select2), also for the `throttle` of `rateLimitBy`; no separate `rateLimitWait`. The same options apply to #9 |
| Format and headers | `X-Requested-With: XMLHttpRequest` added automatically to same-origin requests, replaceable through `headers`. Without `processResults` a response that is already a list (the Manager format) is also accepted |
| Remote multiple | At the `maxOptions` limit the results stay visible with the limit message, instead of select2's message alone: the menu is the only way to remove a choice until the chips arrive with #8. By default the remote multiple closes after each choice, as in select2 |
| Request lifecycle | Closing the menu aborts the request in progress and clears the results; each open requests again (with `cache` from memory). The `<option>` elements of the chosen results stay in the `<select>`, even after `dispose()`, as in select2 |
| select2 options in the dropdown | `allowClear`, `closeOnSelect`, `selectOnClose`, `scrollAfterSelect`, `data`, the templates, `sorter` and the `select`/`selected`, `unselect`/`unselected`, `clear`/`cleared` events also apply to the dropdown; `closeOnSelect: null` follows the original of each mode. `matcher` and `minimumResultsForSearch` apply only to the dropdown |
| `data()` and jQuery | `data()` goes through the jQuery plugin with #10, together with the other methods that return a value |
| Search message | `.super-select-no-results` became `.super-select-message`, with the `--super-select-message-color` token: there was no published version yet |
| Tags keyboard (#8) | The arrows move focus onto the tag buttons (outside the tab sequence), where `Backspace` and `Delete` remove them, instead of moving the text field between the tags as bootstrap-tagsinput does; new tags go at the end, or where `insertTag` says. `Backspace` removes the last tag only when the text field is empty |
| Tags on `<select multiple>` | The initial tags are the selected options (the original selects them all); removing a tag deselects its option and removes only the options created for tags. A string shows the text of its option |
| Tag objects and options | Without `itemValue` an object gives `value` or `id` and `text` or `label` (the original throws an error). `confirmKeys` defaults to Enter and comma, like the original: the Manager's space is configured. New names `tags.items` (initial values) and `tags.block` (block tags) |
| Tag events | `tagAdd`/`tagAdded` and `tagRemove`/`tagRemoved` with `item` and `reason`; `tagAdded` with `initial: true` for the tags created on initialization; `removeAll()` emits them for each tag; `maxTags` emits `maxReached`. Pasted text is also split on line breaks |
| Autocomplete (#9) | A single `autocomplete` group with the typeahead options and the datasets, which include the Bloodhound ones (without `datasets` the group is the only dataset). Case- and accent-insensitive matching; tokenizer with a default (the whitespace of the displayed text). `delay` instead of `rateLimitWait` (default 0); without `wildcard` or `prepare` the text goes into `term` and `q`; `remote.cache` on by default |
| Autocomplete behavior | `Enter` with the menu open never submits the form; the choice and the accepted hint fire native `input` and `change`; `display` instead of `displayKey`, with `{ label, value }` showing `label` and writing `value`; `classNames` adds classes without replacing the `super-select-*` ones; the menu opens only with content and with focus in the field; prefetch starts on creation |
| Autocomplete events | `highlight` for `cursorchange`, `rendered` with `query` and `suggestions`, native `focus`/`blur` for `active`/`idle`, `select`/`selected` with `suggestion` and `dataset`, `autocomplete`, the request events with `dataset` |

### Decisions made with M3

Proposed in GitLab merge request !10 and confirmed by the maintainer on 2026-11-30.

| Topic | Decision |
| --- | --- |
| Options on an already active element (#10) | `$(el).superSelect(options)` on an element with an instance does not apply the options, without warnings, as in Tick Tock Picker. They are changed with `update(options)`, which merges them with the current ones; `update()` without arguments does not re-read the `data-super-select-*` attributes, because the current configuration takes precedence over the HTML |
| jQuery plugin getters (#10) | `val()` without arguments, `data`, `items` and `input` return the value of the first element; `input` returns the DOM element, not a jQuery object as in bootstrap-tagsinput. A getter on an element without an instance creates it, like the other methods |
| `dispose` with jQuery | Removes the component's handlers; the page's handlers, jQuery and native, remain and receive the events of a new instance (bootstrap-select and select2 also removed those of their namespace) |
| Payload to jQuery handlers | On the event and also as the second argument, `(event, payload)`: jQuery overwrites `event.data`, and Cathedral reads the data from the last argument |
| `$.event.special.select` | The adapter adds the `handle` and `_default` hooks to the page's jQuery: a `select.super-select` handler does not receive the native `select` of text selection, and the library event does not call `input.select()`. They act only on the `super-select` namespace and call the hooks already present |

The still open issues of Tick Tock Picker change its current behavior: the **target**
model described in the issues is followed, not today's code, and their evolution is
checked before taking over a shared part. As of 2026-11-30 #7, #8 and #24 are closed and
their model is the code on `main`; #28 remains open.

### Decisions of 2026-12-16: GitHub and public npm

Made by the maintainer before #11 (task 11, GH-1).

| Topic | Decision |
| --- | --- |
| Repository | Public on GitHub, [shellrent/super-select](https://github.com/shellrent/super-select); the GitLab project will be decommissioned. Locally the repository is in `~/projects/github/super-select/` |
| History | Carried over unchanged, with the same commits: the `#n` references to tasks and `!n` references to GitLab merge requests remain in the messages |
| Issues | Only the open ones migrated: tasks 11, 12 and 13 are [GH-1](https://github.com/shellrent/super-select/issues/1), [GH-2](https://github.com/shellrent/super-select/issues/2) and [GH-3](https://github.com/shellrent/super-select/issues/3); the migration is [GH-4](https://github.com/shellrent/super-select/issues/4) |
| Package | `@shellrent/super-select` on the public npm registry, in the existing `shellrent` npm organization |
| Internal content | The "Use in the Manager" section and the references to Manager issues stay as they are |
| Language | All repository documentation is in English (README, `AGENTS.md`, `docs/`, `SECURITY.md`); it was translated in [GH-7](https://github.com/shellrent/super-select/issues/7) |
| Site generator | VitePress (stable), with the repository as its source; the README is the home page (GH-20) |
| Site | GitHub Pages with one subdomain per project, `super-select.shellrent.dev` (CNAME to `shellrent.github.io`); the site with documentation and demo is a separate task |

### Base code taken from Tick Tock Picker

Taken with #1 from Tick Tock Picker's `main` (after #7, #8, #24) and adapted to the
`super-select` namespace. Differences to carry over into the shared package (tick-tock-picker#28):

- `DATA_KEY` is just `NAME` (`super-select`), not `<prefix>.<NAME>`: prefix and name
  coincide, so the events are `<event>.super-select`.
- `BaseComponent#_renderView` calls `_focustrap?.activate()` and `_popper?.update()`:
  Super Select keeps focus on its own control (ARIA combobox), without a focus trap, and
  with `display: 'static'` it has no Popper instance.
- `util/focus-state.js` is generic (id, `data-super-select-focus-key` or position among
  the controls), instead of the version with calendar cells and time wheels.
- `util/labels.js` has the Super Select texts and has no `formatDuration`; `validateLabels`
  also checks `locale`.
- From `util/index.js` only the functions in use remain (`getElement`, `getUID`, `isDisabled`,
  `isElement`, `isVisible`, `toType`); `focustrap.js` and the date and time utilities are
  not copied.
- `data-api.js` is written for a single component activated by `data-super-select`, with the
  same structure as Tick Tock Picker's.
- **Empty attribute** (decision of 2026-11-30): indicates the presence of the option, like
  HTML boolean attributes. `Manipulator` leaves it as an empty string and `Config` translates
  it according to the declared type (`true`, `null` or `''`). In Tick Tock Picker it is always `null`.
- **JSON with `%`** (#9): `Manipulator` tries `JSON.parse` on the value before
  `decodeURIComponent`, which rejects the `%` of a URL such as `/cerca/%QUERY`; Bootstrap's
  encoded form remains as a fallback. Confirmed on 2026-11-30, to be carried over to Tick
  Tock Picker (note on tick-tock-picker#30).
- **Invalid JSON** in `data-super-select-config` (decision of 2026-11-30): throws
  `TypeError` with the reason (`Manipulator.getJsonAttribute`), instead of being ignored
  as in Tick Tock Picker.
- The same two fixes are planned for Tick Tock Picker in
  [tick-tock-picker#30](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/30),
  independent of #28 (which might not be done); #28 has a note with all these
  differences.

## Source map

| Path | Content |
| --- | --- |
| `js/index.esm.js` | ESM/CommonJS entry point: `SuperSelect`, `init`, `VERSION`; starts the automatic initialization |
| `js/index.umd.js` | UMD entry point, `window.superSelect` object |
| `js/jquery.js`, `js/index.jquery.umd.js` | Optional jQuery adapter (`registerJQuery`) and `window.superSelectJQuery` bundle |
| `js/src/super-select.js` | `SuperSelect` class: configuration, modes, lifecycle, events, methods, keyboard and selection; remote search uses the same view as the dropdown |
| `js/src/dropdown/` | Dropdown and remote search: `model.js` (reading the `<select>`, option objects, remote results, `sorter`), `view.js` (nodes and templates), `list.js` (normal and virtual listbox), `keyboard.js` (pure navigation), `position.js` (Popper configuration) |
| `js/src/tags/` | Tags (#8): `parse.js` (options, text splitting, accessors, pure logic), `view.js` (field and tag nodes), `tags-mode.js` (tags mode methods, merged into `SuperSelect`) |
| `js/src/autocomplete/` | Autocomplete (#9): `options.js` (`autocomplete` group and datasets), `bloodhound.js` (tokenizer, index, `prefetch` with localStorage, source with `sufficient` and remote), `view.js` (menu, hint, highlighting), `autocomplete-mode.js` (methods merged into `SuperSelect`, also used by tags) |
| `js/src/util/remote.js` | Remote request engine, independent of the mode (#7, then #8 and #9): options, parameters, `fetch` with `AbortController`, delay, cache, adapters, errors |
| `js/src/data-api.js` | `init(root)`, automatic initialization, global listeners on the first instance |
| `js/src/base-component.js`, `js/src/dom/`, `js/src/util/` | Base code taken from Tick Tock Picker (future shared package), plus `util/mode.js` (`resolveMode`), `util/labels.js` (texts) and `util/search.js` (search matching and filtering) |
| `js/src/version.js` | Version from `package.json` |
| `types/` | Hand-written TypeScript declarations, copied to `dist/types/` by the build |
| `scss/super-select.scss`, `.rtl.scss` | Theme entry points |
| `scss/_variables.scss` | Sass defaults and token fallbacks |
| `scss/_base.scss` | Normalization of only the namespaced elements and the theme attribute |
| `scss/_dropdown.scss`, `scss/_tags.scss`, `scss/_autocomplete.scss`, `scss/_forced-colors.scss`, `scss/functions/` | Dropdown, tags and autocomplete with their tokens, forced colors, SVG encoding |
| `scss/themes/bootstrap/` | Variant with the Bootstrap 4.6 values |
| `build/` | JS build (Rollup), CSS (Sass, PostCSS), types, banner, release, download of the originals |
| `examples/` | Development page served by Vite, basis of the browser tests; `examples/compare/` comparison with the originals (outside CI); `examples/mock-api.mjs` simulated remote search routes (`/examples/api/`), Vite plugin |
| `tests/unit/`, `tests/browser/` | Vitest tests (the `*-dom.test.js` files in jsdom) and Playwright tests (`support/` with the test page and axe) |

## Current state

- Repository initialized: tooling, build, base theme, test page, CI and documentation.
- #1 (foundations): base code, `SuperSelect` class without UI, configuration,
  modes, texts, `init(root)`, jQuery adapter, build with Popper and bundle, comparison
  page with the originals, [component contract](component-contract.md).
  Full plan in issues #1–#13: M1 #1–#6, M2 #7–#9, M3 #10–#11, M4 #12, M5 #13 (on hold until browsers support the customizable select).
- #2 (single dropdown): button and menu like bootstrap-select, options, groups, separators,
  subtexts, icons, sanitized HTML, placeholder, keyboard and ARIA combobox, Popper with top
  layer, look and positioning options, events and methods; basic multiple, completed
  with #4.
  [Interaction](interaction-contract.md) and [theme](style-contract.md) contracts.
  The unit tests of the DOM logic run in jsdom (devDependency).
- #3 (live search and long lists): `liveSearch` with the original's options,
  normalization by default, tokens, no-results message, `aria-live` announcement,
  virtual scrolling from 600 options; with 5,000 options opening takes about 15 ms on
  Chromium locally and filtering stays below the test's 100 ms threshold.
- #4 (multiple dropdown): `selectedTextFormat`, `countSelectedText`, `maxOptions` also per
  group with messages and events, "Select all"/"Deselect all", `doneButton`,
  `selectAll()`/`deselectAll()`, `Ctrl`+`A`, button name with the count.
- #5 (forms and lifecycle): `val`, `refresh`, `update`, `setStyle`, `enable`/`disable`,
  native validation and state classes, reset, `tabindex`/`autofocus`, menu closing
  when the field is removed or disabled; [lifecycle contract](lifecycle-contract.md).
- #6 (theme):
  - variables and tokens for every part, documented and verified;
  - Bootstrap variant with the Bootstrap 4.6 values;
  - light, dark and auto; sizes from `fieldSize` and from the Bootstrap classes;
  - high contrast, reduced motion, `coarse` pointer, 320px window;
  - axe WCAG 2.2 AA; coexistence with Bootstrap 5.3 (and 4.6 locally);
  - complete [theme contract](style-contract.md).
- GH-20 (documentation site): VitePress at super-select.shellrent.dev, built from the
  README and the public documents with the links to other files rewritten to GitHub;
  English demos of every mode with the remote routes answered in the browser by
  `answer()` of `examples/mock-api.mjs`; Pages workflow on `main`; site tests in the
  integration job of the CI.
- `overrides` in `package.json` gives VitePress 1.6.4 the version 6.4.6 of Vite, accepted by its
  Vue plugin: the 5.x it asks for has known vulnerabilities in its development server and no
  fix. Remove it when a stable VitePress uses a fixed Vite. It concerns only the site: the
  project itself uses Vite 8, and the package does not contain it.
- GH-2 (task 12, first release candidate): `0.1.0-rc.0` published on npm on
  2026-12-16 by hand (`dist-tags` `latest` and `next`), from the archive verified by the
  tag run; staging the new package also created the placeholder `0.0.0-stage`. The
  trusted publisher (`release.yml`) is configured and is validated by `0.1.0-rc.1`, the
  first release through the workflow. Adoption in the Manager follows.
- GH-1 (task 11, distribution): declarations checked against the code
  (`types-contract.test.js`: options of every group, labels, methods, events) with typed
  payloads for native listeners (`HTMLElementEventMap`) and jQuery handlers; TypeScript
  checks in `tests/types/`; the installed archive in `tests/package/`; integration
  examples (UMD, concatenated `vendor.js`, Vite, jQuery, Alpine, Next.js) built for
  production and tested in the three engines; README rewritten for the public, with the
  logo in `docs/assets/` and runnable examples (`readme.spec.js`);
  [distribution contract](distribution-contract.md); `CHANGELOG.md`. Public documents no
  longer mention the Manager: its migration examples moved to
  [manager-migration.md](manager-migration.md).
  Known limit: in the Bootstrap variant `$primary` has no effect, because the colors that
  derive from it are fixed to the Bootstrap 4 values; configure the single variables
  (`$dropdown-option-active-bg`, `$input-focus-border-color`, the focus ring).
- #10 (jQuery): the adapter's plugin reaches every public method,
  with the getters (`val()`, `data`, `items`, `input`) returning the value of the first
  element; events to jQuery handlers with the payload also as the second argument; hooks
  in `$.event.special.select` so that `select.super-select` does not receive the native
  `select` and does not call `input.select()`; tests with jQuery 4 and 3 for every mode;
  [migration guide](migration.md), with the Manager examples now in
  [manager-migration.md](manager-migration.md).
- M2 review (2026-11-30): comparison of issues #7–#9 with code, tests and documents and
  independent code review. Fixes in the MR of #9:
  - gaps: `limit: Infinity` (Manager tags), `display: 'static'`
    in autocomplete, tag sizes aligned with the dropdown (button in `em`),
    shared rows of the requirements updated, hint in RTL tested;
  - 11 defects with one test each in `m2-regressions-dom.test.js` (remote result without
    `id`, autocomplete `data()` after `val()` and reset, tag removed with the mouse
    while typing, `Enter` in tags with the suggestions open, tags value not
    rewritten, `aria-live` region detached after `refresh`, autocomplete `render()`,
    suggestion engines added with `update()`, menu closed and reopened by an
    immediate response, `update({ data })`, `select` object of a remote result) and 3 minor
    ones (`hide` canceled during a choice, field removed with the menu open, options created
    for tags left in the `<select>`).
- #9 (autocomplete): `autocomplete` mode on an `<input>` like
  typeahead.js with Bloodhound (datasets, synchronous and asynchronous sources, `local`, `prefetch`
  with localStorage, `remote` on the #7 engine with `prepare` and `transform`, tokenizer,
  `sufficient`, `sorter`, sanitized templates, highlighting, hint, `forceSelection`), events,
  Manager formats (TypeaheadField, AutocompleteField, tags), tag suggestions with
  `freeInput: false`, theme and axe.
- #8 (tags, MR !8): tags mode on `<input>` and `<select multiple>` like
  bootstrap-tagsinput, with the options in the `tags` group (objects, limits, duplicates,
  separators, paste, select2's `createTag`/`insertTag`/`tokenizer`, block tags),
  arrows on the tag buttons, `add`/`remove`/`removeAll`/`items`/`input`/`focus` methods
  (also from the jQuery plugin, except those that return a value),
  `tagAdd`/`tagAdded`/`tagRemove`/`tagRemoved` events, forms, announcements, theme and axe.
- #7 (remote search, MR !7): request engine in `util/remote.js`
  (`fetch`, `AbortController`, `delay` with debounce or throttle, `wildcard`, select2
  parameters, `processResults`, `transport`, `cache`, headers with `X-Requested-With`, request
  events); `remote` mode with menu states, minimum and maximum lengths,
  pagination, groups, sanitized HTML and templates, `data()`, `data`, `allowClear`,
  `closeOnSelect`, `selectOnClose`, `scrollAfterSelect`, choice events; `matcher`,
  `sorter` and `minimumResultsForSearch` in the dropdown. Simulated routes for the examples
  and the comparison with select2.
- CI verified on GitLab with the first pipeline of MR !1 (2026-11-30): `build`, with
  registry access, and `test:browser` on the three engines pass.
- M1 review (2026-11-30): comparison of issues #1–#6 with code, tests and documents and
  independent code review. Fixes in the MR of #6:
  - `mobile()` method, which was missing;
  - `<select>` reachable after switching to `mobile`;
  - 9 defects with one test each in `dropdown-regressions-dom.test.js`: menu reopened
    on a disabled field, `dispose` inside a listener, value chosen before
    creation lost with `title`, instance replaced without a name, Popper not reattached
    to scrolling ancestors, only one limit reported by "Select all", `Alt`+`↑`
    on the multiple, option removed with the menu open, `aria-activedescendant` pointing
    to a row not rendered;
  - documents aligned.

## Work plan

Tasks grouped into phases, marked in the issue titles as in Tick Tock Picker
(`[M1]`, `[M2]`…). Each task updates the requirements document, the tests and, when the
behavior is stable, the related contract in `docs/`. Issues are written in groups:
each task has its own issue. Tasks 1 to 10 are closed and were carried out on the internal
GitLab, with issues of the same number (`#1`–`#10` in the documents and commits); the open
tasks are GitHub issues with their own numbering, cited as `GH-n`.

| Phase | Tasks |
| --- | --- |
| M1 Foundations and dropdown | 1–6 |
| M2 Remote search, tags, autocomplete | 7–9 |
| M3 jQuery and distribution | 10–11 |
| M4 Release candidate and Manager | 12 |
| M5 Later (on hold) | 13 |

1. **Foundations:** base code taken from Tick Tock Picker (`BaseComponent`, events,
   instance registry, configuration from JS and from attributes, sanitizer, `ResourceScope`),
   `init(root)`, optional jQuery adapter, Popper; local comparison page with
   the originals.
2. **Single dropdown:** button, menu, options with HTML, groups, separators, subtexts,
   icons, placeholder, disabled; keyboard and ARIA; positioning and `windowPadding`.
3. **Live search:** `liveSearch`, `contains`/`startsWith`, normalization, `data-tokens`,
   no-results message.
4. **Multiple dropdown:** selected text formats, `maxOptions` also per group,
   "Select all", close button, check mark.
5. **Forms and lifecycle:** synchronization with the select, native events, `refresh`,
   `render`, value from script, reset, `disabled`, `required`, `dispose`, content
   added later.
6. **Theme:** Sass variables and component tokens, look like bootstrap-select in the
   Bootstrap theme, light/dark, RTL, sizes, reduced motion, axe.
7. **Remote search:** request engine (`fetch`, delay, abort, cache,
   pagination, adapters, headers), results with HTML, clearing, initial values.
8. **Tags:** field with tags, confirm keys, limits, duplicates, objects, comma-separated
   value, tags on `<select multiple>`, select2's user-created values; the
   suggestions arrive with #9.
9. **Autocomplete:** local and remote suggestions, multiple datasets, templates,
    highlighting, hint, forced selection, suggestions in tags mode.
10. **jQuery:** complete `superSelect` plugin of the adapter for all modes, tested with jQuery 3.7 and 4, and migration guide from the original plugins.
11. [GH-1](https://github.com/shellrent/super-select/issues/1) **Distribution:** type tests, installed package test, integration examples,
    contracts in `docs/`, `CHANGELOG.md`.
12. [GH-2](https://github.com/shellrent/super-select/issues/2) **First release candidate** and adoption in the Manager (manager-shellrent#6017).
13. [GH-3](https://github.com/shellrent/super-select/issues/3) **Later:** dropdown mode with `appearance: base-select` when all the browsers
    in use support it.

## Use in the Manager

Constraints that come from manager-shellrent#6017 and that the component must allow:

- **Existing request formats**, without changing the routes: `GET <url>?term=<text>`
  with response `[{id, text, html?}]` (select2); `?term=` with a response of strings or
  `{label, value}` (jQuery UI); text appended to the URL with response
  `{<field>: [...]}` (typeahead and tagsinput).
- **Header** `X-Requested-With: XMLHttpRequest` on every request: without it, the
  Manager router does not reach the ajax actions.
- **Tags value** sent as a comma-separated string.
- **Events listened to by Cathedral** (today `hidden.bs.select` and `autocompleteselect`):
  Cathedral will be detached from jQuery (manager-shellrent#6025); meanwhile the events
  also reach jQuery listeners if the page loads the adapter (`./jquery` or the
  `*.jquery.*` bundle), which registers itself.
- **Menus inside modals, slide panels and table filters**, activation on content
  updated via ajax.
- **Bootstrap 4 today, Bootstrap 5 later:** the component depends on neither.
- **Reseller CSS:** the Manager recompiles its CSS with the reseller's colors;
  the component's colors must be able to come from Sass variables or custom properties.

How the current uses of the plugins in the Manager map to Super Select (partials,
`PluginHandler.js`, `FormManager`, Cathedral) is in the internal
[Manager migration examples](manager-migration.md). Public documents (README, contracts,
migration guide, GitHub Pages) do not mention the Manager (decision of 2026-12-16).

## How to maintain this documentation

- Move a proposal into the decisions only after the maintainer's confirmation, with the date.
- Update "Current state" when what is verified changes, without recording as
  done any work that has not been tested.
- When a behavior is stable, describe it in a contract in `docs/` and leave here
  only the reference.
