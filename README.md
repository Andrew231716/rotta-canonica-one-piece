# Rotta Canonica v9 – Nuova Rotta

Aggiornamento della v8.1 con guida ai nuovi episodi condizionata a revisione editoriale, ricerca per capitolo, link alle fonti e migliorie di accessibilità. Grafica anime conservata, con due nuovi ritratti fan-made di Ace e Law.

**Sicurezza dati:** localStorage `rotta-canonica-v1` e `rotta-canonica-extra-v1` invariati, i progressi utente non vengono cancellati. Le nuove puntate non ancora verificate non contano come canoniche.

**Verifica:** `node --check app.js`, `node --check features.js`, `node --check cloud.js`; `python3 tests/test_browser.py` e `python3 tests/test_audit_fixes.py` in un ambiente dotato di Playwright. Vedi `IMPROVEMENTS-v9.md`.

**Cloud:** account gratuito con email e password (API `/api/auth/register` + Supabase Auth), sync progressi e push opzionale. Local-first anche senza backend.

## v10: Schede immersive
Scene illustrate a tutta card in Personaggi (`/assets/character-scenes/`). Vedi `UPGRADE-v10.md`. Chiavi localStorage invariate.


## Catalogo e PWA v19

- Archivio principale 1–1155: titoli e sinossi italiani con attribuzione per singola scheda; capitoli e pagine adattate da Template:WC. Le nuove uscite sono mantenute nel feed separato (1156+), senza promuovere automaticamente gli episodi non classificati.
- I contenuti della community One Piece Wiki Italia / Fandom e le traduzioni delle schede inglesi per le nuove uscite sono attribuiti alle rispettive revisioni e restano soggetti a CC BY-SA 3.0 salvo diversa indicazione. Consulta `DATA_ATTRIBUTION.md`.
- Guarda legalmente (2026-12-20): in Home e nella scheda episodio restano solo i pulsanti Crunchyroll e Netflix. Dati intatti.
- Correzione completa colore testo (2026-12-18 sera): sistema unico superfici — schede pergamena con testo scuro e superfici blu notte con testo pergamena in Chiaro e Scuro, pulsanti/chip/campi/menu leggibili. Audit renderizzato riutilizzabile `scripts/audit-contrast.mjs` (12 sezioni + scheda episodio + dossier personaggio + menu Tutte, 390px): da 432 testi sotto soglia a 0. Dati intatti.
- Correzioni screenshot (2026-12-18): Continua a guardare compatta con copertina larga, barre visibili e numeri leggibili; contrasto chiaro/scuro corretto per Guarda legalmente, tappe e testi su pergamena; hero Home senza cuciture; Nuove puntate spostate dalla Home alla sezione Episodi con date italiane e linguaggio semplice; icona Tutte allineata. Dati intatti.
- Quiz e promemoria (Pacchetto G tappa 3): sezione Quiz nel menu Tutte (`#/quiz`) con categorie Saghe e archi, Personaggi ciurma, Episodi e titoli e Misto, difficoltà Facile/Normale/Difficile, fino a 10 domande solo dai dati del catalogo e anti-spoiler (Nessuno/Leggero: solo visti più prossimo; Completi: tutto), spiegazione dopo ogni risposta e record separati salvati e nel backup. Promemoria nuovi episodi in Impostazioni con stato permesso/installazione chiaro, prova notifica, controllo immediato e file Calendario (.ics) solo con data futura verificata, mai inventata.
- Percorso saghe e statistiche (Pacchetto G tappa 2): in La tua rotta il percorso delle 11 saghe e 39 archi in ordine con prossimo passo evidenziato e Vai al prossimo passo; in Progressi statistiche dai dati veri (ritmo ultimi 30 giorni e media settimanale, barre per saga/arco e ultimi 6 mesi, voti, data stimata di fine percorso a ritmo attuale dichiarata come stima, visioni senza data dichiarate senza inventare date).
- Menu completo col pollice (Pacchetto G tappa 1): barra inferiore con Home, Episodi, Mappa, Recupera e ☰ Tutte; il foglio dal basso mostra tutte le sezioni (Personaggi, Diario, Ricompense, Filler, Progressi, Impostazioni e Altro) con ricerca, senza voci di cronologia aggiunte.
- Navigazione vera (Pacchetto F): ogni sezione, scheda episodio, arco, isola e personaggio ha un indirizzo hash condivisibile (es. `#/episodi/92`, `#/mappa/890`, `#/personaggi/luffy`); indietro/avanti e ricarica restano sul posto, filtri e blocchi inclusi.
- Aggiornamento solo su tocco: avviso «Nuova versione disponibile» con Aggiorna ora / Più tardi, niente ricarica a metà sessione.
- Offline onesto: essenziale circa 0,9 MB subito; sinossi e illustrazioni principali (limite 140 immagini, totale circa 10,4 MB) preparate in sottofondo rispettando il risparmio dati. Stato e peso dichiarati in Impostazioni → Uso senza connessione.
- Su iPhone: aprire il sito in Safari → Condividi → Aggiungi alla schermata Home. Per l'offline, caricare l'app una prima volta con rete.

