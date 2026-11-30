# Contratto di interazione

Questo documento descrive tastiera, mouse, ARIA, apertura e posizionamento della tendina
(#2), come verificati dai test. Identità, configurazione ed eventi sono nel
[contratto del componente](component-contract.md); classi e token nel
[contratto del tema](style-contract.md). Ricerca interna, tendina multipla completa e form
arrivano con #3, #4 e #5.

## Struttura

Un `<select>` in modalità `dropdown` viene spostato in un nuovo contenitore `div.super-select`
che prende il suo posto. Il contenitore contiene, nell'ordine:

1. la `<select>` originale, nascosta e fuori dall'ordine di tabulazione, che resta la fonte
   del valore;
2. il bottone (`button.super-select-toggle`);
3. il menu (`div.super-select-menu`), con l'eventuale intestazione e il listbox.

Le classi della `<select>` passano al contenitore, per i layout della griglia e degli
spazi, tranne quelle che danno l'aspetto di un campo nativo: `form-control`,
`form-select`, `custom-select`, le loro taglie, `selectpicker`, `is-invalid`, `is-valid`.
Taglie e stati di validazione li leggeranno #5 e #6.

Sulla `<select>`, finché l'istanza è attiva:

- `class="super-select-native"`;
- `tabindex="-1"`;
- `aria-hidden="true"`.

Il focus che arriva alla `<select>`, per esempio con il clic sulla sua `<label>`, passa al
bottone. `dispose()` rimette la `<select>` dov'era, con gli attributi originali, e
rimuove contenitore, menu (anche da un `container` esterno), listener e istanza di Popper.

## ARIA

Si segue il pattern [combobox "select-only"](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/):
il focus resta sempre sul bottone, l'option attiva è indicata da `aria-activedescendant`.

| Elemento | Ruolo e attributi |
| --- | --- |
| Bottone | `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` (il listbox), `aria-activedescendant` (a menu aperto) |
| Nome del bottone | `aria-labelledby` con le `<label>` della `<select>` (alle label senza `id` ne viene dato uno, tolto da `dispose`), altrimenti `aria-labelledby` o `aria-label` della `<select>`; `aria-describedby` viene copiato |
| Listbox | `role="listbox"`, stesso nome del bottone, `aria-multiselectable="true"` sulle multiple |
| Option | `role="option"`, `aria-selected`, `aria-disabled` sulle disabilitate; per le option con HTML (`data-super-select-content`) il nome è il testo dell'option (`aria-label`), mai l'HTML |
| Gruppo | `role="group"` con `aria-labelledby` verso l'etichetta, `aria-disabled` se l'`optgroup` è disabilitato |
| Separatore | `role="separator"` |
| Intestazione | Pulsante di chiusura con nome da `labels.close` |

## Mouse

- Il clic sul bottone apre e chiude il menu.
- Il clic su un'option la sceglie; sulla tendina singola chiude il menu e rimette il focus
  sul bottone.
- Il clic su un'option disabilitata, su un'etichetta di gruppo o su un separatore non fa
  niente e lascia il menu aperto.
- L'option sotto il puntatore diventa quella attiva, tranne le disabilitate.
- Il clic fuori dal campo e dal menu lo chiude (`reason: 'outside'`), con i listener sul
  documento condivisi da tutte le istanze (#1).
- Un solo menu è aperto alla volta: aprirne un altro chiude il precedente (`reason: 'other'`).

Se un pulsante esterno apre il menu da un gestore `click`, deve fermare la propagazione
del clic: altrimenti il listener sul documento lo considera un clic esterno e lo richiude.

## Tastiera

Tasti sul bottone a menu chiuso:

| Tasto | Effetto |
| --- | --- |
| `↓`, `↑`, `Invio`, `Spazio` | Apre il menu; l'option attiva è quella scelta, o la prima abilitata |
| `Home`, `Fine` | Apre il menu sulla prima o sull'ultima option abilitata |
| Lettere e cifre | Aprono il menu e vanno all'option che inizia così |

Tasti a menu aperto:

| Tasto | Effetto |
| --- | --- |
| `↓`, `↑` | Option abilitata successiva o precedente; dall'ultima si torna alla prima e viceversa, come in bootstrap-select |
| `Home`, `Fine` | Prima o ultima option abilitata |
| `PagGiù`, `PagSu` | Dieci option abilitate avanti o indietro, fermandosi agli estremi |
| `Invio`, `Spazio` | Sceglie l'option attiva; la singola si chiude, la multipla resta aperta |
| `Alt`+`↑` | Sceglie l'option attiva e chiude |
| `Esc` | Chiude senza scegliere e rimette il focus sul bottone. L'evento non si propaga: una finestra modale intorno al campo resta aperta |
| `Tab` | Chiude senza scegliere e lascia proseguire il focus; con `selectOnTab` prima sceglie l'option attiva |
| Lettere e cifre | Ricerca per iniziale (vedi sotto) |

La ricerca per iniziale funziona così:

- i caratteri digitati entro 800 ms formano il testo cercato, confrontato con l'inizio del
  testo delle option abilitate, senza maiuscole né accenti;
- la stessa lettera ripetuta passa alla corrispondenza successiva, ricominciando dalla prima;
- `Spazio` vale come carattere mentre la ricerca è in corso.

Le option disabilitate si saltano sempre. L'option attiva ha la classe
`super-select-active`; il listbox scorre per mostrarla, senza far scorrere la pagina.

Differenza da bootstrap-select: a menu chiuso le frecce aprono il menu senza spostare
l'option attiva, come nel pattern ARIA; bootstrap-select apre e si sposta già all'option
successiva.

## Scelta ed eventi nativi

La scelta da mouse o tastiera aggiorna `option.selected` della `<select>`, poi lancia
`input` e `change` nativi, che risalgono il DOM. Il listener del componente su `change`
aggiorna il bottone e le option ed emette `changed.super-select`. Scegliere di nuovo
l'option già scelta di una singola non lancia eventi di modifica.

Uno script che cambia il valore e lancia `change` ottiene lo stesso aggiornamento, con
`clickedIndex`, `isSelected` e `previousValue` a `null`. Senza `change` il bottone resta
com'era finché non si chiama `render()`, come nell'originale. Il reset del form aggiorna
la `<select>`; l'aggiornamento del bottone dopo il reset arriva con #5.

## Apertura, posizionamento e ritagli

- **Ordine degli eventi.** `show()`, `hide()` e `toggle()` restituiscono `true` se hanno
  agito. `show` e `hide` sono cancellabili; dopo arrivano `shown` e `hidden`. La `<select>`
  disabilitata non si apre.
- **Top layer.** Il menu è posizionato da Popper con la strategia `fixed`. Dove il browser
  supporta la Popover API diventa un popover `manual` e sta nel top layer: non viene
  tagliato da contenitori con `overflow`, tabelle, trasformazioni o finestre `<dialog>`
  modali, e resta sopra di esse. Senza Popover API la strategia `fixed` evita comunque il
  taglio degli antenati con `overflow`, ma non quello degli antenati con `transform`.
- **Popper.** Il menu è largo almeno quanto il bottone, a 2px di distanza.
  - Con `dropupAuto` si apre verso l'alto quando sotto non c'è spazio.
  - Con `dropdownAlignRight: true` si allinea alla fine del campo; con `'auto'` sceglie il
    lato con spazio.
  - In RTL l'allineamento si inverte.
  - `windowPadding` (un numero o `[alto, destra, basso, sinistra]`) indica i margini
    della finestra da non coprire, per esempio una barra fissa.
- **Altezza del menu (`size`).** Con `'auto'` il menu occupa al massimo lo spazio rimasto
  nella finestra, con almeno tre righe, e il listbox scorre. Con un numero mostra quel
  numero di righe. Con `false` non ha limite.
- **`display: 'static'`.** Niente Popper né top layer: il menu sta sotto il campo, in
  posizione assoluta dentro il contenitore.
- **`container`.** Sposta il menu nell'elemento indicato (`true` = `<body>`). Gli
  sono applicati i token del tema e la direzione del campo; `dispose()` lo rimuove.
- **`mobile`.** Sui dispositivi touch (`pointer: coarse`) la `<select>` copre il bottone e
  apre il menu nativo; il bottone esce dall'ordine di tabulazione e `show()` restituisce
  `false`.

## Verifiche

| Area | Regressioni | Limite |
| --- | --- | --- |
| Struttura, ARIA, testo del bottone, segnaposto, mouse, tastiera, eventi, opzioni, ritagli e modali, multipla di base, `dispose` | [dropdown.spec.js](../tests/browser/dropdown.spec.js) | Non sostituisce le prove con tecnologie assistive; axe arriva con #6 |
| Navigazione e ricerca per iniziale come funzioni pure | [dropdown-keyboard.test.js](../tests/unit/dropdown-keyboard.test.js) | |
| Opzioni di Popper (posizioni di ripiego, margini, dimensioni) | [dropdown-position.test.js](../tests/unit/dropdown-position.test.js) | Il risultato a schermo è verificato in dropdown.spec.js |
| Lettura della `<select>`, nodi, validazione delle opzioni, scelta e `dispose` in jsdom | [dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js) | Senza layout |
