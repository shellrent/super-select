# Theme contract

This document describes the standalone theme of Super Select, as verified by the tests:
entry points, namespace, variants, light and dark theme, sizes, tokens, Sass variables,
accessibility and coexistence with the application's CSS. The behavior is in the
[interaction contract](interaction-contract.md); value and resources in the
[lifecycle contract](lifecycle-contract.md). The `remote`, `tags` and
`autocomplete` modes will add their parts here with the same rules.

## Entry point

Load **only one** CSS variant, in addition to the JavaScript:

```js
import '@shellrent/super-select/css'            // default theme
import '@shellrent/super-select/css/bootstrap'  // Bootstrap variant
```

| CSS under `dist/css/` | Export | Purpose |
| --- | --- | --- |
| `super-select.css` | `./css` | Default theme, with logical properties |
| `super-select.rtl.css` | `./css/rtl` | Default theme with RTL direction on the component |
| `themes/bootstrap/super-select.css` | `./css/bootstrap` | Variant with the Bootstrap 4.6 values, without requiring Bootstrap |
| `themes/bootstrap/super-select.rtl.css` | `./css/bootstrap/rtl` | Bootstrap variant with RTL direction |

Each variant has a `.min.css` version and a source map. None requires Bootstrap, a
global reset, an icon font or remote fonts: arrow, check mark and close icon are embedded
SVGs used as masks, colored with the text color.

The Sass entry point is `scss/super-select.scss` (`sass` export of the root):

```scss
@use "pkg:@shellrent/super-select" with (
  $primary: #12654a,
  $dropdown-option-padding-x: 1rem
);
```

Without Sass's `NodePackageImporter`, use the path
`node_modules/@shellrent/super-select/scss/super-select`. The Bootstrap variant is
`scss/themes/bootstrap/bootstrap.scss`, configurable the same way.

## Principles

- **Standalone theme.** No global rules (`body`, `button`, `input`, reset), no
  framework utilities or variables. Only the generated elements are normalized
  (`box-sizing`, font, margins).
- **Namespace.** All generated classes use the `super-select-` prefix, states
  included, and `@keyframes` names start with `super-select-`. Custom properties use
  `--super-select-`. A test on the compiled CSS verifies:
  - that every selector contains `super-select` and does not use generic classes (`btn`,
    `dropdown`, `dropdown-menu`, `form-control`, `show`, `disabled`, `active`, `selected`);
  - that every `var()` without a fallback refers to a declared token;
  - that no token refers to itself.
- **A token not documented here is not a supported option.** A test verifies that every
  token of the compiled CSS appears in this document.

## Variants

- **Default.** Tick Tock Picker palette: primary `#5856d6`, menu with shadow, radius
  `.375rem`.
- **Bootstrap.** The Bootstrap 4.6 values, like bootstrap-select 1.13 with Bootstrap 4:
  - field like `.form-control`: border `#ced4da`, text `#495057`, focus `#80bdff` with
    a light blue ring, radius `.25rem`;
  - menu like `.dropdown-menu`, without shadow;
  - group labels `#6c757d` and dividers `#e9ecef`.

  Intentional differences:
  - the button looks like a field and not like `btn-light`;
  - the active option uses `#0069d9` and not `#007bff`, because white text on `#007bff` has
    a contrast of 3.98:1, below WCAG AA;
  - the dark colors are those of the default theme, because Bootstrap 4 has no dark theme.
- **RTL.** The CSS uses logical properties: the `.rtl` entries only set
  `direction: rtl` on the component. The icons are symmetric and do not need flipping. The menu
  follows the direction of the field, also outside the host (`container`).

## Light and dark theme

The theme is light by default. `data-super-select-theme="light" | "dark" | "auto"` on an
ancestor sets `--super-select-color-scheme`. Colors use `light-dark()`, so
`auto` follows `prefers-color-scheme`. A menu moved to an external `container` is outside
the host: the theme goes on an ancestor common to both, for example `<html>`.

## Sizes

`fieldSize: 'sm' | 'lg'` adds `super-select-sm` or `super-select-lg` to the container.
Without the option, the Bootstrap size classes on the `<select>`
(`form-control-sm/-lg`, `form-select-sm/-lg`, `custom-select-sm/-lg`) or an
`input-group-sm/-lg` parent apply, as in bootstrap-select. The size changes padding, radius and
font size of the button (`$dropdown-toggle-*-sm`, `$dropdown-toggle-*-lg`); the
menu stays the same. `size` remains the number of rows of the menu.

## Tokens

