# Contratto del tema

Questo documento descrive il tema autonomo di Super Select, come verificato dai test:
entry point, namespace, varianti, tema chiaro e scuro, taglie, token, variabili Sass,
accessibilità e convivenza con il CSS dell'applicazione. Il comportamento è nel
[contratto di interazione](interaction-contract.md); valore e risorse nel
[contratto del ciclo di vita](lifecycle-contract.md). Le modalità `remote`, `tags` e
`autocomplete` aggiungeranno qui le loro parti con le stesse regole.

## Entry point

Caricare **una sola** variante CSS, oltre al JavaScript:

```js
import '@shellrent-library/super-select/css'            // tema predefinito
import '@shellrent-library/super-select/css/bootstrap'  // variante Bootstrap
```

| CSS sotto `dist/css/` | Export | Scopo |
| --- | --- | --- |
| `super-select.css` | `./css` | Tema predefinito, con proprietà logiche |
| `super-select.rtl.css` | `./css/rtl` | Tema predefinito con direzione RTL sul componente |
| `themes/bootstrap/super-select.css` | `./css/bootstrap` | Variante con i valori di Bootstrap 4.6, senza richiedere Bootstrap |
| `themes/bootstrap/super-select.rtl.css` | `./css/bootstrap/rtl` | Variante Bootstrap con direzione RTL |

Ogni variante ha la versione `.min.css` e la source map. Nessuna richiede Bootstrap, un
reset globale, un font di icone o font remoti: freccia, spunta e chiusura sono SVG
incorporati e usati come maschere, colorati con il colore del testo.

L'entry point Sass è `scss/super-select.scss` (export `sass` della root):

```scss
@use "pkg:@shellrent-library/super-select" with (
  $primary: #12654a,
  $dropdown-option-padding-x: 1rem
);
```

Senza il `NodePackageImporter` di Sass si usa il percorso
`node_modules/@shellrent-library/super-select/scss/super-select`. La variante Bootstrap è
`scss/themes/bootstrap/bootstrap.scss`, configurabile allo stesso modo.

## Principi

- **Tema autonomo.** Nessuna regola globale (`body`, `button`, `input`, reset), nessuna
  utility o variabile di un framework. Si normalizzano solo gli elementi generati
  (`box-sizing`, font, margini).
- **Namespace.** Tutte le classi generate usano il prefisso `super-select-`, compresi gli
  stati, e i nomi dei `@keyframes` iniziano con `super-select-`. Le custom property usano
  `--super-select-`. Un test sul CSS compilato verifica:
  - che ogni selettore contenga `super-select` e non usi classi generiche (`btn`,
    `dropdown`, `dropdown-menu`, `form-control`, `show`, `disabled`, `active`, `selected`);
  - che ogni `var()` senza ripiego si riferisca a un token dichiarato;
  - che nessun token rimandi a se stesso.
- **Un token non documentato qui non è un'opzione supportata.** Un test verifica che ogni
  token del CSS compilato compaia in questo documento.

## Varianti

- **Predefinita.** Palette di Tick Tock Picker: primario `#5856d6`, menu con ombra, raggio
  `.375rem`.
- **Bootstrap.** I valori di Bootstrap 4.6, come bootstrap-select 1.13 nel Manager:
  - campo come `.form-control`: bordo `#ced4da`, testo `#495057`, focus `#80bdff` con
    anello azzurro, raggio `.25rem`;
  - menu come `.dropdown-menu`, senza ombra;
  - etichette dei gruppi `#6c757d` e separatori `#e9ecef`.

  Differenze volute:
  - il bottone ha l'aspetto di un campo e non di `btn-light`;
  - l'option attiva usa `#0069d9` e non `#007bff`, perché il testo bianco su `#007bff` ha
    un contrasto di 3,98:1, sotto WCAG AA;
  - i colori scuri sono quelli del tema predefinito, perché Bootstrap 4 non ha un tema scuro.
- **RTL.** Il CSS usa proprietà logiche: le entry `.rtl` impostano solo
  `direction: rtl` sul componente. Le icone sono simmetriche e non serve girarle. Il menu
  segue la direzione del campo, anche fuori dall'host (`container`).

## Tema chiaro e scuro

