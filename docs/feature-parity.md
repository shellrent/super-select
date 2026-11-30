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
| `noneSelectedText` | Testo del bottone senza selezione | ✓ (`data-none-selected-text`) | Da fare | |
| `noneResultsText` | Messaggio senza risultati, con `{0}` = testo cercato | ✓ | Da fare | |
| `countSelectedText` | Testo "N elementi selezionati" (funzione di numero scelto e totale) | | Da fare | |
| `maxOptionsText` | Messaggi del limite raggiunto, totale e per gruppo | | Da fare | |
| `selectAllText`, `deselectAllText` | Testi delle azioni | ✓ | Da fare | |
| `doneButton`, `doneButtonText` | Pulsante di chiusura in fondo al menu | | Da fare | |
| `multipleSeparator` | Separatore dei valori sul bottone (default `, `) | | Da fare | |
| `styleBase`, `style` | Classi del bottone | ✓ (`btn-select`) | Da fare | Classi `super-select-*`; classi aggiuntive configurabili |
| `size` | Altezza del menu: `auto`, numero di option visibili, `false` | | Da fare | La taglia del campo è `fieldSize` |
| `title` | Testo del bottone al posto del placeholder | | Da fare | Anche attributo `title` della select |
| `selectedTextFormat` | `values`, `static`, `count`, `count > N` | | Da fare | |
| `width` | `auto`, `fit`, valore CSS, `false` | | Da fare | |
| `container` | Elemento in cui appendere il menu | | Da fare | Come l'opzione `container` di Tick Tock Picker |
| `hideDisabled` | Nasconde le option disabilitate | | Da fare | |
| `showSubtext` | Mostra il `data-subtext` anche sul bottone | | Da fare | |
| `showIcon` | Mostra `data-icon` | | Da fare | |
| `showContent` | Usa `data-content` anche sul bottone | ✓ | Da fare | |
| `dropupAuto` | Apre verso l'alto se sotto manca spazio | ✓ | Da fare | |
| `header` | Intestazione del menu con pulsante di chiusura | | Da fare | |
| `liveSearch` | Campo di ricerca nel menu | ✓ (`data-live-search`) | Da fare | |
| `liveSearchPlaceholder` | Placeholder del campo di ricerca | | Da fare | |
| `liveSearchNormalize` | Ricerca senza accenti | | Da fare | Attiva di default (decisione del 2026-11-20) |
| `liveSearchStyle` | `contains` o `startsWith` | | Da fare | |
| `actionsBox` | "Seleziona tutto" e "Deseleziona tutto" nelle multiple | ✓ | Da fare | |
| `iconBase`, `tickIcon`, `showTick` | Icona di spunta, anche nelle singole | ✓ (`icon`, `wb-check`) | Da fare | Spunta come SVG del tema, icona sostituibile |
| `template.caret` | Freccia del bottone | | Da fare | SVG del tema |
| `maxOptions` | Massimo di option scelte, anche per gruppo (`data-max-options` su `optgroup`) | | Da fare | |
| `mobile` | Usa il menu nativo del dispositivo | | Da fare | |
| `selectOnTab` | Tab sceglie l'option evidenziata | | Da fare | |
| `dropdownAlignRight` | Allineamento a destra, o `auto` | | Da fare | |
| `windowPadding` | Margini della finestra da non coprire (navbar fissa) | ✓ (`[66, 0, 0, 0]`) | Da fare | |
| `virtualScroll` | Rendering virtuale oltre N option (default 600) | | Da fare | |
| `display` | Modo di visualizzazione del menu (static/dynamic di Popper) | | Da fare | Popper, come Tick Tock Picker |
| `sanitize`, `sanitizeFn`, `whiteList` | Pulizia dell'HTML delle option | | Da fare | Obbligatoria per `data-content` |

### Attributi delle option e dei gruppi

