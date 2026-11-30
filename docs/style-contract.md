# Contratto del tema

Questo documento descrive classi, token e variabili Sass del tema, come verificati dai
test. Il comportamento è nel [contratto di interazione](interaction-contract.md). Varianti
complete, taglie, chiaro e scuro con axe e contrasto elevato arrivano con #6: qui c'è quello
che serve alla tendina (#2).

## Principi

- **Tema autonomo.** Niente reset globali, niente utility o variabili di un framework,
  nessuna dipendenza dal CSS di Bootstrap. Il CSS normalizza solo gli elementi generati.
- **Classi.** Tutte le classi generate usano il prefisso `super-select-`, compresi gli
  stati. Le custom property usano `--super-select-`. Un test sul CSS compilato verifica
  che ogni selettore contenga `super-select` e non usi classi generiche (`btn`, `dropdown`,
  `dropdown-menu`, `form-control`, `show`, `disabled`, `active`, `selected`).
- **Personalizzazione.** Ogni valore configurabile è una variabile Sass con `!default` in
  `scss/_variables.scss` e un token `--super-select-*` dichiarato sulla radice del
  componente; i colori usano `light-dark()` e i token di base (`--super-select-primary`,
  `--super-select-body-color`…) con un valore di ripiego.
- **Varianti.** La predefinita, la Bootstrap e le versioni RTL compilano da sole e
  condividono le stesse classi; la variante Bootstrap cambia solo la palette.

## Classi della tendina

| Classe | Elemento |
| --- | --- |
| `super-select`, `super-select-dropdown` | Contenitore |
| `super-select-show` | Contenitore e menu, a menu aperto |
| `super-select-disabled` | Contenitore con la `<select>` disabilitata; option disabilitate |
| `super-select-show-tick` | Menu (e contenitore) con la spunta: multipla o `showTick` |
| `super-select-static`, `super-select-mobile` | Contenitore con `display: 'static'` o il menu nativo di `mobile` |
| `super-select-width-fit`, `super-select-width-auto` | Contenitore con `width: 'fit'` o `'auto'` |
| `super-select-native` | La `<select>` nascosta |
| `super-select-toggle`, `super-select-value`, `super-select-value-item`, `super-select-caret` | Bottone, testo, singola scelta, freccia |
| `super-select-placeholder` | Bottone senza scelta (o con valore vuoto sulla singola) |
| `super-select-menu`, `super-select-size-auto`, `super-select-measure` | Menu; menu con `size: 'auto'`; misura temporanea di `width: 'auto'` |
| `super-select-header`, `super-select-header-text`, `super-select-close`, `super-select-close-icon` | Intestazione |
| `super-select-listbox` | Listbox |
| `super-select-option`, `super-select-option-label`, `super-select-active`, `super-select-selected` | Option, etichetta, attiva, scelta |
| `super-select-group`, `super-select-group-label`, `super-select-divider` | Gruppo, etichetta del gruppo, separatore |
| `super-select-text`, `super-select-subtext`, `super-select-icon`, `super-select-tick` | Testo, sottotesto, icona, spunta |
| `super-select-search`, `super-select-search-input` | Ricerca interna (#3) |
| `super-select-no-results`, `super-select-live` | Messaggio senza risultati; regione dell'annuncio, nascosta alla vista |
| `super-select-spacer`, `super-select-option-in-group` | Spaziatori e option di un gruppo nella lista virtuale |
| `super-select-actions`, `super-select-action`, `super-select-select-all`, `super-select-deselect-all` | Azioni della multipla (#4) |
| `super-select-done`, `super-select-done-button` | Pulsante di chiusura della multipla |
| `super-select-notice` | Messaggio del limite raggiunto, con l'animazione `super-select-notice` (spenta con `prefers-reduced-motion`) |
| `super-select-count` | Conteggio delle scelte per il nome del bottone, nascosto |
| `super-select-is-invalid`, `super-select-is-valid` | Contenitore con la validità nativa in errore o con le classi `is-invalid`/`is-valid` dell'applicazione (#5) |
| `super-select-feedback` | Messaggio di validità del browser, sotto il campo |

Con `style` si aggiungono classi al bottone; con `iconBase` e `tickIcon` le icone usano
classi di un font di icone, al posto della spunta SVG del tema.

## Token della tendina

I token stanno su `.super-select` e su un menu spostato in un `container`
(`*:not(.super-select) > .super-select-menu`). Si possono cambiare a runtime su un
antenato.

- **Campo:**
  - `--super-select-width`;
  - `--super-select-toggle-*`: `padding-y`, `padding-x`, `gap`, `color`, `bg`, `border-width`, `border-color`, `border-radius`, `placeholder-color`, `focus-border-color`, `focus-box-shadow`, `disabled-color`, `disabled-bg`;
  - `--super-select-caret-size`, `-caret-color`, `-caret-icon`.
- **Menu:** `--super-select-menu-*`: `zindex`, `color`, `bg`, `border-width`, `border-color`, `border-radius`, `box-shadow`, `padding-y`.
- **Option:** `--super-select-option-*`: `padding-y`, `padding-x`, `group-indent`, `color`, `active-color`, `active-bg`, `selected-font-weight`, `disabled-color`.
- **Testi secondari:** `--super-select-subtext-color`, `-subtext-active-color`, `-subtext-font-size`.
- **Gruppi e separatori:** `--super-select-group-label-color`, `-group-label-font-size`, `-group-label-padding-y`, `--super-select-divider-margin-y`, `-divider-color`.
- **Spunta e intestazione:** `--super-select-tick-size`, `-tick-icon`, `--super-select-header-padding-y`, `-header-padding-x`, `-header-color`, `--super-select-close-icon`.
- **Ricerca:** `--super-select-search-padding-y`, `-search-padding-x`, `--super-select-no-results-color`. Il campo usa i colori, il bordo e l'anello di focus del bottone.
- **Validazione:** `--super-select-invalid-border-color`, `-valid-border-color`, `--super-select-feedback-color`, `-feedback-font-size`.
- **Multipla:** `--super-select-action-padding-y`, `-action-padding-x`, `-action-font-size`, `-action-color`, `-action-bg`, `-action-hover-bg`; `--super-select-notice-color`, `-notice-bg`, `-notice-border-color`.

Token scritti dal componente, da non impostare a mano:

- `--super-select-menu-available-height` e `--super-select-menu-min-width` (Popper);
- `--super-select-listbox-max-height` e `--super-select-listbox-min-height` (`size`).

Le variabili Sass hanno gli stessi nomi con il prefisso `$dropdown-` (per esempio
`$dropdown-option-active-bg`), più quelle del campo (`$input-*`) e
`$escaped-characters` per le icone SVG.

## Aspetto

L'aspetto è quello di bootstrap-select nel tema Bootstrap:

- **Bottone:** sembra un campo del form, con la freccia a destra; a menu aperto o con il
  focus da tastiera ha bordo e anello del colore primario.
- **Menu:** come quello di Bootstrap.
- **Option attiva:** sfondo primario e testo bianco.
- **Gruppi:** etichette piccole e grigie, option rientrate.
- **Separatori:** linee orizzontali.
- **Spunta:** a destra.

L'option scelta non ha uno stile proprio oltre alla spunta (`--super-select-option-selected-font-weight`
permette di evidenziarla). Con `prefers-reduced-motion` la transizione del bottone è
disattivata. Il top layer del browser (Popover API) è neutralizzato: posizione e box del
menu sono quelli del tema e di Popper.

## Verifiche

| Area | Regressioni |
| --- | --- |
| Selettori con prefisso (anche i nomi dei `@keyframes`), assenza di classi generiche, custom property con prefisso e ripiego, varianti e RTL | [styles.test.js](../tests/unit/styles.test.js) |
| Larghezze, righe visibili, posizione, `display: 'static'`, `container` con i token, menu non tagliato | [dropdown.spec.js](../tests/browser/dropdown.spec.js) |