## Grafica anime illustrata e personalizzazione (v21)

**Percorso:** in app apri **Altro → Impostazioni → Personalizza l'avventura**.

- **Stile grafico:** Anime avventura (predefinito), Oceano celeste, Notte dei pirati oppure Pergamena classica.
- **Simboli:** 20 icone originali anime dettagliate, stemmi nautici vintage o simboli vettoriali essenziali.
- **Colori:** Rosso avventura, Blu mare, Oro del tesoro, Viola misterioso, oppure un colore esadecimale selezionato manualmente.
- **Animazioni:** Complete, Delicate o Disattivate. La preferenza di accessibilità del dispositivo per movimento ridotto prevale sulle animazioni.
- **Ripristino:** il pulsante «Ripristina la grafica anime» reimposta stile, simboli, colori e movimenti.

Le preferenze visive sono salvate **solo nel browser locale** insieme alle altre impostazioni del viaggio. Nessuna modifica alla registrazione email via Supabase, ai progressi degli episodi o al monitoraggio delle nuove uscite. Gli asset sono immagini ottimizzate e le icone decorative hanno sfondi trasparenti. La PWA usa la cache `rotta-canonica-v21-anime-customizer`.

## Audit catalogo 25 novembre 2026
Una verifica semantica ha individuato titoli errati ("Navigazione", "Curiosità" e intestazioni di pagina) precedentemente introdotti dall'importatore wiki. L'importatore ora legge solo campi titolo espliciti, il catalogo viene sanificato prima di ogni aggiornamento e il validatore respinge i titoli editoriali generici.
I titoli mancanti vengono visualizzati onestamente come "Episodio N", non come titoli inventati. Le schede mantengono sinossi, capitoli e attribuzioni delle fonti.
La Quality Gate controlla anche una soglia minima di copertura reale: almeno 900 titoli sui 1155 episodi dell'archivio base.

### Verifica applicativa 25 novembre 2026
- Browser Chromium isolato: 11 sezioni x 4 viewport (320, 390, 768 e 1280 px), nessun errore JS o overflow orizzontale.
- Impostazioni: cambio e ripristino di tema/simboli/palette/movimento controllati; persistenza locale verificata.
- Scheda episodio: fonti e pagine manga rese visibili, dialogo chiudibile con Escape.
- Catalogo: titoli errati come «Navigazione» sanificati; 951 titoli italiani con fonte e 204 episodi con etichetta numerica di fallback. Non attribuire titoli inesistenti.
- Verifiche non ancora eseguibili nell'ambiente di test: login/recovery Supabase con casella email reale, web push su iPhone fisico e Safari iOS.

## Anime scenografico v22
Nuova composizione fedele al concept: Nami, Usopp, Sanji e Chopper in primo piano in pannelli illustrati con pergamene, conservando tutti gli altri personaggi. Il progetto integra 10 ritratti full-body, 2 scenari marini e il foglio di stile anime-scenic-v22.css. Le altre sezioni usano la stessa palette. Temi vintage/vettoriale, colorazioni personalizzabili, antispoiler, salvataggi e login email sono preservati. Movimento del mare, bandiera e scintille sono discreti e disattivabili. La preferenza di sistema prefers-reduced-motion è rispettata. Cache PWA: rotta-canonica-v22-scenic-anime.

### Verifica visuale dell'aggiornamento v22
- Materiale grafico: 10 nuovi ritratti anime originali a figura intera e 2 paesaggi marini, con 20 simboli anime già esistenti.
- Fedeltà al concept: schede panoramiche con Nami, Usopp, Sanji e Chopper in evidenza, pergamene a fianco, cornici nautiche, maggior contrasto e scenari visibili nella Home, Mappa e menu.
- Interazioni: ricerca dei personaggi, filtri, preferiti, apertura e chiusura delle schede verificati in Chromium, senza modificare i dati degli utenti.
- Responsive: testati 11 pannelli x 4 dimensioni (320, 390, 768, 1280 px): zero overflow orizzontali e nessun errore JS rilevato nell'ambiente isolato.
- Accessibilità: animazione ambientale del mare in modalità Completa, disattivata correttamente sia con modalità Off sia con prefers-reduced-motion.
- Salvaguardia: tema Pergamena classica e personalizzazione di palette, icone e intensità animazioni ancora disponibili; autenticazione email e catalogo immutati.
- L'esecuzione da GitHub Actions ha verificato il catalogo, l'integrità delle immagini e la PWA prima del rilascio.

### Rifinitura grafica v22.3
Verificate in Chromium 44 combinazioni di 11 sezioni a 320, 390, 768 e 1280 px. Nella sezione Personaggi sono state eliminate le fasce azzurre vuote ai lati delle illustrazioni; gli stessi paesaggi illustrati ora riempiono gli sfondi, mantenendo i personaggi a figura intera. Riproporzionati i pannelli su tablet/desktop e migliorati intestazione e menu inferiore solo nel tema Anime. Preservati gli altri temi, le opzioni di animazione e l'antispoiler. PWA aggiornata alla cache v22-2.
