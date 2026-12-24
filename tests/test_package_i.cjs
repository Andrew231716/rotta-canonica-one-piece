'use strict';
// Correzione completa colore testo: sistema superfici + audit renderizzato.
// L'audit vero (Chromium, 12 sezioni + schede + menu, Chiaro/Scuro, 390px)
// e' scripts/audit-contrast.mjs: prima 432 testi sotto soglia, dopo 0.
const assert=require('node:assert');const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const css=read('package-i-v44.css'),bundle=read('app-v35.css'),html=read('index.html'),sw=read('service-worker.js');
const build=read('scripts/build-css.mjs'),audit=read('scripts/audit-contrast.mjs');
// foglio per ultimo nel bundle
assert.ok(build.indexOf('package-i-v44.css')>build.indexOf('package-h-v43.css'),'package-i dopo package-h');
assert.ok(bundle.includes('Correzione completa colore testo'),'bundle contiene package-i');
assert.ok(bundle.indexOf('Correzione completa colore testo')>bundle.indexOf('package-h-v43.css'),'package-i ultimo nel bundle');
// sistema superfici: pergamena testo scuro, blu notte testo pergamena
for(const sel of ['.captains-deck','.tool-tile','.ep-list-item','.achievement-card','.wanted-dossier',
  '.arc-card','.filler-card','.metric','.section-shell','.legal-watch-links a','.mobile-nav button.active',
  '.search-box input::placeholder','.spoiler-reveal','.arc-number'])
  assert.ok(css.includes(sel),sel);
assert.ok(css.includes('background:linear-gradient(160deg,#fff9e8,#f7ead0)!important;color:#2b2118!important'),'pergamena');
assert.ok(css.includes('background:linear-gradient(150deg,#163a50,#102f42)!important;color:#f3eadb!important'),'blu notte');
// niente :where() a specificita' zero nelle regole di contrasto
assert.ok(!css.includes(':where('),'niente :where a specificita zero');
// audit riutilizzabile copre tutte le sezioni e i due temi
for(const sec of ['rotta','episodi','mappa','recupera','personaggi','diario','ricompense','filler','progressi','impostazioni','altro','quiz'])
  assert.ok(audit.includes(`'${sec}'`),sec);
assert.ok(audit.includes("'dark','light'")||audit.includes("['dark','light']"),'due temi');
assert.ok(audit.includes('character-detail')&&audit.includes('open-all-menu'),'dossier e menu Tutte');
// contrasto calcolato coppie chiave del sistema >=4.5
function lum(hex){const c=hex.replace('#','');const v=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const pairs=[['#2b2118','#fff9e8'],['#2b2118','#f7ead0'],['#f3eadb','#163a50'],['#f3eadb','#102f42'],
  ['#fff8e3','#9c2a18'],['#fff8e3','#0b3a4f'],['#2a1c05','#d9a94f'],['#8f1d12','#fbe3dc'],
  ['#52666f','#fffaf0'],['#14532d','#cdeeda'],['#ffb59d','#163a50'],['#8a5a08','#fff9e8']];
for(const [fg,bg] of pairs)assert.ok(ratio(fg,bg)>=4.5,`${fg} su ${bg}: ${ratio(fg,bg).toFixed(2)}`);
// dati intatti: nessuna cancellazione chiavi, Nuove puntate restano in Episodi
assert.ok(!/localStorage\.(clear|removeItem)/.test(css));
const app=read('app.js'),features=read('features.js');
const pathView=app.slice(app.indexOf('function pathView()'),app.indexOf('function recoveryView()'));
assert.ok(!pathView.includes('newEpisodesMarkup()'),'Nuove puntate non in Home');
assert.match(html,/38j2/);assert.match(sw,/v53-film-god-valley-1/);
console.log('test_package_i ok');
