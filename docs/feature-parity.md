# Requisiti: parità con i plugin originali

Questo documento elenca tutto quello che Super Select deve saper fare, ricavato dai
sorgenti e dalla documentazione dei plugin originali alle versioni usate dal Manager
(`npm run originals` li scarica in `.cache/originals/`). È la lista di controllo
dei task: ogni riga passa da **Da fare** a **Fatto** solo quando la funzione è
implementata e provata da un test, con il riferimento al test.

- **Parità di comportamento, non di API.** Super Select non copia nomi jQuery e
  namespace `.bs.select`: attributi `data-super-select-*`, eventi `<evento>.super-select`
  e le altre convenzioni del [contesto](ai-project-context.md#obiettivo-e-decisioni-concordate).
  Dove possibile i nomi delle opzioni restano quelli di bootstrap-select
  (`liveSearch`, `actionsBox`, `maxOptions`…), per facilitare la migrazione.
- **Priorità.** La colonna *Manager* segna con ✓ le funzioni usate oggi dal Manager
  Shellrent ([manager-shellrent#6017](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6017)):
  vanno fatte per prime. Le altre fanno parte comunque dell'obiettivo di parità completa.
- **Differenze volute** rispetto all'originale: colonna *Note*, e sezione finale.

Stato iniziale di tutte le righe: **Da fare**.

## 1. Tendina (bootstrap-select 1.13.14)

È il riferimento per aspetto ed esperienza d'uso: bottone che sembra un campo del
form, menu con le option, spunta sulle scelte, ricerca in alto, azioni in basso.

### Opzioni

| Opzione originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `noneSelectedText` | Testo del bottone senza selezione | ✓ (`data-none-selected-text`) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `noneResultsText` | Messaggio senza risultati, con `{0}` = testo cercato | ✓ | Fatto ([search.spec.js](../tests/browser/search.spec.js)) | Accetta anche `{query}`; il testo cercato è sempre inserito come testo |
| `countSelectedText` | Testo "N elementi selezionati" (funzione di numero scelto e totale) | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `maxOptionsText` | Messaggi del limite raggiunto, totale e per gruppo | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `selectAllText`, `deselectAllText` | Testi delle azioni | ✓ | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `doneButton`, `doneButtonText` | Pulsante di chiusura in fondo al menu | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `multipleSeparator` | Separatore dei valori sul bottone (default `, `) | | Fatto ([dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js)) | |
| `styleBase`, `style` | Classi del bottone | ✓ (`btn-select`) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Classi `super-select-*` del tema al posto di `styleBase`; `style` aggiunge classi |
| `size` | Altezza del menu: `auto`, numero di option visibili, `false` | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | La taglia del campo è `fieldSize`; con `false` il menu resta comunque dentro la finestra |
| `title` | Testo del bottone al posto del placeholder | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Anche attributo `title` della select |
| `selectedTextFormat` | `values`, `static`, `count`, `count > N` | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `width` | `auto`, `fit`, valore CSS, `false` | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `container` | Elemento in cui appendere il menu | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Come l'opzione `container` di Tick Tock Picker |
| `hideDisabled` | Nasconde le option disabilitate | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `showSubtext` | Mostra il `data-subtext` anche sul bottone | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `showIcon` | Mostra `data-icon` | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `showContent` | Usa `data-content` anche sul bottone | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `dropupAuto` | Apre verso l'alto se sotto manca spazio | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `header` | Intestazione del menu con pulsante di chiusura | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `liveSearch` | Campo di ricerca nel menu | ✓ (`data-live-search`) | Fatto ([search.spec.js](../tests/browser/search.spec.js)) | Cerca nel testo (o nell'HTML senza tag), nel sottotesto e nei token, non nell'etichetta del gruppo, come l'originale; risultati annunciati con `aria-live` |
| `liveSearchPlaceholder` | Placeholder del campo di ricerca | | Fatto ([search.spec.js](../tests/browser/search.spec.js)) | |
| `liveSearchNormalize` | Ricerca senza accenti | | Fatto ([search.spec.js](../tests/browser/search.spec.js)) | Attiva di default (decisione del 2026-11-20) |
| `liveSearchStyle` | `contains` o `startsWith` | | Fatto ([search.spec.js](../tests/browser/search.spec.js)) | Con `startsWith` ogni parola chiave di `data-tokens` vale da sola; nell'originale conta solo l'inizio dell'intero attributo |
| `actionsBox` | "Seleziona tutto" e "Deseleziona tutto" nelle multiple | ✓ | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | Rispettano `maxOptions` e i limiti dei gruppi, diversamente dall'originale; c'è anche `Ctrl`+`A` |
| `iconBase`, `tickIcon`, `showTick` | Icona di spunta, anche nelle singole | ✓ (`icon`, `wb-check`) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Spunta come SVG del tema, icona sostituibile |
| `template.caret` | Freccia del bottone | | Fatto ([styles.test.js](../tests/unit/styles.test.js)) | SVG del tema, sostituibile da `$dropdown-caret-icon` |
| `maxOptions` | Massimo di option scelte, anche per gruppo (`data-max-options` su `optgroup`) | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `mobile` | Usa il menu nativo del dispositivo | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Solo sui dispositivi touch (`pointer: coarse`) |
| `selectOnTab` | Tab sceglie l'option evidenziata | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `dropdownAlignRight` | Allineamento a destra, o `auto` | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `windowPadding` | Margini della finestra da non coprire (navbar fissa) | ✓ (`[66, 0, 0, 0]`) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `virtualScroll` | Rendering virtuale oltre N option (default 600) | | Fatto ([search.spec.js](../tests/browser/search.spec.js)) | |
| `display` | Modo di visualizzazione del menu (static/dynamic di Popper) | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | Popper 2 con strategia `fixed` e top layer (Popover API); `'static'` senza Popper |
| `sanitize`, `sanitizeFn`, `whiteList` | Pulizia dell'HTML delle option | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | `whiteList` si chiama `allowList`, come in Bootstrap 5; le tre opzioni si impostano solo da JavaScript |

### Attributi delle option e dei gruppi

| Attributo originale | Comportamento | Manager | Stato |
| --- | --- | --- | --- |
| `data-content` | HTML dell'option, nel menu e sul bottone | ✓ (`addHtmlOption()`) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `data-subtext` | Testo secondario accanto all'option | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `data-icon` | Icona prima del testo | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `data-tokens` | Parole chiave aggiuntive per la ricerca | | Fatto ([search.spec.js](../tests/browser/search.spec.js)) |
| `data-divider` | Separatore tra le option | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `title` | Testo dell'option mostrato sul bottone | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `class`, `style` | Stile della singola option | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `disabled` (option e `optgroup`) | Option e gruppi non selezionabili | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `optgroup` `label` | Intestazione del gruppo | ✓ (`addOptionGroup()`) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `optgroup` `data-max-options` | Limite per gruppo | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) |
| `optgroup` `data-subtext`, `data-icon` | Testo e icona del gruppo | | Fatto ([dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js)) |
| Attributi `data-*` della select | Ogni opzione si può impostare dall'HTML | ✓ | Fatto ([identity.spec.js](../tests/browser/identity.spec.js), [dropdown.spec.js](../tests/browser/dropdown.spec.js)) |

### Metodi

| Metodo originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `val()` / `val(valore)` | Legge o imposta il valore (anche array) | ✓ (`FormManager`, script di pagina) | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) | Lancia anche `input` e `change` nativi; l'originale solo `changed` |
| `selectAll()`, `deselectAll()` | Seleziona o deseleziona le option visibili | ✓ | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) | |
| `render()` | Ridisegna il bottone dopo modifiche alla select | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `refresh()` | Rilegge option e stato della select | ✓ | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) | Non rilegge gli attributi `data-super-select-*`: per cambiare la configurazione c'è `update()` |
| `setStyle(classi, add/remove)` | Cambia le classi del bottone | | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) | |
| `mobile()` | Passa al menu nativo | | Fatto ([dropdown-forms-dom.test.js](../tests/unit/dropdown-forms-dom.test.js)) | Come l'opzione `mobile`: solo sui dispositivi touch (`pointer: coarse`) |
| `toggle()` | Apre o chiude il menu | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | |
| `show()`, `hide()` | Nell'originale mostrano e nascondono **l'intero campo** | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) | In Super Select `show()`/`hide()` aprono e chiudono il **menu**; per nascondere il campo si usa il CSS |
| `destroy()` | Rimuove il componente e ripristina la select | ✓ | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) | `dispose()` |

