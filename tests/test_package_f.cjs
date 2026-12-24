'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
const features = read('features.js'), app = read('app.js'), html = read('index.html');
const sw = read('service-worker.js'), css = read('app-v35.css');

// Routing eseguito davvero: parse/build con stato simulato
const start = features.indexOf('const ROUTE_SLUGS');
const end = features.indexOf('/* Offline onesto');
assert.ok(start > 0 && end > start, 'blocco routing presente');
const ctx = {
  tab: 'episodes', openArc: null, search: '',
  episodeFilter: 'unwatched', episodeSaga: 'Wano', episodeQuery: 'luffy', episodePage: 3,
  selectedMapFirst: 890, characterQuery: '', characterFilter: 'crew', characterSort: 'name',
  arcData: Array.from({length: 40}, (_, i) => ['Arco ' + i, i * 10 + 1, i * 10 + 10, 'Saga']),
  SAGA_GROUPS: [{name: 'Wano', first: 890, last: 1085}],
  CHARACTERS: [{id: 'luffy'}], CATALOG_LIMIT: 3000,
  URLSearchParams, console,
};
vm.createContext(ctx);
vm.runInContext(features.slice(start, end), ctx);
assert.equal(ctx.buildRoute(), '#/episodi?tipo=unwatched&saga=Wano&q=luffy&pagina=3');
let r = ctx.parseRoute('#/episodi/92');
assert.equal(r.tab, 'episodes'); assert.equal(r.detail, 92);
r = ctx.parseRoute('#/personaggi/luffy');
assert.equal(r.tab, 'characters'); assert.equal(r.character, 'luffy');
r = ctx.parseRoute('#/rotta/arco/10');
assert.equal(r.tab, 'path'); assert.equal(r.params.get('arco'), '10');
r = ctx.parseRoute('#/mappa/890');
assert.equal(r.tab, 'map'); assert.equal(r.params.get('isola'), '890');
r = ctx.parseRoute('#/impostazioni');
assert.equal(r.tab, 'settings');
r = ctx.parseRoute('');
assert.equal(r.tab, 'path');
ctx.tab = 'path'; ctx.openArc = 10; ctx.search = 'wano';
assert.equal(ctx.buildRoute(), '#/rotta?arco=10&q=wano');
ctx.tab = 'characters';
assert.equal(ctx.buildRoute(), '#/personaggi?filtro=crew&ordine=name');
vm.runInContext("modalRoute={kind:'episode',n:92}", ctx);
assert.equal(ctx.buildRoute(), '#/episodi/92');
assert.match(ctx.underlyingRoute(), /^#\/episodi\?/);

// Indietro/avanti, ricarica, chiusura schede
assert.match(features, /addEventListener\('popstate'/);
assert.match(features, /addEventListener\('hashchange'/);
assert.match(features, /rottaCold/);
assert.match(app, /history\.back\(\)/, 'Chiudi scheda torna indietro');
assert.match(app, /initRouting\(\)/);
assert.match(app, /syncRoute\('push'\)/);
assert.match(features, /rottaScroll/, 'scroll restore');

// Aggiornamento solo su tocco
assert.ok(!/addEventListener\('install'[\s\S]{0,300}skipWaiting/.test(sw), 'niente skipWaiting a installazione');
assert.match(sw, /ROTTA_SKIP_WAITING/);
assert.match(html, /Nuova versione disponibile/);
assert.match(html, /Aggiorna ora/);
assert.match(html, /Più tardi/);
assert.match(app, /updatefound/);
assert.match(app, /visibilitychange/);
assert.match(app, /30\*60\*1000/, 'controllo aggiornamenti limitato');

// Offline onesto: limite, peso dichiarato, risparmio dati, banner, segnaposto
assert.match(sw, /IMAGE_LIMIT=140/);
assert.match(sw, /IMAGE_CACHE='rotta-canonica-images-v1'/);
assert.match(sw, /k!==IMAGE_CACHE/, 'cache immagini sopravvive aggiornamenti');
assert.match(sw, /Illustrazione non disponibile offline/);
assert.match(sw, /ROTTA_PREPARE_OFFLINE/);
assert.match(features, /circa 10,4 MB/);
assert.match(features, /risparmio dati/);
assert.match(features, /offlineSaveData/);
assert.match(html, /Sei offline/);
assert.match(features, /Prepara ora per l’offline/);
// core leggero, dettagli in sottofondo
const core = sw.match(/const OFFLINE_CORE=(\[.*?\]);/s)[1];
assert.ok(!core.includes('episodes-details'), 'dettagli fuori dal core');
assert.ok(core.includes('episodes-index'), 'indice nel core');

// Dati intatti, bump, CSS F per ultimo
assert.ok(!features.includes('localStorage.clear'));
assert.ok(!app.includes('localStorage.clear'));
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
assert.match(html, /38j2/);
assert.ok(css.lastIndexOf('package-f-v39.css') > css.lastIndexOf('package-e-v38.css'), 'override F per ultimo');
assert.match(css, /\.update-banner \.button\{min-height:48px/);
console.log('Pacchetto F OK: routing, indietro, aggiornamento su tocco, offline onesto, dati intatti');
