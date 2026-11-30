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

Tema (#6): chiaro e scuro, variante Bootstrap, RTL, contrasto elevato e axe sono verificati per
la tendina ([styles.spec.js](../tests/browser/styles.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js)); le righe
comuni restano **Da fare** finché le altre modalità non li soddisfano. La riga sull'elemento nativo e i form è verificata per la tendina (#5, [forms.spec.js](../tests/browser/forms.spec.js)); resta
**Da fare** finché le altre modalità non la soddisfano.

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
- Tendina multipla (#4), rispetto a bootstrap-select:
  - "Seleziona tutto" e `selectAll()` rispettano `maxOptions` e i limiti dei gruppi;
  - `Ctrl`+`A` sceglie o toglie tutte le option visibili;
  - il nome del bottone include il numero di scelte e il limite raggiunto viene annunciato;
  - il testo predefinito del pulsante di chiusura è "Done"/"Fatto" (nell'originale "Close").