### Semantic tokens

They are read with a fallback value and can be set on any ancestor, including one
common to an external menu: they apply to the whole component.

| Token | Use |
| --- | --- |
| `--super-select-primary` | Primary color: active option, focus, border of the open field |
| `--super-select-danger`, `--super-select-success` | Validity states |
| `--super-select-body-color`, `--super-select-body-bg` | Text and background of field and menu |
| `--super-select-secondary-color`, `--super-select-tertiary-color`, `--super-select-tertiary-bg` | Secondary and disabled text, backgrounds of actions and messages |
| `--super-select-border-color`, `--super-select-border-width` | Borders |
| `--super-select-disabled-bg` | Background of the disabled field |
| `--super-select-focus-ring-width`, `--super-select-focus-ring-color` | Focus ring |
| `--super-select-font-family`, `--super-select-font-size` | Component text |
| `--super-select-color-scheme` | Color scheme, set by `data-super-select-theme` |

### Component tokens

Declared on `.super-select` and on a menu moved to a `container`
(`*:not(.super-select) > .super-select-menu`), with the value of the Sass variable. They
are changed at runtime on the host or on the external menu, for example with a class of the
`<select>` (which is passed to the container) or with a selector of the `container`. On an ancestor
they have no effect, because the component declares them again: there, use the semantic
tokens.

