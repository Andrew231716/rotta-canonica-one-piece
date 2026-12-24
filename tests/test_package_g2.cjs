'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const features = read('features.js'), app = read('app.js'), html = read('index.html');
const sw = read('service-worker.js'), css = read('app-v35.css'), gcss = read('package-g2-v41.css');

// Percorso saghe inserito nella rotta, statistiche in Progressi
assert.match(app, /sagaPathMarkup\(\)/);
assert.match(features, /function sagaPathMarkup\(\)/);
assert.match(features, /function voyageStatsMarkup\(\)/);
assert.match(features, /function moreStats\(\)\{return voyageStatsMarkup\(\)\+/);
for (const label of ['Percorso delle saghe','11 saghe','archi, in ordine','Prossimo passo','Vai al prossimo passo','Segna saga vista','Apri arco','Mostra comunque questa saga'])
  assert.ok(features.includes(label), 'etichetta percorso ' + label);
for (const label of ['Statistiche del viaggio','ultimi 30 giorni','media ultime 4 settimane','senza data','data stimata','A questo ritmo (stima)','Progressi per saga','Progressi per arco','I tuoi voti','Filler esclusi dal percorso','24 minuti a episodio'])
  assert.ok(features.includes(label), 'etichetta statistiche ' + label);
// Azioni con rete di sicurezza esistente (conferma + Annulla)
assert.match(features, /case 'g2-go-next'/);
assert.match(features, /case 'g2-open-arc'/);
assert.match(features, /case 'g2-saga-all'[\s\S]*?confirmBulk\(ns,!allDone/);
assert.match(features, /sagaBlocked\(g\.first\)/);

// Esecuzione vera dei calcoli con dati finti
const block = features.slice(features.indexOf('/* Pacchetto G tappa 2'), features.indexOf('/* Pacchetto G tappa 3'));
const now = Date.parse('2026-12-18T12:00:00Z');
const DAY = 86400000;
const watched = new Set();
for (let n = 1; n <= 100; n++) if (n !== 50 && n !== 51) watched.add(n); // 50-51 filler
const watchedAt = {};
for (let n = 61; n <= 88; n++) watchedAt[n] = new Date(now - (88 - n) * DAY).toISOString(); // 28 datate, tutte ultime 4 settimane
const sandbox = {
  BASE_MAX: 1155,
  filler: new Set([50, 51]),
  watched,
  allCanon: Array.from({length: 1155}, (_, i) => i + 1).filter(n => n !== 50 && n !== 51),
  SAGA_GROUPS: [
    {name:'East Blue',first:1,last:53,emoji:'🌊',description:'inizio'},
    {name:'Alabasta',first:54,last:130,emoji:'☀️',description:'deserto'},
    {name:'Saga finale',first:1086,last:1155,emoji:'✨',description:'finale'}
  ],
  arcData: [['East Blue — Romance Dawn',1,3,'East Blue'],['Alabasta',92,130,'Alabasta'],['Egghead',1086,1155,'Saga finale'],['Elbaph',1156,1180,'Saga finale']],
  extra: {watchedAt, ratings:{1:5,2:5,3:4,4:1,5:9}, favorites:[1,2,3]},
  ACHIEVEMENTS: [{test:()=>true},{test:()=>false}],
  cleanText: s => String(s),
  counts: () => { const done = sandbox.allCanon.filter(n => watched.has(n)).length;
    return {done,total:sandbox.allCanon.length,remaining:sandbox.allCanon.length-done,percent:Math.round(done/sandbox.allCanon.length*100)}; },
  getNext: () => sandbox.allCanon.find(n => !watched.has(n)) || null,
  blocked: n => n > 100,
  sagaBlocked: first => first > 100,
  spoilerLevel: () => 'none',
  SPOILER_LEVELS: {none:'Nessuno',light:'Leggero',full:'Completi'},
  notesSummary: () => [{}, {}]
};
const vm = require('node:vm');
vm.createContext(sandbox);
vm.runInContext(block + '\nthis.__g2={sagaPathMarkup,computeVoyageStats,voyageStatsMarkup};', sandbox);
const stats = sandbox.__g2.computeVoyageStats(now);
assert.equal(stats.done, 98);
assert.equal(stats.datedCount, 28);
assert.equal(stats.undated, 70, 'senza data dichiarati, non inventati');
assert.equal(stats.last30, 28);
assert.equal(stats.weeklyAvg, 7);
assert.equal(stats.months.length, 6);
assert.equal(stats.months[5].count, 18, 'dicembre: 18 visioni datate');
assert.deepEqual([...stats.ratings], [1,0,0,1,2], 'voto 9 ignorato');
assert.equal(stats.ratingAvg, 3.75);
assert.equal(stats.favorites, 3);
assert.equal(stats.notes, 2);
assert.equal(stats.achievements, 1);
assert.ok(stats.etaDate > now, 'data stimata futura a ritmo attuale');
assert.equal(stats.next, 101);
const path = sandbox.__g2.sagaPathMarkup();
assert.match(path, /Prossimo passo/);
assert.match(path, /Episodio 101/);
assert.match(path, /Isola inesplorata/, 'saga futura protetta (livello Nessuno)');
assert.ok(!path.includes('Saga finale'), 'nome saga futura non rivelato');
assert.ok(!path.includes('Egghead'), 'nome arco futuro non rivelato');
const statsHtml = sandbox.__g2.voyageStatsMarkup();
assert.match(statsHtml, /70<\/b><span>Visti senza data registrata/);
assert.match(statsHtml, /A questo ritmo \(stima\)/);
assert.ok(!statsHtml.includes('Saga finale'), 'statistiche: saga futura protetta');

// CSS: pulsanti grandi, chiaro/scuro, bundle ultimo
assert.match(gcss, /\.g2-btn\{min-height:48px\}/);
assert.match(gcss, /html\[data-color-scheme="dark"\] \.g2-saga/);
assert.ok(css.lastIndexOf('package-g2-v41.css') > css.lastIndexOf('package-g1-v40.css'), 'override G2 per ultimo');
assert.match(css, /\.g2-saga-list\{display:grid/);

// Dati intatti e bump
const g2block = features.slice(features.indexOf('/* Pacchetto G tappa 2'), features.indexOf('/* Pacchetto G tappa 3'));
assert.ok(!/localStorage|saveAll|saveExtra|watched\.(add|delete|clear)/.test(g2block), 'G2 sola lettura dei dati');
assert.ok(!features.includes('localStorage.clear'));
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
assert.match(html, /38j2/);
console.log('Pacchetto G tappa 2 OK: percorso saghe, statistiche vere, dati intatti');
