# Guida di migrazione dai plugin originali

Questa guida traduce in Super Select le chiamate di bootstrap-select 1.13.14, select2
4.0.13, bootstrap-tagsinput 0.7.1, typeahead.js 0.11.1 con Bloodhound e dell'autocomplete
di jQuery UI. Ogni riga del [documento dei requisiti](feature-parity.md) ha qui una
corrispondenza o una differenza annotata. Il comportamento completo è nei contratti del
[componente](component-contract.md), dell'[interazione](interaction-contract.md), del
[ciclo di vita](lifecycle-contract.md) e del [tema](style-contract.md).

Super Select è **un solo componente** con quattro modalità, scelte dall'elemento e dalle
opzioni: una `<select>` è una tendina, con `remote` una ricerca remota, un `<input>` o una
`<select multiple>` con `tags` un campo con tag, un `<input>` con `autocomplete` un campo
con suggerimenti. Si usa in tre modi equivalenti:

- **HTML:** `data-super-select` attiva il componente, gli attributi `data-super-select-*`
  e `data-super-select-config` (JSON) lo configurano. L'attivazione è automatica al
  `DOMContentLoaded`; per il contenuto caricato dopo c'è `init(root)`.
- **API nativa:** `new SuperSelect(elemento, opzioni)`, `SuperSelect.getInstance(elemento)`
  e `SuperSelect.getOrCreateInstance(elemento, opzioni)`, poi i metodi dell'istanza.
- **jQuery:** caricando l'adapter facoltativo (`@shellrent-library/super-select/jquery` o
  il bundle `super-select.jquery.bundle.js`) il plugin `$.fn.superSelect` si registra da
  solo e gli eventi arrivano anche ai gestori jQuery.

## Regole generali