| Attributo originale | Comportamento | Manager | Stato |
| --- | --- | --- | --- |
| `data-content` | HTML dell'option, nel menu e sul bottone | ✓ (`addHtmlOption()`) | Da fare |
| `data-subtext` | Testo secondario accanto all'option | | Da fare |
| `data-icon` | Icona prima del testo | | Da fare |
| `data-tokens` | Parole chiave aggiuntive per la ricerca | | Da fare |
| `data-divider` | Separatore tra le option | | Da fare |
| `title` | Testo dell'option mostrato sul bottone | | Da fare |
| `class`, `style` | Stile della singola option | | Da fare |
| `disabled` (option e `optgroup`) | Option e gruppi non selezionabili | ✓ | Da fare |
| `optgroup` `label` | Intestazione del gruppo | ✓ (`addOptionGroup()`) | Da fare |
| `optgroup` `data-max-options` | Limite per gruppo | | Da fare |
| `optgroup` `data-subtext`, `data-icon` | Testo e icona del gruppo | | Da fare |
| Attributi `data-*` della select | Ogni opzione si può impostare dall'HTML | ✓ | Da fare |

### Metodi

| Metodo originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `val()` / `val(valore)` | Legge o imposta il valore (anche array) | ✓ (`FormManager`, script di pagina) | Da fare | |
| `selectAll()`, `deselectAll()` | Seleziona o deseleziona le option visibili | ✓ | Da fare | |
| `render()` | Ridisegna il bottone dopo modifiche alla select | | Da fare | |
| `refresh()` | Rilegge option e stato della select | ✓ | Da fare | |
| `setStyle(classi, add/remove)` | Cambia le classi del bottone | | Da fare | |
| `mobile()` | Passa al menu nativo | | Da fare | |
| `toggle()` | Apre o chiude il menu | | Da fare | |
| `show()`, `hide()` | Nell'originale mostrano e nascondono **l'intero campo** | | Da fare | Nomi da rivedere: in Super Select `show`/`hide` aprono il menu |
| `destroy()` | Rimuove il componente e ripristina la select | ✓ | Da fare | `dispose()` |

### Eventi

| Evento originale | Quando | Manager | Stato |
| --- | --- | --- | --- |
| `show`, `shown` | Apertura del menu, prima e dopo (con `relatedTarget`) | | Da fare |
| `hide`, `hidden` | Chiusura del menu, prima e dopo | ✓ (`hidden.bs.select` in un filtro di Presence) | Da fare |
| `loaded` | Fine dell'inizializzazione | | Da fare |
| `rendered` | Dopo `render()` | | Da fare |
| `refreshed` | Dopo `refresh()` | | Da fare |
| `changed` | Cambio di selezione, con `clickedIndex`, `isSelected`, `previousValue` | | Da fare |
| `maxReached`, `maxReachedGrp` | Limite raggiunto, totale o per gruppo | | Da fare |
| `change` nativo | Sulla select a ogni modifica | ✓ | Da fare |

### Interazione

| Comportamento | Manager | Stato |
| --- | --- | --- |
| Tastiera: frecce, Home/Fine, PagSu/PagGiù, Invio, Spazio, Esc, Tab, ricerca digitando | ✓ | Da fare |
| Clic fuori chiude; il focus torna al bottone | ✓ | Da fare |
| Select dentro modali, slide panel e tabelle con `overflow` senza essere tagliata | ✓ | Da fare |
| Riattivazione sul contenuto caricato dopo (refresh di parti della pagina) | ✓ | Da fare |
| Campo disabilitato e option disabilitate | ✓ | Da fare |
| Validazione dei form (`required`, classi di errore del campo) | ✓ | Da fare |
| Taglie `sm` e `lg` | ✓ | Da fare |

## 2. Ricerca remota (select2 4.0.13)

### Opzioni

