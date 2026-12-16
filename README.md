<p align="center" class="readme-logo">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/shellrent/super-select/main/docs/assets/super-select-logo-dark.svg">
    <img src="https://raw.githubusercontent.com/shellrent/super-select/main/docs/assets/super-select-logo.svg" alt="Super Select" width="530">
  </picture>
</p>

<p align="center">
  Select dropdowns, remote search, tags and autocomplete in plain JavaScript, without jQuery.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@shellrent/super-select"><img src="https://img.shields.io/npm/v/@shellrent/super-select" alt="npm version"></a>
  <a href="https://github.com/shellrent/super-select/actions/workflows/ci.yml"><img src="https://github.com/shellrent/super-select/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@shellrent/super-select" alt="MIT license"></a>
</p>

**[Documentation and demos](https://super-select.shellrent.dev/)**

Super Select is one framework-independent component with four modes. It replaces four
jQuery plugins, with their behavior and options:

| Mode | Element | Replaces |
| --- | --- | --- |
| Dropdown | `<select>`, single or `multiple`, with `optgroup` | [bootstrap-select](https://developer.snapappointments.com/bootstrap-select/) 1.13, and multi-select as a multiple dropdown |
| Remote search | `<select>` with a remote source | [select2](https://select2.org/) 4.0 |
| Tags | `<input>` or `<select multiple>` | [bootstrap-tagsinput](https://bootstrap-tagsinput.github.io/bootstrap-tagsinput/examples/) 0.7, and the tags of select2 |
| Autocomplete | Text `<input>` | [typeahead.js](https://github.com/twitter/typeahead.js) 0.11 with Bloodhound, jQuery UI autocomplete |

- **The native element holds the value.** The `<select>` or `<input>` stays in the page,
  hidden, and always has the value: form submit, `FormData`, reset, `disabled` and
  `required` work without extra code, and every change fires native `input` and `change`.
- **Accessible:** ARIA combobox pattern, full keyboard support, announced results,
  visible focus, reduced motion and forced colors.
- **Safe HTML:** HTML in options and remote results goes through a sanitizer with an
  allowlist; typed text and tags are always inserted as text.
- **Standalone theme:** no Bootstrap CSS needed, Sass variables and CSS custom properties,
  light and dark themes, RTL, and a variant with the Bootstrap 4 look.
- **No dependencies but Popper**, for positioning; an optional jQuery adapter for pages
  that use jQuery, and TypeScript declarations.

## Installation

```sh
npm install @shellrent/super-select @popperjs/core
```

```js
import { SuperSelect } from '@shellrent/super-select'
import '@shellrent/super-select/css'            // default theme
// import '@shellrent/super-select/css/bootstrap' // or the Bootstrap 4 look
```

Without a bundler, load the CSS and the UMD bundle, which includes Popper and exposes
`window.superSelect`:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@shellrent/super-select/dist/css/super-select.min.css">
<script src="https://cdn.jsdelivr.net/npm/@shellrent/super-select/dist/js/super-select.bundle.min.js"></script>
```

## Usage

### From HTML

Elements with `data-super-select` are initialized when the page is loaded. Options are
`data-super-select-*` attributes in kebab-case (objects as JSON), or a JSON object in
`data-super-select-config`. For content added later, call `init(container)`.

```html
<!-- Dropdown with live search, subtext and HTML content -->
<select name="country" data-super-select data-super-select-live-search title="Choose a country">
  <option value="it" data-super-select-subtext="IT">Italy</option>
  <option value="fr" data-super-select-content="<strong>France</strong>">France</option>
</select>

<!-- Multiple dropdown with "Select all" and at most 3 choices -->
<select name="services[]" multiple data-super-select data-super-select-actions-box data-super-select-max-options="3">
  <option>Hosting</option><option>Domain</option><option>Mail</option><option>VPS</option>
</select>

<!-- Remote search: GET /customers/search?term=… answering [{ "id": …, "text": … }] -->
<select name="customer" title="Search for a customer" data-super-select data-super-select-allow-clear
  data-super-select-remote='{"url": "/customers/search", "delay": 300}'></select>

<!-- Tags: the value is a comma-separated string -->
<input name="labels" value="web,mail" data-super-select data-super-select-tags>

<!-- Autocomplete with remote suggestions -->
<input name="city" data-super-select
  data-super-select-autocomplete='{"remote": {"url": "/cities/search/%QUERY", "wildcard": "%QUERY"}, "highlight": true}'>
```

### From JavaScript

```js
import { SuperSelect, init } from '@shellrent/super-select'

const country = new SuperSelect('#country', { liveSearch: true, showTick: true })
country.val('fr')                       // fires input, change and changed.super-select
country.update({ liveSearch: false })   // changes part of the options

new SuperSelect('#customer', {
  allowClear: true,
  minimumInputLength: 2,
  remote: {
    url: '/customers/search',
    delay: 300,
    processResults: response => ({ results: response.items, pagination: { more: response.more } })
  }
})

const labels = new SuperSelect('#labels', { tags: { maxTags: 5, confirmKeys: ['Enter', ',', ' '] } })
labels.add('seo')

new SuperSelect('#city', {
  autocomplete: { local: ['Milan', 'Rome', 'Turin'], hint: true, highlight: true }
})

document.querySelector('#country').addEventListener(SuperSelect.eventName('changed'), event => {
  console.log(event.previousValue, '→', event.target.value)
})

init(document.querySelector('#loaded-later'))   // content added after the page load
SuperSelect.getInstance('#country')?.dispose()  // removes the interface, keeps the element
```

Events are named `<event>.super-select`, bubble from the element and carry their payload
as properties (`event.reason`, `event.previousValue`): `show`/`shown`, `hide`/`hidden`,
`changed`, `select`/`selected`, `clear`/`cleared`, `tagAdd`/`tagAdded`,
`request`/`response`/`requestError` and more. `show`, `hide` and the other "before"
events are cancelable.

### With jQuery

The core contains no jQuery code. Load the adapter as well: with a global `jQuery` it
registers `$.fn.superSelect` by itself, and events reach jQuery handlers too.

```js
import $ from 'jquery'
import { registerJQuery } from '@shellrent/super-select/jquery'

registerJQuery($)  // only for a jQuery that is not window.jQuery
$('#country').superSelect({ liveSearch: true })
$('#country').superSelect('val', 'it').superSelect('refresh')
$('#country').on('changed.super-select', (event, payload) => console.log(payload.previousValue))
```

Without a bundler, `super-select.jquery.bundle.min.js` includes the core, Popper and the
adapter, and exposes `window.superSelectJQuery`. The [migration guide](docs/migration.md)
maps the attributes, options, methods and events of bootstrap-select, select2,
bootstrap-tagsinput and typeahead.js.

### In frameworks

Create the instance after the element is in the page and call `dispose()` when the
framework removes it. The [integration examples](examples/integrations/) cover Vite,
Alpine, Next.js (React), jQuery, a page without a bundler and a concatenated vendor
script; they are built for production and tested in Chromium, Firefox and WebKit.

## Main options

Every option is listed, with types and defaults, in the [component contract](docs/component-contract.md#html-attributes-and-configuration).

| Option | Mode | Purpose |
| --- | --- | --- |
| `locale`, `labels` | all | Language of the texts (English and Italian included) and single texts |
| `liveSearch`, `liveSearchStyle`, `liveSearchNormalize` | dropdown | Search field in the menu, `contains` or `startsWith`, accent-insensitive |
| `actionsBox`, `maxOptions`, `selectedTextFormat`, `doneButton` | multiple dropdown | "Select all", limits, `count > N` text, close button |
| `showTick`, `showSubtext`, `size`, `width`, `header`, `container`, `windowPadding` | dropdown | Look and position of the menu |
| `remote` (`url`, `delay`, `data`, `processResults`, `headers`, `cache`, `transport`) | remote search | Requests and adaptation of the responses |
| `allowClear`, `minimumInputLength`, `templateResult`, `templateSelection` | remote search | Clear button, minimum length, rendering of results |
| `tags` (`maxTags`, `confirmKeys`, `itemValue`, `itemText`, `createTag`, `tokenSeparators`) | tags | Tags from text or objects |
| `autocomplete` (`local`, `prefetch`, `remote`, `datasets`, `templates`, `hint`, `highlight`) | autocomplete, tags | Suggestions from local, prefetched or remote data |

## Theme

Import one CSS file: `@shellrent/super-select/css` (default), `/css/bootstrap` (Bootstrap 4
look, without Bootstrap) and their `/rtl` variants. Colors, sizes and spacing are CSS
custom properties `--super-select-*`, which can change at runtime, and Sass variables
with `!default`:

```scss
@use "pkg:@shellrent/super-select" with (
  $primary: #12654a,
  $border-radius: .25rem
);
```

`data-super-select-theme="light"`, `"dark"` or `"auto"` on an ancestor chooses the color
scheme. Tokens, variants and classes are in the [theme contract](docs/style-contract.md).

## Documentation

The [documentation site](https://super-select.shellrent.dev/) has these documents and
[live demos](https://super-select.shellrent.dev/demos) of every mode.

- [Component contract](docs/component-contract.md): options, attributes, events, methods.
- [Interaction contract](docs/interaction-contract.md): keyboard, mouse, menu, search, tags, autocomplete.
- [Lifecycle contract](docs/lifecycle-contract.md): forms, values from scripts, `refresh`, `dispose`.
- [Theme contract](docs/style-contract.md): variables, tokens, variants, accessibility.
- [Distribution contract](docs/distribution-contract.md): entry points, builds, types, integrations.
- [Migration guide](docs/migration.md) from bootstrap-select, select2, bootstrap-tagsinput and typeahead.js.
- [Changelog](CHANGELOG.md).

Browsers: the current versions of Chromium, Firefox and Safari (`browserslist`
`defaults, not IE 11`).

## Development

Use Node.js 24 LTS (`.nvmrc`) and npm. Dependencies are pinned by `package-lock.json`.

```sh
nvm use
npm ci
npm run dev
```

Open [the test page](http://127.0.0.1:5173/examples/). The Vite server loads the JS and
SCSS sources directly and simulates the remote routes under `/examples/api/`
(`examples/mock-api.mjs`). [The comparison page](http://127.0.0.1:5173/examples/compare/)
shows each original plugin next to Super Select; it requires `npm run originals`.

| Command | Purpose |
| --- | --- |
| `npm run dev` / `npm start` | Local Vite server |
| `npm run lint` | JS and CSS/SCSS checks |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Unit tests with coverage of `js/src` (report in `coverage/`) |
| `npm run test:watch` | Unit tests while editing |
| `npm run build` | Rebuilds `dist/` with JS, CSS, types, minified versions and source maps |
| `npm run build:js` / `npm run build:css` | Rebuilds only one part, without emptying `dist/` |
| `npm run test:browser` | Build and Playwright tests in Chromium |
| `npm run test:browser:all` | Build and tests in Chromium, Firefox and WebKit |
| `npm run test:types` | Build and TypeScript checks of the declarations (`tests/types/`) |
| `npm run test:package` | `npm pack`, installation in a temporary project and checks of the installed package |
| `npm run test:integrations` | Production builds of the integration examples and their tests in three engines |
| `npm run check` | Lint, unit tests, build, types, package, integrations and component tests in Chromium |
| `npm run docs:dev` | Documentation site with live reload ([VitePress](https://vitepress.dev/)) |
| `npm run docs:build` / `npm run docs:preview` | Builds the site into `.vitepress/dist` and serves it on port 4185 |
| `npm run test:site` | Builds the site and tests its pages and demos in three engines |
| `npm run originals` | Downloads the original plugins, jQuery 3.7.1 and Bootstrap 4.6.2 into `.cache/originals/` (see [AGENTS.md](AGENTS.md#original-plugins)) |
| `npm pack` | Build and creation of a local npm archive |

Before the browser tests, install the engines with
`npx playwright install chromium firefox webkit`. The tests start a server on port 4183,
the integration tests on port 4184. On Linux, if system libraries are missing:

```sh
sudo env "PATH=$PATH" npx playwright install-deps chromium firefox webkit
```

Decisions, architecture and work plan are in the [project context](docs/ai-project-context.md);
the parity checklist with the original plugins is the [requirements document](docs/feature-parity.md).

### Release

The [CI](.github/workflows/ci.yml) runs lint, unit tests with coverage, build, types,
installed package, npm archive, component tests and integration examples on the three
engines on every pull request and on `main` ([shared checks](.github/workflows/checks.yml)).
Publishing happens **only from a release tag**:

1. In a pull request, change the version without creating the tag, for example
   `npm version prerelease --preid rc --no-git-tag-version` (from `0.1.0-rc.0` to
   `0.1.0-rc.1`), and move the `Unreleased` entries of the [changelog](CHANGELOG.md) under
   the version.
2. After the merge, create the `v<version>` tag from `main` and push it.
3. The [release workflow](.github/workflows/release.yml) repeats the checks and, if they
   pass, runs `build/release.mjs` in the `npm` environment: the verified archive is staged
   on npm (`npm stage publish`) with trusted publishing (OIDC, no token). The script fails
   if the tag does not match the version or if the version already exists. Prereleases go
   to the `next` dist-tag, stable versions to `latest`.
4. An owner of the npm organization approves the version in the *Staged Packages* tab of
   the package on npmjs.com (or with `npm stage approve <id>`), with 2FA: only then is it
   published, with provenance.

**First publication.** A trusted publisher can only be configured in the settings of a
package that already exists, so an owner publishes the first version by hand, with 2FA,
from the archive verified by the tag workflow:

```sh
# The archive of the tag run: gh extracts the artifact only into an empty folder.
rm -rf .cache/packages /tmp/super-select-build && mkdir -p .cache/packages
gh run download <run-id> -n build -D /tmp/super-select-build
cp /tmp/super-select-build/.cache/packages/*.tgz .cache/packages/
npm login
RELEASE_TAG=v<version> node build/release.mjs --direct --dry-run
RELEASE_TAG=v<version> node build/release.mjs --direct
npm logout
```

The `Stage on npm` job of that first tag run fails with `E401`, because no trusted
publisher exists yet: reject its approval, or let it fail.

Then, in the package *Settings* on npmjs.com: GitHub Actions trusted publisher
(`shellrent`, `super-select`, workflow `release.yml`, environment `npm`) and
*Require two-factor authentication and disallow tokens*. From the next version on, the
flow above applies.

## License

[MIT](LICENSE) © Tobia Zanarella