| Originale | Super Select |
| --- | --- |
| `$(el).plugin(opzioni)` | `$(el).superSelect(opzioni)` oppure `new SuperSelect(el, opzioni)` |
| `$(el).plugin('metodo', argomenti)` | `$(el).superSelect('metodo', argomenti)` oppure `SuperSelect.getInstance(el).metodo(argomenti)` |
| `$(el).plugin(opzioni)` chiamato di nuovo su un elemento già attivo | Le opzioni **non** si applicano; per cambiarle `$(el).superSelect('update', opzioni)` o `instance.update(opzioni)`. bootstrap-select le univa in silenzio, select2 ricreava il componente |
| Getter (`val`, `data`, `items`, `input`) | Valore del **primo** elemento, come `.val()` di jQuery (gli originali restituivano quello dell'ultimo); `undefined` su una collezione vuota. Gli altri metodi restituiscono l'oggetto jQuery |
| `destroy` | `dispose`: rimette l'elemento com'era. I gestori di eventi della pagina restano registrati (bootstrap-select e select2 toglievano quelli del loro namespace) |
| `data-*` del plugin (`data-live-search`, `data-content`…) | `data-super-select-*` con lo stesso nome in kebab-case: `liveSearch` ↔ `data-super-select-live-search`. Nessun alias degli attributi originali |
| Evento `<nome>.bs.select`, `select2:<nome>`, `itemAdded`, `typeahead:<nome>` | Evento `<nome>.super-select`, emesso sull'elemento e che risale il DOM |
| Dati dell'evento come argomenti del gestore (`e, clickedIndex, isSelected, previousValue`) o in `e.params` | Proprietà dell'evento (`event.reason`, `event.previousValue`…); ai gestori jQuery anche come secondo argomento, `(event, payload)`. Il `data` di `select`/`unselect`/`clear` si legge da `payload.data`, perché jQuery usa `event.data` per i dati di `.on()` |
| Eventi "prima" annullabili con `e.preventDefault()` | Uguale, dai gestori jQuery e da quelli nativi |
| Testi con le opzioni `*Text` e `language` | Dizionari italiano e inglese (`locale`) e l'opzione `labels`, chiave per chiave; le opzioni `*Text` di bootstrap-select restano |
| `change` di jQuery (`trigger('change')`) dopo aver cambiato il valore da script | Uguale: Super Select ascolta il `change` nativo. In alternativa `val(valore)`, che lancia anche `input` e `change` |

Tutto il codice di esempio con jQuery vale identico senza jQuery: basta sostituire
`$(el).superSelect('metodo', …)` con `SuperSelect.getOrCreateInstance(el).metodo(…)` e
`.on('evento.super-select', …)` con `addEventListener('evento.super-select', …)`.

## Tendina (bootstrap-select)

### Attivazione

```html
<!-- Prima -->
<select class="selectpicker" data-live-search="true" data-none-selected-text="Scegli">…</select>
<script>$('.selectpicker').selectpicker({ actionsBox: true })</script>

<!-- Dopo: solo HTML -->
<select data-super-select data-super-select-live-search data-super-select-actions-box
  data-super-select-none-selected-text="Scegli">…</select>
```

```js
// Dopo: da JavaScript
$('select.my-field').superSelect({ liveSearch: true, actionsBox: true }) // jQuery
SuperSelect.getOrCreateInstance(element, { liveSearch: true, actionsBox: true }) // nativo
```

### Opzioni

Le opzioni hanno i nomi di bootstrap-select; come attributo diventano
`data-super-select-<nome-in-kebab-case>`.

| bootstrap-select | Super Select |
| --- | --- |
| `noneSelectedText`, `noneResultsText`, `countSelectedText`, `maxOptionsText`, `selectAllText`, `deselectAllText`, `doneButtonText` | Stessi nomi; senza, i testi di `labels` nella lingua di `locale`. `noneResultsText` accetta `{0}` e `{query}`, sempre inserito come testo |
| `doneButton`, `multipleSeparator`, `size`, `title`, `selectedTextFormat`, `width`, `container`, `hideDisabled`, `showSubtext`, `showIcon`, `showContent`, `dropupAuto`, `header`, `liveSearch`, `liveSearchPlaceholder`, `liveSearchStyle`, `actionsBox`, `maxOptions`, `selectOnTab`, `dropdownAlignRight`, `windowPadding`, `virtualScroll`, `mobile`, `sanitize`, `sanitizeFn` | Stessi nomi e valori |
| `liveSearchNormalize` | Stesso nome, ma **attivo di default**: la ricerca ignora gli accenti. `false` per il comportamento originale |
| `liveSearchStyle: 'startsWith'` | Ogni parola di `data-super-select-tokens` vale da sola (nell'originale solo l'inizio dell'intero attributo) |
| `style`, `styleBase` | Il bottone ha già l'aspetto di un campo del form (`.form-control`, non `btn-light`); `style` aggiunge classi, `styleBase` non esiste. Classi come `btn-select` non servono più |
| `iconBase`, `tickIcon`, `showTick` | Stessi nomi; senza `tickIcon` la spunta è l'SVG del tema |
| `template.caret` | Freccia SVG del tema, sostituibile con la variabile Sass `$dropdown-caret-icon` |
| `whiteList` | `allowList`, come in Bootstrap 5; sostituisce la lista predefinita. Le tre opzioni del sanitizer si impostano solo da JavaScript |
| `display` (Popper 1) | `display: false` (predefinito, Popper 2 con strategia `fixed` e top layer) o `'static'` |
| `container: 'body'` per uscire da modali e tabelle | Di solito non serve: il menu sta nel top layer e non viene tagliato da modali, tabelle e `overflow` |
| `size: false` | Il menu resta comunque dentro la finestra e scorre |
| Taglia del campo (`input-sm`, `form-control-lg`…) | Classi di taglia di Bootstrap lette come l'originale, oppure `fieldSize: 'sm'` o `'lg'` |
| `mobile` | Solo sui dispositivi touch (`pointer: coarse`) |

`actionsBox` e `selectAll()` rispettano `maxOptions` e i limiti dei gruppi (l'originale li
ignorava); `Ctrl`+`A` sceglie o toglie tutte le option visibili.

### Attributi delle option e dei gruppi

| bootstrap-select | Super Select |
| --- | --- |
| `data-content` | `data-super-select-content` (HTML passato dal sanitizer) |
| `data-subtext`, `data-icon`, `data-tokens`, `data-divider` | `data-super-select-subtext`, `-icon`, `-tokens`, `-divider` |
| `title`, `class`, `style`, `disabled` dell'option | Invariati |
| `optgroup` con `label`, `disabled` | Invariati |
| `optgroup` con `data-max-options`, `data-subtext`, `data-icon` | `data-super-select-max-options`, `-subtext`, `-icon` |
| Attributi `data-*` della `<select>` | `data-super-select-*`, oppure un JSON in `data-super-select-config` |

### Metodi

| bootstrap-select | jQuery | API nativa | Note |
| --- | --- | --- | --- |
| `.selectpicker('val')` | `.superSelect('val')` | `instance.val()` | Stringa o elenco |
| `.selectpicker('val', valore)` | `.superSelect('val', valore)` | `instance.val(valore)` | Lancia anche `input` e `change` nativi (l'originale solo `changed`) |
| `selectAll`, `deselectAll` | Stessi nomi | Stessi nomi | Rispettano i limiti |
| `render`, `refresh` | Stessi nomi | Stessi nomi | `refresh` non rilegge gli attributi `data-super-select-*`: per le opzioni c'è `update` |
| `setStyle(classi, 'add'/'remove')`, `mobile`, `toggle` | Stessi nomi | Stessi nomi | |
| `show`, `hide` | Stessi nomi | Stessi nomi | **Aprono e chiudono il menu**; nell'originale mostravano e nascondevano l'intero campo. Per nascondere il campo si usa il CSS |
| `destroy` | `dispose` | `dispose()` | |
| — | `update`, `enable`, `disable`, `focus`, `data` | Stessi nomi | Non esistevano |

### Eventi

| bootstrap-select | Super Select | Payload |
| --- | --- | --- |
| `show.bs.select`, `shown.bs.select`, `hide.bs.select`, `hidden.bs.select` | `show`, `shown`, `hide`, `hidden` `.super-select` | `relatedTarget` e anche `reason` |
| `loaded.bs.select`, `rendered.bs.select`, `refreshed.bs.select` | `loaded`, `rendered`, `refreshed` | |
| `changed.bs.select` (`e, clickedIndex, isSelected, previousValue`) | `changed.super-select` | `clickedIndex`, `isSelected`, `previousValue`; dai gestori jQuery anche `(event, payload)` |
| `maxReached.bs.select`, `maxReachedGrp.bs.select` | `maxReached`, `maxReachedGrp` | |
| `change` nativo | Uguale, preceduto da `input` | |

### Interazione

Tastiera, clic fuori, campo disabilitato, validazione (`required`, classi `is-invalid`),
taglie e menu dentro modali e tabelle funzionano senza codice. Le differenze:

- il focus resta sul bottone (combobox ARIA con `aria-activedescendant`), invece di passare
  al menu; a menu chiuso le frecce aprono senza spostare l'option attiva;
- il menu aperto si chiude se il campo viene tolto dalla pagina o disabilitato;
- il nome del bottone include il numero di scelte, e il limite raggiunto viene annunciato;
- nella lista virtuale i gruppi sono etichette seguite dalle option rientrate;
- il pulsante di chiusura dice "Fatto"/"Done" (nell'originale "Close");
- l'option attiva è `#0069d9`, per il contrasto AA.

## Ricerca remota (select2)

```js
// Prima
$('select').select2({
  ajax: { url: '/customers/search', dataType: 'json', delay: 300, cache: true,
    processResults: data => ({ results: data }) },
  placeholder: 'Cerca', allowClear: true, minimumInputLength: 2
})

// Dopo
$('select').superSelect({
  remote: { url: '/customers/search', delay: 300, cache: true },
  title: 'Cerca', allowClear: true, minimumInputLength: 2
})
```

```html
<!-- Dopo, solo HTML -->
<select name="customer" title="Cerca" data-super-select data-super-select-allow-clear
  data-super-select-minimum-input-length="2"
  data-super-select-remote='{"url": "/customers/search", "delay": 300, "cache": true}'></select>
```

### Opzioni

| select2 | Super Select | Note |
| --- | --- | --- |
| `ajax.url`, `ajax.delay`, `ajax.data`, `ajax.processResults`, `ajax.cache`, `ajax.transport` | `remote.url`, `remote.delay`, `remote.data`, `remote.processResults`, `remote.cache`, `remote.transport` | `fetch` con `AbortController` invece di `$.ajax`; `cache` tiene i risultati in memoria per istanza; `transport(request, success, failure)` riceve la richiesta già pronta |
| `ajax.dataType` | — | Solo JSON |
| `ajax` header e `xhrFields` | `remote.headers`, `remote.credentials`, `remote.method` | `X-Requested-With: XMLHttpRequest` si aggiunge da solo alle richieste della stessa origine, come faceva jQuery: le rotte `ajax*` del Manager funzionano senza cambiamenti |
| `processResults` per una risposta che è già un elenco | Non serve: un elenco `[{ id, text }]` è accettato così com'è | |
| Parametri `term`, `q`, `_type`, `page` | Uguali; `term` c'è sempre, anche vuoto all'apertura | |
| Bloodhound `wildcard`, `rateLimitBy`, `prepare` | `remote.wildcard`, `remote.rateLimitBy`, `remote.prepare` | Validi anche qui |
| Paginazione con `pagination.more` | Uguale | Il messaggio "carico altri risultati" è sotto il listbox |
| `minimumInputLength`, `maximumInputLength` | Stessi nomi | |
| `minimumResultsForSearch` | Stesso nome | Vale nella tendina con `liveSearch`; nella ricerca remota il campo di ricerca c'è sempre |
| `placeholder` | `title` (anche l'attributo `title` della `<select>`) | |
| `allowClear` | Stesso nome | Anche nella tendina |
| `maximumSelectionLength` | `maxOptions` | Al limite i risultati restano visibili con il messaggio, per poter togliere una scelta |
| `templateResult`, `templateSelection` | Stessi nomi | L'HTML restituito passa sempre dal sanitizer; anche nella tendina |
| `escapeMarkup` | — | Non serve: il testo è sempre testo, l'HTML (`html` dei risultati, template) è sempre ripulito. Un risultato `{ id, text, html }` mostra `html` senza template |
| `matcher`, `sorter` | Stessi nomi | Per i dati locali; `matcher(params, data)` restituisce vero o falso per ogni option |
| `data` | `data` (attributo `data-super-select-data`) | Anche nella tendina |
| `tags`, `createTag`, `insertTag`, `tokenSeparators`, `tokenizer` | Nel gruppo `tags`: `tags.createTag`, `tags.insertTag`, `tags.tokenSeparators`, `tags.tokenizer` | Nella modalità tag le scelte sono chip |
| `closeOnSelect`, `selectOnClose`, `scrollAfterSelect` | Stessi nomi | Anche nella tendina; `closeOnSelect` di default segue l'originale di ogni modalità |
| `dropdownParent` | `container` | Il top layer lo rende di rado necessario, anche nelle modali |
| `width`, `dropdownAutoWidth` | Stessi nomi | `width` con i valori di bootstrap-select (`'100%'`, `'auto'`, `'fit'`) |
| `language` | `locale` e `labels` | Dizionari italiano e inglese inclusi |
| `dir`, `disabled`, `multiple` | Attributi della `<select>` | |
| `theme` | Tema di Super Select (`data-super-select-theme`, variante Bootstrap) | |
| `debug` | — | Non serve |

### Metodi ed eventi

| select2 | jQuery | API nativa | Note |
| --- | --- | --- | --- |
| `.select2('open')`, `('close')`, `('destroy')` | `.superSelect('show')`, `('hide')`, `('dispose')` | `show()`, `hide()`, `dispose()` | |
| `.select2('data')` | `.superSelect('data')` | `data()` | Elenco di `{ id, text, … }` con i campi aggiuntivi del risultato, anche sulla singola |
| `$(el).append(new Option(…)).trigger('change')` | Uguale | Uguale | Oppure `render()` |
| `$(el).val(valore).trigger('change')` | Uguale, o `.superSelect('val', valore)` | `val(valore)` | |
| `select2:opening`, `open`, `closing`, `close` | `show`, `shown`, `hide`, `hidden` `.super-select` | | Modello di Bootstrap: prima (annullabile) e dopo |
| `select2:selecting`, `select` (`e.params.data`) | `select`, `selected` (`event.data`, o `payload.data` in jQuery) | | `select` è annullabile |
| `select2:unselecting`, `unselect` | `unselect`, `unselected` | | |
| `select2:clearing`, `clear` | `clear`, `cleared` | | `data`: gli oggetti tolti |
| — | `request` (annullabile), `response`, `requestAbort`, `requestError` | | Le richieste; select2 non aveva eventi |

Altre differenze: la chiusura del menu annulla la richiesta in corso; "Seleziona tutto" e
il menu nativo di `mobile` non valgono nella ricerca remota.

## Tag (bootstrap-tagsinput)

```html
<!-- Prima -->
<input data-role="tagsinput" value="web,mail">

<!-- Dopo -->
<input name="labels" value="web,mail" data-super-select
  data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true}'>
```

```js
// Prima
$('input').tagsinput({ maxTags: 5, confirmKeys: [13, 44, 32] })
// Dopo
$('input').superSelect({ tags: { maxTags: 5, confirmKeys: ['Enter', ',', ' '] } })
```

### Opzioni

| bootstrap-tagsinput | Super Select (`tags.*`) | Note |
| --- | --- | --- |
| `tagClass` (stringa o funzione) | `tagClass` | Le classi si aggiungono a `super-select-tag` |
| `itemValue`, `itemText`, `itemTitle` | Stessi nomi | Nomi di campo o funzioni; senza, un oggetto dà `value` o `id` e `text` o `label` (l'originale sollevava un errore) |
| `freeInput` | `freeInput` | Con gli oggetti il testo libero richiede `createTag` |
| `addOnBlur`, `maxTags`, `maxChars`, `trimValue`, `allowDuplicates`, `cancelConfirmKeysOnEmpty`, `onTagExists`, `delimiter`, `delimiterRegex` | Stessi nomi | `maxTags` annuncia il limite ed emette `maxReached`; l'evidenziazione di `onTagExists` rispetta `prefers-reduced-motion` |
| `confirmKeys` con i codici dei tasti (`[13, 44, 188, 32]`) | `confirmKeys` con i valori di `KeyboardEvent.key` (`['Enter', ',', ' ']`) | Default `['Enter', ',']`; Invio non invia il form |
| `typeahead`, `typeaheadjs` | `autocomplete` (vedi sotto) | Un suggerimento diventa un tag; con `freeInput: false` solo dai suggerimenti |
| Valori iniziali (`value`, `data-tagsvalues` nel Manager) | Il valore dell'elemento, oppure `tags.items` (valori o oggetti) | Il reset del form li ripristina |
| Tag in blocco (`setBlockTags` nel Manager) | `tags.block` | |
| — | `tokenSeparators`, `tokenizer`, `createTag`, `insertTag` | Da select2 |
| Su `<select multiple>` | Uguale | I tag iniziali sono le option scelte (l'originale le sceglieva tutte); togliere un tag deseleziona la sua option |

### Metodi ed eventi

| bootstrap-tagsinput | jQuery | API nativa | Note |
| --- | --- | --- | --- |
| `.tagsinput('add', item)`, `('remove', item)`, `('removeAll')` | `.superSelect('add', item)`, … | `add(item)`, `remove(item)`, `removeAll()` | `remove` accetta l'elemento o il valore; `removeAll` emette gli eventi di ogni tag |
| `.tagsinput('items')` | `.superSelect('items')` | `items()` | Copia degli elementi |
| `.tagsinput('input')` | `.superSelect('input')` | `input()` | Restituisce l'elemento DOM, non un oggetto jQuery: `$(… 'input')` per usarlo con jQuery |
| `.tagsinput('focus')`, `('refresh')`, `('destroy')` | `focus`, `refresh`, `dispose` | Stessi nomi | `refresh` rilegge anche il valore dell'elemento |
| `beforeItemAdd`, `itemAdded` | `tagAdd` (annullabile), `tagAdded` `.super-select` | | `item`, `reason` |
| `beforeItemRemove`, `itemRemoved` | `tagRemove` (annullabile), `tagRemoved` | | |
| `itemAddedOnInit` | `tagAdded` con `initial: true` | | |

Differenze dell'interazione: le frecce spostano il focus sui pulsanti dei tag, dove
`Backspace` e `Canc` li tolgono, invece di spostare il campo di testo tra i tag; i nuovi
tag vanno in fondo (o dove dice `insertTag`); `Backspace` toglie l'ultimo tag solo a campo
vuoto; i pulsanti hanno un nome ("Rimuovi …") e non sono nella sequenza di tabulazione; il
testo incollato con separatori, anche gli a capo, diventa più tag; aggiunte, rimozioni,
duplicati e limite sono annunciati.

## Autocompletamento (typeahead.js e Bloodhound, autocomplete di jQuery UI)

Le opzioni di typeahead e, per ogni dataset, quelle di Bloodhound stanno nel gruppo
`autocomplete`: non si crea un oggetto `Bloodhound`. Con un solo dataset le sue opzioni
stanno direttamente nel gruppo; con più dataset in `autocomplete.datasets`.

```js
// Prima
$('input').typeahead({ minLength: 2, highlight: true, hint: true }, {
  display: 'label', limit: 10,
  source: new Bloodhound({
    datumTokenizer: Bloodhound.tokenizers.obj.whitespace('label'),
    queryTokenizer: Bloodhound.tokenizers.whitespace,
    remote: { url: '/cities/%QUERY', wildcard: '%QUERY', rateLimitWait: 150,
      transform: response => response.data }
  })
})

// Dopo
$('input').superSelect({ autocomplete: {
  minLength: 2, highlight: true, hint: true, display: 'label', limit: 10,
  datumTokenizer: { type: 'whitespace', keys: ['label'] },
  remote: { url: '/cities/%QUERY', wildcard: '%QUERY', delay: 150, transform: response => response.data }
} })
```

### Opzioni

| Originale | Super Select (`autocomplete.*`) | Note |
| --- | --- | --- |
| typeahead `minLength`, `highlight`, `hint` | Stessi nomi | L'evidenziazione usa nodi di testo, mai HTML, e ignora gli accenti; l'hint si accetta con `Tab` o con la freccia verso la fine |
| typeahead `classNames` | `classNames` | Aggiunge classi; quelle `super-select-*` restano |
| Più dataset (`typeahead(opzioni, d1, d2)`) con `name` | `datasets: [d1, d2]` | Ogni dataset è un gruppo del listbox |
| dataset `source`, `async` | Stessi nomi | `source` è un elenco o una funzione `(query, sync, async)` |
| dataset `limit` | `limit` | Intero positivo o `Infinity` |
| dataset `display`, `displayKey` | `display` | Senza, un oggetto dà `value`, `text` o `label`; un `{ label, value }` mostra `label` e scrive `value` |
| dataset `templates` (`notFound`, `pending`, `header`, `footer`, `suggestion`) | Stessi nomi | Testo, HTML ripulito o un nodo |
| Bloodhound `local`, `prefetch` (`cache`, `ttl`, `thumbprint`) | Stessi nomi nel dataset | localStorage letto e scritto in un `try/catch` |
| Bloodhound `remote` (`url`, `wildcard`, `prepare`, `transform`, `rateLimitBy`, `transport`) | `remote` nel dataset, sullo stesso motore della ricerca remota | `rateLimitWait` si chiama `delay` (default 0); senza `wildcard` né `prepare` il testo va in `term` e `q`; `remote.cache` attivo di default; `X-Requested-With` aggiunto da solo |
| Bloodhound `datumTokenizer`, `queryTokenizer` | Stessi nomi | `'whitespace'`, `'nonword'`, `{ type, keys }` al posto di `Bloodhound.tokenizers.obj.*`, o una funzione; default gli spazi del testo mostrato |
| Bloodhound `identify`, `sufficient`, `sorter` | Stessi nomi | |
| `new Bloodhound(…)` usato da solo (`engine.search(…)`) | — | Super Select non espone il motore: per una ricerca senza componente si usa `fetch` |
| jQuery UI `source: url` | `remote: url` | Stessa richiesta `?term=` e stessa risposta (stringhe o `{ label, value }`) |
| jQuery UI `minLength` | `minLength` | |
| `forceSelection` di `AutocompleteField` (Manager) | `forceSelection` | Un testo non scelto dai suggerimenti si svuota all'uscita, con `input` e `change` |

### Metodi ed eventi

| Originale | Super Select | Note |
| --- | --- | --- |
| `.typeahead('val')`, `('val', testo)` | `.superSelect('val')`, `('val', testo)` | `val(testo)` non apre i suggerimenti |
| `.typeahead('open')`, `('close')`, `('destroy')` | `show`, `hide`, `dispose` | |
| — | `data()` | Il suggerimento scelto per ultimo, se il campo lo mostra ancora |
| `typeahead:active`, `typeahead:idle` | `focus` e `blur` nativi | |
| `typeahead:open`, `typeahead:close` | `show`, `shown`, `hide`, `hidden` `.super-select` | |
| `typeahead:change` | `change` nativo | |
| `typeahead:render` | `rendered` | `query`, `suggestions` |
| `typeahead:select`, `autocompleteselect` di jQuery UI | `select` (annullabile, prima di scrivere il testo) e `selected` (dopo) | `suggestion`, `dataset`, `reason`; dove jQuery UI dava `ui.item` c'è `payload.suggestion` |
| `typeahead:autocomplete` | `autocomplete` (annullabile) | |
| `typeahead:cursorchange` | `highlight` (annullabile) | |
| `typeahead:asyncrequest`, `asynccancel`, `asyncreceive` | `request`, `requestAbort`, `response` | Con `dataset` |

Differenze: `Invio` con il menu aperto non invia mai il form; la scelta e l'hint accettato
lanciano `input` e `change` nativi; il menu si apre solo con contenuto e con il focus nel
campo; i dati di `prefetch` arrivati con il campo in uso aggiornano i suggerimenti; un
menu rimasto vuoto mentre arrivano i suggerimenti remoti si chiude senza annullare la
richiesta.

## Requisiti comuni

| Requisito | Come si ottiene |
| --- | --- |
| Valore nell'elemento nativo, `input` e `change`, invio, `FormData`, reset | Automatico in tutte le modalità: l'elemento originale resta nel DOM, nascosto, con il valore |
| `X-Requested-With: XMLHttpRequest` | Aggiunto da solo alle richieste della stessa origine; `headers` per gli altri |
| Testi in italiano e inglese | `locale` (o la lingua della pagina) e `labels` |
| Tema chiaro e scuro, variante Bootstrap, RTL | CSS `@shellrent-library/super-select/css` o `/css/bootstrap` (e le varianti `/rtl`), attributo `data-super-select-theme` (`light`, `dark`, `auto`); colori da variabili Sass o custom property `--super-select-*` |
| Accessibilità | ARIA combobox, nomi, annunci e focus senza codice in più |
| jQuery | Adapter facoltativo: `$.fn.superSelect`, eventi ai gestori jQuery. Senza adapter la presenza di jQuery non cambia nulla |

Differenze generali: nessuna dipendenza da jQuery, Bootstrap JS o Popper 1; un solo
componente al posto di quattro plugin; namespace `super-select` per classi, custom
property, attributi ed eventi; icone SVG del tema al posto dei font di icone.

## Esempi dal Manager

Gli esempi vengono dagli usi attuali del Manager (manager-shellrent#6017). Oggi
`PluginHandler.js` attiva ogni plugin con un selettore; con Super Select i partial possono
scrivere direttamente gli attributi, e `PluginHandler.active(el)` diventa `init(el)`.

### Tendina con ricerca e HTML nelle option (`SelectField`)

```js
// Prima (PluginHandler.js)
findElement(element, '.my-selectpicker').addClass('selectpicker').selectpicker({
  style: 'btn-select waves-effect waves-classic', iconBase: 'icon', tickIcon: 'wb-check',
  actionsBox: true, noneResultsText: l10n.pluginHandler.selectPickerNoneResultsText,
  selectAllText: l10n.pluginHandler.selectPickerSelectAllText,
  deselectAllText: l10n.pluginHandler.selectPickerDeselectAllText, windowPadding: [66, 0, 0, 0]
})
```

```html
<!-- Dopo (select.volt): i testi arrivano da locale e labels, l'aspetto dal tema -->
<select name="operator" class="form-control" data-super-select data-super-select-actions-box
  data-super-select-live-search data-super-select-none-selected-text="Scegli un operatore"
  data-super-select-window-padding="[66, 0, 0, 0]" data-super-select-icon-base="icon"
  data-super-select-tick-icon="wb-check">
  <option value="7" data-super-select-content="&lt;span class=&quot;text-success&quot;&gt;Mario&lt;/span&gt;">Mario</option>
</select>
```

`addHtmlOption()` scrive `data-super-select-content` al posto di `data-content`;
`activeSearchBar()` scrive `data-super-select-live-search`.

### Valore da script (`FormManager`, script di pagina)

```js
// Prima
element.selectpicker('val', value)
$(form).find('.selectpicker').selectpicker('val', '')
const hostingId = $(".selectpicker[name='hosting']").selectpicker('val')

// Dopo: stessa forma con il plugin…
element.superSelect('val', value)
$(form).find('select[data-super-select]').superSelect('val', '')
const hostingId = $("select[name='hosting']").superSelect('val')
// …o senza jQuery
SuperSelect.getOrCreateInstance(element).val(value)
```

`FormManager` può riconoscere i campi con `SuperSelect.getInstance(el)` invece di
`hasClass('selectpicker')`. Il reset del form ripristina da solo il valore iniziale.

### Filtro che invia il form alla chiusura (Presence)

```js
// Prima: newDataEvent('hidden.bs.select', 'FormManager.submit', ['s': 'select'])
// Dopo: lo stesso gestore, con il nome nuovo
newDataEvent('hidden.super-select', 'FormManager.submit', ['s': 'select'])
```

Cathedral lega i gestori con `on(evento, selettore, funzione)` di jQuery: con l'adapter
caricato l'evento arriva così com'è, anche delegato.

### Ricerca remota (`SelectSourceField`)

```js
// Prima (PluginHandler.js)
$(this).select2({
  ajax: { url: config.url, dataType: 'json', delay: 300, cache: true,
    processResults: data => ({ results: data }) },
  placeholder: config.placeholder, allowClear: config.allowClear, minimumInputLength: config.length,
  escapeMarkup: markup => markup,
  templateResult: data => data.html || data.text, templateSelection: data => data.html || data.text
})
```

```html
<!-- Dopo (select_source.volt): risposta [{id, text, html}] senza adattatori,
     X-Requested-With aggiunto da solo, html ripulito dal sanitizer -->
<select name="server" title="Cerca un server" data-super-select data-super-select-allow-clear
  data-super-select-minimum-input-length="1" data-super-select-width="100%"
  data-super-select-remote='{"url": "/do_operation/server_search/0/0", "delay": 300, "cache": true}'
  data-super-select-data='[{"id": "12", "text": "srv1.example.com", "selected": true}]'></select>
```

`templateSelection` con `html` serve solo se anche il campo chiuso deve mostrare l'HTML
(per esempio i risultati con solo `html`, senza `text`, della ricerca dei contatti):

```js
$('select[name="contact"]').superSelect({ templateSelection: data => data.html ?? data.text })
```

### Dati della scelta (`shopping-bag.js`)

```js
// Prima
const dataSource = ownerForm.find('select').first().select2('data')[0]
$(this).data('select2').trigger('select', { data: { id: dataSource.id, text: dataSource.text } })

// Dopo: data() pubblico; un valore si sceglie con val() (o con un'option e change)
const dataSource = ownerForm.find('select').first().superSelect('data')[0]
const target = $(this)
if (!target.find(`option[value="${CSS.escape(dataSource.id)}"]`).length) target.append(new Option(dataSource.text, dataSource.id))
target.superSelect('val', dataSource.id)
```

### Tag con suggerimenti (`TagsinputField`)

```js
// Prima (PluginHandler.js)
thisone.tagsinput({
  tagClass: 'label animation-fade ' + tagsConfig.tagClasses, confirmKeys: [13, 44, 188, 32],
  trimValue: true, cancelConfirmKeysOnEmpty: true, maxTags: tagsConfig.maxTags,
  freeInput: false, itemValue: 'id', itemText: 'label',
  typeaheadjs: [{ minLength: 2, highlight: true, hint: false }, { display: 'label', limit: Infinity,
    source: new Bloodhound({ remote: { url: '/server_structure/search_brand/%QUERY', wildcard: '%QUERY',
      rateLimitBy: 'debounce', rateLimitWait: 100, transform: results => results.data } }) }]
})
thisone.tagsinput('input').on('keypress', /* Invio diventa una virgola */)
$.each(values, (key, value) => thisone.tagsinput('add', value))
```

```js
// Dopo
thisone.superSelect({
  tags: {
    tagClass: 'badge badge-md badge-primary', confirmKeys: ['Enter', ',', ' '], trimValue: true,
    cancelConfirmKeysOnEmpty: true, maxTags: tagsConfig.maxTags, freeInput: false,
    itemValue: 'id', itemText: 'label', items: values, block: tagsConfig.block
  },
  autocomplete: { minLength: 2, highlight: true, hint: false, limit: Infinity, display: 'label',
    remote: { url: '/server_structure/search_brand/%QUERY', wildcard: '%QUERY', delay: 100,
      transform: response => response.data } }
})
```

Non servono più il gestore di `keypress` (Invio conferma il tag e non invia il form), il
ciclo di `add` per i valori iniziali (`items`, o il valore dell'`<input>`) né il gestore dei
pulsanti di rimozione nei pannelli laterali. Il valore inviato resta una stringa separata da
virgole.

### Autocompletamento con selezione obbligata (`AutocompleteField`)

```js
// Prima (PluginHandler.js)
thisone.autocomplete({ source: data.url, minLength: data.length,
  change: (event, ui) => { if (data.forceSelection && !ui.item) thisone.val('') } })
```

```html
<!-- Dopo (autocomplete.volt) -->
<input name="person_city" data-super-select
  data-super-select-autocomplete='{"remote": "/autocomplete/geo_city", "minLength": 2, "forceSelection": true, "hint": false}'>
```

Il gestore di Cathedral su `autocompleteselect` diventa un gestore di `selected.super-select`
(dopo la scelta, con il testo già nel campo). Il payload arriva come ultimo argomento, come
prima l'oggetto `ui` di jQuery UI:

```js
// Prima: addDataEvent(new DataEvent('autocompleteselect', 'SignupController.fetchCityData'))
function fetchCityData(event, handler, autocompleteData) {
  const params = autocompleteData.pop()
  new AjaxCaller('/signup/city/' + params.item.label, { /* … */ })
}

// Dopo: addDataEvent(new DataEvent('selected.super-select', 'SignupController.fetchCityData'))
function fetchCityData(event, handler, autocompleteData) {
  const { suggestion } = autocompleteData.pop()
  const city = typeof suggestion === 'string' ? suggestion : suggestion.label
  new AjaxCaller('/signup/city/' + city, { /* … */ })
}
```

### Campo typeahead (`TypeaheadField`)

```html
<!-- Dopo: risposta {data: [stringhe]} con il testo concatenato all'URL -->
<input name="brand" data-super-select data-super-select-autocomplete='{"minLength": 2, "highlight": true,
  "remote": {"url": "/do_operation/search_brand/%QUERY", "wildcard": "%QUERY", "delay": 150}}'>
```

La funzione `transform` non si scrive in un attributo: se la risposta è un oggetto
(`{ data: […] }`), il campo si crea da JavaScript con `remote.transform`, come negli esempi
dei tag.

### Contenuto caricato dopo

```js
// Prima
PluginHandler.active($('#slide-panel'))
// Dopo
superSelect.init(document.getElementById('slide-panel')) // UMD; con ESM: import { init } from '@shellrent-library/super-select'
```
