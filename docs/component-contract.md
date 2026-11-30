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
| `remote` | `null`, `boolean`, `object` | `null` | Ricerca remota su `<select>` (#7) |
| `tags` | `null`, `boolean`, `object` | `null` | Tag su `<input>` o `<select multiple>` (#8) |
| `autocomplete` | `null`, `boolean`, `object` | `null` | Suggerimenti su `<input>` o nei tag (#9) |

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

Valori non ammessi di `size`, `display`, `dropdownAlignRight`, `width` (`true`),
`windowPadding`, `liveSearchStyle`, `virtualScroll`, `selectedTextFormat` e `maxOptions`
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
Le opzioni delle modalità scelgono già la modalità; il loro contenuto lo definiscono i
task che le implementano. Le opzioni non dichiarate vengono conservate ma non verificate.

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
`maxOptionsGroup` (`{n}`).

## Modalità

La modalità si ricava dall'elemento e dalle opzioni, senza un'opzione `mode`
(`resolveMode`, decisione del 2026-11-20). Un'opzione è accesa se vale `true` o un
oggetto, spenta se vale `false`, `null` o manca. La proprietà in sola lettura `mode`
dell'istanza restituisce la modalità (`null` dopo `dispose`).

| Elemento | Opzioni | Modalità |
| --- | --- | --- |
| `<select>`, singola o multipla | nessuna | `dropdown` |
| `<select>`, singola o multipla | `remote` | `remote` |
| `<select multiple>` | `tags` (anche con `autocomplete`) | `tags` |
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

`reason` vale:

- `'api'` per una chiamata ai metodi;
- `'click'` e `'keyboard'` per l'apertura;
- `'select'`, `'escape'`, `'tab'`, `'outside'`, `'close'`, `'done'`, `'toggle'`, `'other'` (si apre un altro menu), `'reset'`, `'disabled'` e `'removed'` per la chiusura.

### Metodi

| Metodo | Effetto |
| --- | --- |
| `show(reason?)`, `hide(reason?)`, `toggle(reason?)` | Aprono e chiudono il **menu** e restituiscono `true` se hanno agito. Diversamente da bootstrap-select, dove `show()` e `hide()` mostrano e nascondono l'intero campo |
| `render()` | Riscrive il bottone e lo stato delle option dalla `<select>`, poi emette `rendered` |
| `val(valore?)`, `refresh()`, `update(opzioni)`, `setStyle(classi, azione?)`, `enable()`, `disable()`, `mobile()` | Valore e aggiornamenti da script, descritti nel [contratto del ciclo di vita](lifecycle-contract.md) |
| `selectAll()`, `deselectAll()` | Sulla multipla scelgono o tolgono le option visibili (i risultati di una ricerca attiva) e abilitate, entro i limiti, con un solo `change`; restituiscono `true` se la selezione è cambiata, `false` su una singola |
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

Il plugin accetta `$(el).superSelect(config)` (crea le istanze mancanti con
`getOrCreateInstance`) e `$(el).superSelect('metodo', ...argomenti)`, restituisce
l'oggetto jQuery per il chaining, espone `Constructor` (la classe) e `noConflict()`, che
ripristina il plugin precedente e restituisce l'interfaccia. Accetta solo i metodi
pubblici elencati nell'adapter (oggi `show`, `hide`, `toggle`, `render`, `refresh`, `update`, `setStyle`, `enable`, `disable`, `mobile`, `selectAll`, `deselectAll`, `dispose`; `val`, che restituisce un valore, con #10) e
rifiuta con `TypeError` i metodi privati o sconosciuti. Gli oggetti jQuery nelle opzioni
e negli argomenti diventano l'elemento DOM che contengono.

Con l'adapter, ogni evento della libreria arriva una volta ai listener jQuery e una ai
listener nativi, prima ai primi. `preventDefault()` funziona da entrambi i lati;
`stopPropagation()` in un listener jQuery ferma la risalita nativa.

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
| Adapter con jQuery 4 e 3, nucleo che ignora jQuery, `registerJQuery`, `noConflict`, opt-out, bridge, bundle con jQuery caricato dopo | [jquery.spec.js](../tests/browser/jquery.spec.js) | I metodi della tendina passano dal plugin, ma sono provati attraverso jQuery solo con #10 |
| Bundle UMD (anche minificati, con e senza Popper), Popper esterno nei moduli e incluso nei `.bundle`, CommonJS in Node, assenza di jQuery nei bundle del nucleo | [distribution.spec.js](../tests/browser/distribution.spec.js) | |
| Opzioni, attributi delle option, eventi e metodi della tendina | [dropdown.spec.js](../tests/browser/dropdown.spec.js), [dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js) | Vedi il contratto di interazione |
| Pagina di sviluppo e pagina di confronto senza originali | [smoke.spec.js](../tests/browser/smoke.spec.js) | Il confronto con gli originali è uno strumento manuale, fuori dalla CI |
