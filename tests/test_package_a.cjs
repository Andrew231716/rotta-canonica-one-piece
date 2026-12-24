'use strict';
/* Pacchetto A: correzioni rapide. Nessun dato eliminato: Annulla ripristina. */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const read=p=>readFileSync(p,'utf8');
const app=read('app.js'),features=read('features.js'),html=read('index.html'),
      sw=read('service-worker.js'),css=read('package-a-v34.css');

// Guarda legalmente anche in Home (sessione di visione), scheda resta apribile.
assert.match(features,/watch-session-actions[\s\S]*legalWatchMarkup\(next\)/);
assert.match(features,/data-action="detail" data-ep="\$\{next\}">Apri la scheda/);

// Sezione rinominata in italiano semplice; Netflix solo come fatto nel testo.
assert.match(app,/mobNavBtn\('recover','Recupera','bookmark'\)/);
assert.doesNotMatch(app,/mobNavBtn\('recover','Netflix'/);
assert.match(app,/Dal live action all’anime/);

// Avviso copertura fuori dalla Guida episodi, in Impostazioni in parole semplici.
assert.doesNotMatch(features,/notice-catalog/);
assert.match(features,/Catalogo: titoli verificati \$\{cov\.titles\} su \$\{cov\.total\}/);

// Conferma con conteggio + Annulla per blocco, arco, recupero, fino a qui.
assert.match(features,/function confirmBulk\(numbers,asWatched,what\)/);
assert.match(features,/episodi cambieranno|episodio cambierà/);
assert.match(features,/function arcAllAction\(i\)/);
assert.match(features,/function recoverAction\(rangeLabel\)/);
assert.match(app,/arcAllAction\(Number\(t\.dataset\.arc\)\)/);
assert.match(app,/recoverAction\(t\.dataset\.range\)/);
assert.match(features,/confirmBulk\(ns,true,`Segnare visti tutti fino all’episodio/);
assert.match(features,/case 'bulk-confirm'/);
assert.match(features,/case 'bulk-cancel'/);
// Tocco numero griglia: Annulla immediato, mai silenzioso.
assert.match(app,/toggleEpisodeWithUndo\(Number\(t\.dataset\.ep\)\)/);
assert.match(features,/function toastWithUndo\(message,snapshot\)/);
assert.match(features,/btn\.textContent='Annulla'/);
// Annulla ripristina visti e date; edit cloud con timestamp nuovo.
assert.match(features,/function restoreWatchedSnapshot\(snapshot\)/);
assert.match(features,/extra\.watchEdits\[n\]=\{value:was,at:now\}/);
assert.match(features,/progressi ripristinati come prima/);
// Nessuna cancellazione di dati introdotta dal pacchetto.
assert.doesNotMatch(features,/localStorage\.clear|removeItem\(STORAGE|removeItem\(EXTRA_KEY/);

// CSS mirato: testi minimi, tocchi 44px+, griglia episodio 48px.
assert.match(css,/font-size:12px!important/);
assert.match(css,/font-size:13px!important/);
assert.match(css,/\.ep\{min-height:48px/);
assert.match(css,/min-height:44px/);
assert.match(css,/\.toast-undo\{/);
assert.match(html,/app-v35\.css\?v=38j2/);
assert.match(sw,/rotta-canonica-v53-film-god-valley-1/);
assert.match(sw,/\/app-v35\.css/);
console.log('Package A quick-fix tests passed');