Il tema è chiaro di default. `data-super-select-theme="light" | "dark" | "auto"` su un
antenato imposta `--super-select-color-scheme`. I colori usano `light-dark()`, quindi
`auto` segue `prefers-color-scheme`. Un menu spostato in un `container` esterno è fuori
dall'host: il tema va su un antenato comune ai due, per esempio `<html>`.

## Taglie

`fieldSize: 'sm' | 'lg'` aggiunge `super-select-sm` o `super-select-lg` al contenitore.
Senza l'opzione valgono le classi di taglia di Bootstrap sulla `<select>`
(`form-control-sm/-lg`, `form-select-sm/-lg`, `custom-select-sm/-lg`) o un genitore
`input-group-sm/-lg`, come in bootstrap-select. La taglia cambia padding, raggio e
dimensione del testo del bottone (`$dropdown-toggle-*-sm`, `$dropdown-toggle-*-lg`); il
menu resta uguale. `size` resta il numero di righe del menu.

## Token

### Token semantici

Si leggono con un valore di ripiego e si possono impostare su qualsiasi antenato, anche
comune a un menu esterno: valgono per tutto il componente.

| Token | Uso |
| --- | --- |
| `--super-select-primary` | Colore primario: option attiva, focus, bordo del campo aperto |
| `--super-select-danger`, `--super-select-success` | Stati di validità |
| `--super-select-body-color`, `--super-select-body-bg` | Testo e sfondo di campo e menu |
| `--super-select-secondary-color`, `--super-select-tertiary-color`, `--super-select-tertiary-bg` | Testi secondari, disabilitati, sfondi delle azioni e dei messaggi |
| `--super-select-border-color`, `--super-select-border-width` | Bordi |
| `--super-select-disabled-bg` | Sfondo del campo disabilitato |
| `--super-select-focus-ring-width`, `--super-select-focus-ring-color` | Anello di focus |
| `--super-select-font-family`, `--super-select-font-size` | Testo del componente |
| `--super-select-color-scheme` | Schema di colori, impostato da `data-super-select-theme` |

### Token di componente

Dichiarati su `.super-select` e su un menu spostato in un `container`
(`*:not(.super-select) > .super-select-menu`), con il valore della variabile Sass. Si
cambiano a runtime sull'host o sul menu esterno, per esempio con una classe della
`<select>` (che passa al contenitore) o con un selettore del `container`. Su un antenato
non hanno effetto, perché il componente li dichiara di nuovo: lì si usano i token
semantici.

