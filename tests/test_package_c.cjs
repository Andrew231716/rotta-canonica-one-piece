'use strict';
/* Pacchetto C: Continua a guardare vero. Nessun dato utente eliminato. */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const read = p => readFileSync(p, 'utf8');
const features = read('features.js'), html = read('index.html'), sw = read('service-worker.js');
const css = read('package-c-v36.css'), bundle = read('app-v35.css');

// Scheda Home completa.
for (const needle of ['CONTINUA A GUARDARE', 'INIZIA IL PERCORSO', 'PERCORSO COMPLETATO',
  'continue-cover', 'continueProgressBar', "continueProgressBar('Percorso'",
  'Saga ', 'Arco attuale', 'Tempo stimato per finire', 'circa 24 minuti a episodio',
  'titolo non ancora nel catalogo', 'I filler sono esclusi dal percorso',
  '✓ Segna visto', 'Apri la scheda', 'legalWatchMarkup(next)',
  'Nuove uscite', "data-tab=\"filler\""]) {
  assert.ok(features.includes(needle), 'manca: ' + needle);
}
// Anti-spoiler: titolo/saga/arco protetti e copertina velata.
assert.match(features, /spoilerName\(next,arc\[3\]/);
assert.match(features, /Arco protetto dagli spoiler/);
assert.match(features, /continue-cover-fog/);
// Segna visto rapido avanza con Annulla (snapshot A, cloud incluso).
assert.match(features, /case 'session-watch':\{const snapshot=snapshotWatched\(\[n\]\)/);
assert.match(features, /toastWithUndo\(following\?`Episodio \$\{n\} visto · prossimo: \$\{following\}`/);
// Il toast con Annulla non viene sovrascritto da altri avvisi.
assert.match(features, /__rottaUndoToastUntil=Date\.now\(\)\+9000/);
assert.match(read('app.js'), /__rottaUndoToastUntil&&Date\.now\(\)<window\.__rottaUndoToastUntil\)return/);
// Stima tempo: funzione pura eseguita davvero.
const fn = features.match(/function formatWatchEstimate\(episodes\)\{[\s\S]*?\n\}/)[0];
const formatWatchEstimate = eval('(' + fn.replace('function formatWatchEstimate', 'function') + ')');
assert.equal(formatWatchEstimate(1), '24 minuti');
assert.equal(formatWatchEstimate(2), '48 minuti');
assert.equal(formatWatchEstimate(3), '1 ora e 12 minuti');
assert.equal(formatWatchEstimate(10), '4 ore');
assert.equal(formatWatchEstimate(0), '0 minuti');
// CSS nel bundle, dopo Pacchetto A, tocchi >=44px e layout stretto.
assert.ok(bundle.indexOf('/* ===== package-c-v36.css ===== */') >
          bundle.indexOf('/* ===== package-a-v34.css ===== */'), 'ordine cascata C dopo A');
assert.match(css, /min-height:48px/);
assert.match(css, /max-width:340px/);
assert.match(read('scripts/build-css.mjs'), /package-c-v36\.css/);
// Versioni.
assert.match(html, /app-v35\.css\?v=38j2/);
assert.match(html, /features\.js\?v=38j2/);
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
// Dati intatti: nessuna cancellazione, nessuna nuova chiave.
assert.doesNotMatch(features, /localStorage\.clear|removeItem\(STORAGE|removeItem\(EXTRA_KEY/);
assert.doesNotMatch(features, /CONTINUA.*_KEY|continue-watch.*localStorage/);
console.log('Package C continue-watching tests passed');