### Eventi

| Evento originale | Quando | Manager | Stato |
| --- | --- | --- | --- |
| `show`, `shown` | Apertura del menu, prima e dopo (con `relatedTarget`) | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `hide`, `hidden` | Chiusura del menu, prima e dopo | ✓ (`hidden.bs.select` in un filtro di Presence) | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `loaded` | Fine dell'inizializzazione | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `rendered` | Dopo `render()` | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `refreshed` | Dopo `refresh()` | | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) |
| `changed` | Cambio di selezione, con `clickedIndex`, `isSelected`, `previousValue` | | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| `maxReached`, `maxReachedGrp` | Limite raggiunto, totale o per gruppo | | Fatto ([multiple.spec.js](../tests/browser/multiple.spec.js)) |
| `change` nativo | Sulla select a ogni modifica | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |

### Interazione

| Comportamento | Manager | Stato |
| --- | --- | --- |
| Tastiera: frecce, Home/Fine, PagSu/PagGiù, Invio, Spazio, Esc, Tab, ricerca digitando | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Clic fuori chiude; il focus torna al bottone | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Select dentro modali, slide panel e tabelle con `overflow` senza essere tagliata | ✓ | Fatto ([dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Riattivazione sul contenuto caricato dopo (refresh di parti della pagina) | ✓ | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) |
| Campo disabilitato e option disabilitate | ✓ | Fatto ([forms.spec.js](../tests/browser/forms.spec.js), [dropdown.spec.js](../tests/browser/dropdown.spec.js)) |
| Validazione dei form (`required`, classi di errore del campo) | ✓ | Fatto ([forms.spec.js](../tests/browser/forms.spec.js)) |
| Taglie `sm` e `lg` | ✓ | Fatto ([styles.spec.js](../tests/browser/styles.spec.js)) |

## 2. Ricerca remota (select2 4.0.13)

Con #7. I test sono [remote.test.js](../tests/unit/remote.test.js) (motore delle richieste),
[remote-dom.test.js](../tests/unit/remote-dom.test.js) (logica senza layout) e
[remote.spec.js](../tests/browser/remote.spec.js) (Chromium, Firefox e WebKit). Il
comportamento è nel [contratto di interazione](interaction-contract.md#ricerca-remota-remote-7).

### Opzioni

| Opzione originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `ajax.url` | URL (o funzione) della ricerca | ✓ | Fatto | `remote.url`; anche `wildcard` di Bloodhound |
| `ajax.delay` | Attesa dopo la digitazione | ✓ (300 ms) | Fatto | `remote.delay`; con `remote.rateLimitBy: 'throttle'` al massimo una richiesta ogni `delay` |
| `ajax.data` | Parametri della richiesta (default `term`, `q`, `_type`, `page`) | ✓ (`term`) | Fatto | `term` è sempre presente, anche vuoto all'apertura |
| `ajax.processResults` | Adatta la risposta a `[{id, text}]`, con `pagination.more` | ✓ | Fatto | Senza, si accetta anche un elenco: il formato del Manager funziona senza adattatore |
| `ajax.cache`, `ajax.dataType`, `ajax.transport` | Cache, formato, trasporto personalizzato | ✓ (`cache`, `json`) | Fatto | `fetch` con `AbortController`; `cache` tiene i risultati in memoria per istanza (in jQuery era la cache HTTP); solo JSON, senza `dataType`; `transport(request, success, failure)` riceve la richiesta già pronta |
| Header e credenziali | `X-Requested-With` di jQuery, header aggiuntivi | ✓ | Fatto | `remote.headers`, `remote.credentials` (`same-origin`), `remote.method`; `X-Requested-With: XMLHttpRequest` aggiunto alla stessa origine, come jQuery |
| Paginazione | Caricamento della pagina successiva scorrendo i risultati | | Fatto | Il messaggio `loadingMore` sta sotto il listbox, non è un'option |
| `minimumInputLength`, `maximumInputLength` | Lunghezza minima e massima del testo cercato | ✓ (minima) | Fatto | |
| `minimumResultsForSearch` | Nasconde la ricerca sotto N risultati | | Fatto | Nella tendina con `liveSearch`; nella ricerca remota il campo serve sempre |
| `maximumSelectionLength` | Massimo di valori nelle multiple | | Fatto | Si usa `maxOptions` di bootstrap-select, con il suo messaggio; i risultati restano visibili per poter togliere una scelta |
| `placeholder`, `allowClear` | Placeholder e pulsante per svuotare | ✓ | Fatto | Il segnaposto è `title` di bootstrap-select; `allowClear` anche nella tendina |
| `templateResult`, `templateSelection` | Rendering di risultati e selezione, anche HTML | ✓ (`html` nei risultati) | Fatto | HTML sempre passato dal sanitizer; anche nella tendina |
| `escapeMarkup` | Escape del markup | ✓ (disattivato oggi) | Non serve | Sostituito dal sanitizer: il testo è sempre testo, l'HTML (`html` dei risultati, template) è sempre ripulito |
| `matcher`, `sorter` | Filtro e ordinamento dei dati locali | | Fatto | `matcher(params, data)` restituisce un valore vero o falso, chiamato per ogni option (non per i gruppi) |
| `data` | Dati iniziali da JS (`id`, `text`, `selected`, `disabled`, `children`) | ✓ (`data-data`) | Fatto | `data-super-select-data`; anche nella tendina |
| `tags`, `createTag`, `insertTag`, `tokenSeparators`, `tokenizer` | Valori creati dall'utente | | Fatto | Nella modalità tag (#8), dove le scelte sono chip: `tags.createTag`, `tags.insertTag` (posizione tra i tag), `tags.tokenSeparators`, `tags.tokenizer(testo, separatori)` per il testo incollato |
| `closeOnSelect`, `selectOnClose`, `scrollAfterSelect` | Comportamento dopo la scelta | | Fatto | Anche nella tendina; `closeOnSelect` di default segue l'originale della modalità |
| `dropdownParent` | Contenitore del menu (modali) | ✓ | Fatto | Coincide con `container`; il top layer lo rende di rado necessario |
| `dropdownAutoWidth`, `width` | Larghezza del menu e del campo | ✓ (`width: 100%`) | Fatto | `width` di bootstrap-select; il menu remoto è largo come il campo, con `dropdownAutoWidth` segue i risultati |
| `language` | Testi: errore, testo troppo corto o lungo, caricamento, nessun risultato, ricerca, limite | ✓ | Fatto | Dizionari italiano e inglese inclusi, testi sostituibili con `labels`, come Tick Tock Picker |
| `dir`, `disabled`, `multiple`, `theme`, `debug` | Direzione, stato, tema | | Fatto | Dalla `<select>` (`dir`, `disabled`, `multiple`) e dal tema di Super Select, con la vista della tendina; `debug` non serve |

### Metodi ed eventi

| Originale | Comportamento | Manager | Stato |
| --- | --- | --- | --- |
| `open`, `close`, `destroy` | Apertura, chiusura, distruzione | | Fatto (`show`, `hide`, `dispose`) |
| `data` | Oggetti selezionati (`id`, `text` e dati aggiuntivi) | ✓ (`shopping-bag.js`) | Fatto (`data()`) |
| Nuove option da script (`new Option(...)` + `change`) | Aggiunta di valori dall'esterno | | Fatto (`change` o `render()`) |
| `opening`, `open`, `closing`, `close` | Apertura e chiusura, prima e dopo | | Fatto (`show`, `shown`, `hide`, `hidden`) |
| `selecting`, `select`, `unselecting`, `unselect` | Scelta e rimozione, prima (annullabile) e dopo | | Fatto (`select`, `selected`, `unselect`, `unselected`) |
| `clearing`, `clear` | Svuotamento, prima e dopo | | Fatto (`clear`, `cleared`) |
| Richieste | Inizio, risposta, annullamento, errore | | Fatto (`request` annullabile, `response`, `requestAbort`, `requestError`); select2 non ha questi eventi |

## 3. Tag (bootstrap-tagsinput 0.7.1)

Con #8. Le opzioni stanno nel gruppo `tags`. I test sono [tags.test.js](../tests/unit/tags.test.js)
(logica pura), [tags-dom.test.js](../tests/unit/tags-dom.test.js) (senza layout) e
[tags.spec.js](../tests/browser/tags.spec.js) (Chromium, Firefox e WebKit). Il comportamento è
nel [contratto di interazione](interaction-contract.md#tag-tags-8).

| Originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `tagClass` | Classi del tag (anche funzione dell'elemento) | ✓ (badge con taglia e colore) | Fatto | |
| `itemValue`, `itemText`, `itemTitle` | Tag come oggetti: valore, testo, titolo | ✓ (con suggerimenti) | Fatto | Nomi di campo o funzioni; senza, un oggetto dà `value` o `id` e `text` o `label` (l'originale solleva un errore) |
| `freeInput` | Tag liberi oppure solo dai suggerimenti | ✓ | Fatto | Con gli oggetti il testo libero richiede `createTag`, come l'originale li vieta; i suggerimenti arrivano con #9 |
| `addOnBlur` | Aggiunge il testo quando il campo perde il focus | | Fatto | |
| `maxTags`, `maxChars` | Numero massimo di tag e di caratteri per tag | ✓ (`maxTags`) | Fatto | Il limite è annunciato ed emette `maxReached` |
| `confirmKeys` | Tasti che confermano il tag | ✓ (Invio, virgola, spazio) | Fatto | Con `KeyboardEvent.key` (`['Enter', ',']` di default); Invio non invia il form |
| `delimiter`, `delimiterRegex` | Separatore del valore inviato | ✓ (virgola) | Fatto | Il valore è unito con `delimiter`; `delimiterRegex` anche come testo nell'HTML |
| `cancelConfirmKeysOnEmpty` | I tasti di conferma non agiscono a campo vuoto | ✓ | Fatto | |
| `onTagExists` | Reazione a un tag già presente (evidenziazione) | | Fatto | Di default un'evidenziazione di 1 s, senza movimento con `prefers-reduced-motion`, e un annuncio |
| `trimValue` | Toglie gli spazi | ✓ | Fatto | |
| `allowDuplicates` | Tag ripetuti | ✓ | Fatto | |
| `typeahead`, `typeaheadjs` | Suggerimenti durante la digitazione | ✓ | Fatto | L'opzione `autocomplete` sui tag (#9): un suggerimento diventa un tag; con `freeInput: false` solo dai suggerimenti |
| Su `<select multiple>` | I tag diventano le option selezionate | | Fatto | Tag iniziali dalle option scelte (l'originale le sceglie tutte); togliere un tag deseleziona la sua option, e rimuove quelle create per i tag |
| `add`, `remove`, `removeAll`, `refresh`, `items`, `focus`, `input`, `destroy` | Metodi | ✓ (`add`, `remove`) | Fatto | `destroy` è `dispose()`; `refresh()` rilegge anche il valore dell'elemento |
| `beforeItemAdd`, `itemAdded`, `beforeItemRemove`, `itemRemoved`, `itemAddedOnInit` | Eventi; i `before*` sono annullabili | | Fatto | `tagAdd` (annullabile) e `tagAdded`, `tagRemove` (annullabile) e `tagRemoved`; `itemAddedOnInit` è `tagAdded` con `initial: true` |
| Valori iniziali | Tag presenti al caricamento | ✓ (`data-tagsvalues`) | Fatto | Dal valore dell'elemento o da `tags.items` (valori o oggetti); il reset del form li ripristina |
| Tag in blocco | Un tag per riga (`setBlockTags` nel Manager) | ✓ | Fatto | `tags.block` |

## 4. Autocompletamento (typeahead.js 0.11.1 e Bloodhound)

Con #9. Le opzioni stanno nel gruppo `autocomplete`: quelle di typeahead e, per ogni
dataset, quelle di Bloodhound. I test sono [autocomplete.test.js](../tests/unit/autocomplete.test.js)
(motore e opzioni), [autocomplete-dom.test.js](../tests/unit/autocomplete-dom.test.js) (senza
layout) e [autocomplete.spec.js](../tests/browser/autocomplete.spec.js) (Chromium, Firefox e
WebKit). Il comportamento è nel [contratto di interazione](interaction-contract.md#autocompletamento-autocomplete-9).

| Originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `minLength` | Caratteri minimi prima dei suggerimenti | ✓ | Fatto | |
| `highlight` | Evidenzia nel suggerimento il testo cercato | ✓ | Fatto | Con nodi di testo, mai HTML; anche senza accenti |
| `hint` | Completamento in grigio nel campo | ✓ | Fatto | Accettato con `Tab` o con la freccia verso la fine; evento `autocomplete` |
| `classNames` | Classi dei pezzi del menu | | Fatto | Le classi restano `super-select-*`; `classNames` aggiunge classi, non le sostituisce |
| Più dataset | Gruppi di suggerimenti da sorgenti diverse, con `name` | | Fatto | `autocomplete.datasets`; ogni dataset è un gruppo del listbox |
| `source`, `async` | Sorgente sincrona o asincrona | ✓ | Fatto | `source` è un elenco o una funzione `(query, sync, async)` |
| `limit` | Numero massimo di suggerimenti | ✓ (`Infinity` nei tag) | Fatto | Un numero intero positivo |
| `display` / `displayKey` | Testo mostrato e inserito | ✓ | Fatto | Solo `display`; senza, un oggetto dà `value`, `text` o `label`, e un `{ label, value }` mostra `label` |
| `templates`: `notFound`, `pending`, `header`, `footer`, `suggestion` | Contenuti del menu | | Fatto | Testo, HTML ripulito o un nodo |
| `val`, `open`, `close`, `destroy` | Metodi | | Fatto | `val`, `show`, `hide`, `dispose` |
| `active`, `idle`, `open`, `close`, `change`, `render`, `select`, `autocomplete`, `cursorchange`, `asyncrequest`, `asynccancel`, `asyncreceive` | Eventi | ✓ (`select`, come `autocompleteselect` di jQuery UI) | Fatto | `focus` e `blur` nativi; `show`/`shown`/`hide`/`hidden`; `change` nativo; `rendered`; `select` (annullabile) e `selected`; `autocomplete`; `highlight`; `request`, `requestAbort`, `response` |
| Bloodhound `remote`: `url`, `wildcard`, `prepare`, `rateLimitBy`, `rateLimitWait`, `transform`, `transport` | Ricerca remota con attesa (debounce o throttle) | ✓ (testo concatenato all'URL, `transform`) | Fatto | Stesso motore della ricerca remota; `delay` al posto di `rateLimitWait` (default 0); senza `wildcard` né `prepare` il testo va in `term` e `q` |
| Bloodhound `local`, `prefetch` (con `cache`, `ttl`, `thumbprint`) | Dati locali o scaricati una volta e conservati | | Fatto | localStorage letto e scritto in un `try/catch` |
| Bloodhound `datumTokenizer`, `queryTokenizer`, `identify`, `sufficient`, `sorter` | Indicizzazione e ordinamento | | Fatto | Tokenizer `'whitespace'`, `'nonword'`, `{ type, keys }` o funzioni; confronto anche senza accenti |
| "Selezione obbligata" (`forceSelection` di `AutocompleteField`) | Il testo non scelto dai suggerimenti si svuota | ✓ | Fatto | All'uscita dal campo, con `input` e `change` |

## 5. Comune a tutte le modalità

| Requisito | Manager | Stato |
| --- | --- | --- |
| Valore sempre nell'elemento nativo, `input` e `change` nativi, invio, `FormData`, reset | ✓ | Fatto: tendina ([forms.spec.js](../tests/browser/forms.spec.js)), ricerca remota ([remote.spec.js](../tests/browser/remote.spec.js)), tag ([tags.spec.js](../tests/browser/tags.spec.js)), autocompletamento ([autocomplete.spec.js](../tests/browser/autocomplete.spec.js), [autocomplete-dom.test.js](../tests/unit/autocomplete-dom.test.js)) |
| Header aggiuntivi nelle richieste (`X-Requested-With: XMLHttpRequest`) | ✓ | Fatto: ricerca remota (#7), autocompletamento e suggerimenti dei tag (#9) con lo stesso motore |
| Testi in italiano e inglese inclusi, sostituibili con l'opzione `labels` | ✓ | Fatto: ogni modalità usa i `labels` ([labels.test.js](../tests/unit/labels.test.js) e le prove di ogni modalità, in italiano) |
| Tema chiaro e scuro, variante Bootstrap, RTL | ✓ | Fatto: axe nelle due varianti, chiaro e scuro, per ogni modalità ([accessibility.spec.js](../tests/browser/accessibility.spec.js)); entry RTL compilate ([styles.test.js](../tests/unit/styles.test.js)); frecce invertite in RTL nei tag e nell'autocompletamento |
| Accessibilità: ARIA combobox, nomi, annunci, focus | ✓ | Fatto: combobox, nomi, annunci e focus provati per ogni modalità; axe senza violazioni |
| Plugin jQuery `superSelect` nell'adapter facoltativo, registrato da solo quando jQuery è presente, con eventi anche per i listener jQuery; nucleo senza jQuery (modello finale della #8 di Tick Tock Picker) | ✓ | Fatto (#10): ogni metodo di ogni modalità, con i valori restituiti e il chaining, ogni evento ai gestori jQuery e nativi, gli eventi cancellabili annullati da jQuery, con jQuery 4 e 3 sui tre motori ([jquery.spec.js](../tests/browser/jquery.spec.js)); corrispondenze nella [guida di migrazione](migration.md) |

Con la M2 ogni modalità ha la sua interfaccia: le righe comuni sono provate su tutte e quattro.

## Differenze volute

Oltre alle note nelle tabelle:

- Nessuna dipendenza da jQuery, Bootstrap JS o Popper 1; eventi nativi. Il plugin jQuery
  `superSelect` esiste solo caricando l'adapter facoltativo (`./jquery` o il bundle
  `*.jquery.*`). Rispetto ai plugin jQuery originali (#10):
  - i metodi che leggono un valore restituiscono quello del primo elemento, come `.val()`
    di jQuery (gli originali quello dell'ultimo); `input` restituisce l'elemento DOM;
  - le opzioni passate a un elemento già attivo non si applicano: c'è `update`;
  - `dispose` non toglie i gestori della pagina, come non toglie i listener nativi;
  - il payload è sull'evento e anche secondo argomento dei gestori jQuery, `(event, payload)`;
  - un gestore di `select.super-select` riceve solo l'evento della libreria, non il `select`
    nativo della selezione di testo.
- Un solo componente con più modalità, scelte dall'elemento e dalle opzioni
  (`remote`, `tags`, `autocomplete`), al posto di quattro plugin.
- Namespace propri per classi, custom property, attributi ed eventi (`super-select`).
- Il posizionamento usa Popper 2, come Tick Tock Picker; `container` (e il `dropdownParent`
  di select2) diventano un'unica opzione.
- Le icone sono SVG del tema, non font di icone.
- Tendina (#2), rispetto a bootstrap-select:
  - il focus resta sul bottone (combobox ARIA con `aria-activedescendant`) invece di
    passare al menu;
  - a menu chiuso le frecce aprono senza spostare l'option attiva;
  - il menu sta nel top layer (Popover API) con la strategia `fixed` di Popper, invece
    del `container` per uscire da modali e tabelle;
  - gli eventi `show`/`hide` portano `reason` oltre a `relatedTarget`;
  - la scelta lancia `input` oltre a `change`;
  - le classi della `<select>` che danno l'aspetto di un campo nativo (`form-control`,
    `custom-select`…) non passano al contenitore.
- Ricerca interna (#3), rispetto a bootstrap-select:
  - senza accenti di default (`liveSearchNormalize: true`);
  - con `startsWith` ogni parola chiave vale da sola;
  - il numero di risultati è annunciato ai lettori di schermo;
  - nella lista virtuale i gruppi non hanno `role="group"`, ma l'etichetta e le option
    rientrate.
- Tema (#6), rispetto a bootstrap-select con Bootstrap 4:
  - il bottone ha l'aspetto di `.form-control`, non di `btn-light`;
  - l'option attiva è `#0069d9` invece di `#007bff`, per il contrasto AA;
  - con `size: false` il menu resta nella finestra e scorre;
  - i separatori non sono annunciati e il nome delle option con HTML è il testo visibile.
- Form e ciclo di vita (#5), rispetto a bootstrap-select:
  - `val(valore)` lancia `input` e `change` nativi;
  - ci sono `update()`, `enable()` e `disable()`;
  - il menu aperto si chiude se il campo viene tolto dalla pagina o disabilitato.
- Ricerca remota (#7), rispetto a select2:
  - richieste con `fetch` e `AbortController` invece di `$.ajax`; la chiusura del menu
    annulla la richiesta in corso;
  - senza `processResults` si accetta anche una risposta che è già un elenco;
  - nomi di bootstrap-select dove il concetto è lo stesso: `title` (placeholder),
    `maxOptions` (`maximumSelectionLength`), `container` (`dropdownParent`), `width`;
  - al limite di `maxOptions` i risultati restano visibili con il messaggio del limite,
    invece del solo messaggio `maximumSelected`;
  - `escapeMarkup` non esiste: testo sempre come testo, HTML sempre ripulito, anche quello
    dei template;
  - eventi con il modello di Bootstrap (`select`/`selected` al posto di
    `selecting`/`select`) ed eventi delle richieste, che select2 non ha;
  - "Seleziona tutto" e il menu nativo di `mobile` non valgono nella ricerca remota;
  - i chip delle scelte della multipla arrivano con la modalità tag (#8): fino ad allora il
    bottone mostra il testo delle scelte, come la tendina multipla.
- Tag (#8), rispetto a bootstrap-tagsinput:
  - le frecce spostano il focus sui pulsanti dei tag, dove `Backspace` e `Canc` li tolgono,
    invece di spostare il campo di testo tra i tag; i nuovi tag vanno in fondo (o dove dice
    `insertTag`);
  - `Backspace` toglie l'ultimo tag solo a campo di testo vuoto;
  - i pulsanti dei tag hanno un nome ("Rimuovi …") e non sono nella sequenza di
    tabulazione; aggiunte, rimozioni, duplicati e limite sono annunciati;
  - il testo incollato con separatori (anche gli a capo) diventa più tag;
  - `removeAll()` emette gli eventi per ogni tag;
  - su una `<select multiple>` le option non scelte restano disponibili e non vengono
    tutte scelte alla creazione.
- Autocompletamento (#9), rispetto a typeahead.js e Bloodhound:
  - un solo gruppo di opzioni (`autocomplete`) con i dataset, che includono le opzioni di
    Bloodhound: niente oggetto `Bloodhound` da creare;
  - confronto senza maiuscole e senza accenti; i tokenizer hanno un default (gli spazi);
  - `Invio` con il menu aperto non invia il form anche senza un suggerimento attivo;
  - la scelta e l'hint accettato lanciano `input` e `change` nativi;
  - `classNames` aggiunge classi; le classi del componente restano `super-select-*`;
  - `remote` senza `wildcard` né `prepare` manda il testo come `term` e `q`;
  - il menu non si apre senza contenuto e i dati di `prefetch` arrivati con il campo in uso
    aggiornano i suggerimenti.
- Tendina multipla (#4), rispetto a bootstrap-select:
  - "Seleziona tutto" e `selectAll()` rispettano `maxOptions` e i limiti dei gruppi;
  - `Ctrl`+`A` sceglie o toglie tutte le option visibili;
  - il nome del bottone include il numero di scelte e il limite raggiunto viene annunciato;
  - il testo predefinito del pulsante di chiusura è "Done"/"Fatto" (nell'originale "Close").
