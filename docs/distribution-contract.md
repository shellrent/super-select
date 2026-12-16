# Distribution and integration contract

This document defines the supported entry points of the package, how it behaves on the
server and in the browser, how it integrates with applications and frameworks, and how
it is published. The [component](component-contract.md), [interaction](interaction-contract.md),
[lifecycle](lifecycle-contract.md) and [theme](style-contract.md) contracts keep applying
inside the integrations.

## Exports and package content

The package is `@shellrent/super-select`, public on the npm registry. Popper 2
(`@popperjs/core`) is a required peer dependency of the ESM and CommonJS builds; jQuery
(3.7 or 4) is an optional peer dependency, used only by the adapter. Alpine, React,
Next.js and TypeScript are development dependencies, used to verify the examples and the
declarations.

| Supported import or path | Content |
| --- | --- |
| `@shellrent/super-select` | Named exports `SuperSelect`, `init`, `VERSION`; Sass entry point through the `sass` condition |
| `@shellrent/super-select/jquery` | Optional adapter: automatic registration on `window.jQuery`, `registerJQuery($)` for a jQuery that is not global; no runtime import of jQuery |
| `@shellrent/super-select/css` | Default theme, LTR |
| `@shellrent/super-select/css/rtl` | Default theme, RTL |
| `@shellrent/super-select/css/bootstrap` | Standalone Bootstrap variant, LTR |
| `@shellrent/super-select/css/bootstrap/rtl` | Standalone Bootstrap variant, RTL |
| `@shellrent/super-select/dist/css/*.css` | Full CSS paths, including variants and minified files |
| `@shellrent/super-select/dist/js/*.js` | UMD builds for script tags |
| `@shellrent/super-select/scss/*` | Configurable Sass entry points and partials |
| `@shellrent/super-select/package.json` | Metadata |

The conditional exports select ESM (`.mjs`) or CommonJS (`.cjs`) and the matching
`.d.mts`/`.d.cts` declarations. The CSS exports have a declaration for side-effect
imports, also with `noUncheckedSideEffectImports`. `main` points to CommonJS; `module`,
`types`, `style` and `sass` stay for the tools that read them. The `sass` condition of
the root supports `@use "pkg:@shellrent/super-select"` with the Sass
`NodePackageImporter`; the `/scss/*` subpaths expose the other entry points. There is no
default ESM export, and the sources in `js/src/` are not entry points.

The ESM and CommonJS builds have chunks shared by the core and the adapter: do not copy
only the main file, ship the whole package or let the bundler follow the imports. Do not
mix ESM, CommonJS and UMD in the same page: each format has its own instance registry.
Do not declare `sideEffects: false`: the entry point starts the initialization of the
markup at `DOMContentLoaded`, and the CSS imports must be kept.

The archive contains `dist/` (JavaScript, CSS, declarations, source maps with embedded
sources), the Sass sources, the public documents of `docs/`, `README.md`, `CHANGELOG.md`
and `LICENSE`. It does not contain tests, build scripts, examples, JavaScript sources or
the internal documents (project context, requirements, Manager migration examples).
Links from the contracts to tests and examples refer to the repository. The runtime
version and the banner come from `package.json`.

| UMD file | Global | Content |
| --- | --- | --- |
| `super-select.js`, `.min.js` | `window.superSelect` | Core; requires the global `Popper` |
| `super-select.bundle.js`, `.min.js` | `window.superSelect` | Core and Popper |
| `super-select.jquery.bundle.js`, `.min.js` | `window.superSelectJQuery` | Core, Popper and the jQuery adapter, with `registerJQuery` |

## Server and browser imports

Importing the core and the adapter works without `window` and `document`, in ESM and in
CommonJS: the import creates no element and registers no listener. Creating an instance
or calling `init()` requires a browser and throws an explicit error without a DOM, so
server rendering must create the instances on the client.

