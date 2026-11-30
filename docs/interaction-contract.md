# Contratto di interazione

Questo documento descrive tastiera, mouse, ARIA, apertura e posizionamento della tendina
(#2), la ricerca interna e le liste lunghe (#3) e la tendina multipla (#4), come verificati
dai test. Identità, configurazione ed eventi sono nel
[contratto del componente](component-contract.md); classi e token nel
[contratto del tema](style-contract.md). Valore da script, stato del campo e risorse sono nel
[contratto del ciclo di vita](lifecycle-contract.md).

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
| Separatore | Solo grafico (`aria-hidden="true"`): un listbox contiene option e gruppi, non separatori |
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
| `Alt`+`↑` | Sceglie l'option attiva e chiude; sulla multipla la aggiunge, senza toglierla se è già scelta |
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

## Ricerca interna (`liveSearch`)

- **Campo.** In cima al menu, sotto l'eventuale intestazione, c'è un `input type="search"`
  con il segnaposto di `liveSearchPlaceholder`. È un combobox modificabile:
  `role="combobox"`, `aria-autocomplete="list"`, `aria-controls` verso il listbox,
  `aria-expanded`, nome da `labels.search`.
- **Focus.** All'apertura il focus va nel campo, e lì resta:
  - `aria-activedescendant` passa dal bottone al campo;
  - i clic sulle option non lo spostano;
  - alla chiusura torna al bottone.
- **Dove si cerca**, come in bootstrap-select 1.13 (verificato sul suo sorgente):
  - il testo dell'option, oppure l'HTML di `data-super-select-content` senza tag;
  - il sottotesto;
  - le parole di `data-super-select-tokens`.

  L'etichetta del gruppo non si cerca. Le option disabilitate restano tra i risultati.
- **Confronto:**
  - senza distinzione tra maiuscole e minuscole e, con `liveSearchNormalize` (attivo di
    default, diversamente dall'originale), senza accenti;
  - `liveSearchStyle: 'contains'` (default) cerca in qualsiasi punto, `'startsWith'`
    all'inizio del testo, del sottotesto o di una parola chiave;
  - il testo vuoto, o di soli spazi, mostra tutto.
- **Risultati:**
  - restano i gruppi con almeno un risultato, con la loro etichetta, e i separatori tra
    le voci rimaste, mai due di fila né in testa o in coda;
  - il primo risultato abilitato diventa l'option attiva, come nell'originale, quindi
    `Invio` lo sceglie;
  - senza risultati compare `noneResultsText`: `{0}` o `{query}` diventano il testo cercato
    tra virgolette, sempre inserito come testo.
- **Annuncio.** Una regione `role="status"` cortese (`aria-live="polite"`) annuncia "N
  risultati" o il messaggio senza risultati 500 ms dopo l'ultimo tasto, non a ogni tasto.
  Alla chiusura il testo dell'annuncio si svuota.
- **Alla chiusura** la ricerca si svuota e alla riapertura il menu mostra di nuovo tutte
  le option.

Tasti nel campo di ricerca:

| Tasto | Effetto |
| --- | --- |
| Caratteri, `Home`, `Fine`, frecce laterali | Scrivono e muovono il cursore nel campo |
| `↓`, `↑`, `PagGiù`, `PagSu` | Muovono l'option attiva tra i risultati, come nel menu |
| `Invio` | Sceglie l'option attiva senza inviare il form; la singola si chiude |
| `Alt`+`↑` | Sceglie e chiude |
| `Esc` | Chiude e rimette il focus sul bottone |
| `Tab` | Chiude (con `selectOnTab` prima sceglie) e rimette il focus sul bottone, da cui il `Tab` prosegue verso il campo successivo |

A menu chiuso, una lettera sul bottone apre il menu e inizia la ricerca con quella lettera.

## Liste lunghe (`virtualScroll`)

Con almeno `virtualScroll` option (default 600, come l'originale), oppure con
`virtualScroll: true`, il listbox disegna solo le righe in vista più dieci sopra e sotto.
Le altre sono sostituite da due spaziatori `aria-hidden`.

- **Altezze.** Option, etichette dei gruppi e separatori hanno altezze uniformi, misurate
  alla prima apertura.
- **ARIA.** Le option hanno `aria-setsize` (le option visibili) e `aria-posinset`. I gruppi
  diventano etichette seguite dalle loro option rientrate, senza `role="group"`.
- **Tastiera e scorrimento.** Tastiera, `aria-activedescendant` e scorrimento portano
  qualsiasi option in vista, anche l'ultima. Se lo scorrimento porta l'option attiva fuori
  dalle righe disegnate, `aria-activedescendant` si toglie e torna quando la riga
  ricompare: non punta mai a un elemento che non esiste.
- **Quando non si usa.** Con `virtualScroll: false` il rendering è quello normale.
- **Prestazioni**, verificate con 5.000 option: apertura e filtro restano sotto i 100 ms
  su Chromium (250 ms su Firefox e WebKit, soglie fissate per la CI).

## Tendina multipla

- **Scelte.** Clic, `Invio` e `Spazio` aggiungono o tolgono l'option attiva e il menu resta
  aperto. Con `maxOptions: 1` la nuova scelta sostituisce la precedente e il menu si chiude,
  come nell'originale. La spunta è sempre visibile sulle option scelte. Il form invia più
  valori con lo stesso `name`.
- **Nome del bottone.** È l'etichetta seguita dal conteggio (`labels.countSelected`, per
  esempio "Servizi Selezionati 2 di 6"), da un elemento nascosto letto da
  `aria-labelledby`. Il conteggio delle option esclude le nascoste e, con `hideDisabled`,
  le disabilitate.
- **Testo del bottone** (`selectedTextFormat`):
  - `values`: i testi separati da `multipleSeparator`, al massimo 50;
  - `static`: il segnaposto (`title` o `noneSelectedText`);
  - `count`: il conteggio quando le scelte sono almeno due;
  - `count > N`: il conteggio quando le scelte sono più di N.

  Senza scelte compare il segnaposto, con la classe `super-select-placeholder`.
- **Limiti.** `maxOptions` vale per tutta la `<select>`, `data-super-select-max-options`
  per un `optgroup`.
  - Raggiunto il limite, l'option non si sceglie: compare per 1,5 secondi il messaggio di
    `maxOptionsText` in fondo al menu e viene annunciato con la regione `aria-live`. Poi
    arriva `maxReached` o `maxReachedGrp`, senza eventi di modifica.
  - Un gruppo con limite 1 si comporta come una scelta unica nel gruppo: la nuova option
    sostituisce la precedente, anche con il limite totale raggiunto, perché il totale non
    cambia.
- **Azioni.** Con `actionsBox`, "Seleziona tutto" e "Deseleziona tutto" agiscono:
  - sulle option visibili, cioè sui risultati se c'è una ricerca attiva, e abilitate;
  - con un solo `change`.

  Dopo il clic il focus resta nel campo di ricerca o sul bottone. Diversamente
  dall'originale, "Seleziona tutto" rispetta `maxOptions` e i limiti dei gruppi: sceglie le
  option nell'ordine finché c'è posto, poi emette una volta `maxReached`/`maxReachedGrp`.
- **`Ctrl`+`A`** (`Cmd`+`A` su Mac), come nel pattern listbox, sceglie tutte le option visibili
  o, se lo sono già tutte, le toglie. Nel campo di ricerca vale solo quando il campo è vuoto:
  altrimenti seleziona il testo.
- **Chiusura.** Con `doneButton`, un pulsante in fondo al menu lo chiude
  (`reason: 'done'`).

## Ricerca remota (`remote`, #7)

La ricerca remota ha l'interfaccia della tendina, con il campo di ricerca sempre presente,
e chiede le option al server mentre si scrive, come select2 4.0.13. Le opzioni sono nel
[contratto del componente](component-contract.md#attributi-html-e-configurazione).

- **Richieste.**
  - All'apertura parte subito una richiesta con il testo del campo (vuoto, o la lettera
    digitata sul bottone chiuso), come select2.
  - Il testo digitato aspetta `delay` (`debounce`, oppure `throttle` con `rateLimitBy`).
  - Una nuova ricerca annulla subito la richiesta in corso (`AbortController`): arriva solo
    l'ultima risposta. Anche la chiusura del menu e `dispose()` annullano la richiesta.
  - Sotto `minimumInputLength` o sopra `maximumInputLength` non parte nessuna richiesta.
- **Stati del menu**, nel messaggio sotto le option (`data-super-select-state`), dai `labels`:
  - `searching` mentre la richiesta è in corso, con i risultati precedenti ancora visibili;
  - `noneResults` (con il testo cercato) o `noResults` (senza testo) se la risposta è vuota;
  - `errorLoading` per gli errori di rete, HTTP, JSON non valido o formato sconosciuto;
  - `inputTooShort`/`inputTooLong` con il numero di caratteri mancanti o in più;
  - `loadingMore` durante il caricamento della pagina successiva.
- **Accessibilità.** Il campo è un combobox modificabile con `aria-autocomplete="list"` e
  `aria-activedescendant`; campo e listbox hanno `aria-busy="true"` durante la richiesta.
  La regione `role="status"` annuncia il numero di risultati e gli stati di errore, di
  lunghezza e senza risultati, 500 ms dopo l'ultimo tasto.
- **Risultati.**
  - Sono gli oggetti `{ id, text }` di select2, con `disabled`, `html`, `title` e
    `children` (un gruppo con etichetta); i campi aggiuntivi restano nell'oggetto.
  - Un risultato senza `id` si vede ma non si sceglie.
  - L'HTML di `html` e quello restituito da `templateResult` passano dal sanitizer; il
    testo è sempre inserito come testo.
  - Diventa attiva la prima option scelta, altrimenti il primo risultato, come
    `highlightFirstItem` di select2.
  - Il menu è largo come il campo e i risultati lunghi vanno a capo; con
    `dropdownAutoWidth` segue la larghezza dei risultati.
  - Alla chiusura i risultati si svuotano; la riapertura chiede di nuovo (con `cache` la
    risposta arriva dalla memoria).
- **Paginazione.** Se la risposta ha `pagination.more`, quando lo scorrimento arriva a 50px
  dalla fine dei risultati, o i risultati non riempiono il menu, parte la richiesta della
  pagina successiva (`page` + 1, `_type: 'query:append'`) senza attesa; i nuovi risultati
  si aggiungono in fondo e lo scorrimento resta dov'era.
- **Scelta.** Il risultato scelto diventa un'`<option>` della `<select>`, con il suo
  oggetto (letto da `data()`), poi arrivano `input`, `change`, `changed` e `selected`. Le
  option scelte in precedenza restano nella `<select>`, non scelte, come in select2.
  - La singola si chiude dopo la scelta; la multipla anche, come select2, salvo
    `closeOnSelect: false` o un clic con `Ctrl` (`Cmd`).
  - Nella multipla un risultato già scelto si toglie con un clic (`unselect`, `unselected`),
    e `maxOptions` limita le scelte con il messaggio e l'evento della tendina multipla. I
    risultati restano visibili anche al limite, perché il menu è l'unico modo per togliere
    una scelta finché non ci sono i chip della #8; select2 mostra invece solo il messaggio.
  - "Seleziona tutto", `Ctrl`+`A`, `selectAll()` e il menu nativo di `mobile` non valgono
    nella ricerca remota: i risultati non sono option della `<select>`.
- **Valori iniziali.** Le `<option selected>` già presenti e gli elementi di `data` con
  `selected`; il bottone li mostra senza richieste.

## Tag (`tags`, #8)

Un `<input>` di testo o una `<select multiple>` con l'opzione `tags` diventa un elenco di
tag, come bootstrap-tagsinput 0.7.1, con i valori creati dall'utente di select2.

- **Struttura.** L'elemento nativo resta nel contenitore, nascosto e fuori dalla
  tabulazione, e contiene sempre il valore. Il campo visibile ha:
  - un elenco (`<ul>`) con i tag, chiamato dalla label del campo più `labels.tagList`;
  - per ogni tag il testo (sempre come testo), il titolo di `itemTitle`, le classi di
    `tagClass` e un pulsante "Rimuovi …" (`labels.removeTag`);
  - un campo di testo, con il nome della label, `placeholder` dell'elemento (o `title`) e
    il messaggio di validità in `aria-describedby`.

  Un clic sullo spazio vuoto del campo, o sulla label, porta il focus nel campo di testo.
- **Valore.** Su un `<input>` i valori dei tag uniti da `delimiter`; su una
  `<select multiple>` le option scelte, create se mancano. Ogni modifica lancia `input`,
  `change` e `changed`, una sola volta anche quando si aggiungono più tag insieme.
- **Valori iniziali.** Da `tags.items`, oppure dal valore dell'`<input>` (diviso con
  `delimiter` o `delimiterRegex`) o dalle option scelte, senza duplicati e fino a
  `maxTags`. Per ciascuno arriva `tagAdded` con `initial: true`.
- **Inserimento.**
  - I tasti di `confirmKeys` e di `tokenSeparators` confermano il testo, senza scriversi
    nel campo; Invio non invia il form. A campo vuoto non fanno niente, a meno di
    `cancelConfirmKeysOnEmpty`.
  - Con `maxChars` il testo diventa un tag quando raggiunge quella lunghezza.
  - Con `addOnBlur` il testo diventa un tag quando il campo perde il focus.
  - Il testo incollato con dei separatori (`tokenSeparators`, `delimiter`, i tasti di
    conferma che scrivono un carattere, gli a capo) diventa più tag; `tokenizer` divide il
    testo in modo personalizzato.
  - `createTag` costruisce l'elemento dal testo, o lo rifiuta con `null`; `insertTag`
    decide dove va il nuovo elemento. Con gli oggetti (`itemValue`) il testo libero
    diventa un tag solo con `createTag`.
- **Controlli.** Il testo vuoto (o di soli spazi) non diventa un tag; `trimValue` toglie gli
  spazi ai lati. Un tag già presente non si aggiunge (salvo `allowDuplicates`): il tag
  esistente si evidenzia per un secondo (senza movimento con `prefers-reduced-motion`), o
  si chiama `onTagExists`. Oltre `maxTags` niente si aggiunge, il contenitore ha
  `super-select-tags-max` ed esce `maxReached`. Aggiunte, rimozioni, duplicati e limite
  sono annunciati dalla regione `role="status"`.

Tasti:

| Dove | Tasto | Effetto |
| --- | --- | --- |
| Campo di testo vuoto | `Backspace` | Toglie l'ultimo tag |
| Campo di testo vuoto | `←` (`→` in RTL) | Porta il focus sul pulsante dell'ultimo tag |
| Pulsante di un tag | `←`, `→` | Tag precedente o successivo; dopo l'ultimo torna al campo di testo |
| Pulsante di un tag | `Backspace`, `Canc` | Toglie il tag e porta il focus sul precedente o sul successivo |
| Pulsante di un tag | `Invio`, `Spazio`, clic | Toglie il tag e torna al campo di testo; il clic non toglie il focus al campo, quindi il testo scritto resta |
| Pulsante di un tag | `Esc`, `Home`, un carattere | Torna al campo di testo |

I pulsanti dei tag non sono nella sequenza di tabulazione: si raggiungono con le frecce, e
`Tab` passa dal campo di testo al campo successivo.

- **Eventi.** `tagAdd` e `tagRemove` sono cancellabili; dopo la modifica arrivano `tagAdded`
  e `tagRemoved`, con `item` e `reason`. `removeAll()` li emette per ogni tag.
- **Form.** `FormData` e l'invio usano l'elemento nativo; il reset del form ripristina i tag
  della creazione; con `required` e nessun tag l'invio è bloccato e il campo di testo
  riceve il focus e mostra l'errore; `disabled` disabilita campo e pulsanti.

## Autocompletamento (`autocomplete`, #9)

Un `<input>` di testo con l'opzione `autocomplete` suggerisce valori mentre si scrive, come
typeahead.js 0.11.1 con Bloodhound. I tag con `autocomplete` usano gli stessi suggerimenti.

- **Struttura.** Il campo resta quello dell'applicazione, visibile, con le sue classi e il
  suo valore: un contenitore lo avvolge (a blocco se il campo lo è) con l'hint dietro e il
  menu dei suggerimenti, nel top layer come la tendina. Il campo diventa un combobox
  modificabile: `role="combobox"`, `aria-autocomplete` (`both` con l'hint, altrimenti
  `list`), `aria-expanded`, `aria-controls` verso il listbox, `aria-activedescendant`, e
  `autocomplete="off"`. `dispose()` restituisce attributi e classi del campo.
- **Suggerimenti.**
  - Da `minLength` caratteri ogni dataset dà i suoi suggerimenti: subito quelli
    sincroni, poi quelli asincroni (remoti, o di una sorgente con `async`) sotto di essi,
    fino a `limit`. Una risposta a una ricerca vecchia si ignora.
  - Bloodhound cerca nei dati locali (`local`, `prefetch`) le parole che iniziano con ogni
    parola cercata, senza maiuscole e accenti; sotto `sufficient` risultati chiede al
    server, senza duplicati (`identify`).
  - Ogni dataset è un gruppo del listbox con la classe `super-select-dataset-<nome>`,
    l'intestazione (che gli dà il nome) e il piè; senza suggerimenti mostra `pending`
    mentre aspetta, poi `notFound`. Il menu si apre solo con del contenuto e solo con il
    focus nel campo.
  - Un elemento `{ label, value }` mostra `label` e scrive `value`.
  - Con `highlight` le parole cercate sono in `<strong class="super-select-highlight">`,
    costruito con nodi di testo.
  - La regione `role="status"` annuncia il numero di suggerimenti, "Ricerca in corso…" o
    "Nessun risultato trovato" 500 ms dopo l'ultimo tasto.
- **Scelta.** Un clic o `Invio` su un suggerimento attivo lo sceglie: `select`
  (cancellabile), il testo nel campo con `input` e `change`, poi `selected`; nei tag il
  suggerimento diventa un tag e il campo di testo si svuota. Con `forceSelection` un testo
  che non viene da un suggerimento si svuota all'uscita dal campo.
- **Hint.** Con il cursore alla fine e il menu aperto, il campo mostra in grigio il resto
  del primo suggerimento quando inizia con il testo scritto (una copia del campo, dietro,
  con lo stesso font e lo stesso box).

Tasti nel campo:

| Tasto | Effetto |
| --- | --- |
| `↓`, `↑` | Aprono il menu; a menu aperto si muovono tra i suggerimenti di tutti i dataset (`highlight`), e il campo mostra il testo del suggerimento attivo; oltre gli estremi torna il testo scritto |
| `Invio` | Sceglie il suggerimento attivo; a menu aperto non invia mai il form (nei tag, senza suggerimento attivo, il testo diventa un tag) |
| `Esc` | Chiude il menu e rimette il testo scritto |
| `Tab` | Sceglie il suggerimento attivo o accetta l'hint (`autocomplete`); altrimenti esce dal campo |
| `→` (`←` in RTL) con il cursore alla fine | Accetta l'hint |

- **Menu.** Come la tendina, si chiude se il campo esce dalla pagina; un `hide` annullato
  durante una scelta la impedisce. Un menu rimasto senza contenuto mentre arrivano i
  suggerimenti remoti si chiude, ma la richiesta continua e la risposta lo riapre; come in
  typeahead, la richiesta si annulla solo con una nuova ricerca, con il campo sotto
  `minLength`, o con la chiusura per `Esc`, uscita dal campo, scelta, reset, `hide()`.
- **Metodi ed eventi.** `val(testo)` scrive il testo senza aprire i suggerimenti, `show()`
  e `hide()` aprono e chiudono il menu (`show`, `shown`, `hide`, `hidden`), `rendered`
  arriva dopo ogni disegno con `query` e `suggestions`. Le richieste emettono gli eventi
  del motore di #7 con il nome del dataset. Il reset del form chiude il menu.

## Opzioni di select2 per la scelta (`allowClear`, `closeOnSelect`, `selectOnClose`)

Valgono nella tendina e nella ricerca remota.

- **`allowClear`.** Un pulsante con la croce, dentro il campo prima della freccia, svuota
  il campo quando c'è un valore: la singola torna al segnaposto (o a nessuna option senza
  `title`), la multipla a nessuna scelta. Prima arriva `clear` (cancellabile), poi `input`,
  `change`, `changed` e `cleared`. Il pulsante non è nella sequenza di tabulazione (`Canc`
  e `Backspace` sul bottone chiuso fanno lo stesso, come in select2), ha il nome di
  `labels.clear`, non sposta il focus dal bottone e sparisce se il campo è disabilitato.
