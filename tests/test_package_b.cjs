'use strict';
/* Pacchetto B: fluidità e peso. Nessun dato utente eliminato o migrato. */
const assert = require('node:assert/strict');
const {readFileSync, statSync} = require('node:fs');
const read = p => readFileSync(p, 'utf8');
const features = read('features.js'), html = read('index.html'), sw = read('service-worker.js');

// Catalogo diviso: avvio leggero, dettagli lazy alla scheda.
assert.match(features, /fetch\('\/data\/episodes-index\.json'\)/);
assert.doesNotMatch(features, /episodes\.json.*no-cache/);
assert.match(features, /function ensureCatalogDetails\(\)/);
assert.match(features, /fetch\('\/data\/episodes-details\.json'\)/);
assert.match(features, /Carico la sinossi e le fonti/);
assert.match(features, /e\.summary\|\|e\.hasSummary/);
const full = JSON.parse(read('data/episodes.json'));
const index = JSON.parse(read('data/episodes-index.json'));
const details = JSON.parse(read('data/episodes-details.json'));
assert.equal(index.episodes.length, 1155);
assert.equal(details.episodes.length, 1155);
for (let i = 0; i < 1155; i++) {
  assert.equal(index.episodes[i].title || null, full.episodes[i].title || null);
  assert.equal(details.episodes[i].summary || null, full.episodes[i].summary || null);
}
assert.ok(statSync('data/episodes-index.json').size < statSync('data/episodes.json').size / 10,
  'indice almeno 10 volte più leggero del catalogo completo');
// Offline: indice nel core, dettagli precache in sottofondo, niente catalogo completo.
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
assert.match(sw, /episodes-index\.json/);
assert.match(sw, /episodes-details\.json/);
assert.doesNotMatch(sw, /"\/data\/episodes\.json"/);
assert.match(sw, /OFFLINE_DETAILS/, 'dettagli stale-while-revalidate Pacchetto F');
// Workflow arricchimento rigenera i derivati.
const wf = read('.github/workflows/enrich-episode-titles.yml');
assert.match(wf, /node scripts\/build-catalog\.mjs/);
assert.match(wf, /git add .*episodes-index\.json .*episodes-details\.json/);

// CSS: un solo foglio, stesso ordine di cascata dei 30 sorgenti, A incluso per ultimo.
assert.equal((html.match(/rel="stylesheet"/g) || []).length, 1);
assert.match(html, /app-v35\.css\?v=38j2/);
const order = ['styles.css','features.css','cloud.css','characters-v8.css','enhancements-v9.css',
  'characters-v10.css','enhancements-audit.css','polish-v11.css','refinement-v12.css',
  'characters-v13.css','art-direction-v15.css','design-system-v16.css','nautical-finish-v18.css',
  'catalog-pwa-v19.css','anime-art-direction-v21.css','anime-scenic-v22.css','atlas.css',
  'mobile-quality-fixes.css','mobile-visual-repair-v26.css','premium-grand-line.css',
  'interactive-atlas-v28.css','wanted-dossiers-v28.css','mobile-ux-polish-v29.css',
  'mobile-fixed-nav-v291.css','mobile-iphone-top-v292.css','watch-session-v31.css',
  'layout-fix-v32.css','layout-fix-v33.css','crew-techniques.css','package-a-v34.css'];
const bundle = read('app-v35.css');
let pos = -1;
for (const file of order) {
  const at = bundle.indexOf(`/* ===== ${file} ===== */`);
  assert.ok(at > pos, 'ordine cascata rotto a ' + file);
  pos = at;
  assert.ok(bundle.includes(read(file).trim().slice(0, 120)), 'contenuto mancante: ' + file);
}
assert.match(bundle, /\.ep\{min-height:48px/); // override Pacchetto A preservato

// Dati utente intatti: nessuna cancellazione introdotta.
assert.doesNotMatch(features, /localStorage\.clear|removeItem\(STORAGE|removeItem\(EXTRA_KEY/);
console.log('Package B fluidity/weight tests passed');