| Token | Sass variable | Use |
| --- | --- | --- |
| `--super-select-width` | `$dropdown-width` | Field width |
| `--super-select-toggle-padding-y` | `$dropdown-toggle-padding-y` | Vertical padding of the button |
| `--super-select-toggle-padding-x` | `$dropdown-toggle-padding-x` | Horizontal padding of the button |
| `--super-select-toggle-gap` | `$dropdown-toggle-gap` | Space between text and arrow |
| `--super-select-toggle-color` | `$dropdown-toggle-color` | Button text |
| `--super-select-toggle-bg` | `$dropdown-toggle-bg` | Button background |
| `--super-select-toggle-border-width` | `$dropdown-toggle-border-width` | Border width |
| `--super-select-toggle-border-color` | `$dropdown-toggle-border-color` | Border color |
| `--super-select-toggle-border-radius` | `$dropdown-toggle-border-radius` | Button radius |
| `--super-select-toggle-placeholder-color` | `$dropdown-toggle-placeholder-color` | Placeholder text |
| `--super-select-toggle-focus-border-color` | `$dropdown-toggle-focus-border-color` | Border with focus or open menu |
| `--super-select-toggle-focus-box-shadow` | `$dropdown-toggle-focus-box-shadow` | Focus ring |
| `--super-select-toggle-disabled-color` | `$dropdown-toggle-disabled-color` | Disabled text |
| `--super-select-toggle-disabled-bg` | `$dropdown-toggle-disabled-bg` | Disabled background |
| `--super-select-caret-size` | `$dropdown-caret-size` | Arrow size |
| `--super-select-caret-color` | `$dropdown-caret-color` | Arrow color |
| `--super-select-caret-icon` | `$dropdown-caret-icon` | Arrow SVG (mask) |
| `--super-select-menu-zindex` | `$dropdown-menu-zindex` | z-index of the menu without top layer |
| `--super-select-menu-color` | `$dropdown-menu-color` | Menu text |
| `--super-select-menu-bg` | `$dropdown-menu-bg` | Menu background |
| `--super-select-menu-border-width` | `$dropdown-menu-border-width` | Menu border width |
| `--super-select-menu-border-color` | `$dropdown-menu-border-color` | Menu border |
| `--super-select-menu-border-radius` | `$dropdown-menu-border-radius` | Menu radius |
| `--super-select-menu-box-shadow` | `$dropdown-menu-box-shadow` | Menu shadow |
| `--super-select-menu-padding-y` | `$dropdown-menu-padding-y` | Vertical padding of the menu |
| `--super-select-option-padding-y` | `$dropdown-option-padding-y` | Vertical padding of the options |
| `--super-select-option-padding-x` | `$dropdown-option-padding-x` | Horizontal padding of the options |
| `--super-select-option-group-indent` | `$dropdown-option-group-indent` | Indent of the options of a group |
| `--super-select-option-color` | `$dropdown-option-color` | Option text |
| `--super-select-option-active-color` | `$dropdown-option-active-color` | Text of the active option |
| `--super-select-option-active-bg` | `$dropdown-option-active-bg` | Background of the active option |
| `--super-select-option-selected-font-weight` | `$dropdown-option-selected-font-weight` | Font weight of the chosen options |
| `--super-select-option-disabled-color` | `$dropdown-option-disabled-color` | Text of the disabled options |
| `--super-select-subtext-color` | `$dropdown-subtext-color` | Subtext |
| `--super-select-subtext-active-color` | `$dropdown-subtext-active-color` | Subtext of the active option |
| `--super-select-subtext-font-size` | `$dropdown-subtext-font-size` | Subtext size |
| `--super-select-group-label-color` | `$dropdown-group-label-color` | Group label |
| `--super-select-group-label-font-size` | `$dropdown-group-label-font-size` | Group label size |
| `--super-select-group-label-padding-y` | `$dropdown-group-label-padding-y` | Vertical padding of the label |
| `--super-select-divider-margin-y` | `$dropdown-divider-margin-y` | Divider margin |
| `--super-select-divider-color` | `$dropdown-divider-color` | Color of dividers and lines |
| `--super-select-tick-size` | `$dropdown-tick-size` | Check mark size |
| `--super-select-tick-icon` | `$dropdown-tick-icon` | Check mark SVG (mask) |
| `--super-select-header-padding-y` | `$dropdown-header-padding-y` | Vertical padding of the header |
| `--super-select-header-padding-x` | `$dropdown-header-padding-x` | Horizontal padding of the header |
| `--super-select-header-color` | `$dropdown-header-color` | Header text |
| `--super-select-close-icon` | `$dropdown-close-icon` | Close SVG (mask) |
| `--super-select-search-padding-y` | `$dropdown-search-padding-y` | Vertical padding of search and actions |
| `--super-select-search-padding-x` | `$dropdown-search-padding-x` | Horizontal padding of search and actions |
| `--super-select-message-color` | `$dropdown-message-color` | Search messages: no results and remote search states |
| `--super-select-message-error-color` | `$dropdown-message-error-color` | Remote search error message |
| `--super-select-clear-size` | `$dropdown-clear-size` | Side of the `allowClear` button (on touch screens `touch-target-size`) |
| `--super-select-clear-icon-size` | `$dropdown-clear-icon-size` | Size of the `allowClear` cross |
| `--super-select-clear-color` | `$dropdown-clear-color` | Color of the `allowClear` cross |
| `--super-select-clear-hover-color` | `$dropdown-clear-hover-color` | Color of the cross on hover |
| `--super-select-tags-gap` | `$tags-gap` | Space between the tags and the text field (#8) |
| `--super-select-tags-input-min-width` | `$tags-input-min-width` | Minimum width of the tags text field |
| `--super-select-tag-padding-y` | `$tag-padding-y` | Vertical padding of a tag |
| `--super-select-tag-padding-x` | `$tag-padding-x` | Horizontal padding of a tag |
| `--super-select-tag-font-size` | `$tag-font-size` | Tag font size |
| `--super-select-tag-color` | `$tag-color` | Tag text |
| `--super-select-tag-bg` | `$tag-bg` | Tag background |
| `--super-select-tag-border-radius` | `$tag-border-radius` | Tag radius |
| `--super-select-tag-remove-size` | `$tag-remove-size` | Side of the button that removes a tag, in `em` of the tag text, so sizes stay aligned with the dropdown (on touch screens `touch-target-size`) |
| `--super-select-tag-remove-icon-size` | `$tag-remove-icon-size` | Size of the tag cross |
| `--super-select-tag-exists-color` | `$tag-exists-color` | Text of the already present tag, highlighted |
| `--super-select-tag-exists-bg` | `$tag-exists-bg` | Background of the already present tag, highlighted |
| `--super-select-autocomplete-hint-color` | `$autocomplete-hint-color` | Text of the hint behind the autocomplete field (#9) |
| `--super-select-autocomplete-highlight-font-weight` | `$autocomplete-highlight-font-weight` | Font weight of the highlighted searched text in suggestions |
| `--super-select-autocomplete-dataset-text-color` | `$autocomplete-dataset-text-color` | Dataset texts: header, footer, pending, no results |
| `--super-select-autocomplete-dataset-text-padding-y` | `$autocomplete-dataset-text-padding-y` | Vertical padding of the dataset texts |
| `--super-select-action-padding-y` | `$dropdown-action-padding-y` | Vertical padding of the actions |
| `--super-select-action-padding-x` | `$dropdown-action-padding-x` | Horizontal padding of the actions |
| `--super-select-action-font-size` | `$dropdown-action-font-size` | Font size of the actions |
| `--super-select-action-color` | `$dropdown-action-color` | Action text |
| `--super-select-action-bg` | `$dropdown-action-bg` | Action background |
| `--super-select-action-hover-bg` | `$dropdown-action-hover-bg` | Action background on hover |
| `--super-select-notice-color` | `$dropdown-notice-color` | Text of the limit message |
| `--super-select-notice-bg` | `$dropdown-notice-bg` | Message background |
| `--super-select-notice-border-color` | `$dropdown-notice-border-color` | Message border |
| `--super-select-invalid-border-color` | `$dropdown-invalid-border-color` | Border of the invalid field |
| `--super-select-valid-border-color` | `$dropdown-valid-border-color` | Border of the valid field |
| `--super-select-feedback-color` | `$dropdown-feedback-color` | Text of the validity message |
| `--super-select-feedback-font-size` | `$dropdown-feedback-font-size` | Size of the validity message |
| `--super-select-feedback-margin-y` | `$dropdown-feedback-margin-y` | Distance of the message from the field |
| `--super-select-invalid-focus-box-shadow` | `$dropdown-invalid-focus-box-shadow` | Focus ring of the invalid field |
| `--super-select-menu-offset` | `$dropdown-menu-offset` | Distance of the menu from the field |
| `--super-select-menu-viewport-margin` | `$dropdown-menu-viewport-margin` | Margin of the menu from the window edges |
| `--super-select-option-gap` | `$dropdown-option-gap` | Space between label and check mark |
| `--super-select-divider-width` | `$dropdown-divider-width` | Line width |
| `--super-select-close-padding` | `$dropdown-close-padding` | Padding of the close button |
| `--super-select-close-icon-size` | `$dropdown-close-icon-size` | Size of the close icon |
| `--super-select-close-border-radius` | `$dropdown-close-border-radius` | Radius of the close button |
| `--super-select-notice-padding-y` | `$dropdown-notice-padding-y` | Vertical padding of the message |
| `--super-select-notice-padding-x` | `$dropdown-notice-padding-x` | Horizontal padding of the message |
| `--super-select-notice-inset` | `$dropdown-notice-inset` | Distance of the message from the menu edges |
| `--super-select-touch-target-size` | `$dropdown-touch-target-size` | Minimum height of options and buttons on touch |

### Tokens written by the component

Do not set them by hand:

- `--super-select-menu-min-width` and `--super-select-menu-available-height`: width
  of the field and space left in the window, from Popper;
- `--super-select-listbox-max-height` and `--super-select-listbox-min-height`: rows of
  `size` and a minimum of three rows.

## Dropdown classes

| Class | Element |
| --- | --- |
| `super-select`, `super-select-dropdown` | Container |
| `super-select-show` | Container and menu, with the menu open |
| `super-select-disabled` | Container with the `<select>` disabled; disabled options |
| `super-select-show-tick` | Menu and container with the check mark: multiple or `showTick` |
| `super-select-static`, `super-select-mobile` | Container with `display: 'static'` or the native `mobile` menu |
| `super-select-width-fit`, `super-select-width-auto` | Container with `width: 'fit'` or `'auto'` |
| `super-select-sm`, `super-select-lg` | Container with a size |
| `super-select-is-invalid`, `super-select-is-valid` | Container with native validity in error or with the application's `is-invalid`/`is-valid` classes |
| `super-select-native` | The hidden `<select>` |
| `super-select-toggle`, `super-select-value`, `super-select-value-item`, `super-select-caret` | Button, text, single choice, arrow |
| `super-select-placeholder` | Button with no choice (or with an empty value on a single select) |
| `super-select-count`, `super-select-feedback` | Hidden count for the name of the multiple select; validity message |
| `super-select-menu`, `super-select-fit-window`, `super-select-measure` | Menu; menu limited to the window space (`size` `'auto'` or `false`); temporary measurement for `width: 'auto'` |
| `super-select-header`, `super-select-header-text`, `super-select-close`, `super-select-close-icon` | Header |
| `super-select-search`, `super-select-search-input`, `super-select-message`, `super-select-live` | Search, message (no results and remote search states in `data-super-select-state`), announcement region |
| `super-select-remote`, `super-select-menu-field-width` | Remote search host; menu as wide as the field (without `dropdownAutoWidth`) |
| `super-select-clearable`, `super-select-clear-visible`, `super-select-clear`, `super-select-clear-icon` | `allowClear`: host with the button, visible button, button and cross |
| `super-select-tags`, `super-select-tags-field`, `super-select-tags-block`, `super-select-tags-max` | Tags (#8): host, field, block tags (`tags.block`), `maxTags` limit reached (on the host) |
| `super-select-tag-list`, `super-select-tag`, `super-select-tag-text`, `super-select-tag-remove`, `super-select-tag-remove-icon`, `super-select-tag-exists`, `super-select-tags-input` | List, tag, text, button and cross to remove it, duplicate highlight, text field |
| `super-select-autocomplete`, `super-select-autocomplete-block`, `super-select-autocomplete-input`, `super-select-hint` | Autocomplete (#9): host around the field (block-level if the field is), field with a transparent background, hint |
| `super-select-autocomplete-menu`, `super-select-dataset`, `super-select-dataset-<name>`, `super-select-dataset-header`, `super-select-dataset-footer`, `super-select-dataset-pending`, `super-select-dataset-notFound`, `super-select-suggestion`, `super-select-highlight` | Suggestions menu, dataset with its name, template texts, suggestion, highlighted text; `classNames` adds classes without replacing them |
| `super-select-listbox`, `super-select-spacer` | Listbox; spacers of the virtual list |
| `super-select-option`, `super-select-option-label`, `super-select-option-in-group`, `super-select-active`, `super-select-selected` | Option, label, option of a group in the virtual list, active, chosen |
| `super-select-group`, `super-select-group-label`, `super-select-divider` | Group, label, divider |
| `super-select-text`, `super-select-subtext`, `super-select-icon`, `super-select-tick` | Text, subtext, icon, check mark |
| `super-select-actions`, `super-select-action`, `super-select-select-all`, `super-select-deselect-all`, `super-select-done`, `super-select-done-button` | Actions and close button of the multiple select |
| `super-select-notice` | Limit-reached message, with the `super-select-notice` animation |

With `style`, classes are added to the button; with `iconBase` and `tickIcon` the icons use an
icon font instead of the SVGs.

## Accessibility

- **Contrast.** WCAG 2.2 AA verified with axe in both variants, light and dark, with
  the menu open, chosen, disabled and grouped options, search, actions, limit message,
  no-results message and validity message.
  - The text of the validity message is darker than the error color in light mode, lighter
    in dark mode.
  - The subtext of the active option is 90% white.
- **High contrast** (`forced-colors: active`), as in tick-tock-picker#23:
  - icons painted with `ButtonText` and `GrayText`;
  - focus with a `Highlight` outline;
  - active option with `Highlight`/`HighlightText`;
  - chosen options with a mark at the start, disabled ones with `GrayText`;
  - menu border `CanvasText`.
- **Reduced motion.** With `prefers-reduced-motion: reduce` no transitions or
  animations.
- **Touch.** With `pointer: coarse` button, options, actions, close button and search field
  are at least `--super-select-touch-target-size` (44px) tall. Even without touch the
  close button measures 24px.
- **Small window.** The menu is at most as wide as the window minus the margins, and at most
  as tall as the remaining space (with a numeric `size`, the whole window). At 320px it stays
  inside the window and scrolls without horizontal page scrolling.

## Coexistence with the application

With the Bootstrap 5.3 (or 4.6) CSS loaded first, button, menu and options have the same
measurements and colors. The font follows the page font. The application's rules
on the `super-select-*` classes win at equal specificity if
they come after the theme.

## Verification

| Area | Regressions |
| --- | --- |
| Namespace, token fallbacks and cycles, Sass and `pkg:` configuration, encoded SVGs, RTL, reduced motion, `forced-colors`, `pointer: coarse`, documented tokens | [styles.test.js](../tests/unit/styles.test.js) |
| The eight distributed CSS files, light/dark/auto themes also for the external menu, sizes, coexistence with Bootstrap 5.3 and 4.6, tokens at runtime, 320px viewport, touch, reduced motion, forced colors | [styles.spec.js](../tests/browser/styles.spec.js) |
| axe WCAG 2.2 AA in the light and dark variants | [accessibility.spec.js](../tests/browser/accessibility.spec.js) |
| Widths, visible rows, position, `display: 'static'`, menu not clipped | [dropdown.spec.js](../tests/browser/dropdown.spec.js) |

Verification limits:

- coexistence with Bootstrap 4.6 is tested only where the `npm run originals` copy exists,
  so not in CI;
- touch is emulated only on Chromium;
- WebKit emulates `forced-colors` but lacks the mode that `forced-color-adjust` opts out of;
- reference screenshots are not in the suite: look comparisons are done in the
  comparison page with bootstrap-select (see the project context).
