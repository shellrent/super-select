---
title: Demos
outline: [2, 2]
---

<script setup>
import { nextTick, onBeforeUnmount, onMounted } from 'vue'
import { SuperSelect, init } from '../js/index.esm.js'
import { installDemoApi } from './demo-api.js'

// The fields are rendered on the client only (<ClientOnly>), then initialized from
// their data-super-select attributes with init(), as for content added after the page
// load. Leaving the page disposes every instance and restores fetch.
let restore = null
const root = () => document.querySelector('.demos')
const outputs = []

onMounted(async () => {
  restore = installDemoApi()
  await nextTick()
  init(root())
  new SuperSelect('#demo-typeahead', {
    autocomplete: {
      remote: { url: '/demo-api/typeahead/%QUERY', wildcard: '%QUERY', delay: 300, transform: response => response.cities },
      templates: {
        suggestion: city => Object.assign(document.createElement('span'), { textContent: `📍 ${city}` }),
        pending: 'Searching…'
      }
    }
  })
  new SuperSelect('#demo-tag-suggestions', {
    tags: { itemValue: 'value', itemText: 'text', freeInput: false },
    autocomplete: { remote: { url: '/demo-api/tags/%QUERY', wildcard: '%QUERY', delay: 300, transform: response => response.regions } }
  })
  // Every demo shows the value that the form would send.
  for (const field of root().querySelectorAll('select, input[name]')) {
    const output = root().querySelector(`output[for="${field.id}"]`)
    if (!output) continue
    const show = () => {
      output.value = field.multiple ? [...field.selectedOptions].map(option => option.value).join(', ') : field.value
    }
    field.addEventListener('change', show)
    outputs.push(() => field.removeEventListener('change', show))
    show()
  }
})

onBeforeUnmount(() => {
  for (const remove of outputs.splice(0)) remove()
  for (const field of root()?.querySelectorAll('select, input') ?? []) {
    SuperSelect.getInstance(field)?.dispose()
  }
  restore?.()
})
</script>

# Demos

Every field below is a real Super Select instance, with the default theme in light or
dark mode as the site. The remote searches and suggestions are answered in your browser:
there is no server behind this page. The value under each field is the one the form
would send.

<ClientOnly>
<div class="demos">

## Dropdown

A `<select>` with live search, groups, subtext, HTML content and a disabled option, like
bootstrap-select.

<div class="demo">
  <label for="demo-country">Country</label>
  <select id="demo-country" name="country" title="Choose a country" data-super-select data-super-select-live-search data-super-select-show-tick>
    <optgroup label="Europe">
      <option value="it" data-super-select-subtext="IT">Italy</option>
      <option value="fr" data-super-select-content="<strong>France</strong> <small>FR</small>">France</option>
      <option value="de" disabled>Germany</option>
    </optgroup>
    <option data-super-select-divider></option>
    <optgroup label="America">
      <option value="us">United States</option>
      <option value="br">Brazil</option>
    </optgroup>
  </select>
  <output for="demo-country"></output>
</div>

```html
<select name="country" title="Choose a country" data-super-select data-super-select-live-search data-super-select-show-tick>
  <optgroup label="Europe">
    <option value="it" data-super-select-subtext="IT">Italy</option>
    <option value="fr" data-super-select-content="<strong>France</strong> <small>FR</small>">France</option>
    <option value="de" disabled>Germany</option>
  </optgroup>
  …
</select>
```

## Multiple dropdown

"Select all" and "Deselect all", at most three choices, the count when more than two are
chosen and a close button.

<div class="demo">
  <label for="demo-services">Services</label>
  <select id="demo-services" name="services[]" multiple data-super-select data-super-select-actions-box data-super-select-live-search data-super-select-max-options="3" data-super-select-selected-text-format="count > 2" data-super-select-done-button>
    <optgroup label="Web">
      <option value="hosting" selected>Hosting</option>
      <option value="domain">Domain</option>
      <option value="mail">Mail</option>
    </optgroup>
    <optgroup label="Server">
      <option value="vps">VPS</option>
      <option value="dedicated">Dedicated server</option>
      <option value="cloud">Cloud</option>
    </optgroup>
  </select>
  <output for="demo-services"></output>