- **`closeOnSelect`.** `true` chiude dopo ogni scelta, `false` lascia aperto; il default
  segue l'originale della modalità.
- **`selectOnClose`.** Alla chiusura, tranne quando la chiude una scelta, un reset, la
  disabilitazione o la rimozione del campo, l'option attiva non ancora scelta viene scelta
  (`reason: 'close'`).
- **`scrollAfterSelect`.** Dopo una scelta a menu aperto torna attiva la prima option
  scelta, come in select2.
- **Eventi della scelta.** In ogni modalità la scelta dal menu emette `select`
  (cancellabile, prima della modifica) e `selected` (dopo `changed`); nella multipla la
  rimozione emette `unselect` e `unselected`. Un limite raggiunto non emette `select`.

## Scelta ed eventi nativi

La scelta da mouse o tastiera aggiorna `option.selected` della `<select>`, poi lancia
`input` e `change` nativi, che risalgono il DOM. Il listener del componente su `change`
aggiorna il bottone e le option ed emette `changed.super-select`. Scegliere di nuovo
l'option già scelta di una singola non lancia eventi di modifica.

Un clic su un'option che uno script ha tolto dalla `<select>` a menu aperto non sceglie
niente e non lancia eventi, finché non si chiama `refresh()`.

Uno script che cambia il valore e lancia `change` ottiene lo stesso aggiornamento, con
`clickedIndex`, `isSelected` e `previousValue` a `null`. Senza `change` il bottone resta
com'era finché non si chiama `render()`, come nell'originale.

