# Contesto e stato del progetto per gli agent AI

Questo documento raccoglie decisioni, stato dei lavori e problemi aperti, così che gli
agent possano riprendere il lavoro senza dipendere dalla cronologia di una chat. Le
istruzioni operative sono in [AGENTS.md](../AGENTS.md); comandi e output della build nel
[README](../README.md); le funzioni da replicare nel [documento dei requisiti](feature-parity.md).

## Obiettivo e decisioni concordate

Super Select sostituisce, nel Manager Shellrent e in altri progetti, quattro plugin
jQuery con un componente JavaScript senza jQuery. Nasce dalla roadmap del frontend del
Manager ([manager-shellrent#6003](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6003)):
[#6195](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6195)
descrive il componente, [#6017](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6017)
la sua adozione nel Manager.

- **Perché un componente nostro.** bootstrap-select piace molto ed è usato ovunque nel
  Manager: HTML nelle option, sia nel menu sia sul bottone; ricerca interna; aspetto
  curato e comodo. Tom Select è stato provato e non ha convinto. select2 serve quando le
  option sono tante e si cercano via ajax. La UX a due box affiancati di multi-select
  non piace: nel Manager diventa una tendina multipla.
- **Obiettivo:** replicare **completamente** bootstrap-select 1.13.14 e includere select2
  4.0.13 (ricerca remota), bootstrap-tagsinput 0.7.1 (tag) e typeahead.js 0.11.1 con
  Bloodhound (autocompletamento). Un solo componente con più modalità.
- Pacchetto `@shellrent/super-select`, versione iniziale `0.0.1`.
- Autore: Tobia Zanarella. Licenza: MIT, con `LICENSE` nella root.
- Repository pubblico [shellrent/super-select](https://github.com/shellrent/super-select)
  su GitHub, ramo predefinito `main`; fino al 2026-12-16 era sul GitLab interno
  (`shellrent-library/super-select`), vedi le decisioni del 2026-12-16.
- **Distribuzione pubblica** sul registry di npm, organizzazione `shellrent`:
  `publishConfig.access: public`, rilascio dai tag con trusted publishing e staged
  publishing (README, "Rilascio").
- **Struttura e stile come Tick Tock Picker:** sorgenti in `js/` e `scss/`, build con
  Rollup e Sass (`build/`), tema autonomo con variabili Sass `!default` e custom property
  `--super-select-*`, varianti predefinita, Bootstrap e RTL, test Vitest e Playwright,
  CI con build, prove sui tre motori e pubblicazione da tag.
- **Sviluppo in vibe coding** da parte di persone diverse: le regole stanno in
  `AGENTS.md` e in questi documenti, non nella memoria di una chat.
- **Plugin originali consultabili:** `npm run originals` ne scarica una copia in
  `.cache/originals/` per studiarli. Si replica il comportamento con codice nostro,
  secondo gli standard di questo repository (vedi `AGENTS.md`, "Plugin originali").
- **Regole tecniche** già decise in manager-shellrent#6195: elemento nativo come fonte
  del valore, eventi nativi, menu che non viene tagliato da modali e tabelle, pattern
  ARIA combobox, HTML solo dal server e passato dal sanitizer, parte di rendering
  separata per poter adottare più avanti `appearance: base-select`.

### Decisioni del 2026-11-20

Prese dal manutentore dopo l'inizializzazione del repository. Non restano proposte aperte.

| Tema | Decisione |
| --- | --- |
| Identità | Classe `SuperSelect`, `NAME = 'super-select'`, globale UMD `window.superSelect` |
| Attributi HTML | `data-super-select` attiva il componente; `data-super-select-*` e `data-super-select-config` (JSON) lo configurano; sulle option `data-super-select-content`, `-subtext`, `-icon`, `-tokens`, `-divider`. Nessun alias degli attributi di bootstrap-select: nel Manager si aggiornano i partial |
| Eventi | Come Tick Tock Picker: `<evento>.super-select`, payload come proprietà dell'evento, `show`, `hide` e gli eventi "prima" cancellabili. Cathedral, nel Manager, verrà staccata da jQuery (manager-shellrent#6025): non pone vincoli sui nomi |
| jQuery | Il modello finale della [#8](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/8) di Tick Tock Picker (confermato il 2026-11-30, sostituisce la registrazione dentro il nucleo): nucleo senza codice jQuery, con il solo punto di estensione `setEventBridge`; adapter facoltativo `js/jquery.js` (entry `./jquery`, bundle `*.jquery.*`) che registra da solo il plugin `superSelect` se `window.jQuery` è presente, opt-out `data-super-select-no-jquery`, `registerJQuery($)`, eventi anche ai listener jQuery, nessuna dipendenza obbligatoria |
| Inizializzazione | Il modello della [#24](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/24) di Tick Tock Picker: `init(root)`, automatica al `DOMContentLoaded`, opt-out `data-super-select-no-auto-init`, listener globali alla prima istanza |
| Posizionamento | Come Tick Tock Picker: Popper (`@popperjs/core`) come peer dependency, bundle UMD `.bundle` che lo include, opzione `container`. L'uso del top layer (Popover API) si valuta nel task del menu |
| Codice di base | Ripreso da Tick Tock Picker e adattato, senza il codice morto della sua [#7](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/7). Più avanti diventa un pacchetto esterno comune ai due progetti, con un piccolo refactor anche di Tick Tock Picker ([tick-tock-picker#28](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/28)) |
| Nomi delle opzioni | Quelli di bootstrap-select dove il concetto è lo stesso (`liveSearch`, `actionsBox`, `maxOptions`, `selectedTextFormat`…); quelli di select2, tagsinput e typeahead per le altre modalità, raggruppati (`remote`, `tags`, `autocomplete`) |
| Modalità | Scelta dall'elemento e dalle opzioni, senza un'opzione `mode`: `<select>` = tendina; con `remote` = ricerca remota; `<input>` o `<select multiple>` con `tags` = tag (come tagsinput su una select); con `autocomplete` = autocompletamento |
| Ricerca senza accenti | Attiva di default (`liveSearchNormalize: true`), diversamente dall'originale |
| Taglia del campo | Opzione `fieldSize` (`'sm'`, `'lg'`), oltre alle classi di taglia di Bootstrap lette come l'originale; `size` resta il numero di option visibili nel menu, come in bootstrap-select |

### Decisioni prese con la M1

Proposte nelle merge request GitLab da !2 a !6 e confermate dal manutentore il 2026-11-30.

| Tema | Decisione |
| --- | --- |
| Top layer | Il menu usa la strategia `fixed` di Popper e, dove c'è la Popover API, diventa un popover `manual` nel top layer. Serve per le `<dialog>` modali, le modali con `transform` (Bootstrap 4 durante l'animazione), le tabelle e i contenitori con `overflow`: la sola strategia `fixed` non esce da un antenato con `transform`. Senza Popover API si usa solo `fixed`. `display: 'static'` non usa né Popper né top layer. `container` resta disponibile ma non serve più per uscire dai ritagli |
| Focus | Pattern combobox "select-only": il focus resta sul bottone, l'option attiva è indicata da `aria-activedescendant`. Con la ricerca (#3) il focus va nel campo di ricerca, combobox modificabile |
| Aspetto e tastiera (#2) | Il bottone ha l'aspetto di un campo del form, non di `btn-light`. A menu chiuso le frecce aprono senza spostare l'option attiva, come nel pattern ARIA |
| Struttura | La `<select>` viene spostata dentro un contenitore che ne prende il posto; le sue classi di layout passano al contenitore, quelle di un campo nativo no (elenco nel [contratto di interazione](interaction-contract.md#struttura)) |
| `allowList` | Nome di Bootstrap 5 al posto di `whiteList`; sostituisce la lista predefinita, come in Bootstrap |
| Liste lunghe (#3) | Il listbox è in `dropdown/list.js`: rendering normale o virtuale con righe di altezza uniforme misurate alla prima apertura, finestra mai più alta della finestra del browser. Dalla #6 la lista virtuale vale con ogni `size`. Nella lista virtuale i gruppi diventano etichette seguite dalle option, senza `role="group"`. Con `liveSearchStyle: 'startsWith'` ogni parola di `data-super-select-tokens` vale da sola. Soglie di tempo delle prove larghe per la CI (100 ms su Chromium) |
| Limiti della multipla (#4) | "Seleziona tutto" e `selectAll()` rispettano `maxOptions` e i limiti dei gruppi (l'originale li ignora); un gruppo con limite 1 sostituisce la scelta anche con il limite totale raggiunto. `Ctrl`+`A` sceglie o toglie tutte le option visibili, perché i pulsanti delle azioni non si raggiungono con `Tab`. Il pulsante di chiusura dice "Done"/"Fatto" (nell'originale "Close") |
| Valore da script (#5) | `refresh()` non rilegge gli attributi `data-super-select-*`: per cambiare la configurazione c'è `update()`. `val` passa dal plugin jQuery con #10, insieme agli altri metodi che restituiscono un valore |
| Osservazione del DOM (#5) | Nessun osservatore del valore: uno script che cambia la `<select>` lancia `change` o chiama `render`/`refresh`/`val`, come nell'originale. Solo a menu aperto un `MutationObserver` chiude il menu se il campo esce dalla pagina o viene disabilitato, altrimenti Popper lascerebbe il menu senza riferimento |
| Tema (#6) | La variante Bootstrap riprende i valori di Bootstrap 4.6 (il Manager), con l'option attiva `#0069d9` per il contrasto AA. I token di componente si cambiano sull'host o sul menu esterno, i token semantici su qualsiasi antenato. Il menu non supera mai la finestra, anche con `size: false`, e la lista virtuale vale con ogni `size`. Niente screenshot di riferimento nella suite: font e antialiasing cambiano tra la CI e le macchine locali, e il confronto d'aspetto si fa nella pagina di confronto. Bootstrap 4 non è una devDependency (le sue dipendenze peer chiedono jQuery 3): la prova di convivenza con la 4.6 usa la copia di `npm run originals` e in CI viene saltata |
| Correzioni trovate con #6 | Token di componente che rimandavano a se stessi (bordo del menu, sfondo delle azioni), ora vietati da un test; separatori con `role="separator"` dentro il listbox, ora solo grafici; nome delle option con HTML diverso dal testo visibile, ora uguale |
| Test della logica DOM | jsdom come ambiente Vitest per i soli file che lo dichiarano (`// @vitest-environment jsdom`): la coverage unitaria comprende così anche la logica DOM, mentre layout e input reali restano nelle prove Playwright |

### Decisioni prese con la M2

Proposte nelle merge request GitLab !7, !8 e !9 e confermate dal manutentore il 2026-11-30.

| Tema | Decisione |
| --- | --- |
| Nomi nella ricerca remota (#7) | I nomi di bootstrap-select dove il concetto è lo stesso: `title` (segnaposto, `placeholder` di select2), `maxOptions` (`maximumSelectionLength`), `container` (`dropdownParent`), `width`. Le altre opzioni hanno i nomi di select2; quelle di `ajax` stanno nel gruppo `remote` |
| Attesa delle richieste | Un solo nome, `delay` (default 0, come select2), anche per il `throttle` di `rateLimitBy`; nessun `rateLimitWait` separato. Le stesse opzioni valgono per #9 |
| Formato e header | `X-Requested-With: XMLHttpRequest` aggiunto da solo alle richieste della stessa origine, sostituibile da `headers`. Senza `processResults` si accetta anche una risposta che è già un elenco (il formato del Manager) |
| Multipla remota | Al limite di `maxOptions` i risultati restano visibili con il messaggio del limite, invece del solo messaggio di select2: il menu è l'unico modo per togliere una scelta finché i chip non arrivano con #8. Di default la multipla remota si chiude dopo ogni scelta, come select2 |
| Ciclo delle richieste | La chiusura del menu annulla la richiesta in corso e svuota i risultati; ogni apertura chiede di nuovo (con `cache` dalla memoria). Le `<option>` dei risultati scelti restano nella `<select>`, anche dopo `dispose()`, come in select2 |
| Opzioni di select2 nella tendina | `allowClear`, `closeOnSelect`, `selectOnClose`, `scrollAfterSelect`, `data`, i template, `sorter` e gli eventi `select`/`selected`, `unselect`/`unselected`, `clear`/`cleared` valgono anche nella tendina; `closeOnSelect: null` segue l'originale di ogni modalità. `matcher` e `minimumResultsForSearch` valgono solo nella tendina |
| `data()` e jQuery | `data()` passa dal plugin jQuery con #10, insieme agli altri metodi che restituiscono un valore |
| Messaggio della ricerca | `.super-select-no-results` è diventata `.super-select-message`, con il token `--super-select-message-color`: non c'era ancora una versione pubblicata |
| Tastiera dei tag (#8) | Le frecce spostano il focus sui pulsanti dei tag (fuori dalla sequenza di tabulazione), dove `Backspace` e `Canc` li tolgono, invece di spostare il campo di testo tra i tag come bootstrap-tagsinput; i nuovi tag vanno in fondo, o dove dice `insertTag`. `Backspace` toglie l'ultimo tag solo a campo di testo vuoto |
| Tag su `<select multiple>` | I tag iniziali sono le option scelte (l'originale le sceglie tutte); togliere un tag deseleziona la sua option e rimuove solo le option create per i tag. Una stringa mostra il testo della sua option |
| Oggetti e opzioni dei tag | Senza `itemValue` un oggetto dà `value` o `id` e `text` o `label` (l'originale solleva un errore). `confirmKeys` di default Invio e virgola, come l'originale: lo spazio del Manager si configura. Nomi nuovi `tags.items` (valori iniziali) e `tags.block` (tag in blocco) |
| Eventi dei tag | `tagAdd`/`tagAdded` e `tagRemove`/`tagRemoved` con `item` e `reason`; `tagAdded` con `initial: true` per i tag della creazione; `removeAll()` li emette per ogni tag; `maxTags` emette `maxReached`. Il testo incollato si divide anche sugli a capo |
| Autocompletamento (#9) | Un solo gruppo `autocomplete` con le opzioni di typeahead e i dataset, che includono quelle di Bloodhound (senza `datasets` il gruppo è l'unico dataset). Confronto senza maiuscole e accenti; tokenizer con default (gli spazi del testo mostrato). `delay` al posto di `rateLimitWait` (default 0); senza `wildcard` né `prepare` il testo va in `term` e `q`; `remote.cache` attivo di default |
| Comportamento dell'autocompletamento | `Invio` a menu aperto non invia mai il form; la scelta e l'hint accettato lanciano `input` e `change` nativi; `display` al posto di `displayKey`, con `{ label, value }` che mostra `label` e scrive `value`; `classNames` aggiunge classi senza sostituire le `super-select-*`; il menu si apre solo con contenuto e con il focus nel campo; il prefetch parte alla creazione |
| Eventi dell'autocompletamento | `highlight` per `cursorchange`, `rendered` con `query` e `suggestions`, `focus`/`blur` nativi per `active`/`idle`, `select`/`selected` con `suggestion` e `dataset`, `autocomplete`, gli eventi delle richieste con `dataset` |

### Decisioni prese con la M3

Proposte nella merge request GitLab !10 e confermate dal manutentore il 2026-11-30.

| Tema | Decisione |
| --- | --- |
| Opzioni su un elemento già attivo (#10) | `$(el).superSelect(opzioni)` su un elemento con un'istanza non applica le opzioni, senza avvisi, come in Tick Tock Picker. Si cambiano con `update(opzioni)`, che le unisce a quelle attuali; `update()` senza argomenti non rilegge gli attributi `data-super-select-*`, perché la configurazione attuale prevale sull'HTML |
| Getter del plugin jQuery (#10) | `val()` senza argomenti, `data`, `items` e `input` restituiscono il valore del primo elemento; `input` restituisce l'elemento DOM, non un oggetto jQuery come bootstrap-tagsinput. Un getter su un elemento senza istanza la crea, come gli altri metodi |
| `dispose` con jQuery | Toglie i gestori del componente; quelli della pagina, jQuery e nativi, restano e ricevono gli eventi di una nuova istanza (bootstrap-select e select2 toglievano anche quelli del loro namespace) |
| Payload ai gestori jQuery | Sull'evento e anche come secondo argomento, `(event, payload)`: jQuery sovrascrive `event.data`, e Cathedral legge i dati dall'ultimo argomento |
| `$.event.special.select` | L'adapter aggiunge gli agganci `handle` e `_default` al jQuery della pagina: un gestore di `select.super-select` non riceve il `select` nativo della selezione di testo, e l'evento della libreria non chiama `input.select()`. Agiscono solo sul namespace `super-select` e chiamano gli agganci già presenti |

Le issue ancora aperte di Tick Tock Picker cambiano il suo comportamento attuale: si
segue il modello **di arrivo** descritto nelle issue, non il codice di oggi, e si
controlla la loro evoluzione prima di riprendere una parte comune. Al 2026-11-30 le #7,
#8 e #24 sono chiuse e il loro modello è il codice di `main`; resta aperta la #28.

### Decisioni del 2026-12-16: GitHub e npm pubblico

Prese dal manutentore prima della #11 (task 11, GH-1).

| Tema | Decisione |
| --- | --- |
| Repository | Pubblico su GitHub, [shellrent/super-select](https://github.com/shellrent/super-select); il progetto GitLab verrà dismesso. In locale il repository sta in `~/projects/github/super-select/` |
| Storia | Portata invariata, con gli stessi commit: restano nei messaggi i riferimenti `#n` ai task e `!n` alle merge request di GitLab |
| Issue | Migrate solo le aperte: i task 11, 12 e 13 sono [GH-1](https://github.com/shellrent/super-select/issues/1), [GH-2](https://github.com/shellrent/super-select/issues/2) e [GH-3](https://github.com/shellrent/super-select/issues/3); la migrazione è [GH-4](https://github.com/shellrent/super-select/issues/4) |
| Pacchetto | `@shellrent/super-select` sul registry pubblico di npm, nell'organizzazione npm `shellrent` che esiste già |
| Contenuti interni | La sezione "Uso nel Manager" e i riferimenti alle issue del Manager restano come sono |
| Lingua | Tutta la documentazione del repository in inglese (README, `AGENTS.md`, `docs/`, `SECURITY.md`); la traduzione è [GH-7](https://github.com/shellrent/super-select/issues/7) |
| Sito | GitHub Pages con un sottodominio per progetto, `super-select.shellrent.dev` (CNAME verso `shellrent.github.io`); il sito con documentazione e demo è un task a parte |

### Codice di base ripreso da Tick Tock Picker

Ripreso con #1 dal `main` di Tick Tock Picker (dopo #7, #8, #24) e adattato al namespace
`super-select`. Differenze da riportare nel pacchetto comune (tick-tock-picker#28):

- `DATA_KEY` è il solo `NAME` (`super-select`), non `<prefisso>.<NAME>`: prefisso e nome
  coincidono, così gli eventi sono `<evento>.super-select`.
- `BaseComponent#_renderView` chiama `_focustrap?.activate()` e `_popper?.update()`:
  Super Select tiene il focus sul proprio controllo (combobox ARIA), senza focus trap, e
  con `display: 'static'` non ha un'istanza di Popper.
- `util/focus-state.js` è generico (id, `data-super-select-focus-key` o posizione tra i
  controlli), al posto della versione con celle del calendario e rulli degli orari.
- `util/labels.js` ha i testi di Super Select e non ha `formatDuration`; `validateLabels`
  verifica anche `locale`.
- Da `util/index.js` restano solo le funzioni usate (`getElement`, `getUID`, `isDisabled`,
  `isElement`, `isVisible`, `toType`); `focustrap.js` e le utilità di date e orari non
  sono copiati.
- `data-api.js` è scritto per un solo componente attivato da `data-super-select`, con la
  stessa struttura di quello di Tick Tock Picker.
- **Attributo vuoto** (decisione del 2026-11-30): indica la presenza dell'opzione, come gli
  attributi booleani di HTML. `Manipulator` lo lascia stringa vuota e `Config` lo traduce
  in base al tipo dichiarato (`true`, `null` o `''`). In Tick Tock Picker vale sempre `null`.
- **JSON con `%`** (#9): `Manipulator` prova `JSON.parse` sul valore prima di
  `decodeURIComponent`, che rifiuta i `%` di un URL come `/cerca/%QUERY`; la forma codificata
  di Bootstrap resta come ripiego. Confermata il 2026-11-30, da riportare in Tick Tock Picker
  (nota su tick-tock-picker#30).
- **JSON non valido** in `data-super-select-config` (decisione del 2026-11-30): solleva
  `TypeError` con il motivo (`Manipulator.getJsonAttribute`), invece di essere ignorato
  come in Tick Tock Picker.
- Le stesse due correzioni sono previste per Tick Tock Picker in
  [tick-tock-picker#30](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/30),
  indipendente dalla #28 (che potrebbe non farsi); sulla #28 c'è una nota con tutte queste
  differenze.

## Mappa dei sorgenti

| Percorso | Contenuto |
| --- | --- |
| `js/index.esm.js` | Entry point ESM/CommonJS: `SuperSelect`, `init`, `VERSION`; avvia l'inizializzazione automatica |
| `js/index.umd.js` | Entry point UMD, oggetto `window.superSelect` |
| `js/jquery.js`, `js/index.jquery.umd.js` | Adapter jQuery facoltativo (`registerJQuery`) e bundle `window.superSelectJQuery` |
| `js/src/super-select.js` | Classe `SuperSelect`: configurazione, modalità, ciclo di vita, eventi, metodi, tastiera e scelta; la ricerca remota usa la stessa vista della tendina |
| `js/src/dropdown/` | Tendina e ricerca remota: `model.js` (lettura della `<select>`, oggetti delle option, risultati remoti, `sorter`), `view.js` (nodi e template), `list.js` (listbox normale e virtuale), `keyboard.js` (navigazione pura), `position.js` (configurazione di Popper) |
| `js/src/tags/` | Tag (#8): `parse.js` (opzioni, divisione del testo, accessori, logica pura), `view.js` (nodi del campo e dei tag), `tags-mode.js` (metodi della modalità tag, uniti a `SuperSelect`) |
| `js/src/autocomplete/` | Autocompletamento (#9): `options.js` (gruppo `autocomplete` e dataset), `bloodhound.js` (tokenizer, indice, `prefetch` con localStorage, sorgente con `sufficient` e remoto), `view.js` (menu, hint, evidenziazione), `autocomplete-mode.js` (metodi uniti a `SuperSelect`, usati anche dai tag) |
| `js/src/util/remote.js` | Motore delle richieste remote, indipendente dalla modalità (#7, poi #8 e #9): opzioni, parametri, `fetch` con `AbortController`, attesa, cache, adattatori, errori |
| `js/src/data-api.js` | `init(root)`, inizializzazione automatica, listener globali alla prima istanza |
| `js/src/base-component.js`, `js/src/dom/`, `js/src/util/` | Codice di base ripreso da Tick Tock Picker (futuro pacchetto comune), più `util/mode.js` (`resolveMode`), `util/labels.js` (testi) e `util/search.js` (confronto e filtro della ricerca) |
| `js/src/version.js` | Versione da `package.json` |
| `types/` | Dichiarazioni TypeScript scritte a mano, copiate in `dist/types/` dalla build |
| `scss/super-select.scss`, `.rtl.scss` | Entry point del tema |
| `scss/_variables.scss` | Default Sass e fallback dei token |
| `scss/_base.scss` | Normalizzazione dei soli elementi con namespace e attributo del tema |
| `scss/_dropdown.scss`, `scss/_tags.scss`, `scss/_autocomplete.scss`, `scss/_forced-colors.scss`, `scss/functions/` | Tendina, tag e autocompletamento con i loro token, colori forzati, codifica degli SVG |
| `scss/themes/bootstrap/` | Variante con i valori di Bootstrap 4.6 |
| `build/` | Build JS (Rollup), CSS (Sass, PostCSS), tipi, banner, rilascio, download degli originali |
| `examples/` | Pagina di sviluppo servita da Vite, base delle prove browser; `examples/compare/` confronto con gli originali (fuori dalla CI); `examples/mock-api.mjs` rotte simulate della ricerca remota (`/examples/api/`), plugin di Vite |
| `tests/unit/`, `tests/browser/` | Test Vitest (i file `*-dom.test.js` in jsdom) e Playwright (`support/` con la pagina di prova e axe) |

## Stato corrente

- Repository inizializzato: strumenti, build, tema base, pagina di prova, CI e documentazione.
- #1 (fondamenta): codice di base, classe `SuperSelect` senza interfaccia, configurazione,
  modalità, testi, `init(root)`, adapter jQuery, build con Popper e bundle, pagina di
  confronto con gli originali, [contratto del componente](component-contract.md).
  Nessuna versione pubblicata. Piano completo nelle issue #1–#13: M1 #1–#6, M2 #7–#9, M3 #10–#11, M4 #12, M5 #13 (sospesa finché i browser non supportano la select personalizzabile).
- #2 (tendina singola): bottone e menu come bootstrap-select, option, gruppi, separatori,
  sottotesti, icone, HTML ripulito, segnaposto, tastiera e ARIA combobox, Popper con top
  layer, opzioni di aspetto e posizionamento, eventi e metodi; multipla di base, completata
  con #4.
  Contratti di [interazione](interaction-contract.md) e del [tema](style-contract.md).
  I test unitari della logica DOM girano in jsdom (devDependency).
- #3 (ricerca interna e liste lunghe): `liveSearch` con le opzioni dell'originale,
  normalizzazione di default, token, messaggio senza risultati, annuncio `aria-live`,
  scorrimento virtuale da 600 option; con 5.000 option l'apertura richiede circa 15 ms su
  Chromium in locale e il filtro resta sotto la soglia di 100 ms del test.
- #4 (tendina multipla): `selectedTextFormat`, `countSelectedText`, `maxOptions` anche per
  gruppo con messaggi ed eventi, "Seleziona tutto"/"Deseleziona tutto", `doneButton`,
  `selectAll()`/`deselectAll()`, `Ctrl`+`A`, nome del bottone con il conteggio.
- #5 (form e ciclo di vita): `val`, `refresh`, `update`, `setStyle`, `enable`/`disable`,
  validazione nativa e classi di stato, reset, `tabindex`/`autofocus`, chiusura del menu
  per campo rimosso o disabilitato; [contratto del ciclo di vita](lifecycle-contract.md).
- #6 (tema):
  - variabili e token per ogni parte, documentati e verificati;
  - variante Bootstrap con i valori di Bootstrap 4.6;
  - chiaro, scuro e auto; taglie da `fieldSize` e dalle classi di Bootstrap;
  - contrasto elevato, movimento ridotto, puntatore `coarse`, finestra di 320px;
  - axe WCAG 2.2 AA; convivenza con Bootstrap 5.3 (e 4.6 in locale);
  - [contratto del tema](style-contract.md) completo.
- #10 (jQuery, in corso nella MR): il plugin dell'adapter raggiunge ogni metodo pubblico,
  con i getter (`val()`, `data`, `items`, `input`) che restituiscono il valore del primo
  elemento; eventi ai gestori jQuery con il payload anche come secondo argomento; agganci
  in `$.event.special.select` perché `select.super-select` non riceva il `select` nativo e
  non chiami `input.select()`; prove con jQuery 4 e 3 per ogni modalità;
  [guida di migrazione](migration.md) con gli esempi del Manager.
- Review della M2 (2026-11-30): confronto delle issue #7–#9 con codice, prove e documenti e
  review indipendente del codice. Correzioni nella MR della #9:
  - incompletezze: `limit: Infinity` (tag del Manager), `display: 'static'`
    nell'autocompletamento, taglie dei tag allineate alla tendina (pulsante in `em`),
    righe comuni dei requisiti aggiornate, hint in RTL provato;
  - 11 difetti con una prova ciascuno in `m2-regressions-dom.test.js` (risultato remoto senza
    `id`, `data()` dell'autocompletamento dopo `val()` e reset, tag tolto con il mouse
    durante la scrittura, `Invio` nei tag con i suggerimenti aperti, valore dei tag non
    riscritto, regione `aria-live` staccata dopo `refresh`, `render()` dell'autocompletamento,
    motori dei suggerimenti aggiunti con `update()`, menu chiuso e riaperto da una risposta
    immediata, `update({ data })`, oggetto di `select` di un risultato remoto) e 3 minori
    (`hide` annullato durante una scelta, campo rimosso a menu aperto, option create per i
    tag rimaste nella `<select>`).
- #9 (autocompletamento, in corso nella MR): modalità `autocomplete` su un `<input>` come
  typeahead.js con Bloodhound (dataset, sorgenti sincrone e asincrone, `local`, `prefetch`
  con localStorage, `remote` sul motore di #7 con `prepare` e `transform`, tokenizer,
  `sufficient`, `sorter`, template ripuliti, evidenziazione, hint, `forceSelection`), eventi,
  formati del Manager (TypeaheadField, AutocompleteField, tag), suggerimenti dei tag con
  `freeInput: false`, tema e axe.
- #8 (tag, MR !8): modalità tag su `<input>` e `<select multiple>` come
  bootstrap-tagsinput, con le opzioni nel gruppo `tags` (oggetti, limiti, duplicati,
  separatori, incolla, `createTag`/`insertTag`/`tokenizer` di select2, tag in blocco),
  frecce sui pulsanti dei tag, metodi `add`/`remove`/`removeAll`/`items`/`input`/`focus`
  (anche dal plugin jQuery, tranne quelli che restituiscono un valore), eventi
  `tagAdd`/`tagAdded`/`tagRemove`/`tagRemoved`, form, annunci, tema e axe.
- #7 (ricerca remota, MR !7): motore delle richieste in `util/remote.js`
  (`fetch`, `AbortController`, `delay` con debounce o throttle, `wildcard`, parametri di
  select2, `processResults`, `transport`, `cache`, header con `X-Requested-With`, eventi
  delle richieste); modalità `remote` con stati del menu, lunghezze minima e massima,
  paginazione, gruppi, HTML e template ripuliti, `data()`, `data`, `allowClear`,
  `closeOnSelect`, `selectOnClose`, `scrollAfterSelect`, eventi della scelta; `matcher`,
  `sorter` e `minimumResultsForSearch` nella tendina. Rotte simulate per gli esempi e il
  confronto con select2.
- CI verificata su GitLab con la prima pipeline della MR !1 (2026-11-30): `build`, con
  l'accesso al registry, e `test:browser` sui tre motori passano.
- Review della M1 (2026-11-30): confronto delle issue #1–#6 con codice, prove e documenti e
  review indipendente del codice. Correzioni nella MR della #6:
  - metodo `mobile()`, che mancava;
  - `<select>` raggiungibile dopo il passaggio a `mobile`;
  - 9 difetti con una prova ciascuno in `dropdown-regressions-dom.test.js`: menu riaperto
    su un campo disabilitato, `dispose` dentro un listener, valore scelto prima della
    creazione perso con `title`, istanza sostituita senza nome, Popper non ricollegato
    agli antenati che scorrono, un solo limite segnalato da "Seleziona tutto", `Alt`+`↑`
    sulla multipla, option rimossa a menu aperto, `aria-activedescendant` verso una riga
    non disegnata;
  - documenti allineati.

## Piano di lavoro

Task raggruppati in fasi, segnate nel titolo delle issue come in Tick Tock Picker
(`[M1]`, `[M2]`…). Ogni task aggiorna il documento dei requisiti, i test e, quando il
comportamento è stabile, il relativo contratto in `docs/`. Le issue si scrivono a gruppi:
ogni task ha la sua issue. I task da 1 a 10 sono chiusi e sono stati svolti sul GitLab
interno, con issue dello stesso numero (`#1`–`#10` nei documenti e nei commit); i task
aperti sono issue GitHub con una numerazione propria, citate come `GH-n`.

| Fase | Task |
| --- | --- |
| M1 Fondamenta e tendina | 1–6 |
| M2 Ricerca remota, tag, autocompletamento | 7–9 |
| M3 jQuery e distribuzione | 10–11 |
| M4 Release candidate e Manager | 12 |
| M5 Più avanti (sospeso) | 13 |

1. **Fondamenta:** codice di base ripreso da Tick Tock Picker (`BaseComponent`, eventi,
   registro delle istanze, configurazione da JS e da attributi, sanitizer, `ResourceScope`),
   `init(root)`, adapter jQuery facoltativo, Popper; pagina di confronto locale con
   gli originali.
2. **Tendina singola:** bottone, menu, option con HTML, gruppi, separatori, sottotesti,
   icone, placeholder, disabilitati; tastiera e ARIA; posizionamento e `windowPadding`.
3. **Ricerca interna:** `liveSearch`, `contains`/`startsWith`, normalizzazione, `data-tokens`,
   messaggio senza risultati.
4. **Tendina multipla:** formati del testo selezionato, `maxOptions` anche per gruppo,
   "Seleziona tutto", pulsante di chiusura, spunta.
5. **Form e ciclo di vita:** sincronizzazione con la select, eventi nativi, `refresh`,
   `render`, valore da script, reset, `disabled`, `required`, `dispose`, contenuto
   aggiunto dopo.
6. **Tema:** variabili Sass e token dei componenti, aspetto come bootstrap-select nel tema
   Bootstrap, chiaro/scuro, RTL, taglie, movimento ridotto, axe.
7. **Ricerca remota:** motore delle richieste (`fetch`, attesa, annullamento, cache,
   paginazione, adattatori, header), risultati con HTML, svuotamento, valori iniziali.
8. **Tag:** campo con tag, tasti di conferma, limiti, duplicati, oggetti, valore separato
   da virgole, tag su `<select multiple>`, valori creati dall'utente di select2; i
   suggerimenti arrivano con #9.
9. **Autocompletamento:** suggerimenti locali e remoti, più dataset, template,
    evidenziazione, hint, selezione obbligata, suggerimenti nella modalità tag.
10. **jQuery:** plugin `superSelect` dell'adapter completo per tutte le modalità, provato con jQuery 3.7 e 4, e guida di migrazione dai plugin originali.
11. [GH-1](https://github.com/shellrent/super-select/issues/1) **Distribuzione:** test dei tipi, prova del pacchetto installato, esempi di integrazione,
    contratti in `docs/`, `CHANGELOG.md`.
12. [GH-2](https://github.com/shellrent/super-select/issues/2) **Prima release candidate** e adozione nel Manager (manager-shellrent#6017).
13. [GH-3](https://github.com/shellrent/super-select/issues/3) **Più avanti:** modalità tendina con `appearance: base-select` quando tutti i browser
    usati la supportano.

## Uso nel Manager

Vincoli che arrivano da manager-shellrent#6017 e che il componente deve permettere:

- **Formati delle richieste esistenti**, senza cambiare le rotte: `GET <url>?term=<testo>`
  con risposta `[{id, text, html?}]` (select2); `?term=` con risposta di stringhe o
  `{label, value}` (jQuery UI); testo concatenato all'URL con risposta
  `{<campo>: [...]}` (typeahead e tagsinput).
- **Header** `X-Requested-With: XMLHttpRequest` su ogni richiesta: senza, il router del
  Manager non raggiunge le azioni ajax.
- **Valore dei tag** inviato come stringa separata da virgole.
- **Eventi ascoltati da Cathedral** (oggi `hidden.bs.select` e `autocompleteselect`):
  Cathedral verrà staccata da jQuery (manager-shellrent#6025); nel frattempo gli eventi
  arrivano anche ai listener jQuery se la pagina carica l'adapter (`./jquery` o il bundle
  `*.jquery.*`), che si registra da solo.
- **Menu dentro modali, slide panel e filtri delle tabelle**, attivazione sul contenuto
  aggiornato via ajax.
- **Bootstrap 4 oggi, Bootstrap 5 dopo:** il componente non dipende da nessuno dei due.
- **CSS dei rivenditori:** il Manager ricompila i suoi CSS con i colori del rivenditore;
  i colori del componente devono poter arrivare da variabili Sass o custom property.

## Come mantenere questa documentazione

- Spostare una proposta tra le decisioni solo dopo la conferma del manutentore, con la data.
- Aggiornare "Stato corrente" quando cambia ciò che è verificato, senza registrare come
  fatto un lavoro non provato.
- Quando un comportamento è stabile, descriverlo in un contratto in `docs/` e qui lasciare
  solo il rimando.