</div>

```html
<select name="services[]" multiple data-super-select data-super-select-actions-box data-super-select-live-search
  data-super-select-max-options="3" data-super-select-selected-text-format="count > 2" data-super-select-done-button>
  …
</select>
```

## Remote search

The options come from the server while you type, ten per page, with a button to clear the
choice, like select2. Try "a", then scroll the results.

<div class="demo">
  <label for="demo-city">City</label>
  <select id="demo-city" name="city" title="Search for a city" data-super-select data-super-select-allow-clear data-super-select-minimum-input-length="1" data-super-select-remote='{"url": "/demo-api/cities-paged", "delay": 250, "cache": true}'></select>
  <output for="demo-city"></output>
</div>

```html
<select name="city" title="Search for a city" data-super-select data-super-select-allow-clear
  data-super-select-minimum-input-length="1"
  data-super-select-remote='{"url": "/cities", "delay": 250, "cache": true}'></select>
<!-- GET /cities?term=…&page=… answers { "results": [{ "id", "text" }], "pagination": { "more" } } -->
```

## Tags

Type and confirm with Enter, comma or space; the value is a comma-separated string, like
bootstrap-tagsinput.

<div class="demo">
  <label for="demo-labels">Labels</label>
  <input id="demo-labels" name="labels" value="web,mail" data-super-select data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true, "maxTags": 6}'>
  <output for="demo-labels"></output>
</div>

```html
<input name="labels" value="web,mail" data-super-select
  data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true, "maxTags": 6}'>
```

## Tags with suggestions

Tags chosen only from remote suggestions, as objects with a value and a text. Try "to".

<div class="demo">
  <label for="demo-tag-suggestions">Regions</label>
  <input id="demo-tag-suggestions" name="regions">
  <output for="demo-tag-suggestions"></output>
</div>

```js
new SuperSelect('#regions', {
  tags: { itemValue: 'value', itemText: 'text', freeInput: false },
  autocomplete: {
    remote: { url: '/regions/%QUERY', wildcard: '%QUERY', delay: 300, transform: response => response.regions }
  }
})
```

## Autocomplete

Suggestions for a text field from local data, with the hint and the highlight, like
typeahead.js. Try "B".

<div class="demo">
  <label for="demo-local">City (local data)</label>
  <input id="demo-local" class="form-field" name="local" data-super-select data-super-select-autocomplete='{"local": ["Bari", "Bergamo", "Bologna", "Bolzano", "Brescia", "Cagliari", "Catania", "Florence", "Genoa", "Milan", "Naples", "Palermo", "Rome", "Turin", "Venice", "Verona"], "highlight": true}'>
  <output for="demo-local"></output>
</div>

Data downloaded once and kept in `localStorage` (`prefetch`), and remote suggestions with
a template:

<div class="demo">
  <label for="demo-prefetch">City (prefetched)</label>
  <input id="demo-prefetch" class="form-field" name="prefetch" data-super-select data-super-select-autocomplete='{"prefetch": {"url": "/demo-api/prefetch", "cacheKey": "super-select-demo-cities"}}'>
  <output for="demo-prefetch"></output>
  <label for="demo-typeahead">City (remote, with a template)</label>
  <input id="demo-typeahead" class="form-field" name="typeahead">
  <output for="demo-typeahead"></output>
</div>

```js
new SuperSelect('#city', {
  autocomplete: {
    remote: { url: '/cities/%QUERY', wildcard: '%QUERY', delay: 300, transform: response => response.cities },
    templates: {
      suggestion: city => Object.assign(document.createElement('span'), { textContent: `📍 ${city}` }),
      pending: 'Searching…'
    }
  }
})
```

</div>
</ClientOnly>

The options, events and methods of every mode are in the
[component contract](/docs/component-contract); keyboard and mouse behavior in the
[interaction contract](/docs/interaction-contract).