| Opzione originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `ajax.url` | URL (o funzione) della ricerca | ✓ | Da fare | |
| `ajax.delay` | Attesa dopo la digitazione | ✓ (300 ms) | Da fare | |
| `ajax.data` | Parametri della richiesta (default `term`, `q`, `_type`, `page`) | ✓ (`term`) | Da fare | Il Manager legge `term` |
| `ajax.processResults` | Adatta la risposta a `[{id, text}]`, con `pagination.more` | ✓ | Da fare | |
| `ajax.cache`, `ajax.dataType`, `ajax.transport` | Cache, formato, trasporto personalizzato | ✓ (`cache`, `json`) | Da fare | Trasporto con `fetch` e `AbortController` |
| Paginazione | Caricamento della pagina successiva scorrendo i risultati | | Da fare | |
| `minimumInputLength`, `maximumInputLength` | Lunghezza minima e massima del testo cercato | ✓ (minima) | Da fare | |
| `minimumResultsForSearch` | Nasconde la ricerca sotto N risultati | | Da fare | |
| `maximumSelectionLength` | Massimo di valori nelle multiple | | Da fare | |
| `placeholder`, `allowClear` | Placeholder e pulsante per svuotare | ✓ | Da fare | |
| `templateResult`, `templateSelection` | Rendering di risultati e selezione, anche HTML | ✓ (`html` nei risultati) | Da fare | HTML sempre passato dal sanitizer |
| `escapeMarkup` | Escape del markup | ✓ (disattivato oggi) | Da fare | Sostituito dal sanitizer |
| `matcher`, `sorter` | Filtro e ordinamento dei dati locali | | Da fare | |
| `data` | Dati iniziali da JS (`id`, `text`, `selected`, `disabled`, `children`) | ✓ (`data-data`) | Da fare | |
| `tags`, `createTag`, `insertTag`, `tokenSeparators`, `tokenizer` | Valori creati dall'utente | | Da fare | In comune con la modalità tag |
| `closeOnSelect`, `selectOnClose`, `scrollAfterSelect` | Comportamento dopo la scelta | | Da fare | |
| `dropdownParent` | Contenitore del menu (modali) | ✓ | Da fare | Coincide con `container` |
| `dropdownAutoWidth`, `width` | Larghezza del menu e del campo | ✓ (`width: 100%`) | Da fare | |
| `language` | Testi: errore, testo troppo corto o lungo, caricamento, nessun risultato, ricerca, limite | ✓ | Da fare | Dizionari italiano e inglese inclusi, testi sostituibili con `labels`, come Tick Tock Picker |
| `dir`, `disabled`, `multiple`, `theme`, `debug` | Direzione, stato, tema | | Da fare | |

### Metodi ed eventi

| Originale | Comportamento | Manager | Stato |
| --- | --- | --- | --- |
| `open`, `close`, `destroy` | Apertura, chiusura, distruzione | | Da fare |
| `data` | Oggetti selezionati (`id`, `text` e dati aggiuntivi) | ✓ (`shopping-bag.js`) | Da fare |
| Nuove option da script (`new Option(...)` + `change`) | Aggiunta di valori dall'esterno | | Da fare |
| `opening`, `open`, `closing`, `close` | Apertura e chiusura, prima e dopo | | Da fare |
| `selecting`, `select`, `unselecting`, `unselect` | Scelta e rimozione, prima (annullabile) e dopo | | Da fare |
| `clearing`, `clear` | Svuotamento, prima e dopo | | Da fare |

## 3. Tag (bootstrap-tagsinput 0.7.1)

| Originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `tagClass` | Classi del tag (anche funzione dell'elemento) | ✓ (badge con taglia e colore) | Da fare | |
| `itemValue`, `itemText`, `itemTitle` | Tag come oggetti: valore, testo, titolo | ✓ (con suggerimenti) | Da fare | |
| `freeInput` | Tag liberi oppure solo dai suggerimenti | ✓ | Da fare | |
| `addOnBlur` | Aggiunge il testo quando il campo perde il focus | | Da fare | |
| `maxTags`, `maxChars` | Numero massimo di tag e di caratteri per tag | ✓ (`maxTags`) | Da fare | |
| `confirmKeys` | Tasti che confermano il tag | ✓ (Invio, virgola, spazio) | Da fare | Con `KeyboardEvent.key`, non codici numerici |
| `delimiter`, `delimiterRegex` | Separatore del valore inviato | ✓ (virgola) | Da fare | Il Manager fa `explode( ',', … )` |
| `cancelConfirmKeysOnEmpty` | I tasti di conferma non agiscono a campo vuoto | ✓ | Da fare | |
| `onTagExists` | Reazione a un tag già presente (evidenziazione) | | Da fare | |
| `trimValue` | Toglie gli spazi | ✓ | Da fare | |
| `allowDuplicates` | Tag ripetuti | ✓ | Da fare | |
| `typeahead`, `typeaheadjs` | Suggerimenti durante la digitazione | ✓ | Da fare | Riusa la modalità autocompletamento |
| Su `<select multiple>` | I tag diventano le option selezionate | | Da fare | |
| `add`, `remove`, `removeAll`, `refresh`, `items`, `focus`, `input`, `destroy` | Metodi | ✓ (`add`, `remove`) | Da fare | |
| `beforeItemAdd`, `itemAdded`, `beforeItemRemove`, `itemRemoved`, `itemAddedOnInit` | Eventi; i `before*` sono annullabili | | Da fare | |
| Valori iniziali | Tag presenti al caricamento | ✓ (`data-tagsvalues`) | Da fare | |

## 4. Autocompletamento (typeahead.js 0.11.1 e Bloodhound)

| Originale | Comportamento | Manager | Stato | Note |
| --- | --- | --- | --- | --- |
| `minLength` | Caratteri minimi prima dei suggerimenti | ✓ | Da fare | |
| `highlight` | Evidenzia nel suggerimento il testo cercato | ✓ | Da fare | Come testo, mai HTML |
| `hint` | Completamento in grigio nel campo | ✓ | Da fare | |
| `classNames` | Classi dei pezzi del menu | | Da fare | Classi `super-select-*` |
| Più dataset | Gruppi di suggerimenti da sorgenti diverse, con `name` | | Da fare | |
| `source`, `async` | Sorgente sincrona o asincrona | ✓ | Da fare | |
| `limit` | Numero massimo di suggerimenti | ✓ (`Infinity` nei tag) | Da fare | |
| `display` / `displayKey` | Testo mostrato e inserito | ✓ | Da fare | |
| `templates`: `notFound`, `pending`, `header`, `footer`, `suggestion` | Contenuti del menu | | Da fare | |
| `val`, `open`, `close`, `destroy` | Metodi | | Da fare | |
| `active`, `idle`, `open`, `close`, `change`, `render`, `select`, `autocomplete`, `cursorchange`, `asyncrequest`, `asynccancel`, `asyncreceive` | Eventi | ✓ (`select`, come `autocompleteselect` di jQuery UI) | Da fare | |
| Bloodhound `remote`: `url`, `wildcard`, `prepare`, `rateLimitBy`, `rateLimitWait`, `transform`, `transport` | Ricerca remota con attesa (debounce o throttle) | ✓ (testo concatenato all'URL, `transform`) | Da fare | Stesso motore della ricerca remota |
| Bloodhound `local`, `prefetch` (con `cache`, `ttl`, `thumbprint`) | Dati locali o scaricati una volta e conservati | | Da fare | |
| Bloodhound `datumTokenizer`, `queryTokenizer`, `identify`, `sufficient`, `sorter` | Indicizzazione e ordinamento | | Da fare | |
| "Selezione obbligata" (`forceSelection` di `AutocompleteField`) | Il testo non scelto dai suggerimenti si svuota | ✓ | Da fare | Arriva dall'autocomplete di jQuery UI |

## 5. Comune a tutte le modalità

| Requisito | Manager | Stato |
| --- | --- | --- |
| Valore sempre nell'elemento nativo, `input` e `change` nativi, invio, `FormData`, reset | ✓ | Da fare |
| Header aggiuntivi nelle richieste (`X-Requested-With: XMLHttpRequest`) | ✓ | Da fare |
| Testi in italiano e inglese inclusi, sostituibili con l'opzione `labels` | ✓ | Da fare |
| Tema chiaro e scuro, variante Bootstrap, RTL | ✓ | Da fare |
| Accessibilità: ARIA combobox, nomi, annunci, focus | ✓ | Da fare |
| Plugin jQuery `superSelect` nell'adapter facoltativo, registrato da solo quando jQuery è presente, con eventi anche per i listener jQuery; nucleo senza jQuery (modello finale della #8 di Tick Tock Picker) | ✓ | Da fare |

Con #1 esistono i meccanismi comuni: testi italiani e inglesi sostituibili con `labels`,
eventi nativi con il punto di estensione per jQuery, adapter jQuery con registrazione
automatica (vedi il [contratto del componente](component-contract.md)). Le righe restano
**Da fare** finché le modalità non li usano e li provano.

## Differenze volute

Oltre alle note nelle tabelle:

- Nessuna dipendenza da jQuery, Bootstrap JS o Popper 1; eventi nativi. Il plugin jQuery
  `superSelect` esiste solo caricando l'adapter facoltativo (`./jquery` o il bundle
  `*.jquery.*`).
- Un solo componente con più modalità, scelte dall'elemento e dalle opzioni
  (`remote`, `tags`, `autocomplete`), al posto di quattro plugin.
- Namespace propri per classi, custom property, attributi ed eventi (`super-select`).
- Il posizionamento usa Popper 2, come Tick Tock Picker; `container` (e il `dropdownParent`
  di select2) diventano un'unica opzione.
- Le icone sono SVG del tema, non font di icone.
