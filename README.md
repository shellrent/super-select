# Super Select

`@shellrent/super-select`: select dropdown, remote search, tags and autocomplete in
JavaScript, without jQuery.
Author: Tobia Zanarella. Project license: MIT.

Repository: [github.com/shellrent/super-select](https://github.com/shellrent/super-select).
Public package on npm: [`@shellrent/super-select`](https://www.npmjs.com/package/@shellrent/super-select).

## Purpose

A single framework-independent component that replaces four jQuery plugins used today
in the Shellrent Manager:

| Original plugin | Version in the Manager | What Super Select must do |
| --- | --- | --- |
| [bootstrap-select](https://developer.snapappointments.com/bootstrap-select/) | 1.13.14 | **Everything it does today**, with the same look and the same user experience: it is the main reference |
| [select2](https://select2.org/) | 4.0.13 | Remote search (ajax), results with HTML, clearing, tags created by the user |
| [bootstrap-tagsinput](https://bootstrap-tagsinput.github.io/bootstrap-tagsinput/examples/) | 0.7.1 | Tags in a text field, with suggestions |
| [typeahead.js](https://github.com/twitter/typeahead.js) with Bloodhound | 0.11.1 | Autocomplete of a text field with local or remote suggestions |

The complete list of options, methods, events and attributes to replicate is in the
[requirements document](docs/feature-parity.md). Decisions, architecture and work plan
are in the [project context](docs/ai-project-context.md).

The first consumer is the Shellrent Manager:
[manager-shellrent#6195](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6195)
describes the component and
[manager-shellrent#6017](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6017)
its adoption in place of the plugins.

Structure, build and theme follow
[Tick Tock Picker](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker):
a standalone theme customizable with Sass variables and custom properties, default,
Bootstrap and RTL variants, ESM, CommonJS and UMD output.

## Status

Foundations ready (#1), single dropdown (#2), live search with long lists (#3),
multiple dropdown (#4), forms and lifecycle (#5): a `<select>` with `data-super-select`
becomes a dropdown like bootstrap-select, with keyboard, ARIA, menu in the top layer,
accent-insensitive search, virtual scrolling, limits, actions, validation and script
methods, with the complete theme (#6): light and dark, Bootstrap variant, sizes, RTL,
high contrast and axe. With #7 there is remote search like select2: a `<select>` with the
`remote` option looks up options on the server while typing, with pagination, sanitized
HTML, `allowClear` and the route formats of the Manager without adapters:

```html
<select name="customer" title="Search for a customer" data-super-select data-super-select-allow-clear
  data-super-select-remote='{"url": "/customers/search", "delay": 300}'></select>
```

With #8 there are tags like bootstrap-tagsinput, on an `<input>` (comma-separated value)
or on a `<select multiple>`:

```html
<input name="labels" value="web,mail" data-super-select
  data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true}'>
```

With #9 there is autocomplete like typeahead.js with Bloodhound: the field stays the
application's own and suggests values from local data, data downloaded once or remote
data, in tags too:

```html
<input name="city" data-super-select
  data-super-select-autocomplete='{"remote": {"url": "/cities/search/%QUERY", "wildcard": "%QUERY", "delay": 300}, "highlight": true}'>
```

With #10 the optional jQuery plugin covers every mode, and the
[migration guide](docs/migration.md) maps the attributes, options, methods and events of
the original plugins. No version has been published yet. The verified behavior is in the
contracts of the [component](docs/component-contract.md), the [interaction](docs/interaction-contract.md)
and the [theme](docs/style-contract.md).

## Modes

| Mode | Element | Replaces |
| --- | --- | --- |
| Dropdown | `<select>`, single or `multiple`, with `optgroup` | bootstrap-select (and multi-select, which becomes a multiple dropdown in the Manager) |
| Remote search | `<select>` with an ajax source | select2 |
| Tags | `<input>` (or `<select multiple>`) | bootstrap-tagsinput |
| Autocomplete | Text `<input>` | typeahead.js and Bloodhound, jQuery UI autocomplete |

## Local development

Use Node.js 24 LTS (`.nvmrc`) and npm. Dependencies are pinned by `package-lock.json`.

```sh
nvm use
npm ci
npm run dev
```

Open [the test page](http://127.0.0.1:5173/examples/). The Vite server loads the JS and
SCSS sources directly and refreshes the page during development; it also simulates the
remote search and autocomplete routes under `/examples/api/` (`examples/mock-api.mjs`).

[The comparison page](http://127.0.0.1:5173/examples/compare/) shows each original plugin
next to Super Select, each in an iframe. It requires `npm run originals`, which also
downloads jQuery 3.7.1 and Bootstrap 4.6.2 into `.cache/originals/`; without them, the
page explains how to download them. It is a development tool and is not part of the CI
tests.

| Command | Purpose |
| --- | --- |
| `npm run dev` / `npm start` | Local Vite server |
| `npm run lint` | JS and CSS/SCSS checks |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Unit tests with coverage of `js/src` (report in `coverage/`) |
| `npm run test:watch` | Unit tests while editing |
| `npm run build` | Rebuilds `dist/` with JS, CSS, minified versions and source maps |
| `npm run build:js` / `npm run build:css` | Rebuilds only one part, without emptying `dist/` |
| `npm run test:browser` | Build and Playwright tests in Chromium |
| `npm run test:browser:all` | Build and tests in Chromium, Firefox and WebKit |
| `npm run check` | Lint, unit tests, build and Chromium tests |
| `npm run originals` | Downloads the original plugins, jQuery 3.7.1 and Bootstrap 4.6.2 into `.cache/originals/`, to study them and for the comparison page (see [AGENTS.md](AGENTS.md#original-plugins)) |
| `npm pack` | Build and creation of a local npm archive |

Before the browser tests, install the engines:

```sh
npx playwright install chromium
# For the full matrix:
npx playwright install chromium firefox webkit
```

The tests start a separate server on port 4183 (Tick Tock Picker uses 4173, so the two
projects can run together). On Linux, if system libraries are missing, Playwright says
which ones to install; with Node installed through nvm:

```sh
sudo env "PATH=$PATH" npx playwright install-deps chromium firefox webkit
```

## Build output

- `dist/js/super-select.esm.mjs` and `dist/js/super-select.cjs`: ESM and CommonJS modules,
  named exports only (`SuperSelect`, `init`, `VERSION`); Popper stays external, as a peer
  dependency.
- `dist/js/super-select.jquery.esm.mjs` and `.jquery.cjs`: optional jQuery adapter
  (`registerJQuery`), with the chunks shared with the core in `dist/js/chunks/`.
- `dist/js/super-select.js`: UMD, exposes `window.superSelect` and requires the `Popper`
  global; `super-select.bundle.js` includes Popper; `super-select.jquery.bundle.js` includes
  Popper and the adapter and exposes `window.superSelectJQuery`.
- `dist/types/`: ESM and CommonJS declarations of the core and the adapter, selected by the
  conditional exports.
- `dist/css/super-select.css` and `.rtl.css`: standalone theme in both directions.
- `dist/css/themes/bootstrap/`: variant with a Bootstrap-inspired palette, which does not
  require Bootstrap.
- Every JS and CSS output also has a `.min` version and a source map.

Generated files are not versioned. Exports: the root, `/jquery`, `/css`, `/css/rtl`,
`/css/bootstrap`, `/css/bootstrap/rtl`, the full `dist/` paths and `/scss/*`.

### Optional jQuery

The core contains no jQuery code. Pages that use jQuery also load the adapter
(`import '@shellrent/super-select/jquery'` or the `super-select.jquery.bundle.js`
bundle): if `window.jQuery` exists, it registers `$.fn.superSelect` by itself and
forwards events to jQuery listeners. For a non-global jQuery there is
`registerJQuery($)`; `data-super-select-no-jquery` on the `<body>` disables the adapter.
`jquery` is an optional peer dependency.

```js
$('#country').superSelect({ liveSearch: true }) // creates; to change the options: 'update'
$('#country').superSelect('val', 'it').superSelect('refresh') // chaining
const value = $('#country').superSelect('val') // value of the first element
$('#country').on('changed.super-select', (event, payload) => console.log(payload.previousValue))
```

Moving from bootstrap-select, select2, bootstrap-tagsinput and typeahead.js is described in
the [migration guide](docs/migration.md).

## Customizing with Sass

The Sass entry point is `scss/super-select.scss`. The defaults have `!default` in
`scss/_variables.scss` and are configured before the module is first loaded:

```scss
@use "pkg:@shellrent/super-select" with (
  $primary: #12654a,
  $border-radius: .25rem
);
```

Or, without the Sass NodePackageImporter,
`@use "node_modules/@shellrent/super-select/scss/super-select" with (…)`.
Generated classes use the `super-select-` prefix and custom properties use
`--super-select-`: they can also be changed at runtime, without recompiling. Load a
single CSS variant; Bootstrap, resets and external fonts are not needed.

## Distribution

The package is public on the npm registry, under the scope of the `shellrent`
organization:

```sh
npm install @shellrent/super-select        # stable version (latest)
npm install @shellrent/super-select@next   # release candidate
```

### Release

The [CI](.github/workflows/ci.yml) runs lint, unit tests with coverage, build, npm
archive and tests on the three engines on every pull request and on `main`
([shared checks](.github/workflows/checks.yml)). Publishing happens **only from a release
tag**, as in Tick Tock Picker:

1. In a pull request, change the version without creating the tag, for example
   `npm version preminor --preid rc --no-git-tag-version` (from `0.0.1` to `0.1.0-rc.0`).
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
rm -rf .cache/packages
gh run download <run-id> -n build      # dist/ and .cache/packages/ from the tag run
npm login
RELEASE_TAG=v<version> node build/release.mjs --direct --dry-run
RELEASE_TAG=v<version> node build/release.mjs --direct
```

Then, in the package *Settings* on npmjs.com: GitHub Actions trusted publisher
(`shellrent`, `super-select`, workflow `release.yml`, environment `npm`) and
*Require two-factor authentication and disallow tokens*. From the next version on, the
flow above applies.
