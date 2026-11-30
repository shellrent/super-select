# Contratto di identità e collegamento del componente

Questo documento descrive il contratto runtime di `SuperSelect` verificato dai test:
identità, istanze, attributi HTML, configurazione, modalità, eventi, inizializzazione
e jQuery facoltativo. Le funzioni da replicare sono nel [documento dei requisiti](feature-parity.md);
decisioni, stato e problemi aperti nel [contesto del progetto](ai-project-context.md).
Tastiera, ARIA, mouse e posizionamento sono nel [contratto di interazione](interaction-contract.md);
classi e token nel [contratto del tema](style-contract.md); valore da script, form e
risorse nel [contratto del ciclo di vita](lifecycle-contract.md). Il contratto della
distribuzione arriva con #11.

Oggi la modalità `dropdown` ha la sua interfaccia (#2): bottone e menu come
bootstrap-select, singola e multipla (#4), con ricerca interna e liste lunghe (#3). Le
modalità `remote`, `tags` e `autocomplete` non hanno ancora un'interfaccia: l'elemento
resta il controllo nativo fino ai loro task (#7, #8, #9).

## Identità, istanze ed export

| Classe | `NAME` | `DATA_KEY` | `EVENT_KEY` | Plugin jQuery facoltativo |
| --- | --- | --- | --- | --- |
| `SuperSelect` | `super-select` | `super-select` | `.super-select` | `superSelect` |

`BaseComponent` ricava `DATA_KEY` da `NAME`, `EVENT_KEY` da `DATA_KEY` ed
`eventName(name)` aggiungendo `EVENT_KEY`: `SuperSelect.eventName('show')` è
`show.super-select`. Tick Tock Picker usa `tick-tock.<NAME>`; qui il prefisso della
libreria e il `NAME` coincidono, quindi la chiave è il solo `NAME`. `VERSION` deriva da
`package.json` tramite `js/src/version.js`.

`getInstance(elementoOSelettore)` restituisce l'istanza registrata oppure `null`;
`getOrCreateInstance(elementoOSelettore, config)` restituisce quella esistente (senza
applicare la configurazione passata) o ne crea una. `dispose()` rimuove la registrazione
e azzera l'istanza: si può chiamare più volte e una creazione successiva usa una nuova
istanza. Il costruttore chiamato direttamente su un elemento che ha già un'istanza la
sostituisce, distruggendo la precedente dopo aver preparato la nuova. Un selettore che non
trova nessun elemento produce un oggetto senza elemento, come in Bootstrap e Tick Tock
Picker.

È ammesso un solo componente per elemento: se un'altra classe (per esempio una
sottoclasse con un altro `NAME`) ha già registrato l'elemento, la costruzione solleva
`TypeError` prima di modificare il DOM.

Elementi ammessi: `<select>` (singola o `multiple`) e `<input>` dei tipi `text`,
`search`, `email`, `url` e `tel`. Con altri elementi, o con una combinazione di opzioni
non valida (vedi [Modalità](#modalità)), la costruzione solleva `TypeError` senza toccare
il DOM e senza registrare l'istanza. Senza DOM (per esempio in Node) l'import funziona,
mentre la costruzione e `init()` sollevano un errore esplicito.

Gli entry point ESM e CommonJS esportano `SuperSelect`, `init` e `VERSION`, solo come
export nominati; la build UMD espone lo stesso oggetto come `window.superSelect`. Il
modulo dell'adapter jQuery esporta `registerJQuery`; il bundle UMD jQuery espone
`window.superSelectJQuery` con l'API del nucleo e `registerJQuery`.

## Attributi HTML e configurazione

`data-super-select` attiva il componente; `data-super-select-*` e
`data-super-select-config` (JSON) lo configurano. Non esistono alias degli attributi di
bootstrap-select (`data-live-search`, `data-content`…).

```html
<select name="country"
  data-super-select
  data-super-select-config='{"locale":"it-IT","labels":{"noneSelected":"Scegli un paese"}}'
  data-super-select-locale="en-US">…</select>
```

La precedenza, dalla più bassa alla più alta, è quella di Tick Tock Picker:

1. default del componente;
2. oggetto JSON in `data-super-select-config`;
3. singoli attributi `data-super-select-*`;
4. oggetto passato da JavaScript.

`Manipulator` traduce i nomi in camelCase (`liveSearch` ↔ `data-super-select-live-search`)
e normalizza i valori: `true`/`false`, numeri, JSON; la stringa `null` diventa `null`.

**Attributo vuoto.** Come per gli attributi booleani di HTML, un attributo senza valore
indica la presenza dell'opzione: `<input data-super-select data-super-select-tags>`
accende `tags`. Il valore dipende dal tipo dichiarato dell'opzione: `true` se accetta un
booleano o non è dichiarata; altrimenti `null` se accetta `null`, oppure la stringa vuota
se accetta solo stringhe. Per le altre opzioni (per esempio `labels`) l'attributo vuoto
non supera la verifica dei tipi. Nel JSON una stringa vuota resta una stringa vuota.

**JSON non valido.** `data-super-select-config` deve contenere un oggetto JSON. Assente o
vuoto vale `{}`; un testo che non è JSON (per esempio con apici singoli) o un JSON che non
è un oggetto (array, stringa, numero, `null`) solleva `TypeError` con il nome
dell'attributo e il motivo, senza creare l'istanza. Con `init` l'errore si aggiunge a
quelli degli altri elementi.

`data-super-select` (senza suffisso) e `data-super-select-config` non diventano opzioni.
Le opzioni del sanitizer (`sanitize`, `allowList`, `sanitizeFn`) sono escluse da
entrambe le forme HTML e si possono impostare solo da JavaScript.

La verifica dei tipi e la validazione (modalità e testi) avvengono sull'oggetto finale:
un valore HTML di tipo errato può essere sostituito da un'opzione JavaScript valida. Se
il valore finale resta errato la costruzione fallisce senza registrare l'istanza.

| Opzione | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `locale` | `string` | `'default'` | Lingua dei testi: tag BCP 47 o `'default'` (lingua del runtime). Un tag non valido solleva `RangeError` |
| `labels` | `object` | `{}` | Testi che sostituiscono quelli del dizionario, chiave per chiave |
| `remote` | `null`, `object` | `null` | Ricerca remota su `<select>` (#7): le opzioni delle richieste, vedi sotto. Acceso senza `url` né `transport` solleva `RangeError` |
| `tags` | `null`, `boolean`, `object` | `null` | Tag su `<input>` o `<select multiple>` (#8): le opzioni di bootstrap-tagsinput, vedi sotto |
| `autocomplete` | `null`, `object` | `null` | Suggerimenti su `<input>` o nei tag (#9): le opzioni di typeahead.js e Bloodhound, vedi sotto. Acceso senza una sorgente solleva `RangeError` |

Opzioni della tendina (#2), con i nomi di bootstrap-select; il comportamento è nel
[contratto di interazione](interaction-contract.md).

| Opzione | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `noneSelectedText` | `null`, `string` | `null` | Testo del bottone senza scelta; `null` usa `labels.noneSelected` |
| `title` | `null`, `string` | attributo `title` della `<select>` | Segnaposto del bottone; su una singola senza `selected` nel markup aggiunge un'option vuota nascosta (vedi sotto) |
| `style` | `string` | `''` | Classi aggiuntive del bottone |
| `width` | `false`, `string` | `false` | `false` (tema, 100%), `'auto'` (option più larga), `'fit'` (testo del bottone) o una larghezza CSS |
| `size` | `'auto'`, `number`, `false` | `'auto'` | Righe visibili: spazio rimasto nella finestra, un numero intero positivo o nessun limite |
| `header` | `false`, `string` | `false` | Intestazione del menu con pulsante di chiusura |
| `dropdownAlignRight` | `boolean`, `'auto'` | `false` | Menu allineato alla fine del campo, o al lato con spazio |
| `dropupAuto` | `boolean` | `true` | Apre verso l'alto quando sotto non c'è spazio |
| `windowPadding` | `number`, `number[]` | `0` | Margini della finestra da non coprire, fino a quattro lati |
| `display` | `false`, `'static'`, `'dynamic'` | `false` | `'static'` posiziona il menu senza Popper né top layer |
| `container` | `false`, `true`, selettore, elemento | `false` | Elemento che riceve il menu; `true` = `<body>` |
| `showContent` | `boolean` | `true` | HTML di `data-super-select-content` anche sul bottone |
| `showIcon` | `boolean` | `true` | Icone di `data-super-select-icon` |
| `showSubtext` | `boolean` | `false` | Sottotesto dell'option scelta anche sul bottone (solo singola) |
| `showTick` | `boolean` | `false` | Spunta sull'option scelta della singola (sempre sulla multipla) |
| `hideDisabled` | `boolean` | `false` | Nasconde option e gruppi disabilitati |
| `iconBase` | `string` | `''` | Classi davanti alle icone |
| `tickIcon` | `null`, `string` | `null` | Classi della spunta al posto dell'SVG del tema |
| `mobile` | `boolean` | `false` | Menu nativo sui dispositivi touch |
| `selectOnTab` | `boolean` | `false` | `Tab` sceglie l'option attiva prima di uscire |
| `multipleSeparator` | `string` | `', '` | Separatore delle scelte della multipla sul bottone |
| `selectedTextFormat` | `string` | `'values'` | Multipla: `'values'` (i testi), `'static'` (sempre il segnaposto), `'count'` (il conteggio da due scelte), `'count > N'` (il conteggio oltre N) |
| `countSelectedText` | `null`, `string`, `function` | `null` | Testo del conteggio: `{0}` (o `{count}`) scelte, `{1}` (o `{total}`) option; una funzione `(scelte, totale)` solo da JavaScript; `null` usa `labels.countSelected`/`countSelectedOne` |
| `maxOptions` | `false`, `number` | `false` | Massimo di scelte della multipla; sui gruppi `data-super-select-max-options` |
| `maxOptionsText` | `null`, `string`, `array`, `function` | `null` | Messaggio del limite, `{n}` = limite: un testo, `[totale, gruppo]` o una funzione `(limite totale, limite del gruppo)` che restituisce i due testi |
| `actionsBox` | `boolean` | `false` | "Seleziona tutto" e "Deseleziona tutto" nel menu della multipla |
| `selectAllText`, `deselectAllText` | `null`, `string` | `null` | Testi delle azioni; `null` usa i `labels` |
| `doneButton` | `boolean` | `false` | Pulsante di chiusura in fondo al menu della multipla |
| `doneButtonText` | `null`, `string` | `null` | Testo del pulsante di chiusura; `null` usa `labels.done` |
| `liveSearch` | `boolean` | `false` | Campo di ricerca in cima al menu (#3) |
| `liveSearchPlaceholder` | `null`, `string` | `null` | Segnaposto del campo di ricerca |
| `liveSearchNormalize` | `boolean` | `true` | Ricerca senza accenti; attiva di default, diversamente dall'originale |
| `liveSearchStyle` | `'contains'`, `'startsWith'` | `'contains'` | Dove deve trovarsi il testo cercato |
| `noneResultsText` | `null`, `string` | `null` | Messaggio senza risultati, `{0}` = testo cercato; `null` usa `labels.noneResults` |
| `virtualScroll` | `number`, `boolean` | `600` | Da quante option la lista disegna solo le righe in vista; `true` sempre, `false` mai |
| `sanitize` | `boolean` | `true` | Pulizia dell'HTML delle option (solo da JavaScript) |
| `sanitizeFn` | `null`, `function` | `null` | Funzione di pulizia al posto di quella inclusa (solo da JavaScript) |
| `allowList` | `object` | elementi e attributi di Bootstrap | Elementi e attributi ammessi; sostituisce la lista predefinita (solo da JavaScript) |

Opzioni di select2 (#7), con i suoi nomi dove bootstrap-select non ha un equivalente. Valgono
per la ricerca remota e, salvo dove indicato, anche per la tendina.

| Opzione | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `minimumInputLength` | `number` | `0` | Solo ricerca remota: caratteri necessari prima di una richiesta; sotto, il menu dice quanti ne mancano |
| `maximumInputLength` | `number` | `0` | Solo ricerca remota: caratteri massimi, `0` senza limite; sopra, il menu dice quanti ne avanzano |
| `minimumResultsForSearch` | `number` | `0` | Solo tendina con `liveSearch`: il campo di ricerca compare da quel numero di option; negativo mai |
| `matcher` | `null`, `function` | `null` | Solo tendina: `(params, data)` al posto della ricerca interna; tiene le option per cui restituisce un valore vero |
| `sorter` | `null`, `function` | `null` | `(items, params)`: ordine delle voci del primo livello (option e gruppi con `children`) e dei risultati remoti; può restituirne meno |
| `templateResult` | `null`, `function` | `null` | Etichetta di un'option nel menu: riceve l'oggetto dell'option e restituisce un nodo o una stringa HTML, sempre passata dal sanitizer; `null` lascia l'etichetta predefinita |
| `templateSelection` | `null`, `function` | `null` | Lo stesso per le scelte sul bottone |
| `data` | `null`, `array` | `null` | Elementi `{ id, text, selected, disabled, title, children, … }` aggiunti come option (i gruppi come `optgroup`); con `selected` sono scelti e il reset ci torna. Un'option con lo stesso valore non si duplica ma riceve l'oggetto, con i campi aggiuntivi |
| `allowClear` | `boolean` | `false` | Pulsante che svuota il campo, anche con `Canc` o `Backspace` sul bottone chiuso |
| `closeOnSelect` | `null`, `boolean` | `null` | Chiusura dopo una scelta; `null` come l'originale: la tendina multipla resta aperta (bootstrap-select), la ricerca remota si chiude sempre (select2) |
| `selectOnClose` | `boolean` | `false` | La chiusura sceglie l'option attiva, se non è già scelta |
| `scrollAfterSelect` | `boolean` | `false` | Dopo una scelta a menu aperto torna attiva la prima option scelta |
| `dropdownAutoWidth` | `boolean` | `false` | Solo ricerca remota: il menu segue la larghezza dei risultati invece di quella del campo |

`maxOptions` vale anche per la ricerca remota multipla (`maximumSelectionLength` di
select2), `title` è il segnaposto (`placeholder`) e `container` il contenitore del menu
(`dropdownParent`): si usano i nomi di bootstrap-select dove il concetto è lo stesso.

**`remote`.** Le opzioni di `ajax` di select2, con `wildcard` e `rateLimitBy` di Bloodhound.
Un'opzione sconosciuta o un valore non ammesso solleva `RangeError` con il nome
(`remote.delay`); `update({ remote })` sostituisce l'intero gruppo.

| Opzione | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `url` | `string`, `function` | `null` | URL, o funzione dei parametri che lo restituisce |
| `wildcard` | `null`, `string` | `null` | Testo dell'URL sostituito dal testo cercato, codificato; senza `data` non si aggiungono parametri |
| `delay` | `number` | `0` | Attesa in millisecondi dopo la digitazione; l'apertura e la pagina successiva non aspettano |
| `rateLimitBy` | `'debounce'`, `'throttle'` | `'debounce'` | `debounce` aspetta una pausa; `throttle` invia al massimo una richiesta ogni `delay` |
| `data` | `null`, `function` | `null` | `(params)` → parametri della richiesta (oggetto o stringa già codificata); di default `{ term, _type, page, q }` come select2 |
| `method` | `string` | `'GET'` | Con un metodo diverso da `GET` i parametri vanno nel corpo come form |
| `headers` | `object` | `{}` | Header aggiuntivi; a una richiesta della stessa origine si aggiunge `X-Requested-With: XMLHttpRequest`, come faceva jQuery, se non è già impostato |
| `credentials` | `'omit'`, `'same-origin'`, `'include'` | `'same-origin'` | Credenziali di `fetch` |
| `processResults` | `null`, `function` | `null` | `(risposta, params)` → `{ results, pagination: { more } }` o un elenco; senza, la risposta deve essere un elenco o avere già `results` |
| `transport` | `null`, `function` | `null` | `(request, success, failure)` al posto di `fetch`; `request` ha URL, metodo, header, corpo, `params` e `signal`; il valore restituito può avere `abort()` |
| `cache` | `boolean` | `false` | Risultati in memoria per la vita dell'istanza (svuotati da `update()`): la stessa richiesta non si ripete |

**`tags`.** Le opzioni di bootstrap-tagsinput e i valori creati dall'utente di select2
(#8). `true` (anche l'attributo vuoto) accende i tag con i default. Un'opzione sconosciuta
o un valore non ammesso solleva `RangeError` con il nome (`tags.maxTags`); `update({ tags })`
sostituisce l'intero gruppo. Le funzioni si passano solo da JavaScript.

| Opzione | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `items` | `null`, `array` | `null` | Tag iniziali (valori o oggetti) al posto del valore dell'elemento, come `data-tagsvalues` nel Manager |
| `itemValue`, `itemText`, `itemTitle` | `null`, campo, `function` | `null` | Valore, testo e titolo di un oggetto; senza, un oggetto dà `value` o `id` e `text` o `label`, una stringa è valore e testo (su una `<select>` il testo è quello della sua option) |
| `tagClass` | `null`, `string`, `function` | `null` | Classi aggiuntive del tag, anche funzione dell'elemento |
| `freeInput` | `boolean` | `true` | Il testo scritto diventa un tag; con `itemValue` solo tramite `createTag` |
| `addOnBlur` | `boolean` | `true` | Il testo diventa un tag quando il campo perde il focus |
| `maxTags`, `maxChars` | `null`, `number` | `null` | Massimo di tag; lunghezza a cui il testo diventa un tag |
| `confirmKeys` | `string[]` | `['Enter', ',']` | Valori di `KeyboardEvent.key` che confermano il tag (il Manager aggiunge `' '`) |
| `delimiter` | `string` | `','` | Separatore dei valori di un `<input>` |
| `delimiterRegex` | `null`, `RegExp`, `string` | `null` | Divide il valore di un `<input>` al posto di `delimiter` |
| `cancelConfirmKeysOnEmpty` | `boolean` | `false` | A campo vuoto i tasti di conferma fanno il loro effetto normale (Invio invia il form) |
| `onTagExists` | `null`, `function` | `null` | `(item, tag)` per un tag già presente; di default un'evidenziazione breve |
| `trimValue`, `allowDuplicates` | `boolean` | `false` | Toglie gli spazi ai lati; ammette tag ripetuti |
| `tokenSeparators` | `string[]` | `[]` | Caratteri che dividono il testo scritto e incollato, come select2 |
| `tokenizer` | `null`, `function` | `null` | `(testo, separatori)` → testi dei tag, per il testo incollato |
| `createTag` | `null`, `function` | `null` | `({ term })` → elemento del tag, o `null` per rifiutare il testo (select2) |
| `insertTag` | `null`, `function` | `null` | `(elementi, tag)` inserisce il nuovo elemento in una copia dell'elenco (select2); di default in fondo |
| `block` | `boolean` | `false` | Un tag per riga |

**`autocomplete`.** Le opzioni di typeahead.js 0.11.1 e, per ogni dataset, quelle di
Bloodhound (#9). Senza `datasets` il gruppo stesso è l'unico dataset; con `datasets` le
opzioni dei dataset vanno dentro di essi. Un'opzione sconosciuta o un valore non ammesso
solleva `RangeError` con il percorso (`autocomplete.datasets[0].limit`); `update({
autocomplete })` sostituisce l'intero gruppo. Le funzioni si passano solo da JavaScript.

| Opzione | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `minLength` | `number` | `1` | Caratteri prima dei suggerimenti |
| `highlight` | `boolean` | `false` | Evidenzia le parole cercate nei suggerimenti (`super-select-highlight`) |
| `hint` | `boolean` | `true` | Completamento in grigio dietro il campo (solo nella modalità autocompletamento) |
| `forceSelection` | `boolean` | `false` | All'uscita dal campo svuota un testo che non viene da un suggerimento (`AutocompleteField`) |
| `classNames` | `null`, `object` | `null` | Classi aggiuntive di `input`, `hint`, `menu`, `dataset`, `suggestion`, `cursor`, `highlight` |
| `datasets` | `null`, `array` | `null` | I dataset, ciascuno con le opzioni della tabella seguente |

| Opzione del dataset | Tipo | Default | Descrizione |
| --- | --- | --- | --- |
| `name` | `null`, `string` | `dataset-<n>` | Nome, anche nella classe `super-select-dataset-<nome>` e negli eventi |
| `source` | `null`, `array`, `function` | `null` | Un elenco (dati locali) o `(query, sync, async)` come typeahead |
| `async` | `null`, `boolean` | `null` | Se arrivano risultati asincroni; di default dalla sorgente |
| `limit` | `number` | `5` | Suggerimenti al massimo; anche `Infinity`, come i tag del Manager |
| `display` | `null`, campo, `function` | `null` | Testo scritto nel campo; senza, una stringa o `value`, `text`, `label` di un oggetto (nei tag il testo del tag) |
| `templates` | `null`, `object` | `null` | `notFound`, `pending`, `header`, `footer` (testo HTML o funzione di `{ query, suggestions, dataset }`) e `suggestion` (funzione del suggerimento); HTML sempre ripulito, o un nodo |
| `local` | `null`, `array` | `null` | Dati locali indicizzati |
| `prefetch` | `null`, `string`, `object` | `null` | URL scaricato una volta, o `{ url, cache, cacheKey, ttl, thumbprint, prepare, transform, headers, credentials }` (cache in localStorage per un giorno) |
| `remote` | `null`, `string`, `object` | `null` | URL o le opzioni del motore di `remote` (#7) con `prepare(query, request)` e `transform(risposta)` di Bloodhound; `cache` di default attiva |
| `datumTokenizer`, `queryTokenizer` | `null`, `'whitespace'`, `'nonword'`, `{ type, keys }`, `function` | `null` | Parole dei dati e della ricerca; di default gli spazi del testo mostrato |
| `identify` | `null`, campo, `function` | `null` | Identità di un dato, per i duplicati tra locali e remoti; di default il JSON del dato |
| `sufficient` | `number` | `5` | Sotto questo numero di risultati locali si chiede al server |
| `sorter` | `null`, `function` | `null` | Confronto per ordinare i risultati locali |

I parametri di una ricerca sono `{ term, _type: 'query' }` e, per la pagina successiva,
`{ term, _type: 'query:append', page }`, come in select2; `term` è sempre una stringa,
anche vuota all'apertura. Senza `processResults` il formato del Manager, `GET <url>?term=`
con risposta `[{ id, text, html }]`, funziona così com'è.

Valori non ammessi di `size`, `display`, `dropdownAlignRight`, `width` (`true`),
`windowPadding`, `liveSearchStyle`, `virtualScroll`, `selectedTextFormat`, `maxOptions`,
`minimumInputLength`, `maximumInputLength`, `minimumResultsForSearch` e `data`
sollevano `RangeError`, come un
`container` che non esiste.

### Attributi delle option e dei gruppi

| Attributo | Effetto |
| --- | --- |
| `data-super-select-content` | HTML dell'option nel menu, e sul bottone con `showContent`; sempre passato dal sanitizer |
| `data-super-select-subtext` | Testo secondario, nel menu e con `showSubtext` sul bottone; anche sugli `optgroup` |
| `data-super-select-icon` | Classi di un'icona davanti al testo (con `iconBase`); anche sugli `optgroup` |
| `data-super-select-divider` | L'option diventa un separatore (presente, o con qualsiasi valore tranne `false`) |
| `data-super-select-tokens` | Parole chiave aggiuntive per la ricerca, separate da spazi |
| `data-super-select-max-options` (sugli `optgroup`) | Massimo di scelte nel gruppo, su una multipla |
| `title` | Testo dell'option sul bottone |
| `class`, `style` | Copiati sull'option del menu; le classi dell'`optgroup` passano alle sue option |
| `disabled`, `hidden` | Option disabilitate (anche da un `optgroup` disabilitato) o escluse dal menu |

I separatori dividono anche un gruppo dalle voci vicine, mai due di fila, come in
bootstrap-select. Il testo, i sottotesti, le etichette dei gruppi e i `title` sono sempre
inseriti come testo.

**Segnaposto `title`.** Su una `<select>` singola con `title` (opzione o attributo) il
componente aggiunge in testa un'`<option value="" hidden data-super-select-placeholder>`, come
l'option del titolo di bootstrap-select. La sceglie se nessuna option è `selected` nel markup
e uno script non ha già scelto un'option diversa dalla prima: il bottone mostra il titolo,
il form invia un valore vuoto e il reset ci torna. `dispose()` la toglie e, se era scelta,
torna alla scelta predefinita della `<select>`. Un'istanza che ne sostituisce un'altra sullo
stesso elemento eredita l'option del segnaposto e gli `id` dati alle label, quindi valore e
nome del bottone restano.
Le opzioni non dichiarate vengono conservate ma non verificate.

### Testi

I dizionari inclusi sono inglese e italiano, scelti dalla lingua di `locale` (`it`,
`it-IT`, `it-CH` → italiano; le altre → inglese). `labels` sostituisce singole chiavi;
una chiave sconosciuta o un valore che non è una stringa non vuota solleva `RangeError`.
Un'opzione esplicita con il nome dell'originale (per esempio `noneSelectedText`), quando
il task che la introduce la dichiara, prevale sul dizionario. I segnaposto hanno un nome
(`{query}`), non una posizione come in bootstrap-select (`{0}`). Le chiavi crescono con i
task: oggi sono `noneSelected`, `noneResults`, `selectAll`, `deselectAll`, `done`, `close`,
`search`, `resultsOne`, `results` (`{count}`), `countSelectedOne`, `countSelected`
(`{count}`, `{total}`), `maxOptionsOne`, `maxOptions`, `maxOptionsGroupOne`,
`maxOptionsGroup` (`{n}`) e, con la ricerca remota, `noResults` (nessun risultato senza
testo cercato), `searching`, `loadingMore`, `errorLoading`, `inputTooShortOne`,
`inputTooShort`, `inputTooLongOne`, `inputTooLong` (`{n}` caratteri mancanti o in più) e
`clear` (nome del pulsante di `allowClear`); con i tag `tagList` (nome dell'elenco, dopo la
label del campo), `removeTag`, `tagAdded`, `tagRemoved` e `tagExists` (`{tag}` è il testo). I testi italiani della ricerca remota non
ricopiano quelli di select2 (per esempio "Inserisci almeno 2 caratteri" al posto di "Per
favore inserisci 2 o più caratteri").

## Modalità

La modalità si ricava dall'elemento e dalle opzioni, senza un'opzione `mode`
(`resolveMode`, decisione del 2026-11-20). Un'opzione è accesa se vale `true` o un
oggetto, spenta se vale `false`, `null` o manca. La proprietà in sola lettura `mode`
dell'istanza restituisce la modalità (`null` dopo `dispose`).

| Elemento | Opzioni | Modalità |
| --- | --- | --- |
| `<select>`, singola o multipla | nessuna | `dropdown` |
| `<select>`, singola o multipla | `remote` | `remote` |
| `<select multiple>` | `tags` (anche con `autocomplete`), come bootstrap-tagsinput su una select | `tags` |
| `<input>` di testo | `tags` (anche con `autocomplete`, che dà i suggerimenti dei tag) | `tags` |
| `<input>` di testo | `autocomplete` | `autocomplete` |

Combinazioni rifiutate con `TypeError`: `tags` su una `<select>` singola; `tags` insieme a
`remote` (i suggerimenti remoti dei tag arrivano da `autocomplete`); `autocomplete` su una
`<select>` senza `tags`; `remote` su un `<input>` (l'autocompletamento remoto si configura
in `autocomplete`); un `<input>` senza `tags` né `autocomplete`.

## Eventi

Gli eventi della libreria si chiamano `<evento>.super-select`, partono dall'elemento su
cui è creata l'istanza (`<select>` o `<input>`), risalgono il DOM e sono cancellabili;
il payload è una proprietà dell'evento (`event.reason`), non `event.detail`. Si ascoltano
con `addEventListener(SuperSelect.eventName('…'), …)`.

| Evento | Quando | Payload |
| --- | --- | --- |
| `show`, `shown` | Prima (cancellabile) e dopo l'apertura del menu | `relatedTarget` (il bottone), `reason` |
| `hide`, `hidden` | Prima (cancellabile) e dopo la chiusura | `relatedTarget`, `reason` |
| `loaded` | Dopo la creazione, alla fine dello script che l'ha creata, come in bootstrap-select | |
| `rendered` | Dopo la creazione e dopo `render()` | |
| `refreshed` | Dopo `refresh()` | |
| `changed` | Dopo ogni `change` della `<select>`, dal menu o da uno script | `clickedIndex`, `isSelected`, `previousValue` (stringa o elenco), tutti `null` per un `change` lanciato da uno script; con `selectAll()`/`deselectAll()` solo `previousValue` |
| `maxReached`, `maxReachedGrp` | Una scelta, o "Seleziona tutto", si ferma al limite totale o del gruppo | |
| `select`, `selected` | Prima (cancellabile) e dopo la scelta di un'option dal menu, dopo `changed` | `data` (oggetto dell'option, come `data()`, anche per un risultato remoto non ancora nella `<select>`: `id` come stringa ed `element` l'option che vi entrerà), `reason` |
| `unselect`, `unselected` | Prima (cancellabile) e dopo la rimozione di una scelta dal menu della multipla | `data`, `reason` |
| `clear`, `cleared` | Prima (cancellabile) e dopo lo svuotamento di `allowClear` | `data`: elenco degli oggetti tolti |
| `select`, `selected` (autocompletamento) | Prima (cancellabile) e dopo la scelta di un suggerimento | `suggestion`, `dataset`, `reason` |
| `autocomplete` | Autocompletamento: l'hint diventa il testo del campo (cancellabile) | `suggestion`, `dataset` |
| `highlight` | Autocompletamento: cambia il suggerimento attivo (cancellabile), come `cursorchange` | `suggestion` (o `null`), `dataset` |
| `rendered` (autocompletamento) | Dopo ogni disegno dei suggerimenti | `query`, `suggestions` |
| `tagAdd`, `tagAdded` | Tag: prima (cancellabile) e dopo l'aggiunta di un tag; `tagAdded` arriva anche per i tag della creazione, durante la costruzione | `item`, `reason` (`'keyboard'`, `'paste'`, `'blur'`, `'api'`, `'initial'`), `initial` |
| `tagRemove`, `tagRemoved` | Tag: prima (cancellabile) e dopo la rimozione di un tag | `item`, `reason` (`'keyboard'`, `'click'`, `'api'`) |
| `request` | Ricerca remota e autocompletamento (con `dataset`): prima di una richiesta (cancellabile: il menu resta senza messaggio) | `params`, `url`, `method`, `headers`, `body`, `credentials` |
| `response` | Ricerca remota: risposta letta, anche dalla cache | `params`, `results`, `pagination`, `cached`, `response` (JSON del server, `null` dalla cache) |
| `requestAbort` | Ricerca remota: richiesta annullata da una nuova ricerca o dalla chiusura del menu (non da `dispose()`) | `params` |
| `requestError` | Ricerca remota: errore della richiesta | `params`, `reason` (`'network'`, `'http'`, `'parse'`, `'format'`, `'transport'`, `'request'`), `status`, `error` |

Gli eventi di select2 hanno qui il modello di Bootstrap: `opening`/`open` e
`closing`/`close` diventano `show`/`shown` e `hide`/`hidden`, `selecting`/`select` diventano
`select`/`selected`, `unselecting`/`unselect` diventano `unselect`/`unselected`,
`clearing`/`clear` diventano `clear`/`cleared`. `val()`, `selectAll()` e
`deselectAll()` non emettono gli eventi della scelta, come `val()` in select2.

`reason` vale:

- `'api'` per una chiamata ai metodi;
- `'click'` e `'keyboard'` per l'apertura;
- `'select'`, `'escape'`, `'tab'`, `'outside'`, `'close'`, `'done'`, `'toggle'`, `'other'` (si apre un altro menu), `'reset'`, `'disabled'` e `'removed'` per la chiusura;
- `'select'`, `'tab'` (`selectOnTab`) e `'close'` (`selectOnClose`) per gli eventi della scelta.

### Metodi

| Metodo | Effetto |
| --- | --- |
| `show(reason?)`, `hide(reason?)`, `toggle(reason?)` | Aprono e chiudono il **menu** (anche quello dei suggerimenti: senza suggerimenti `show()` li chiede e il menu si apre quando arrivano) e restituiscono `true` se hanno agito. Diversamente da bootstrap-select, dove `show()` e `hide()` mostrano e nascondono l'intero campo |
| `render()` | Riscrive il bottone e lo stato delle option dalla `<select>`, poi emette `rendered` |
| `val(valore?)`, `refresh()`, `update(opzioni)`, `setStyle(classi, azione?)`, `enable()`, `disable()`, `mobile()` | Valore e aggiornamenti da script, descritti nel [contratto del ciclo di vita](lifecycle-contract.md) |
| `selectAll()`, `deselectAll()` | Sulla multipla scelgono o tolgono le option visibili (i risultati di una ricerca attiva) e abilitate, entro i limiti, con un solo `change`; restituiscono `true` se la selezione è cambiata, `false` su una singola e nella ricerca remota |
| `add(item)`, `remove(item)`, `removeAll()` | Tag: aggiungono o tolgono tag (`remove` accetta l'elemento o il valore; su un `<input>` una stringa con il delimitatore aggiunge più tag), con un solo `change`; restituiscono `true` se il valore è cambiato, `false` nelle altre modalità |
| `items()`, `input()`, `focus()` | Tag: copia degli elementi e campo di testo (`undefined` e `null` nelle altre modalità); `focus()` sposta il focus sul bottone o sul campo di testo |
| `data()` | Gli oggetti delle option scelte, come `data()` di select2: `id`, `text`, i campi aggiuntivi dell'elemento di `data` o del risultato remoto, `selected`, `disabled` ed `element` (l'`<option>`). Sempre un elenco, anche sulla singola; con i tag gli elementi |
| `dispose()` | Distrugge l'istanza e rimette la `<select>` com'era |
| `SuperSelect.clearMenus(event)` | Chiude i menu aperti per un clic o un `Tab` fuori; lo usa il listener sul documento |

`EventHandler` gestisce i namespace per token separati da punti: la rimozione di
`.super-select.base` preserva `.super-select.extra` e `.application`; lo stesso callback
può avere registrazioni indipendenti in più namespace e un listener `one()` rimuove
soltanto la propria. Il registro usa `WeakMap`. Ogni vista registra listener e timer in un
`ResourceScope`, che al rilascio rimuove soltanto le proprie risorse.

`EventHandler` offre un solo punto di estensione, `setEventBridge(bridge)`: il bridge
riceve elemento, nome e payload di ogni evento con namespace prima dell'invio nativo e
può restituire `propagationStopped`, `immediatePropagationStopped`, `defaultPrevented` e
`preventDefault()` per allineare l'altro sistema di eventi. Il nucleo non sa a chi li
inoltra; lo usa l'adapter jQuery.

## Inizializzazione dall'HTML

Sul modello di tick-tock-picker#24. L'import registra il componente senza toccare il DOM.
Al `DOMContentLoaded`, oppure subito se il documento è già stato analizzato (script
`module`, `defer` o caricati dopo), l'entry point inizializza gli elementi con
`data-super-select`, senza aspettare immagini e altre risorse dell'evento `load`.
`data-super-select-no-auto-init` su `<html>` o `<body>` disattiva questa inizializzazione.

`init(root = document)` crea le istanze mancanti per gli elementi con `data-super-select`
dentro `root` (documento, elemento o frammento) e per `root` stesso se ha l'attributo.
Le istanze esistenti restano invariate: chiamarla di nuovo non crea duplicati e non
modifica il DOM. Si usa per il contenuto aggiunto dopo (per esempio via ajax), perché non
c'è un osservatore del DOM. Un elemento non valido non ferma gli altri: alla fine `init`
solleva il suo errore, oppure un `AggregateError` con tutti gli errori. Con un argomento
che non è un nodo solleva `TypeError`.

Listener globali: all'import la libreria non registra listener su `document` o `window`,
a parte quello una tantum del `DOMContentLoaded` quando il documento è ancora in
caricamento. La prima istanza aggiunge al documento un listener `click` e uno `keyup`,
condivisi da tutte le istanze, che chiuderanno i menu aperti al clic esterno o al Tab
(#2); le istanze successive non ne aggiungono altri.

## jQuery facoltativo

Modello finale di tick-tock-picker#8. Il nucleo non contiene codice jQuery: un test cerca
la stringa `jquery` nei sorgenti del nucleo e nei bundle compilati, chunk compresi. Senza
l'adapter, la presenza di `window.jQuery` non cambia nulla: niente plugin né eventi jQuery.

L'adapter è `@shellrent-library/super-select/jquery` (sorgente `js/jquery.js`) oppure il
bundle `super-select.jquery.bundle.js`. Caricato in una pagina con `window.jQuery`,
registra subito `$.fn.superSelect`; se jQuery arriva dopo, lo registra al
`DOMContentLoaded`. `registerJQuery($)` lo registra su un'istanza non globale; la
registrazione è idempotente e solleva `TypeError` se l'argomento non è jQuery.
`data-super-select-no-jquery` sul `<body>` impedisce registrazione e inoltro degli eventi.

Il plugin accetta `$(el).superSelect(config)` e `$(el).superSelect('metodo', ...argomenti)`,
espone `Constructor` (la classe) e `noConflict()`, che ripristina il plugin precedente e
restituisce l'interfaccia.

- **Creazione.** `$(el).superSelect(config)` crea le istanze mancanti con
  `getOrCreateInstance`. Su un elemento che ha già un'istanza le opzioni **non** si
  applicano, come in Tick Tock Picker: per cambiare la configurazione c'è `update`.
- **Metodi.** Tutti i metodi pubblici di ogni modalità: `show`, `hide`, `toggle`,
  `render`, `refresh`, `update`, `setStyle`, `enable`, `disable`, `mobile`, `selectAll`,
  `deselectAll`, `val`, `data`, `add`, `remove`, `removeAll`, `items`, `input`, `focus`,
  `dispose`. I metodi privati o sconosciuti sollevano `TypeError`. Gli oggetti jQuery nelle
  opzioni e negli argomenti diventano l'elemento DOM che contengono.
- **Valori restituiti.** I metodi che leggono un valore (`val()` senza argomenti, `data`,
  `items`, `input`) restituiscono quello del primo elemento, come `.val()` di jQuery, e
  `undefined` su una collezione vuota; `input` restituisce l'elemento DOM. Gli altri
  restituiscono l'oggetto jQuery per il chaining, anche quando il metodo del nucleo
  restituisce un booleano.

Con l'adapter, ogni evento della libreria arriva una volta ai listener jQuery e una ai
listener nativi, prima ai primi, con lo stesso payload:

- il payload è sull'evento, come per i listener nativi, ed è anche il secondo argomento
  dei gestori jQuery, `(event, payload)`. jQuery sostituisce `event.data` con i dati
  passati a `.on()`: il `data` di `select`, `unselect` e `clear` si legge da `payload.data`;
- `preventDefault()` funziona da entrambi i lati; `stopPropagation()` in un listener jQuery
  ferma la risalita nativa;
- un gestore di `select.super-select` riceve solo l'evento della libreria, non l'evento
  nativo `select` della selezione di testo in un `<input>`, che jQuery darebbe a ogni
  gestore di quel tipo; e l'evento della libreria non chiama `input.select()`, come
  `trigger()` farebbe con il metodo che ha il nome dell'evento. Per entrambe le cose
  l'adapter aggiunge degli agganci in `$.event.special.select` (`handle` e `_default`),
  che agiscono solo sui gestori e sugli eventi del namespace `super-select` e chiamano gli
  agganci che la pagina aveva già;
- `dispose()` toglie i gestori del componente: dopo non arrivano più eventi. I gestori
  della pagina, jQuery e nativi, restano registrati e ricevono gli eventi di una nuova
  istanza sullo stesso elemento.

## Codice di base

`BaseComponent`, `EventHandler`, `Data`, `Manipulator`, `SelectorEngine`, `Config`,
`ResourceScope`, `HostState`, il sanitizer e le utilità di `util/index.js` sono ripresi da
Tick Tock Picker (in origine da Bootstrap, MIT, con le attribuzioni nei file) e adattati al
namespace `super-select`, in attesa del pacchetto comune (tick-tock-picker#28). Le
differenze di comportamento rispetto a Tick Tock Picker sono annotate nel
[contesto](ai-project-context.md#codice-di-base-ripreso-da-tick-tock-picker).

## Verifiche del contratto

| Area | Regressioni di riferimento | Limite della verifica |
| --- | --- | --- |
| Modalità ed errori delle combinazioni | [mode.test.js](../tests/unit/mode.test.js) | Logica pura, su oggetti al posto degli elementi |
| Precedenza, normalizzazione, attributo vuoto, tipi, JSON non valido, opzioni del sanitizer, registro delle istanze | [config.test.js](../tests/unit/config.test.js) | Elementi simulati; attributo vuoto e JSON non valido anche nel browser in data-api.spec.js |
| Testi e lingue | [labels.test.js](../tests/unit/labels.test.js) | Solo le chiavi attuali |
| Namespace, `one()`, eventi e bridge | [event-handler.test.js](../tests/unit/event-handler.test.js) | Su `EventTarget`, senza DOM |
| Listener e timer di una vista | [resource-scope.test.js](../tests/unit/resource-scope.test.js) | |
| Export, identità, assenza di jQuery nei sorgenti del nucleo, tipi delle opzioni | [public-api.test.js](../tests/unit/public-api.test.js) | Le dichiarazioni non sono compilate: i test dei tipi arrivano con #11 |
| Istanze, `dispose`, sostituzione, un componente per elemento, errori senza modifiche al DOM, configurazione dall'HTML, codice di base nel browser | [identity.spec.js](../tests/browser/identity.spec.js) | |
| `init(root)`, `DOMContentLoaded` prima di un'immagine lenta (ESM e UMD), opt-out su `<html>`/`<body>`, errori raccolti, listener globali solo dalla prima istanza | [data-api.spec.js](../tests/browser/data-api.spec.js) | Non osserva il DOM: il contenuto aggiunto dopo richiede `init` |
| Adapter con jQuery 4 e 3, nucleo che ignora jQuery, `registerJQuery`, `noConflict`, opt-out, bridge, bundle con jQuery caricato dopo; ogni metodo di ogni modalità con valori restituiti e chaining, ogni evento ai listener jQuery e nativi con il payload, ogni evento cancellabile annullato da jQuery, `select` senza selezione del testo, `dispose`; le altre suite senza jQuery | [jquery.spec.js](../tests/browser/jquery.spec.js) | jQuery 3 è la 3.x più recente che soddisfa `^3.7.1` (la devDependency `jquery3`) |
| Bundle UMD (anche minificati, con e senza Popper), Popper esterno nei moduli e incluso nei `.bundle`, CommonJS in Node, assenza di jQuery nei bundle del nucleo | [distribution.spec.js](../tests/browser/distribution.spec.js) | |
| Opzioni, attributi delle option, eventi e metodi della tendina | [dropdown.spec.js](../tests/browser/dropdown.spec.js), [dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js) | Vedi il contratto di interazione |
| Pagina di sviluppo e pagina di confronto senza originali | [smoke.spec.js](../tests/browser/smoke.spec.js) | Il confronto con gli originali è uno strumento manuale, fuori dalla CI |
