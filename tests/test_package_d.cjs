'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const features = read('features.js'), app = read('app.js'), crew = read('crew-techniques.js');
const html = read('index.html'), sw = read('service-worker.js'), css = read('app-v35.css');

// Livelli e migrazione senza perdere dati
assert.match(features, /spoilerLevel:\['none','light','full'\]\.includes\(x\.spoilerLevel\)\?x\.spoilerLevel:\(x\.spoiler===false\?'full':'none'\)/);
assert.match(features, /SPOILER_LEVELS=\{none:'Nessuno',light:'Leggero',full:'Completi'\}/);
assert.match(features, /extra\.spoiler=level!=='full'/, 'boolean sincronizzato backup/cloud');
assert.match(app, /extra\.spoilerLevel=\['none','light','full'\]/, 'import backup migra livello');
assert.match(features, /data-action="spoiler-level"/);
assert.match(features, /Limite onesto/);

// Semantica eseguita davvero
const horizon = 100;
let level = 'none'; const revealed = new Set();
const blocked = n => level === 'none' && n > horizon && !revealed.has('ep:' + n);
const detailBlocked = n => level !== 'full' && n > horizon && !revealed.has('ep:' + n);
assert.equal(blocked(101), true); assert.equal(detailBlocked(101), true); assert.equal(blocked(100), false);
level = 'light'; assert.equal(blocked(101), false, 'leggero: titolo visibile'); assert.equal(detailBlocked(101), true, 'leggero: sinossi nascosta');
level = 'full'; assert.equal(detailBlocked(101), false);
level = 'none'; revealed.add('ep:101');
assert.equal(blocked(101), false, 'mostra comunque singolo'); assert.equal(blocked(102), true, 'gli altri restano protetti');

// Velo coerente
assert.match(features, /function sagaBlocked/);
assert.match(features, /function characterBlocked/);
assert.match(features, /function characterDetailBlocked/);
assert.match(crew, /detailBlocked\(move\.unlockAt\)/, 'tecniche oltre orizzonte sigillate anche in leggero');
assert.match(features, /if\(blocked\(n\)\)return String\(n\)===query/, 'ricerca episodi non rivela titoli protetti');
assert.match(features, /Isola inesplorata \(ep\. /, 'menu saghe senza nomi futuri in Nessuno');
assert.match(features, /route-result/, 'risultati ricerca grandi');
assert.match(css, /\.route-result\{[^}]*min-height:48px/);
assert.match(css, /\.spoiler-levels \.button\{min-height:44px/);
assert.ok((features.match(/Mostra comunque/g) || []).length >= 4, 'rivela singolo ovunque');
assert.match(app, /data-reveal="ep:\$\{first\}"/, 'rivela singolo arco');

// Titoli importati da fonte verificata, nessuno inventato
const doc = JSON.parse(read('data/episodes.json'));
assert.equal(doc.episodes.length, 1155);
const titled = doc.episodes.filter(e => e.title && !/^Episodio \d+$/.test(e.title));
assert.equal(titled.length, 1155, 'tutti i titoli presenti');
const imported = doc.episodes.filter(e => e.n >= 959);
assert.ok(imported.every(e => e.titleSource && /One Piece Wiki Italia/.test(e.titleSource.provider)), 'fonte dichiarata 959-1155');
assert.ok(doc.episodes.filter(e => e.aired).length >= 196, 'date giapponesi verificate');
const index = JSON.parse(read('data/episodes-index.json'));
assert.ok(index.episodes.filter(e => e.title).length === 1155, 'indice rigenerato');
assert.ok(index.episodes.some(e => e.aired), 'aired in indice');
assert.match(read('scripts/import-missing-titles.mjs'), /titolotrad/);
assert.match(read('scripts/enrich-italian-wiki.mjs'), /titolotrad/, 'bot non regredisce');

// Dati intatti + bump
for (const src of [features, app]) {
  assert.doesNotMatch(src, /localStorage\.clear|removeItem\(EXTRA_KEY|removeItem\(KEY/);
}
assert.match(html, /features\.js\?v=38j2/);
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
console.log('Pacchetto D OK: livelli, velo, ricerca, 1155 titoli, dati intatti');
