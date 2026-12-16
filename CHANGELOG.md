# Changelog

All notable changes to `@shellrent/super-select`. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[semantic versioning](https://semver.org/). `GH-n` refers to the
[GitHub issues](https://github.com/shellrent/super-select/issues); `#1`–`#10` are the
numbers of the tasks completed before the move to GitHub.

## [Unreleased]

### Added

- Documentation site with live demos of every mode at
  [super-select.shellrent.dev](https://super-select.shellrent.dev/) (GH-20).

## [0.1.0-rc.1] - 2026-12-16

Second release candidate, the first one published by the release workflow, with trusted
publishing and provenance. The component does not change.

### Changed

- Release documentation: the archive of the tag run is downloaded into an empty folder,
  and the first publication asks for the 2FA in the terminal (GH-2).

## [0.1.0-rc.0] - 2026-12-16

First release candidate, published on npm with the `next` dist-tag. It covers the four
modes of the original plugins, the optional jQuery adapter and the verified distribution.

### Added

- `SuperSelect` component without jQuery, configured from JavaScript or from
  `data-super-select-*` attributes, with automatic initialization at `DOMContentLoaded`
  and `init(root)` for content added later (#1).
- **Dropdown** with the behavior and look of bootstrap-select 1.13: HTML content, subtext,
  icons, groups, dividers, placeholder, ARIA combobox pattern, keyboard, Popper
  positioning with window padding and the top layer (#2).
- **Live search** with accent-insensitive matching, keywords, `contains`/`startsWith`
  and virtual scrolling for long lists (#3).
- **Multiple dropdown** with selected text formats, limits per field and per group,
  "Select all"/"Deselect all" and a done button (#4).
- **Forms and lifecycle**: the native `<select>` or `<input>` holds the value, with native
  `input`/`change` events, reset, `disabled`, `required` validation, `refresh`, `render`
  and `dispose` (#5).
- **Theme**: Sass variables and component tokens, Bootstrap variant without Bootstrap,
  light and dark themes, RTL, sizes, reduced motion, forced colors and axe checks (#6).
- **Remote search** like select2: `fetch` with `AbortController`, delay, cache,
  pagination, request adapters and headers, sanitized HTML results, `allowClear` (#7).
- **Tags** like bootstrap-tagsinput, on an `<input>` or a `<select multiple>`, with the
  user-created values of select2 (#8).
- **Autocomplete** like typeahead.js with Bloodhound: local, prefetched and remote
  suggestions, several datasets, templates, hint and highlight, also inside tags (#9).
- Optional **jQuery adapter** (`@shellrent/super-select/jquery`) with the `superSelect`
  plugin for every mode, and a migration guide from the original plugins (#10).
- TypeScript declarations checked against the code, typed native and jQuery event
  payloads, installed-package checks and integration examples (JavaScript, UMD
  concatenated in a vendor bundle, Vite, jQuery, Alpine, Next.js) (GH-1).
- Public repository on GitHub and publication on the public npm registry with trusted
  publishing and staged approval (GH-4).

[Unreleased]: https://github.com/shellrent/super-select/compare/v0.1.0-rc.1...HEAD
[0.1.0-rc.1]: https://github.com/shellrent/super-select/compare/v0.1.0-rc.0...v0.1.0-rc.1
[0.1.0-rc.0]: https://github.com/shellrent/super-select/releases/tag/v0.1.0-rc.0
