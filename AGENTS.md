# Instructions for AI agents

These instructions apply to the whole repository. Before making changes, read
[the project context](docs/ai-project-context.md), the [README](README.md) and, for any
feature, the [requirements document](docs/feature-parity.md).

## Goal and identity

- Build a JavaScript component **without jQuery** that fully replicates
  bootstrap-select 1.13.14 and includes the features of select2 4.0.13, bootstrap-tagsinput
  0.7.1 and typeahead.js 0.11.1 (with Bloodhound). The reference look and user experience
  are those of bootstrap-select.
- npm name: `@shellrent/super-select`. Project name: Super Select.
- Author: Tobia Zanarella. Project license: MIT.
- Public repository [github.com/shellrent/super-select](https://github.com/shellrent/super-select)
  (`git@github.com:shellrent/super-select.git`), default branch `main`. The package is
  public on the npm registry, in the npm organization `shellrent`.
- No npm token in the repository or in the secrets: the [release workflow](.github/workflows/release.yml)
  starts only from `vX.Y.Z[-pre]` tags, uses trusted publishing (OIDC) and runs
  `build/release.mjs`, which stages the version on npm; an owner publishes it by
  approving it with 2FA. Do not create release tags, publish or approve versions without
  an explicit request from the maintainer.
- The sibling project [Tick Tock Picker](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker)
  (locally `../tick-tock-picker`) is the model for structure, build, theme, tests, CI and
  documentation. When a convention is unclear, follow Tick Tock Picker's and record the
  choice in the project context.

## Planned work and decisions

- Work is planned in the [GitHub issues](https://github.com/shellrent/super-select/issues)
  and, until they are written, in the [plan in the project context](docs/ai-project-context.md#work-plan).
  Before making changes, read the issue, including its comments, and respect its
  acceptance criteria and dependencies.
- Decisions are in the project context. **Proposals to confirm** are not decisions: ask
  the maintainer for confirmation before building on them.
- **Issue numbers.** Tasks 1 to 10 were carried out on the internal GitLab, which will be
  dismissed: in the commits up to the migration, in the sources, in the tests and in the
  documents, `#1`–`#13` is the number of the task in the [plan](docs/ai-project-context.md#work-plan),
  the same as the old GitLab issue, and `!n` is a GitLab merge request. GitHub issues
  have their own numbering and are cited as `GH-n` in commits, sources and documents
  (GitHub links `GH-n` in commit messages); `#n` is used only in the text of issues and
  pull requests on GitHub.
- One branch per issue (`<type>/<GitHub number>-<description>`, for example
  `feat/1-distribution`) and a pull request to `main`. Close an issue only after
  verifying all its acceptance criteria, with a comment that reports commits and checks.
- Pull requests: "closes #n" in the title and in the description, so the issue closes at
  merge; no labels; the maintainer as assignee and reviewer. The description reports what
  changes, the checks run and the **choices to confirm**, which enter the project context
  after confirmation.

## Way of working

- Check the branch and `git status` before making changes and respect the work already
  there. Proceed in small tasks and commits.
- Limit changes to the requested task. Record problems that belong to later tasks
  without widening the change.
- Code, identifiers, documentation, commit messages, issues and pull requests in English;
  conversations with the maintainer in Italian.
- Public documents (README, contracts, migration guide, changelog, GitHub Pages) do not
  mention the Shellrent Manager: its references and examples stay in the internal
  documents (project context, requirements, `docs/manager-migration.md`) and in the issues.
- Use `package.json` and `package-lock.json` as the reference for dependencies and
  commands; update the lockfile when dependencies change. Add a runtime dependency only
  when it is really needed, preferring native browser APIs.
- Do not edit by hand or version `dist/`, `node_modules/`, `.cache/`, reports or caches.
- Keep README, project context and requirements up to date when commands, architecture,
  decisions or status change. In the [requirements document](docs/feature-parity.md) mark
  a feature as **Done** only when it is implemented **and** covered by a test.
- When a part of the behavior is stable, describe it in a contract in `docs/`
  (components, values, lifecycle, interaction, theme, distribution), as in Tick Tock
  Picker: the contract describes verified behavior and invariants and links the
  regressions. Do not turn the documentation into a log of runs.

## Original plugins

Agents can and should study the behavior of the original plugins to replicate it
faithfully:

- `npm run originals` downloads into `.cache/originals/<name>@<version>/` the original
  packages at the exact versions used by the Manager (`build/originals.mjs`). The folder
  is ignored by git. It contains unminified sources, CSS/LESS, documentation and examples
  (for bootstrap-select also `docs/`).
- The originals are **only a reference**: they are not imported, included in the build,
  published or committed. They can be opened in a local page to compare behavior and
  look with Super Select, even with jQuery loaded only in that comparison page.
- Code is written from scratch following the standards of this repository (structure,
  namespace, events, lifecycle, code style, theme). Replicating means obtaining the same
  behavior, not copying the code. If a non-trivial fragment is taken from an original (all
  MIT), keep its copyright notice in the file and point it out in the pull request.
- Intended differences from the originals (for example namespace, native events, API
  without jQuery) are recorded in the requirements document.

## Technical guidelines

- **No jQuery dependency**, and no framework dependencies: everything works without them.
  The final model of Tick Tock Picker's
  [#8](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/8)
  applies: the **core contains nothing jQuery** (no reference, bridge or detection of
  jQuery objects; a test searches for the string `jquery` in the core sources and
  bundles). `EventHandler` only offers a generic extension point (`setEventBridge`).
  Everything about jQuery is in the optional adapter `js/jquery.js` (entry `./jquery`, UMD
  bundles `*.jquery.*`): loaded in a page with `window.jQuery`, it registers the
  `superSelect` plugin by itself (immediately and at `DOMContentLoaded`, idempotently),
  `data-super-select-no-jquery` on the `<body>` prevents it, `registerJQuery($)` is for a
  non-global instance. With the adapter, events reach both native and jQuery listeners,
  once each. No static `import` of jQuery: it is an optional peer dependency and a
  devDependency of the tests.
- **The native element is the source of the value.** The original `<select>` or `<input>`
  stays in the DOM, hidden, and always holds the value; on every change the component
  updates it and fires native `input` and `change`. Submit, `FormData`, reset, `disabled`
  and `required` must work without extra code.
- **Events** as in Tick Tock Picker and Bootstrap 5: `<event>.super-select`
  (`BaseComponent.eventName()`), dispatched on the element, bubbling up the DOM, with the
  payload as properties of the event (not in `event.detail`); `show`, `hide` and the
  "before" events are cancelable.
- **HTML attributes:** `data-super-select` activates the component, `data-super-select-*`
  and `data-super-select-config` (JSON) configure it; on options `data-super-select-content`,
  `-subtext`, `-icon`, `-tokens`, `-divider`. No aliases of the bootstrap-select attributes.
- **API:** instances retrievable from the element (`getInstance`, `getOrCreateInstance`),
  methods for value, refresh, opening, closing, enabling and `dispose`. Initialization as
  in Tick Tock Picker's
  [#24](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/24):
  `init(root = document)` for content loaded later, automatic at `DOMContentLoaded`
  (disabled with `data-super-select-no-auto-init`), global listeners registered at the
  first instance and not at import. Always consider creation, update and destruction,
  including listeners, timers, observers, pending requests and positioning.
- **Base code** (`BaseComponent`, `EventHandler`, `Data`, `Manipulator`,
  `SelectorEngine`, `Config`, `ResourceScope`, sanitizer) taken from Tick Tock Picker and
  adapted to the `super-select` namespace, without the parts that are dead code there (see
  its [#7](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/7)).
  It will later become a package shared by the two projects: keep it separate from the
  component logic, in `js/src/dom/` and `js/src/util/`, and do not change its behavior
  without recording it.
- **Menu and positioning as in Tick Tock Picker:** Popper (`@popperjs/core`) as a peer
  dependency, external in ESM and CommonJS and included in a `.bundle` UMD bundle;
  `container` option for menus outside the host. The menu must not be clipped by modals,
  containers with `overflow` and tables; flipping and window margins (bootstrap-select's
  `windowPadding`). Using the top layer (Popover API) with Popper's `fixed` strategy is
  evaluated in the menu task.
- **Keyboard and accessibility:** [ARIA combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
  pattern with listbox ("select-only" for the dropdown, "editable" for search and
  autocomplete), visible focus, announcement of results, `prefers-reduced-motion`.
- **HTML in options** (`data-content`, ajax results with HTML) as in bootstrap-select and
  select2, always passed through the sanitizer with an allowlist of elements and
  attributes (bootstrap-select has `sanitize`, `sanitizeFn`, `whiteList`). Typed text and
  tags are always inserted as text, never as HTML.
- **Search:** case-insensitive comparison and, when requested, accent-insensitive, like
  `liveSearchNormalize` and the select2 matcher.
- **Remote requests:** `fetch` with `AbortController`, configurable delay, minimum length,
  cache and pagination; adapters for URL, parameters and response, so as to respect the
  formats of existing routes. Configurable extra headers (the Manager requires
  `X-Requested-With: XMLHttpRequest`).
- **Customizable native select, later:** the part that draws the dropdown must stay
  separate from value, events and API, so that in the future the dropdown mode can use
  `appearance: base-select` (detected with `CSS.supports`) without changing the API. It
  must not be used today: only Chromium-based browsers support it.

## Styles

- Standalone theme as in Tick Tock Picker: no global reset, no framework utilities or
  variables, no dependency on Bootstrap's CSS. Normalize only the generated elements.
- All generated classes use the `super-select-` prefix, states included
  (`super-select-show`, `super-select-selected`, `super-select-disabled`…); all custom
  properties use `--super-select-`. No generic classes such as `show`, `active`,
  `selected`, `btn`, `dropdown-menu`.
- Every configurable value is a Sass variable with `!default` in `scss/_variables.scss`
  and, where it needs to change at runtime, a custom property with a fallback. Add the
  variables of a component together with the CSS that uses them. The default, Bootstrap
  and RTL variants must compile on their own.
- Light and dark theme with `light-dark()` and the `data-super-select-theme` attribute
  (`light`, `dark`, `auto`), like `data-tick-tock-theme`.
- The reference look is bootstrap-select in the Bootstrap theme: button like a form
  field, menu with options, check mark, search, "Select all".

## Checks

- Recommended environment: Node.js 24 LTS (`.nvmrc`); reproducible install with `npm ci`.
- `npm run lint`: ESLint and Stylelint.
- `npm test`: Vitest unit tests in `tests/unit/`; the `*-dom.test.js` files run in jsdom
  (`// @vitest-environment jsdom`) and test DOM logic without layout. `npm run test:coverage`
  adds coverage of `js/src`. Thresholds are introduced with the first component, just
  below the measured values, and raised when coverage grows: never lower them to make a
  change pass.
- `npm run build`: JS and CSS build with minified versions and source maps.
- `npm run test:browser` (Chromium) and `npm run test:browser:all` (Chromium, Firefox,
  WebKit): Playwright tests on the `examples/` page, port 4183. For interactions, forms,
  focus, layout and CSS, run the full matrix when the environment allows it.
- `npm run test:types`, `npm run test:package`, `npm run test:integrations`: TypeScript
  checks of the declarations (`tests/types/`), the archive installed in a temporary
  project (`tests/package/`), and the integration examples built for production and
  tested in the three engines (`tests/integrations/`, port 4184). Public options, labels,
  methods and events must stay declared in `types/` (`tests/unit/types-contract.test.js`).
- `npm run check`: lint, unit tests, build, types, package, integrations and component
  tests in Chromium.
- Every feature of the requirements document has at least one test: a unit test for pure
  logic (search, normalization, tag parsing, adapters), Playwright for interaction,
  keyboard, forms and events.
- The usage examples of the README run in `tests/browser/readme.spec.js`: keep them
  runnable when the API changes.
- `npm run test:site`: builds the documentation site (`.vitepress/`, `site/`) and tests
  its pages and demos. The site publishes the README and the public documents listed in
  `PAGES` of `.vitepress/config.mjs`: add a new public document there. Relative links to
  other files are rewritten to GitHub; the build fails on any other dead link.
- Choose the checks according to the change; for documentation-only changes, verify
  links, commands and `git diff --check`.
- In the final report, state what changed, which checks were run and any limits or
  problems still open.
