# Istruzioni per gli agent AI

Queste istruzioni si applicano a tutto il repository. Prima di intervenire, leggere
[il contesto del progetto](docs/ai-project-context.md), il [README](README.md) e,
per qualsiasi funzionalità, il [documento dei requisiti](docs/feature-parity.md).

## Obiettivo e identità

- Costruire un componente JavaScript **senza jQuery** che replichi completamente
  bootstrap-select 1.13.14 e includa le funzioni di select2 4.0.13, bootstrap-tagsinput
  0.7.1 e typeahead.js 0.11.1 (con Bloodhound). Aspetto ed esperienza d'uso di
  riferimento sono quelli di bootstrap-select.
- Nome npm: `@shellrent/super-select`. Nome del progetto: Super Select.
- Autore: Tobia Zanarella. Licenza del progetto: MIT.
- Repository pubblico [github.com/shellrent/super-select](https://github.com/shellrent/super-select)
  (`git@github.com:shellrent/super-select.git`), ramo predefinito `main`. Il pacchetto è
  pubblico sul registry di npm, nell'organizzazione npm `shellrent`.
- Nessun token npm nel repository né nei secret: il [workflow di rilascio](.github/workflows/release.yml)
  parte solo dai tag `vX.Y.Z[-pre]`, usa il trusted publishing (OIDC) ed esegue
  `build/release.mjs`, che mette la versione in attesa su npm; la pubblica un owner
  approvandola con la 2FA. Non creare tag di rilascio, non pubblicare e non approvare
  versioni senza una richiesta esplicita del manutentore.
- Il progetto gemello [Tick Tock Picker](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker)
  (in locale `../tick-tock-picker`) è il modello di struttura, build, tema, test,
  CI e documentazione. In caso di dubbio su una convenzione, seguire quella di Tick Tock
  Picker e annotare la scelta nel contesto del progetto.

## Lavoro pianificato e decisioni

- Il lavoro è pianificato nelle [issue GitHub](https://github.com/shellrent/super-select/issues)
  e, finché non sono scritte, nel [piano del contesto](docs/ai-project-context.md#piano-di-lavoro).
  Prima di intervenire leggere l'issue, compresi i commenti, e rispettarne criteri di
  accettazione e dipendenze.
- Le decisioni prese sono nel contesto del progetto. Le **proposte da confermare** non
  sono decisioni: prima di costruirci sopra, chiedere conferma al manutentore.
- **Numeri delle issue.** I task da 1 a 10 sono stati svolti sul GitLab interno, che
  verrà dismesso: nei commit fino alla migrazione, nei sorgenti, nei test e nei documenti
  `#1`–`#13` è il numero del task del [piano](docs/ai-project-context.md#piano-di-lavoro),
  uguale a quello della vecchia issue GitLab, e `!n` è una merge request di GitLab. Le
  issue GitHub hanno una numerazione propria e si citano come `GH-n` nei commit, nei
  sorgenti e nei documenti (GitHub collega `GH-n` nei messaggi dei commit); `#n` si usa
  solo nei testi di issue e pull request su GitHub.
- Un branch per issue (`<tipo>/<numero GitHub>-<descrizione>`, per esempio
  `feat/1-distribution`) e una pull request verso `main`. Chiudere un'issue solo dopo
  aver verificato tutti i criteri di accettazione, con un commento che riporta commit e prove.
- Pull request: "closes #n" nel titolo e nella descrizione, così l'issue si chiude al merge;
  nessuna label; il manutentore come assegnatario e revisore. La descrizione riporta cosa
  cambia, le verifiche eseguite e le **scelte da confermare**, che entrano nel contesto del
  progetto dopo la conferma.

## Metodo di lavoro

- Controllare branch e `git status` prima delle modifiche e rispettare il lavoro già
  presente. Procedere per task e commit circoscritti.
- Limitare le modifiche al task richiesto. Annotare i problemi che appartengono ai task
  successivi senza estendere l'intervento.
- Codice e identificatori in inglese; documentazione del progetto e comunicazioni con il
  manutentore in italiano.
- Usare `package.json` e `package-lock.json` come riferimento per dipendenze e comandi;
  aggiornare il lockfile quando cambiano le dipendenze. Aggiungere una dipendenza di
  runtime solo se serve davvero, preferendo le API native del browser.
- Non modificare a mano né versionare `dist/`, `node_modules/`, `.cache/`, report o cache.
- Tenere aggiornati README, contesto e requisiti quando cambiano comandi, architettura,
  decisioni o stato. Nel [documento dei requisiti](docs/feature-parity.md) segnare una
  funzione come fatta solo quando è implementata **e** provata da un test.
- Quando una parte del comportamento è stabile, descriverla in un contratto in `docs/`
  (componenti, valori, ciclo di vita, interazione, tema, distribuzione), come in Tick
  Tock Picker: il contratto descrive comportamento e invarianti verificati e collega le
  regressioni. Non trasformare la documentazione in un diario delle esecuzioni.

## Plugin originali

Gli agent possono e devono studiare il comportamento dei plugin originali per
replicarlo fedelmente:

- `npm run originals` scarica in `.cache/originals/<nome>@<versione>/` i pacchetti
  originali alle versioni esatte usate dal Manager (`build/originals.mjs`). La cartella
  è ignorata da git. Contiene sorgenti non minificati, CSS/LESS, documentazione ed esempi
  (per bootstrap-select anche `docs/`).
- Gli originali sono **solo un riferimento**: non si importano, non si includono nella
  build, non si pubblicano e non si committano. Si possono aprire in una pagina locale
  per confrontare comportamento e aspetto con Super Select, anche con jQuery caricato
  solo in quella pagina di confronto.
- Il codice si scrive da zero secondo gli standard di questo repository (struttura,
  namespace, eventi, ciclo di vita, stile del codice, tema). Replicare significa ottenere
  lo stesso comportamento, non copiare il codice. Se si riprende un frammento non
  banale da un originale (tutti MIT), conservarne la nota di copyright nel file e
  segnalarlo nella pull request.
- Le differenze volute rispetto agli originali (per esempio namespace, eventi nativi,
  API senza jQuery) vanno annotate nel documento dei requisiti.

## Indicazioni tecniche

- **Niente jQuery come dipendenza**, né dipendenze da framework: tutto funziona senza.
  Si segue il modello finale della
  [#8](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/8)
  di Tick Tock Picker: il **nucleo non contiene niente di jQuery** (nessun riferimento,
  ponte o riconoscimento degli oggetti jQuery; un test cerca la stringa `jquery` nei
  sorgenti e nei bundle del nucleo). `EventHandler` offre solo un punto di estensione
  generico (`setEventBridge`). Tutto ciò che riguarda jQuery sta nell'adapter facoltativo
  `js/jquery.js` (entry `./jquery`, bundle UMD `*.jquery.*`): caricato in una pagina con
  `window.jQuery` registra da solo il plugin `superSelect` (subito e al `DOMContentLoaded`,
  in modo idempotente), `data-super-select-no-jquery` sul `<body>` lo impedisce,
  `registerJQuery($)` serve per un'istanza non globale. Con l'adapter gli eventi arrivano
  sia ai listener nativi sia a quelli jQuery, una volta ciascuno. Nessun `import` statico
  di jQuery: è una peer dependency facoltativa e una devDependency dei test.
- **L'elemento nativo è la fonte del valore.** La `<select>` o l'`<input>` originale
  resta nel DOM, nascosta, e contiene sempre il valore; a ogni modifica il componente lo
  aggiorna e lancia `input` e `change` nativi. Invio, `FormData`, reset, `disabled` e
  `required` devono funzionare senza codice in più.
- **Eventi** come in Tick Tock Picker e Bootstrap 5: `<evento>.super-select`
  (`BaseComponent.eventName()`), emessi sull'elemento, che risalgono il DOM, con il
  payload come proprietà dell'evento (non in `event.detail`); `show`, `hide` e gli eventi
  "prima" sono cancellabili.
- **Attributi HTML:** `data-super-select` attiva il componente, `data-super-select-*` e
  `data-super-select-config` (JSON) lo configurano; sulle option `data-super-select-content`,
  `-subtext`, `-icon`, `-tokens`, `-divider`. Nessun alias degli attributi di bootstrap-select.
- **API:** istanze recuperabili dall'elemento (`getInstance`, `getOrCreateInstance`),
  metodi per valore, refresh, apertura, chiusura, abilitazione e `dispose`. Inizializzazione
  come nella [#24](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/24)
  di Tick Tock Picker: `init(root = document)` per il contenuto caricato dopo, automatica
  al `DOMContentLoaded` (disattivabile con `data-super-select-no-auto-init`), listener
  globali registrati alla prima istanza e non all'import. Considerare sempre creazione,
  aggiornamento e distruzione, inclusi listener, timer, osservatori, richieste in corso
  e posizionamento.
- **Codice di base** (`BaseComponent`, `EventHandler`, `Data`, `Manipulator`,
  `SelectorEngine`, `Config`, `ResourceScope`, sanitizer) ripreso da Tick Tock Picker e
  adattato al namespace `super-select`, senza le parti che lì sono codice morto (vedi la
  sua [#7](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker/-/work_items/7)).
  Più avanti diventerà un pacchetto comune ai due progetti: tenerlo separato dalla logica
  del componente, in `js/src/dom/` e `js/src/util/`, e non modificarne il comportamento
  senza annotarlo.
- **Menu e posizionamento come Tick Tock Picker:** Popper (`@popperjs/core`) come peer
  dependency, esterno in ESM e CommonJS e incluso in un bundle UMD `.bundle`; opzione
  `container` per i menu fuori dall'host. Il menu non deve essere tagliato da modali,
  contenitori con `overflow` e tabelle; ribaltamento e margini della finestra
  (`windowPadding` di bootstrap-select). L'uso del top layer (Popover API) con la strategia
  `fixed` di Popper si valuta nel task del menu.
- **Tastiera e accessibilità:** pattern [ARIA combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
  con listbox ("select-only" per la tendina, "editable" per ricerca e autocompletamento),
  focus visibile, annuncio dei risultati, `prefers-reduced-motion`.
- **HTML nelle option** (`data-content`, risultati ajax con HTML) come in bootstrap-select
  e select2, sempre passato dal sanitizer con una lista di elementi e attributi ammessi
  (bootstrap-select ha `sanitize`, `sanitizeFn`, `whiteList`). Testo digitato e tag si
  inseriscono sempre come testo, mai come HTML.
- **Ricerca:** confronto senza maiuscole e, se richiesto, senza accenti, come
  `liveSearchNormalize` e il matcher di select2.
- **Richieste remote:** `fetch` con `AbortController`, attesa configurabile, lunghezza
  minima, cache e paginazione; adattatori per URL, parametri e risposta, così da
  rispettare i formati delle rotte esistenti. Header aggiuntivi configurabili (il Manager
  richiede `X-Requested-With: XMLHttpRequest`).
- **Select nativa personalizzabile, più avanti:** la parte che disegna la tendina deve
  restare separata da valore, eventi e API, così che in futuro la modalità tendina possa
  usare `appearance: base-select` (riconosciuta con `CSS.supports`) senza cambiare API.
  Oggi non va usata: è supportata solo dai browser basati su Chromium.

## Stili

- Tema autonomo come in Tick Tock Picker: nessun reset globale, nessuna utility o
  variabile di un framework, nessuna dipendenza dal CSS di Bootstrap. Normalizzare solo
  gli elementi generati.
- Tutte le classi generate usano il prefisso `super-select-`, compresi gli stati
  (`super-select-show`, `super-select-selected`, `super-select-disabled`…); tutte le
  custom property usano `--super-select-`. Niente classi generiche come `show`, `active`,
  `selected`, `btn`, `dropdown-menu`.
- Ogni valore configurabile è una variabile Sass con `!default` in `scss/_variables.scss`
  e, dove serve cambiarlo a runtime, una custom property con fallback. Aggiungere le
  variabili di un componente insieme al CSS che le usa. Le varianti predefinita,
  Bootstrap e RTL devono compilare da sole.
- Tema chiaro e scuro con `light-dark()` e l'attributo `data-super-select-theme`
  (`light`, `dark`, `auto`), come `data-tick-tock-theme`.
- L'aspetto di riferimento è quello di bootstrap-select nel tema Bootstrap: bottone
  come un campo del form, menu con option, spunta, ricerca, "Seleziona tutto".

## Verifiche

- Ambiente consigliato: Node.js 24 LTS (`.nvmrc`); installazione riproducibile con `npm ci`.
- `npm run lint`: ESLint e Stylelint.
- `npm test`: test unitari Vitest in `tests/unit/`; i file `*-dom.test.js` girano in jsdom
  (`// @vitest-environment jsdom`) e provano la logica DOM senza layout. `npm run test:coverage` aggiunge la
  coverage di `js/src`. Le soglie si introducono con il primo componente, appena sotto i
  valori misurati, e si alzano quando la coverage cresce: mai abbassarle per far passare
  una modifica.
- `npm run build`: build JS e CSS con versioni minificate e source map.
- `npm run test:browser` (Chromium) e `npm run test:browser:all` (Chromium, Firefox,
  WebKit): prove Playwright sulla pagina `examples/`, porta 4183. Per interazioni, form,
  focus, layout e CSS eseguire la matrice completa quando l'ambiente lo permette.
- `npm run check`: lint, unitari, build e prove Chromium.
- Ogni funzione del documento dei requisiti ha almeno un test: unitario per la logica pura
  (ricerca, normalizzazione, parsing dei tag, adattatori), Playwright per interazione,
  tastiera, form ed eventi.
- Le prove di accessibilità con axe, i test di tipi, del pacchetto installato e degli
  esempi di integrazione si aggiungono con i rispettivi task, come in Tick Tock Picker.
- Scegliere le verifiche in base al cambiamento; per sole modifiche documentali verificare
  collegamenti, comandi e `git diff --check`.
- Nel resoconto finale indicare cosa è cambiato, quali controlli sono stati eseguiti e gli
  eventuali limiti o problemi ancora aperti.