In the browser the import adds no `click` or `keyup` listener to the document: the first
instance adds them, once. At `DOMContentLoaded`, or immediately if the document is
already parsed, the entry point initializes the elements with `data-super-select`, unless
`data-super-select-no-auto-init` is on `<html>` or `<body>`. Content added later is
initialized with `init(root)`, which creates no duplicates (see the
[component contract](component-contract.md#initialization-from-html)). Applications that
create the instances from JavaScript (React, Alpine) do not put `data-super-select` on
those elements, or use the opt-out.

The events carry their payload as properties, without `detail`. The declarations map the
names of `SuperSelect.eventName()` to `HTMLElementEventMap`, so a native listener receives
the typed payload; with the adapter, jQuery handlers get the same payload on the event
and as their second argument.

## jQuery adapter

The core **contains no jQuery code**: it does not look for `window.jQuery`, does not
recognize jQuery objects and does not emit jQuery events. It offers a generic extension
point (`setEventBridge`), used by the adapter. The absence of jQuery is checked on the
sources by `tests/unit/public-api.test.js` and on the core bundles and chunks by
`tests/package/check.mjs`.

The adapter works only when it is imported or loaded:

- with `window.jQuery` already there, it registers `$.fn.superSelect` at import;
- if jQuery arrives later in the same page load, it registers it at `DOMContentLoaded`;
- with jQuery imported as a module (no global), call `registerJQuery($)`.

`data-super-select-no-jquery` on the `<body>` prevents the registration. For TypeScript,
install `@types/jquery` in the application. For script tags only, use
`super-select.jquery.bundle.min.js` instead of the other UMD builds: it includes the
core and Popper. jQuery is not embedded in any bundle. Methods, getters, `noConflict` and
the forwarding of events are in the [component contract](component-contract.md#optional-jquery).

## Integration examples

The [examples](../examples/integrations/) show a form with a dropdown with live search
and a tags field, in English, with submit and reset:

- [JavaScript without a bundler](../examples/integrations/vanilla.html): the UMD bundle with Popper.
- [Vendor script](../examples/integrations/vendor.html): jQuery, Popper and the jQuery UMD
  bundle concatenated in one `vendor.js`, as applications build their vendor bundle, in a
  page where older scripts left global `module` and `define` (without `define.amd`)
  variables: the UMD wrappers keep using globals.
- [Vite](../examples/integrations/vite/index.html): imports from the package name and CSS,
  `dispose()` in the HMR cleanup.
- [jQuery](../examples/integrations/jquery.html): `registerJQuery($)` with a module jQuery,
  chaining and events with the payload.
- [Alpine](../examples/integrations/alpine.html): instances kept out of the reactive proxy,
  fields in an `x-ignore` block and `dispose()` in `destroy`.
- [Next.js App Router](../examples/integrations/next/app/order.jsx): a `'use client'`
  component that creates the instances in `useEffect` and disposes them, with their
  listeners, in the cleanup; the CSS is imported by the layout.

In frameworks, create the instance after the element is in the document and call
`dispose()` when the framework removes it. `dispose()` puts the element back where it was,
so the framework finds its DOM unchanged; do not pass instances through reactive proxies
and do not render by hand the markup that the component builds.

## Checks and CI

`npm run check` runs lint, unit tests, build, types, the installed package, the
integration examples in Chromium and the component tests in Chromium.
`npm run test:browser:all` runs the component tests in the three engines, and
`npm run test:integrations` builds the examples and tests them in the three engines.
`test:package` and `test:integrations` use the current build.

| Check | What it proves |
| --- | --- |
| [public-api.test.js](../tests/unit/public-api.test.js) | Server imports, version, same exports in ESM and UMD, no jQuery in the core sources |
| [types-contract.test.js](../tests/unit/types-contract.test.js) | The declarations list every option of every group, every label, every public method and every emitted event, and type the native listeners |
| [tests/types](../tests/types/core.mts) | ESM and CommonJS, NodeNext and Bundler resolution, options of every mode, event payloads, jQuery plugin and handlers, and the expected type errors |
| [tests/package/check.mjs](../tests/package/check.mjs) | A real archive installed in a temporary project: metadata, content, export targets, Sass entries with configuration, imports without a DOM, declarations compiled without the development dependencies of the library, no jQuery in the core bundles and chunks |
| [tests/integrations](../tests/integrations/browser.spec.js) | Production builds of every example from the installed archive, in Chromium, Firefox and WebKit: choice, tags, `FormData`, reset, and unmount and mount again in Alpine and Next.js |
| [readme.spec.js](../tests/browser/readme.spec.js) | The usage examples of the README run without errors |
| [tests/site](../tests/site/site.spec.js) | The documentation site: pages, links, demos, dark mode and cleanup, in the three engines |
| [distribution.spec.js](../tests/browser/distribution.spec.js), [data-api.spec.js](../tests/browser/data-api.spec.js), [jquery.spec.js](../tests/browser/jquery.spec.js) | Built files in the browser, initialization from HTML, jQuery 3.7 and 4 |

The [CI workflow](../.github/workflows/ci.yml) runs on pull requests and on `main` with
Node 24 and `npm ci`; the jobs are in the shared [checks workflow](../.github/workflows/checks.yml):

- **Lint, unit tests and build:** lint, unit tests with coverage, build, types, installed
  package and the npm archive; `dist/` and the archive are the `build` artifact.
- **Components:** the component tests in Chromium, Firefox and WebKit.
- **Integrations:** the examples built from the installed archive and the documentation
  site, in the three engines.

Reports and traces of failures stay for seven days. The rulesets of the repository require
these checks and the CodeQL results before a pull request is merged into `main`.

## Documentation site

The site at [super-select.shellrent.dev](https://super-select.shellrent.dev/) is built with
VitePress from the repository (`.vitepress/config.mjs`):

- the README is the home page, with the cover instead of the logo;
- the public documents are its pages: the contracts, the migration guide and the
  changelog. Internal documents are excluded;
- relative links to files that are not pages (tests, examples, workflows, internal
  documents) are rewritten to GitHub, so the same Markdown works on GitHub and on the
  site. Any other dead link fails the build;
- the [demos](https://super-select.shellrent.dev/demos) (`site/demos.md`) run every mode
  from the sources. The remote routes are answered in the browser by the same function
  as the development server (`answer()` of `examples/mock-api.mjs`). The fields are
  created after the page is mounted, with `init()`, and disposed when it is left.

The [Pages workflow](../.github/workflows/pages.yml) builds and deploys the site at every
push to `main`. The integration job of the CI builds it and runs
[tests/site](../tests/site/site.spec.js) in the three engines: every page without errors
and with valid links, the demos with their values, the dark mode, and the cleanup when the
demos page is left.

## Publication

Releases start only from `vX.Y.Z[-pre]` tags. The [release workflow](../.github/workflows/release.yml)
runs the same checks and then `build/release.mjs` in the `npm` environment, with trusted
publishing (OIDC) and no token:

- the tag must match the version of `package.json`, and the version must not exist yet;
- prereleases go to the `next` dist-tag, stable versions to `latest`;
- the verified archive of the `build` job is staged with `npm stage publish`, and it goes
  live only when an owner of the npm organization approves it with 2FA; npm adds the
  provenance.

The first version is published by hand with `build/release.mjs --direct`, because the
trusted publisher can only be configured on an existing package. The steps are in the
[README](../README.md#release).
