'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('crew-techniques.js');
const match = source.match(/const CREW_TECHNIQUES = (\[[\s\S]*?\]);/);
assert.ok(match, 'catalog array exists');
const moves = JSON.parse(match[1]);
const crew = ['luffy','zoro','nami','usopp','sanji','chopper','robin','franky','brook','jinbe'];
assert.deepEqual([...new Set(moves.map(move => move.characterId))].sort(), [...crew].sort());
assert.ok(moves.length >= 50, 'catalog has a substantial first batch');
const illustrated = moves.filter(move => move.image);
assert.ok(illustrated.length === 55, 'all 55 catalog entries have an image or a clearly identified visual reference');
for (const move of illustrated) {
  assert.ok(move.image.startsWith('https://') && move.imageSource?.startsWith('https://') && move.imageAlt, move.id + ' image metadata is complete');
}
assert.ok(source.includes('data-fallback=') && source.includes('crew-technique-image'), 'remote images have a local offline fallback');
assert.ok(source.includes('Fonte immagine'), 'image source is credited in technique detail');
assert.ok(moves.filter(move => move.imageNote).length >= 4, 'representative references are explicitly identified');
assert.ok(moves.filter(move => move.imageSource).length === 55, 'every technique image has a source link');
assert.equal(new Set(moves.map(move => move.id)).size, moves.length, 'technique IDs are unique');
for (const move of moves) {
  assert.ok(move.name && move.description && move.category && move.source, move.id);
  assert.ok(Number.isInteger(move.unlockAt) && move.unlockAt >= 1 && move.unlockAt <= 1155, move.id);
  assert.ok(move.firstEpisode === null || (Number.isInteger(move.firstEpisode) && move.firstEpisode >= 1 && move.firstEpisode <= 1155), move.id);
  assert.ok(move.source.startsWith('https://'), move.id);
}
for (const id of crew) {
  assert.ok(moves.filter(move => move.characterId === id).length >= 3, id + ' has at least three techniques');
  assert.ok(fs.existsSync(path.join(root, 'assets', 'character-scenes', id + '.webp')), id + ' artwork exists');
}
assert.ok(source.includes('!extra.spoiler||!blocked(move.unlockAt)'), 'technique visibility reuses existing spoiler guard');
const features = read('features.js');
assert.ok(features.includes('crewTechniquesPanel(c)'), 'techniques are rendered in character dossier');
assert.ok(features.includes("case 'crew-technique-detail'"), 'technique detail action is routed');
const index = read('index.html');
assert.ok(index.includes('/crew-techniques.js?v=39.0a5'));
assert.ok(read('app-v35.css').includes('crew-techniques.css')); // Pacchetto B: nel bundle unico
const sw = read('service-worker.js');
assert.ok(sw.includes('rotta-canonica-v43-package-c-1'));
assert.ok(sw.includes('"/crew-techniques.js"') && sw.includes('/app-v35.css')); // css tecniche nel bundle
assert.ok(sw.includes('"/crew-techniques.js"') && sw.includes('"/app-v35.css"'));
console.log('PASS: ' + moves.length + ' techniques, 10 crew members, local artwork, episode metadata and spoiler/offline integration.');
