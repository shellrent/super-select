// Comparison page (development only): the same fields with an original plugin, loaded
// from .cache/originals/ (`npm run originals`), and with Super Select. The originals are
// never imported by the library; this page loads them as plain scripts, in an iframe of
// their own, together with jQuery 3.7.1 and Bootstrap 4.6.2.
const ORIGINALS = '/.cache/originals'
const jquery = `${ORIGINALS}/jquery@3.7.1/dist/jquery.js`
const bootstrap = {
  styles: [`${ORIGINALS}/bootstrap@4.6.2/dist/css/bootstrap.css`],
  scripts: [`${ORIGINALS}/bootstrap@4.6.2/dist/js/bootstrap.bundle.js`]
}
const cities = ['Bologna', 'Firenze', 'Genova', 'Milano', 'Napoli', 'Palermo', 'Roma', 'Torino', 'Venezia', 'Verona']

export const scenarios = {
  'bootstrap-select': {
    title: 'Tendina (bootstrap-select 1.13.14)',
    original: {
      styles: [...bootstrap.styles, `${ORIGINALS}/bootstrap-select@1.13.14/dist/css/bootstrap-select.css`],
      scripts: [jquery, ...bootstrap.scripts, `${ORIGINALS}/bootstrap-select@1.13.14/dist/js/bootstrap-select.js`,
        `${ORIGINALS}/bootstrap-select@1.13.14/dist/js/i18n/defaults-it_IT.js`],
      markup: `
        <label for="single">Paese</label>
        <select id="single" class="selectpicker" data-live-search="true" title="Scegli un paese">
          <optgroup label="Europa">
            <option value="it" data-subtext="IT" data-tokens="italia roma">Italia</option>
            <option value="fr" data-content="<strong>Francia</strong> <small>FR</small>">Francia</option>
            <option value="de" disabled>Germania</option>
          </optgroup>
          <option data-divider="true"></option>
          <optgroup label="America">
            <option value="us">Stati Uniti</option>
            <option value="br">Brasile</option>
          </optgroup>
        </select>
        <label for="multiple">Servizi</label>
        <select id="multiple" class="selectpicker" multiple data-actions-box="true" data-selected-text-format="count > 2">
          <option value="hosting" selected>Hosting</option>
          <option value="domain">Dominio</option>
          <option value="mail">Posta</option>
          <option value="vps">VPS</option>
        </select>`
    },
    superSelect: `
      <label for="single">Paese</label>
      <select id="single" data-super-select data-super-select-live-search title="Scegli un paese">
        <optgroup label="Europa">
          <option value="it" data-super-select-subtext="IT" data-super-select-tokens="italia roma">Italia</option>
          <option value="fr" data-super-select-content="<strong>Francia</strong> <small>FR</small>">Francia</option>
          <option value="de" disabled>Germania</option>
        </optgroup>
        <option data-super-select-divider="true"></option>
        <optgroup label="America">
          <option value="us">Stati Uniti</option>
          <option value="br">Brasile</option>
        </optgroup>
      </select>
      <label for="multiple">Servizi</label>
      <select id="multiple" multiple data-super-select data-super-select-actions-box data-super-select-selected-text-format="count > 2">
        <option value="hosting" selected>Hosting</option>
        <option value="domain">Dominio</option>
        <option value="mail">Posta</option>
        <option value="vps">VPS</option>
      </select>`
  },
  select2: {
    title: 'Ricerca remota (select2 4.0.13)',
    original: {
      styles: [...bootstrap.styles, `${ORIGINALS}/select2@4.0.13/dist/css/select2.css`],
      scripts: [jquery, `${ORIGINALS}/select2@4.0.13/dist/js/select2.full.js`, `${ORIGINALS}/select2@4.0.13/dist/js/i18n/it.js`],
      // The simulated routes of the development server (examples/mock-api.mjs), with the
      // configuration of the Manager: ?term= and [{id, text, html}].
      markup: `
        <label for="remote">Città</label>
        <select id="remote" style="width: 100%"><option></option></select>
        <label for="remote-multiple">Città, multipla con paginazione</label>
        <select id="remote-multiple" multiple style="width: 100%"><option value="31" selected>Roma</option></select>`,
      init: $ => {
        $('#remote').select2({
          language: 'it', placeholder: 'Cerca una città', allowClear: true,
          ajax: { url: '/examples/api/cities', dataType: 'json', delay: 300, processResults: data => ({ results: data }) },
          templateResult: item => item.html ?? item.text,
          escapeMarkup: markup => markup
        })
        $('#remote-multiple').select2({
          language: 'it', minimumInputLength: 1,
          ajax: { url: '/examples/api/cities-paged', dataType: 'json', delay: 250, cache: true }
        })
      }
    },
    superSelect: `
      <label for="remote">Città</label>
      <select id="remote" title="Cerca una città" data-super-select data-super-select-allow-clear
        data-super-select-remote='{"url": "/examples/api/cities", "delay": 300}'></select>
      <label for="remote-multiple">Città, multipla con paginazione</label>
      <select id="remote-multiple" multiple data-super-select data-super-select-minimum-input-length="1"
        data-super-select-remote='{"url": "/examples/api/cities-paged", "delay": 250, "cache": true}'><option value="31" selected>Roma</option></select>`
  },
  'bootstrap-tagsinput': {
    title: 'Tag (bootstrap-tagsinput 0.7.1)',
    original: {
      styles: [...bootstrap.styles, `${ORIGINALS}/bootstrap-tagsinput@0.7.1/dist/bootstrap-tagsinput.css`],
      scripts: [jquery, `${ORIGINALS}/bootstrap-tagsinput@0.7.1/dist/bootstrap-tagsinput.js`],
      // The default class of the tags (label label-info) belongs to Bootstrap 3: with
      // Bootstrap 4 the tags use its badges, as the Manager does with tagClass.
      markup: `
        <label for="tags">Etichette</label>
        <input id="tags" value="priorità,rinnovo">
        <label for="tags-manager">Come il Manager: Invio, virgola e spazio, al massimo 4</label>
        <input id="tags-manager" value="web,mail">
        <label for="tags-select">Su una select multipla</label>
        <select id="tags-select" multiple><option value="hosting" selected>hosting</option><option value="mail">mail</option></select>`,
      init: $ => {
        const tagClass = () => 'badge badge-info'
        $('#tags, #tags-select').tagsinput({ tagClass })
        $('#tags-manager').tagsinput({ tagClass, confirmKeys: [13, 44, 32], trimValue: true, maxTags: 4 })
      }
    },
    superSelect: `
      <label for="tags">Etichette</label>
      <input id="tags" value="priorità,rinnovo" data-super-select data-super-select-tags>
      <label for="tags-manager">Come il Manager: Invio, virgola e spazio, al massimo 4</label>
      <input id="tags-manager" value="web,mail" data-super-select data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true, "maxTags": 4}'>
      <label for="tags-select">Su una select multipla</label>
      <select id="tags-select" multiple data-super-select data-super-select-tags><option value="hosting" selected>hosting</option><option value="mail">mail</option></select>`
  },
  'typeahead.js': {
    title: 'Autocompletamento (typeahead.js 0.11.1)',
    original: {
      styles: [...bootstrap.styles],
      scripts: [jquery, `${ORIGINALS}/typeahead.js@0.11.1/dist/typeahead.bundle.js`],
      markup: `
        <label for="autocomplete">Città</label>
        <input id="autocomplete" class="form-control" autocomplete="off">
        <label for="autocomplete-prefetch">Città da prefetch</label>
        <input id="autocomplete-prefetch" class="form-control" autocomplete="off">`,
      init: $ => {
        const { Bloodhound } = window
        const engine = new Bloodhound({ local: cities, datumTokenizer: Bloodhound.tokenizers.whitespace, queryTokenizer: Bloodhound.tokenizers.whitespace })
        $('#autocomplete').typeahead({ hint: true, highlight: true, minLength: 1 }, { name: 'cities', source: engine })
        // The same route of the development server (examples/mock-api.mjs).
        const prefetch = new Bloodhound({ prefetch: '/examples/api/prefetch', datumTokenizer: Bloodhound.tokenizers.whitespace, queryTokenizer: Bloodhound.tokenizers.whitespace })
        $('#autocomplete-prefetch').typeahead({ hint: true, highlight: true }, { name: 'all', source: prefetch })
      }
    },
    superSelect: `
      <label for="autocomplete">Città</label>
      <input id="autocomplete" class="form-control" data-super-select data-super-select-autocomplete='{"local": ${JSON.stringify(cities)}, "highlight": true}'>
      <label for="autocomplete-prefetch">Città da prefetch</label>
      <input id="autocomplete-prefetch" class="form-control" data-super-select data-super-select-autocomplete='{"prefetch": "/examples/api/prefetch", "highlight": true}'>`
  }
}

export const DEFAULT_SCENARIO = 'bootstrap-select'

export const scenarioFromLocation = () => {
  const name = new URLSearchParams(location.search).get('plugin')
  return Object.hasOwn(scenarios, name) ? name : DEFAULT_SCENARIO
}