| Token | Variabile Sass | Uso |
| --- | --- | --- |
| `--super-select-width` | `$dropdown-width` | Larghezza del campo |
| `--super-select-toggle-padding-y` | `$dropdown-toggle-padding-y` | Padding verticale del bottone |
| `--super-select-toggle-padding-x` | `$dropdown-toggle-padding-x` | Padding orizzontale del bottone |
| `--super-select-toggle-gap` | `$dropdown-toggle-gap` | Spazio tra testo e freccia |
| `--super-select-toggle-color` | `$dropdown-toggle-color` | Testo del bottone |
| `--super-select-toggle-bg` | `$dropdown-toggle-bg` | Sfondo del bottone |
| `--super-select-toggle-border-width` | `$dropdown-toggle-border-width` | Spessore del bordo |
| `--super-select-toggle-border-color` | `$dropdown-toggle-border-color` | Colore del bordo |
| `--super-select-toggle-border-radius` | `$dropdown-toggle-border-radius` | Raggio del bottone |
| `--super-select-toggle-placeholder-color` | `$dropdown-toggle-placeholder-color` | Testo del segnaposto |
| `--super-select-toggle-focus-border-color` | `$dropdown-toggle-focus-border-color` | Bordo con focus o menu aperto |
| `--super-select-toggle-focus-box-shadow` | `$dropdown-toggle-focus-box-shadow` | Anello di focus |
| `--super-select-toggle-disabled-color` | `$dropdown-toggle-disabled-color` | Testo disabilitato |
| `--super-select-toggle-disabled-bg` | `$dropdown-toggle-disabled-bg` | Sfondo disabilitato |
| `--super-select-caret-size` | `$dropdown-caret-size` | Dimensione della freccia |
| `--super-select-caret-color` | `$dropdown-caret-color` | Colore della freccia |
| `--super-select-caret-icon` | `$dropdown-caret-icon` | SVG della freccia (maschera) |
| `--super-select-menu-zindex` | `$dropdown-menu-zindex` | z-index del menu senza top layer |
| `--super-select-menu-color` | `$dropdown-menu-color` | Testo del menu |
| `--super-select-menu-bg` | `$dropdown-menu-bg` | Sfondo del menu |
| `--super-select-menu-border-width` | `$dropdown-menu-border-width` | Spessore del bordo del menu |
| `--super-select-menu-border-color` | `$dropdown-menu-border-color` | Bordo del menu |
| `--super-select-menu-border-radius` | `$dropdown-menu-border-radius` | Raggio del menu |
| `--super-select-menu-box-shadow` | `$dropdown-menu-box-shadow` | Ombra del menu |
| `--super-select-menu-padding-y` | `$dropdown-menu-padding-y` | Padding verticale del menu |
| `--super-select-option-padding-y` | `$dropdown-option-padding-y` | Padding verticale delle option |
| `--super-select-option-padding-x` | `$dropdown-option-padding-x` | Padding orizzontale delle option |
| `--super-select-option-group-indent` | `$dropdown-option-group-indent` | Rientro delle option di un gruppo |
| `--super-select-option-color` | `$dropdown-option-color` | Testo delle option |
| `--super-select-option-active-color` | `$dropdown-option-active-color` | Testo dell'option attiva |
| `--super-select-option-active-bg` | `$dropdown-option-active-bg` | Sfondo dell'option attiva |
| `--super-select-option-selected-font-weight` | `$dropdown-option-selected-font-weight` | Peso del testo delle option scelte |
| `--super-select-option-disabled-color` | `$dropdown-option-disabled-color` | Testo delle option disabilitate |
| `--super-select-subtext-color` | `$dropdown-subtext-color` | Sottotesto |
| `--super-select-subtext-active-color` | `$dropdown-subtext-active-color` | Sottotesto dell'option attiva |
| `--super-select-subtext-font-size` | `$dropdown-subtext-font-size` | Dimensione del sottotesto |
| `--super-select-group-label-color` | `$dropdown-group-label-color` | Etichetta dei gruppi |
| `--super-select-group-label-font-size` | `$dropdown-group-label-font-size` | Dimensione dell'etichetta dei gruppi |
| `--super-select-group-label-padding-y` | `$dropdown-group-label-padding-y` | Padding verticale dell'etichetta |
| `--super-select-divider-margin-y` | `$dropdown-divider-margin-y` | Margine dei separatori |
| `--super-select-divider-color` | `$dropdown-divider-color` | Colore dei separatori e delle linee |
| `--super-select-tick-size` | `$dropdown-tick-size` | Dimensione della spunta |
| `--super-select-tick-icon` | `$dropdown-tick-icon` | SVG della spunta (maschera) |
| `--super-select-header-padding-y` | `$dropdown-header-padding-y` | Padding verticale dell'intestazione |
| `--super-select-header-padding-x` | `$dropdown-header-padding-x` | Padding orizzontale dell'intestazione |
| `--super-select-header-color` | `$dropdown-header-color` | Testo dell'intestazione |
| `--super-select-close-icon` | `$dropdown-close-icon` | SVG della chiusura (maschera) |
| `--super-select-search-padding-y` | `$dropdown-search-padding-y` | Padding verticale di ricerca e azioni |
| `--super-select-search-padding-x` | `$dropdown-search-padding-x` | Padding orizzontale di ricerca e azioni |
| `--super-select-message-color` | `$dropdown-message-color` | Messaggi della ricerca: nessun risultato e stati della ricerca remota |
| `--super-select-message-error-color` | `$dropdown-message-error-color` | Messaggio di errore della ricerca remota |
| `--super-select-clear-size` | `$dropdown-clear-size` | Lato del pulsante di `allowClear` (sui touch screen `touch-target-size`) |
| `--super-select-clear-icon-size` | `$dropdown-clear-icon-size` | Dimensione della croce di `allowClear` |
| `--super-select-clear-color` | `$dropdown-clear-color` | Colore della croce di `allowClear` |
| `--super-select-clear-hover-color` | `$dropdown-clear-hover-color` | Colore della croce al passaggio |
| `--super-select-tags-gap` | `$tags-gap` | Spazio tra i tag e il campo di testo (#8) |
| `--super-select-tags-input-min-width` | `$tags-input-min-width` | Larghezza minima del campo di testo dei tag |
| `--super-select-tag-padding-y` | `$tag-padding-y` | Padding verticale di un tag |
| `--super-select-tag-padding-x` | `$tag-padding-x` | Padding orizzontale di un tag |
| `--super-select-tag-font-size` | `$tag-font-size` | Dimensione del testo dei tag |
| `--super-select-tag-color` | `$tag-color` | Testo dei tag |
| `--super-select-tag-bg` | `$tag-bg` | Sfondo dei tag |
| `--super-select-tag-border-radius` | `$tag-border-radius` | Raggio dei tag |
| `--super-select-tag-remove-size` | `$tag-remove-size` | Lato del pulsante che toglie un tag, in `em` del testo del tag, così le taglie restano allineate alla tendina (sui touch screen `touch-target-size`) |
| `--super-select-tag-remove-icon-size` | `$tag-remove-icon-size` | Dimensione della croce del tag |
| `--super-select-tag-exists-color` | `$tag-exists-color` | Testo del tag già presente, evidenziato |
| `--super-select-tag-exists-bg` | `$tag-exists-bg` | Sfondo del tag già presente, evidenziato |
| `--super-select-autocomplete-hint-color` | `$autocomplete-hint-color` | Testo dell'hint dietro il campo dell'autocompletamento (#9) |
| `--super-select-autocomplete-highlight-font-weight` | `$autocomplete-highlight-font-weight` | Peso del testo cercato evidenziato nei suggerimenti |
| `--super-select-autocomplete-dataset-text-color` | `$autocomplete-dataset-text-color` | Testi dei dataset: intestazione, piè, attesa, nessun risultato |
| `--super-select-autocomplete-dataset-text-padding-y` | `$autocomplete-dataset-text-padding-y` | Padding verticale dei testi dei dataset |
| `--super-select-action-padding-y` | `$dropdown-action-padding-y` | Padding verticale delle azioni |
| `--super-select-action-padding-x` | `$dropdown-action-padding-x` | Padding orizzontale delle azioni |
| `--super-select-action-font-size` | `$dropdown-action-font-size` | Dimensione del testo delle azioni |
| `--super-select-action-color` | `$dropdown-action-color` | Testo delle azioni |
| `--super-select-action-bg` | `$dropdown-action-bg` | Sfondo delle azioni |
| `--super-select-action-hover-bg` | `$dropdown-action-hover-bg` | Sfondo delle azioni al passaggio |
| `--super-select-notice-color` | `$dropdown-notice-color` | Testo del messaggio del limite |
| `--super-select-notice-bg` | `$dropdown-notice-bg` | Sfondo del messaggio |
| `--super-select-notice-border-color` | `$dropdown-notice-border-color` | Bordo del messaggio |
| `--super-select-invalid-border-color` | `$dropdown-invalid-border-color` | Bordo del campo non valido |
| `--super-select-valid-border-color` | `$dropdown-valid-border-color` | Bordo del campo valido |
| `--super-select-feedback-color` | `$dropdown-feedback-color` | Testo del messaggio di validità |
| `--super-select-feedback-font-size` | `$dropdown-feedback-font-size` | Dimensione del messaggio di validità |
| `--super-select-feedback-margin-y` | `$dropdown-feedback-margin-y` | Distanza del messaggio dal campo |
| `--super-select-invalid-focus-box-shadow` | `$dropdown-invalid-focus-box-shadow` | Anello di focus del campo non valido |
| `--super-select-menu-offset` | `$dropdown-menu-offset` | Distanza del menu dal campo |
| `--super-select-menu-viewport-margin` | `$dropdown-menu-viewport-margin` | Margine del menu dai bordi della finestra |
| `--super-select-option-gap` | `$dropdown-option-gap` | Spazio tra etichetta e spunta |
| `--super-select-divider-width` | `$dropdown-divider-width` | Spessore delle linee |
| `--super-select-close-padding` | `$dropdown-close-padding` | Padding del pulsante di chiusura |
| `--super-select-close-icon-size` | `$dropdown-close-icon-size` | Dimensione dell'icona di chiusura |
| `--super-select-close-border-radius` | `$dropdown-close-border-radius` | Raggio del pulsante di chiusura |
| `--super-select-notice-padding-y` | `$dropdown-notice-padding-y` | Padding verticale del messaggio |
| `--super-select-notice-padding-x` | `$dropdown-notice-padding-x` | Padding orizzontale del messaggio |
| `--super-select-notice-inset` | `$dropdown-notice-inset` | Distanza del messaggio dai bordi del menu |
| `--super-select-touch-target-size` | `$dropdown-touch-target-size` | Altezza minima di option e pulsanti su touch |

### Token scritti dal componente

Non vanno impostati a mano:

- `--super-select-menu-min-width` e `--super-select-menu-available-height`: larghezza
  del campo e spazio rimasto nella finestra, da Popper;
- `--super-select-listbox-max-height` e `--super-select-listbox-min-height`: righe di
  `size` e minimo di tre righe.

## Classi della tendina

| Classe | Elemento |
| --- | --- |
| `super-select`, `super-select-dropdown` | Contenitore |
| `super-select-show` | Contenitore e menu, a menu aperto |
| `super-select-disabled` | Contenitore con la `<select>` disabilitata; option disabilitate |
| `super-select-show-tick` | Menu e contenitore con la spunta: multipla o `showTick` |
| `super-select-static`, `super-select-mobile` | Contenitore con `display: 'static'` o il menu nativo di `mobile` |
| `super-select-width-fit`, `super-select-width-auto` | Contenitore con `width: 'fit'` o `'auto'` |
| `super-select-sm`, `super-select-lg` | Contenitore con una taglia |
| `super-select-is-invalid`, `super-select-is-valid` | Contenitore con la validità nativa in errore o con le classi `is-invalid`/`is-valid` dell'applicazione |
| `super-select-native` | La `<select>` nascosta |
| `super-select-toggle`, `super-select-value`, `super-select-value-item`, `super-select-caret` | Bottone, testo, singola scelta, freccia |
| `super-select-placeholder` | Bottone senza scelta (o con valore vuoto sulla singola) |
| `super-select-count`, `super-select-feedback` | Conteggio nascosto per il nome della multipla; messaggio di validità |
| `super-select-menu`, `super-select-fit-window`, `super-select-measure` | Menu; menu limitato allo spazio della finestra (`size` `'auto'` o `false`); misura temporanea di `width: 'auto'` |
| `super-select-header`, `super-select-header-text`, `super-select-close`, `super-select-close-icon` | Intestazione |
| `super-select-search`, `super-select-search-input`, `super-select-message`, `super-select-live` | Ricerca, messaggio (nessun risultato e stati della ricerca remota in `data-super-select-state`), regione dell'annuncio |
| `super-select-remote`, `super-select-menu-field-width` | Host della ricerca remota; menu largo come il campo (senza `dropdownAutoWidth`) |
| `super-select-clearable`, `super-select-clear-visible`, `super-select-clear`, `super-select-clear-icon` | `allowClear`: host con il pulsante, pulsante visibile, pulsante e croce |
| `super-select-tags`, `super-select-tags-field`, `super-select-tags-block`, `super-select-tags-max` | Tag (#8): host, campo, tag in blocco (`tags.block`), limite `maxTags` raggiunto (sull'host) |
| `super-select-tag-list`, `super-select-tag`, `super-select-tag-text`, `super-select-tag-remove`, `super-select-tag-remove-icon`, `super-select-tag-exists`, `super-select-tags-input` | Elenco, tag, testo, pulsante e croce per toglierlo, evidenziazione del duplicato, campo di testo |
| `super-select-autocomplete`, `super-select-autocomplete-block`, `super-select-autocomplete-input`, `super-select-hint` | Autocompletamento (#9): host intorno al campo (a blocco se il campo lo è), campo con lo sfondo trasparente, hint |
| `super-select-autocomplete-menu`, `super-select-dataset`, `super-select-dataset-<nome>`, `super-select-dataset-header`, `super-select-dataset-footer`, `super-select-dataset-pending`, `super-select-dataset-notFound`, `super-select-suggestion`, `super-select-highlight` | Menu dei suggerimenti, dataset con il suo nome, testi dei template, suggerimento, testo evidenziato; `classNames` aggiunge classi senza sostituirle |
| `super-select-listbox`, `super-select-spacer` | Listbox; spaziatori della lista virtuale |
| `super-select-option`, `super-select-option-label`, `super-select-option-in-group`, `super-select-active`, `super-select-selected` | Option, etichetta, option di un gruppo nella lista virtuale, attiva, scelta |
| `super-select-group`, `super-select-group-label`, `super-select-divider` | Gruppo, etichetta, separatore |
| `super-select-text`, `super-select-subtext`, `super-select-icon`, `super-select-tick` | Testo, sottotesto, icona, spunta |
| `super-select-actions`, `super-select-action`, `super-select-select-all`, `super-select-deselect-all`, `super-select-done`, `super-select-done-button` | Azioni e chiusura della multipla |
| `super-select-notice` | Messaggio del limite raggiunto, con l'animazione `super-select-notice` |

Con `style` si aggiungono classi al bottone; con `iconBase` e `tickIcon` le icone usano un
font di icone al posto degli SVG.

## Accessibilità

- **Contrasto.** WCAG 2.2 AA verificato con axe nelle due varianti, chiare e scure, con
  menu aperto, option scelte, disabilitate e raggruppate, ricerca, azioni, messaggio del
  limite, messaggio senza risultati e messaggio di validità.
  - Il testo del messaggio di validità è più scuro del colore di errore in chiaro, più
    chiaro in scuro.
  - Il sottotesto dell'option attiva è bianco al 90%.
- **Contrasto elevato** (`forced-colors: active`), come tick-tock-picker#23:
  - icone dipinte con `ButtonText` e `GrayText`;
  - focus con un contorno `Highlight`;
  - option attiva con `Highlight`/`HighlightText`;
  - option scelte con un segno all'inizio, disabilitate con `GrayText`;
  - bordo del menu `CanvasText`.
- **Movimento ridotto.** Con `prefers-reduced-motion: reduce` nessuna transizione né
  animazione.
- **Touch.** Con `pointer: coarse` bottone, option, azioni, chiusura e campo di ricerca
  hanno almeno `--super-select-touch-target-size` (44px) di altezza. Anche senza touch il
  pulsante di chiusura misura 24px.
- **Finestra piccola.** Il menu è largo al massimo quanto la finestra meno i margini, e alto
  al massimo lo spazio rimasto (con `size` numerico, la finestra intera). A 320px resta
  dentro la finestra e scorre senza scorrimento orizzontale della pagina.

## Convivenza con l'applicazione

Con il CSS di Bootstrap 5.3 (o 4.6) caricato prima, bottone, menu e option hanno le stesse
misure e gli stessi colori. Il font segue quello della pagina. Le regole
dell'applicazione sulle classi `super-select-*` prevalgono a parità di specificità se
vengono dopo il tema.

## Verifiche

| Area | Regressioni |
| --- | --- |
| Namespace, ripieghi e cicli dei token, configurazione Sass e `pkg:`, SVG codificati, RTL, movimento ridotto, `forced-colors`, `pointer: coarse`, token documentati | [styles.test.js](../tests/unit/styles.test.js) |
| Le otto CSS distribuite, temi chiaro/scuro/auto anche per il menu esterno, taglie, convivenza con Bootstrap 5.3 e 4.6, token a runtime, viewport di 320px, touch, movimento ridotto, colori forzati | [styles.spec.js](../tests/browser/styles.spec.js) |
| axe WCAG 2.2 AA nelle varianti chiare e scure | [accessibility.spec.js](../tests/browser/accessibility.spec.js) |
| Larghezze, righe visibili, posizione, `display: 'static'`, menu non tagliato | [dropdown.spec.js](../tests/browser/dropdown.spec.js) |

Limiti della verifica:

- la convivenza con Bootstrap 4.6 si prova solo dove c'è la copia di `npm run originals`,
  quindi non in CI;
- il touch si emula solo su Chromium;
- WebKit emula `forced-colors` ma non ha la modalità da cui uscire con `forced-color-adjust`;
- gli screenshot di riferimento non sono nella suite: i confronti di aspetto si fanno nella
  pagina di confronto con bootstrap-select (vedi il contesto).