## Form

- La `<label for>` della `<select>` dà il nome al bottone e il clic sulla label lo mette a
  fuoco; `tabindex` e `autofocus` passano al bottone.
- Il valore, l'invio, `FormData`, il reset e `disabled` (anche da un `<fieldset>`) sono
  quelli della `<select>`.
- Con `required` l'invio senza valore è bloccato dal browser: il bottone riceve il focus e
  mostra l'errore, con il messaggio collegato da `aria-describedby`.

Il dettaglio è nel [contratto del ciclo di vita](lifecycle-contract.md#form).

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
  numero di righe. Con `false` non ha un limite di righe, ma resta comunque nello spazio
  della finestra e scorre. In ogni caso il menu non supera l'altezza della
  finestra.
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
| Struttura, ARIA, testo del bottone, segnaposto, mouse, tastiera, eventi, opzioni, ritagli e modali, multipla di base, `dispose` | [dropdown.spec.js](../tests/browser/dropdown.spec.js) | Non sostituisce le prove con tecnologie assistive |
| WCAG 2.2 AA con axe, chiaro e scuro, nelle due varianti | [accessibility.spec.js](../tests/browser/accessibility.spec.js) | |
| Navigazione e ricerca per iniziale come funzioni pure | [dropdown-keyboard.test.js](../tests/unit/dropdown-keyboard.test.js) | |
| Opzioni di Popper (posizioni di ripiego, margini, dimensioni) | [dropdown-position.test.js](../tests/unit/dropdown-position.test.js) | Il risultato a schermo è verificato in dropdown.spec.js |
| Lettura della `<select>`, nodi, validazione delle opzioni, scelta e `dispose` in jsdom | [dropdown-dom.test.js](../tests/unit/dropdown-dom.test.js) | Senza layout |
| Ricerca: filtro, campi cercati, accenti, `startsWith`, token, nessun risultato, tastiera nel campo, annuncio, multipla | [search.spec.js](../tests/browser/search.spec.js) | |
| Multipla: scelte e menu aperto, `FormData`, formati del testo, nome con il conteggio, limiti con messaggi ed eventi, azioni con e senza ricerca, un solo `change`, `Ctrl`+`A` | [multiple.spec.js](../tests/browser/multiple.spec.js), [dropdown-multiple-dom.test.js](../tests/unit/dropdown-multiple-dom.test.js) | |
| Confronto del testo, campi cercati, filtro di gruppi e separatori | [dropdown-keyboard.test.js](../tests/unit/dropdown-keyboard.test.js) | Logica pura |
| Liste lunghe: righe disegnate, `aria-setsize`/`aria-posinset`, ultima option da tastiera e con lo scorrimento, prestazioni con 5.000 option | [search.spec.js](../tests/browser/search.spec.js), [dropdown-list-dom.test.js](../tests/unit/dropdown-list-dom.test.js) | Le soglie di tempo sono larghe per la stabilità della CI |
| Tag: opzioni, divisione del valore e del testo, separatori, accessori degli oggetti, duplicati | [tags.test.js](../tests/unit/tags.test.js) | Logica pura |
| Tag senza layout: struttura e nomi, tasti di conferma, limiti, duplicati, `maxChars`, eventi annullati, `Backspace` e frecce (anche RTL), incolla e separatori, `addOnBlur`, `createTag`/`insertTag`, oggetti, eventi iniziali, `val`/`change`/`refresh`/reset, `disabled`, `required`, `<select multiple>` | [tags-dom.test.js](../tests/unit/tags-dom.test.js) | |
| Tag sui tre motori: tasti reali e form, rimozione e frecce, incolla, limiti, oggetti e `<select multiple>` con metodi ed eventi, reset e `required`, altezza del campo, tag in blocco, plugin jQuery, axe | [tags.spec.js](../tests/browser/tags.spec.js), [jquery.spec.js](../tests/browser/jquery.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js) | L'incolla usa un evento sintetico: gli appunti di sistema non sono accessibili a tutti i motori |
| Autocompletamento senza layout: struttura e attributi, `minLength`, evidenziazione, frecce ed `Esc`, scelta ed eventi, hint, dataset e template ripuliti, risposte vecchie, richiesta che sopravvive al menu svuotato, `display` e `{ label, value }`, annunci, `forceSelection`, menu ed eventi, richieste e `prefetch`, suggerimenti dei tag | [autocomplete-dom.test.js](../tests/unit/autocomplete-dom.test.js), [autocomplete.test.js](../tests/unit/autocomplete.test.js) | |
| Autocompletamento sui tre motori: digitazione, frecce, `Invio` senza invio del form, `Esc`, clic, hint e il suo box, più dataset, richieste annullate, risposta che riapre il menu svuotato, `forceSelection`, formati del Manager (TypeaheadField, AutocompleteField, tag), axe | [autocomplete.spec.js](../tests/browser/autocomplete.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js) | |
| Motore delle richieste: opzioni, parametri, URL, `wildcard`, header, debounce e throttle, annullamento, cache, adattatori, trasporto, errori | [remote.test.js](../tests/unit/remote.test.js) | `fetch` simulato |
| Ricerca remota: richieste, stati e messaggi, lunghezze, scelta e `data()`, eventi, paginazione, gruppi e template, valori iniziali e reset, multipla con limite, `allowClear`, `closeOnSelect`/`selectOnClose`/`scrollAfterSelect`, `refresh`/`update`/`dispose` con richiesta in corso; `matcher`, `sorter`, `minimumResultsForSearch`, `data` e template nella tendina | [remote-dom.test.js](../tests/unit/remote-dom.test.js) | Senza layout: la paginazione segue sempre |
| Ricerca remota sui tre motori: digitazione e tastiera, `FormData`, lunghezze e stati, richiesta annullata, header e parametri, errori, paginazione con lo scorrimento, HTML ripulito, larghezza del menu, valori iniziali, `allowClear`, multipla con limite, `dispose`, rotte del Manager | [remote.spec.js](../tests/browser/remote.spec.js), [accessibility.spec.js](../tests/browser/accessibility.spec.js) | Server simulato con `page.route` e con `examples/mock-api.mjs` |
