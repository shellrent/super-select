# Super Select

`@shellrent/super-select`: tendina di selezione, ricerca remota, tag e
autocompletamento in JavaScript, senza jQuery.
Autore: Tobia Zanarella. Licenza del progetto: MIT.

Repository: [github.com/shellrent/super-select](https://github.com/shellrent/super-select).
Pacchetto pubblico su npm: [`@shellrent/super-select`](https://www.npmjs.com/package/@shellrent/super-select).

## Scopo

Un solo componente, indipendente dai framework, che sostituisce quattro plugin jQuery
usati oggi nel Manager Shellrent:

| Plugin originale | Versione nel Manager | Cosa deve fare Super Select |
| --- | --- | --- |
| [bootstrap-select](https://developer.snapappointments.com/bootstrap-select/) | 1.13.14 | **Tutto quello che fa oggi**, con lo stesso aspetto e la stessa esperienza d'uso: è il riferimento principale |
| [select2](https://select2.org/) | 4.0.13 | Ricerca remota (ajax), risultati con HTML, svuotamento, tag creati dall'utente |
| [bootstrap-tagsinput](https://bootstrap-tagsinput.github.io/bootstrap-tagsinput/examples/) | 0.7.1 | Tag in un campo di testo, con suggerimenti |
| [typeahead.js](https://github.com/twitter/typeahead.js) con Bloodhound | 0.11.1 | Autocompletamento di un campo di testo con suggerimenti locali o remoti |

L'elenco completo di opzioni, metodi, eventi e attributi da replicare è nel
[documento dei requisiti](docs/feature-parity.md). Decisioni, architettura e piano
di lavoro sono nel [contesto del progetto](docs/ai-project-context.md).

Il primo utilizzatore è il Manager Shellrent:
[manager-shellrent#6195](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6195)
descrive il componente e
[manager-shellrent#6017](https://dev-git.shellrent.com/shellrent-development/manager-shellrent/-/work_items/6017)
la sua adozione al posto dei plugin.

La struttura, la build e il tema seguono
[Tick Tock Picker](https://dev-git.shellrent.com/shellrent-library/tick-tock-picker):
tema autonomo personalizzabile con variabili Sass e custom property, varianti
predefinita, Bootstrap e RTL, output ESM, CommonJS e UMD.

## Stato

Fondamenta pronte (#1), tendina singola (#2), ricerca interna con liste lunghe (#3) e
tendina multipla (#4), form e ciclo di vita (#5): una `<select>` con `data-super-select`
diventa una tendina come bootstrap-select, con tastiera, ARIA, menu nel top layer, ricerca
senza accenti, scorrimento virtuale, limiti, azioni, validazione e metodi da script, con
il tema completo (#6): chiaro e scuro, variante Bootstrap, taglie, RTL, contrasto elevato
e axe. Con #7 c'è la ricerca remota come select2: una `<select>` con l'opzione `remote`
cerca le option sul server mentre si scrive, con paginazione, HTML ripulito, `allowClear`
e i formati delle rotte del Manager senza adattatori:

```html
<select name="customer" title="Cerca un cliente" data-super-select data-super-select-allow-clear
  data-super-select-remote='{"url": "/customers/search", "delay": 300}'></select>
```

Con #8 ci sono i tag come bootstrap-tagsinput, su un `<input>` (valore separato da
virgole) o su una `<select multiple>`:

```html
<input name="labels" value="web,mail" data-super-select
  data-super-select-tags='{"confirmKeys": ["Enter", ",", " "], "trimValue": true}'>
```

Con #9 c'è l'autocompletamento come typeahead.js con Bloodhound: il campo resta quello
dell'applicazione e suggerisce valori da dati locali, scaricati una volta o remoti, anche
nei tag:

```html
<input name="city" data-super-select
  data-super-select-autocomplete='{"remote": {"url": "/cities/search/%QUERY", "wildcard": "%QUERY", "delay": 300}, "highlight": true}'>
```

Con #10 il plugin jQuery facoltativo copre tutte le modalità, e la
[guida di migrazione](docs/migration.md) traduce attributi, opzioni, metodi ed eventi dei
plugin originali. Nessuna versione è stata pubblicata. Il comportamento verificato è
nei contratti del [componente](docs/component-contract.md), dell'[interazione](docs/interaction-contract.md)
e del [tema](docs/style-contract.md).

## Modalità previste

| Modalità | Elemento | Sostituisce |
| --- | --- | --- |
| Tendina | `<select>`, singola o `multiple`, con `optgroup` | bootstrap-select (e multi-select, che nel Manager diventa una tendina multipla) |
| Ricerca remota | `<select>` con sorgente ajax | select2 |
| Tag | `<input>` (o `<select multiple>`) | bootstrap-tagsinput |
| Autocompletamento | `<input>` di testo | typeahead.js e Bloodhound, autocomplete di jQuery UI |

## Sviluppo locale

Usare Node.js 24 LTS (`.nvmrc`) e npm. Le dipendenze sono fissate da `package-lock.json`.

```sh
nvm use
npm ci
npm run dev
```

Aprire [la pagina di prova](http://127.0.0.1:5173/examples/). Il server Vite carica
direttamente i sorgenti JS e SCSS e aggiorna la pagina durante lo sviluppo; simula anche
le rotte della ricerca remota e dell'autocompletamento sotto `/examples/api/` (`examples/mock-api.mjs`).

[La pagina di confronto](http://127.0.0.1:5173/examples/compare/) mostra ogni plugin
originale accanto a Super Select, ciascuno in un iframe. Richiede `npm run originals`,
che scarica in `.cache/originals/` anche jQuery 3.7.1 e Bootstrap 4.6.2; senza, la pagina
spiega come scaricarli. È uno strumento di sviluppo e non entra nei test di CI.

| Comando | Funzione |
| --- | --- |
| `npm run dev` / `npm start` | Server locale Vite |
| `npm run lint` | Controlli JS e CSS/SCSS |
| `npm test` | Test unitari Vitest |
| `npm run test:coverage` | Test unitari con coverage di `js/src` (report in `coverage/`) |
| `npm run test:watch` | Test unitari durante le modifiche |
| `npm run build` | Ricrea `dist/` con JS, CSS, versioni minificate e source map |
| `npm run build:js` / `npm run build:css` | Ricompila solo una parte, senza svuotare `dist/` |
| `npm run test:browser` | Build e prove Playwright in Chromium |
| `npm run test:browser:all` | Build e prove su Chromium, Firefox e WebKit |
| `npm run check` | Lint, unitari, build e prove Chromium |
| `npm run originals` | Scarica in `.cache/originals/` i plugin originali, jQuery 3.7.1 e Bootstrap 4.6.2, per studiarli e per la pagina di confronto (vedi [AGENTS.md](AGENTS.md#plugin-originali)) |
| `npm pack` | Build e creazione di un archivio npm locale |

Prima delle prove browser installare i motori:

```sh
npx playwright install chromium
# Per la matrice completa:
npx playwright install chromium firefox webkit
```

Le prove avviano un server separato sulla porta 4183 (Tick Tock Picker usa la 4173,
così i due progetti possono girare insieme). Su Linux, se mancano librerie di sistema,
Playwright indica quali installare; con Node installato tramite nvm:

```sh
sudo env "PATH=$PATH" npx playwright install-deps chromium firefox webkit
```

## Output della build

- `dist/js/super-select.esm.mjs` e `dist/js/super-select.cjs`: moduli ESM e CommonJS,
  solo export nominati (`SuperSelect`, `init`, `VERSION`); Popper resta esterno, come peer
  dependency.
- `dist/js/super-select.jquery.esm.mjs` e `.jquery.cjs`: adapter jQuery facoltativo
  (`registerJQuery`), con i chunk in comune con il nucleo in `dist/js/chunks/`.
- `dist/js/super-select.js`: UMD, espone `window.superSelect` e richiede il globale `Popper`;
  `super-select.bundle.js` include Popper; `super-select.jquery.bundle.js` include Popper e
  l'adapter ed espone `window.superSelectJQuery`.
- `dist/types/`: dichiarazioni ESM e CommonJS del nucleo e dell'adapter, scelte dagli export condizionali.
- `dist/css/super-select.css` e `.rtl.css`: tema autonomo nelle due direzioni.
- `dist/css/themes/bootstrap/`: variante con palette ispirata a Bootstrap, che non richiede Bootstrap.
- Ogni output JS e CSS ha anche la versione `.min` e la source map.

I file generati non sono versionati. Export: la root, `/jquery`, `/css`, `/css/rtl`,
`/css/bootstrap`, `/css/bootstrap/rtl`, i percorsi completi di `dist/` e `/scss/*`.

### jQuery facoltativo

Il nucleo non contiene codice jQuery. Chi usa jQuery carica anche l'adapter
(`import '@shellrent/super-select/jquery'` oppure il bundle
`super-select.jquery.bundle.js`): se `window.jQuery` esiste registra da solo
`$.fn.superSelect` e inoltra gli eventi ai listener jQuery. Per un jQuery non globale c'è
`registerJQuery($)`; `data-super-select-no-jquery` sul `<body>` disattiva l'adapter.
`jquery` è una peer dependency facoltativa.

```js
$('#country').superSelect({ liveSearch: true }) // crea; per cambiare le opzioni: 'update'
$('#country').superSelect('val', 'it').superSelect('refresh') // chaining
const value = $('#country').superSelect('val') // valore del primo elemento
$('#country').on('changed.super-select', (event, payload) => console.log(payload.previousValue))
```

Il passaggio da bootstrap-select, select2, bootstrap-tagsinput e typeahead.js è descritto
nella [guida di migrazione](docs/migration.md).

## Personalizzazione con Sass

L'entry point Sass è `scss/super-select.scss`. I default hanno `!default` in
`scss/_variables.scss` e si configurano prima del primo caricamento del modulo:

```scss
@use "pkg:@shellrent/super-select" with (
  $primary: #12654a,
  $border-radius: .25rem
);
```

Oppure, senza il NodePackageImporter di Sass,
`@use "node_modules/@shellrent/super-select/scss/super-select" with (…)`.
Le classi generate usano il prefisso `super-select-` e le custom property
`--super-select-`: si possono cambiare anche a runtime, senza ricompilare. Caricare
una sola variante CSS; non servono Bootstrap, reset o font esterni.

## Distribuzione

Il pacchetto è pubblico sul registry di npm, con lo scope dell'organizzazione `shellrent`:

```sh
npm install @shellrent/super-select        # versione stabile (latest)
npm install @shellrent/super-select@next   # release candidate
```

### Rilascio

La [CI](.github/workflows/ci.yml) esegue su ogni pull request e su `main` lint, test
unitari con coverage, build, archivio npm e prove sui tre motori
([controlli comuni](.github/workflows/checks.yml)). Si pubblica **solo da un tag di
rilascio**, come in Tick Tock Picker:

1. In una pull request cambiare la versione senza creare il tag, per esempio
   `npm version preminor --preid rc --no-git-tag-version` (da `0.0.1` a `0.1.0-rc.0`).
2. Dopo il merge creare da `main` il tag `v<versione>` e inviarlo.
3. Il [workflow di rilascio](.github/workflows/release.yml) ripete i controlli e, se
   passano, esegue `build/release.mjs` nell'environment `npm`: l'archivio verificato
   viene messo in attesa su npm (`npm stage publish`) con il trusted publishing (OIDC,
   nessun token). Lo script fallisce se il tag non corrisponde alla versione o se la
   versione esiste già. Le prerelease vanno sul dist-tag `next`, le versioni stabili
   su `latest`.
4. Un owner dell'organizzazione npm approva la versione nella scheda *Staged Packages*
   del pacchetto su npmjs.com (o con `npm stage approve <id>`), con la 2FA: solo allora
   è pubblicata, con la provenance.

**Prima pubblicazione.** Il trusted publisher si configura nelle impostazioni di un
pacchetto che esiste già, quindi la prima versione la pubblica a mano un owner, con la
2FA, dall'archivio verificato dal workflow del tag:

```sh
rm -rf .cache/packages
gh run download <id-del-run> -n build      # dist/ e .cache/packages/ del run del tag
npm login
RELEASE_TAG=v<versione> node build/release.mjs --direct --dry-run
RELEASE_TAG=v<versione> node build/release.mjs --direct
```

Poi, in *Settings* del pacchetto su npmjs.com: trusted publisher GitHub Actions
(`shellrent`, `super-select`, workflow `release.yml`, environment `npm`) e
*Require two-factor authentication and disallow tokens*. Dalla versione successiva vale
il flusso sopra.
