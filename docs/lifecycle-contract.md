# Contratto del ciclo di vita

Questo documento descrive valore da script, aggiornamenti, stato del campo e risorse della
tendina (#5), come verificati dai test. Identità, configurazione ed eventi sono nel
[contratto del componente](component-contract.md); tastiera, ARIA e form nel
[contratto di interazione](interaction-contract.md). Le modalità `remote`, `tags` e
`autocomplete` estenderanno questo contratto con i loro task.

## Principio

La `<select>` originale è la fonte del valore. Il componente non tiene una copia del valore:
legge `option.selected` quando disegna il bottone e le option, e scrive solo
`option.selected` quando l'utente o uno script scelgono. Invio, `FormData`, reset,
`disabled` e `required` funzionano quindi come per la `<select>` nativa.

## Metodi

| Metodo | Comportamento |
| --- | --- |
| `val()` | Il valore: stringa, oppure elenco dei valori di una multipla; `undefined` dopo `dispose()` |
| `val(valore)` | Sceglie il valore (un elenco per la multipla, dove i valori che non esistono si ignorano; sulla singola un valore che non esiste lascia la `<select>` senza scelta, come `select.value`), aggiorna bottone e option, lancia `input`, `change` e `changed` con `previousValue`; restituisce il nuovo valore |
| `render()` | Riscrive bottone, stato delle option e stato del campo dalla `<select>`; emette `rendered` |
| `refresh()` | Ricostruisce bottone e menu leggendo di nuovo option, gruppi, separatori e stato; il menu aperto resta aperto, con l'option scelta attiva; emette `refreshed` |
| `update(opzioni)` | Unisce le opzioni a quelle attuali e ricostruisce la vista. Una configurazione non valida solleva `TypeError` o `RangeError` e lascia l'istanza com'era; un cambio di modalità è rifiutato (`TypeError`) |
| `setStyle(classi, 'add' \| 'remove')` | Aggiunge o toglie classi del bottone; senza secondo argomento sostituisce quelle di `style`. Il cambio entra nella configurazione e resta dopo `refresh()` e `update()` |
| `mobile()` | Come `update({ mobile: true })`: menu nativo del dispositivo sugli schermi touch, come il metodo di bootstrap-select |
| `enable()`, `disable()` | Cambiano `disabled` della `<select>` e aggiornano il bottone; `disable()` chiude il menu aperto |
| `data()` | Gli oggetti delle option scelte, con i campi aggiuntivi dei risultati remoti e di `data`; `undefined` dopo `dispose()` |
| `dispose()` | Chiude, annulla la richiesta remota in corso (senza `requestAbort`), rimuove contenitore, bottone, menu (anche da un `container` esterno), regioni `aria-live`, messaggi, listener, timer, osservatore e istanza di Popper; rimette la `<select>` dov'era con attributi e classi originali. È ripetibile; dopo, `getOrCreateInstance` crea una nuova istanza |

Con il menu aperto `refresh()` e `update()` lo lasciano aperto, ricollegano Popper agli
antenati che scorrono e lo chiudono se intanto la `<select>` è stata disabilitata. Un
listener di `input`, `change` o `changed` può chiamare `dispose()`: il componente si ferma
senza errori. `refresh()` non rilegge gli attributi `data-super-select-*`: per cambiare la configurazione
si usa `update()`. Il segnaposto `title` (l'option vuota aggiunta alla creazione) resta
quello creato all'inizio.

Con i tag (#8) `val(valore)` accetta anche un elenco, unito dal delimitatore su un
`<input>`; un `change` lanciato da uno script, `val()` e `refresh()` rileggono i tag dal
valore dell'elemento, tenendo gli oggetti dei valori già presenti, e riscrivono
nell'elemento i valori tenuti (senza duplicati, entro `maxTags`). `update({ tags })` applica
ai tag presenti il nuovo delimitatore, i limiti e gli accessori. `render()` ridisegna i
tag. Il reset del form ripristina i tag della creazione. `dispose()` lascia il valore
nell'elemento; le option create per i tag di una `<select multiple>` restano finché sono
scelte.

`update({ data })` aggiunge come option gli elementi nuovi di `data`, come alla creazione.

Con l'autocompletamento (#9) il valore è il testo del campo: `val(testo)` lo scrive senza
aprire i suggerimenti e lo considera scelto per `forceSelection` (dopo `val()` e dopo il
reset `data()` è vuoto); `render()` riapplica gli attributi del campo; `refresh()`, `update()` e
la disabilitazione chiudono il menu; `dispose()` restituisce al campo attributi e classi e
ferma le richieste e il `prefetch` in corso.

Nella ricerca remota un nuovo rendering con il menu aperto (`refresh()`, `update()`)
annulla la richiesta della vista precedente e ne fa una nuova con il campo di ricerca
vuoto; `update()` svuota anche la `cache` delle risposte. Le option create dai risultati
scelti e da `data` restano nella `<select>` anche dopo `dispose()`: contengono il valore.

## Modifiche fatte da script

Il componente non osserva la `<select>` per il valore. Uno script che cambia `select.value`
o le option deve fare una di queste cose:

- lanciare `change` sulla `<select>`: il bottone si aggiorna ed esce `changed` con il
  payload a `null`;
- chiamare `render()` (solo il bottone e lo stato) o `refresh()` (anche le option);
- usare `val(valore)`.

Altrimenti il bottone mostra il valore precedente, come nell'originale. Lo stesso vale per
le classi `is-invalid`/`is-valid` e per `disabled` cambiati da script a menu chiuso.

L'unica osservazione del DOM è attiva **solo a menu aperto**: se il campo esce dalla pagina,
per esempio perché una parte della pagina viene ricaricata, oppure viene disabilitato
(anche da un `<fieldset>`), il menu si chiude (`reason: 'removed'` o `'disabled'`).
Senza questo controllo Popper perderebbe il riferimento e il menu resterebbe in alto a
sinistra sopra la pagina.

## Stato del campo

- **Disabilitato.** Vale `disabled` della `<select>` o di un `<fieldset>` che la contiene
  (`:disabled`). Il bottone è `disabled`, il contenitore ha `super-select-disabled`, il menu
  non si apre e il valore non viene inviato.
- **Validazione nativa.** Con `required` e nessun valore, l'invio è bloccato dal browser,
  che segnala la `<select>`: il suo evento nativo `invalid` porta il campo in errore.
  - Il contenitore riceve `super-select-is-invalid` e il bottone `aria-invalid="true"`.
  - Il messaggio del browser (`validationMessage`) compare in
    `.super-select-feedback`, collegato al bottone con `aria-describedby`.
  - Il focus va al bottone.
  - Una scelta valida toglie l'errore.
- **Classi dell'applicazione.** `is-invalid` e `is-valid` sulla `<select>` diventano
  `super-select-is-invalid` e `super-select-is-valid` sul contenitore, alla creazione e a
  ogni `render()`, `refresh()` e `change`.
- **Ordine di tabulazione.** `tabindex` e `autofocus` della `<select>` passano al bottone;
  la `<select>` ha `tabindex="-1"` finché l'istanza è attiva.

## Form

- **Invio.** `FormData` e l'invio contengono il valore della `<select>`, uno per la singola
  e uno per ogni scelta della multipla (`name[]`).
- **Reset.** Il reset del form (pulsante o `form.reset()`) riporta la `<select>` alle scelte
  iniziali. Il componente aggiorna bottone e option subito dopo il reset del browser e
  chiude il menu. Un reset annullato con `preventDefault()` non cambia niente.
  - Con il segnaposto `title` il reset torna al segnaposto.
  - Il listener è sul form a cui la `<select>` appartiene alla creazione: dopo uno
    spostamento in un altro form serve `refresh()`.

## Risorse

Le risorse di una vista sono in un `ResourceScope`: listener su bottone, menu, campo di
ricerca, `<select>` e form, e i timer. Si rilasciano a ogni nuova vista (`refresh`,
`update`) e con `dispose()`.

- I listener sul documento sono quelli condivisi di #1 (`click` e `keyup`).
- Popper aggiunge i suoi listener di `scroll` e `resize` solo a menu aperto.
- L'osservatore del DOM esiste solo a menu aperto.
- La ricerca remota ha al massimo una richiesta in corso e un timer di attesa, annullati da
  una nuova ricerca, dalla chiusura del menu, da una nuova vista e da `dispose()`.

Dopo apertura, chiusura e `dispose()` i listener su `document` e `window` tornano quelli
di partenza.

## Verifiche

| Area | Regressioni |
| --- | --- |
| `val`, `refresh` con il menu aperto, `update` valido e rifiutato, `setStyle`, `enable`/`disable` e `fieldset`, `FormData`, reset (anche con `title`), `required`, classi di stato, `tabindex` e `autofocus`, contenuto ricaricato con `init`, campo tolto a menu aperto, listener rimasti, `dispose` con menu aperto e `container`, ricreazione | [forms.spec.js](../tests/browser/forms.spec.js) |
| Gli stessi casi senza layout, osservatore a menu aperto, reset annullato, `mobile()` | [dropdown-forms-dom.test.js](../tests/unit/dropdown-forms-dom.test.js) |
| Tag: `val`, `change` da script, `refresh`, reset, `required`, `disabled`, `dispose` | [tags-dom.test.js](../tests/unit/tags-dom.test.js), [tags.spec.js](../tests/browser/tags.spec.js) |
| Ricerca remota: nuova richiesta dopo `refresh` e `update` con la `cache`, `dispose` con richiesta in corso, reset ai valori iniziali | [remote-dom.test.js](../tests/unit/remote-dom.test.js), [remote.spec.js](../tests/browser/remote.spec.js) |
| Regressioni della review della M2: `limit: Infinity`, `display: 'static'` dell'autocompletamento, risultato remoto senza `id`, `data()` dopo `val()` e reset, tag tolto con il mouse durante la scrittura, `Invio` nei tag con i suggerimenti aperti, valore dei tag riscritto dopo `val`/`refresh`/`update`, regione `aria-live` dopo `refresh`, `render()` dell'autocompletamento, suggerimenti aggiunti con `update()`, risposta asincrona immediata, `update({ data })`, oggetto di `select` di un risultato remoto, `hide` annullato e campo rimosso | [m2-regressions-dom.test.js](../tests/unit/m2-regressions-dom.test.js), [tags.spec.js](../tests/browser/tags.spec.js) |
| Regressioni della review della M1: `refresh`/`update` con campo disabilitato, `dispose` dentro un listener, segnaposto `title` con un valore già scelto, istanza sostituita, Popper dopo un nuovo rendering, entrambi i limiti in "Seleziona tutto", `Alt`+`↑` sulla multipla, option rimossa, `aria-activedescendant` nella lista virtuale | [dropdown-regressions-dom.test.js](../tests/unit/dropdown-regressions-dom.test.js) |
