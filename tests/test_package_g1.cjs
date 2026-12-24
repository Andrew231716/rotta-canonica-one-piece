'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const features = read('features.js'), app = read('app.js'), html = read('index.html');
const sw = read('service-worker.js'), css = read('app-v35.css'), gcss = read('package-g1-v40.css');

// Barra inferiore: 4 scorciatoie + Tutte, niente Altro come scorciatoia
assert.match(app, /mobNavBtn\('path','Home'/);
assert.match(app, /mobNavBtn\('recover','Recupera'/);
assert.match(app, /allMenuBtn\(\)/);
assert.ok(!app.includes("mobNavBtn('more','Altro'"), 'Altro non è più scorciatoia');
assert.match(app, /data-action="open-all-menu"/);
assert.match(app, /aria-haspopup="dialog"/);
assert.match(app, /☰/);
assert.match(app, />Tutte</);

// Menu completo: tutte le sezioni reali + Altro preservata + ricerca
for (const id of ['path','episodes','map','recover','characters','journal','achievements','filler','stats','settings','more'])
  assert.ok(features.includes(`['${id}',`), 'voce menu ' + id);
for (const label of ['Home','Episodi','Mappa','Recupera','Personaggi','Diario','Ricompense','Filler','Progressi','Impostazioni','Altro'])
  assert.ok(features.includes(`'${label}'`), 'etichetta ' + label);
assert.match(features, /Tutte le sezioni/);
assert.match(features, /all-menu-search/);
assert.match(features, /Cerca nella rotta/);
assert.match(features, /Sei qui/, 'sezione attuale evidenziata');
assert.match(features, /function moreView\(\)/, 'sezione Altro esistente preservata');

// Chiusura e cronologia: nessuna voce creata dal menu
assert.match(features, /close-all-menu/);
assert.match(features, /Escape/);
const menuBlock = features.slice(features.indexOf('Pacchetto G tappa 1'), features.indexOf('Pacchetto F: navigazione'));
assert.ok(!/pushState|syncRoute|location\.hash\s*=/.test(menuBlock), 'menu senza trappole cronologia');

// CSS: pulsanti grandi, safe-area, scorrevole, chiaro/scuro, bundle ultimo
assert.match(gcss, /\.all-menu-item\{min-height:84px/);
assert.match(gcss, /safe-area-inset-bottom/);
assert.match(gcss, /overflow-y:auto/);
assert.match(gcss, /data-color-scheme="dark"[^}]*\.all-menu-sheet|\.all-menu-sheet[^}]*\}/);
assert.ok(css.lastIndexOf('package-g1-v40.css') > css.lastIndexOf('package-f-v39.css'), 'override G1 per ultimo');
assert.match(css, /\.all-menu-grid\{display:grid/);

// Dati intatti e bump
assert.ok(!features.includes('localStorage.clear'));
assert.ok(!app.includes('localStorage.clear'));
assert.ok(!menuBlock.includes('localStorage'), 'menu non tocca i dati');
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
assert.match(html, /38j2/);
console.log('Pacchetto G tappa 1 OK: menu completo col pollice, Altro preservata, dati intatti');
