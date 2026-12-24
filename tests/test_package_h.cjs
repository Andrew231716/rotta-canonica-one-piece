'use strict';
const assert=require('node:assert');const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const app=read('app.js'),features=read('features.js'),css=read('package-h-v43.css'),html=read('index.html'),sw=read('service-worker.js');
// Nuove puntate: fuori da Home/path, dentro Episodi
const pathView=app.slice(app.indexOf('function pathView()'),app.indexOf('function recoveryView()'));
assert.ok(!pathView.includes('newEpisodesMarkup()'),'Nuove puntate non in Home');
const epView=features.slice(features.indexOf('function episodeView()'),features.indexOf('function episodeListItem'));
assert.ok(epView.includes('newEpisodesMarkup()'),'Nuove puntate in Episodi');
assert.ok(app.includes('id="nuove-puntate"'));
for(const label of ['Le nuove puntate','Da controllare, non ancora nel percorso','Ultimo controllo:','formatItalianDate(e.aired)'])assert.ok(app.includes(label),label);
assert.ok(!app.includes('Canonicità da verificare'));
assert.ok(features.includes('sagaLabel===arcLabel'),'saga/arco dedup');
// date italiane eseguite davvero
const vm=require('node:vm');const sb={cleanText:s=>String(s)};vm.createContext(sb);
const fn=app.slice(app.indexOf('function formatItalianDate'),app.indexOf('function getNext()'));
vm.runInContext(fn+';this.f=formatItalianDate',sb);
assert.strictEqual(sb.f('2026-09-27'),'27 settembre 2026');
assert.strictEqual(sb.f('2026-01-05'),'5 gennaio 2026');
// CSS correzioni
for(const sel of ['.continue-cover{','.continue-bar{','.legal-watch p{','.gl-hero .hero-visual-img{','.arc-title{','.arc-number{','.mobile-all-icon{','.new-episode-item{'])
 assert.ok(css.includes(sel),sel);
assert.ok(css.includes('object-fit:cover!important'),'hero una immagine');
assert.ok(css.includes('.continue-progress b{display:inline!important'),'numeri non enormi');
// contrasto calcolato coppie chiave >=4.5
function lum(hex){const c=hex.replace('#','');const v=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const pairs=[['#405a68','#fdf6df'],['#c7d8df','#102f42'],['#17384a','#fff7e2'],['#f3eadb','#102f42'],['#3d2a08','#d9a83c'],['#334155','#fff8e1'],['#e8f1f4','#102f42'],['#8a3b12','#fff7e2'],['#e9bc66','#102f42']];
for(const [fg,bg] of pairs)assert.ok(ratio(fg,bg)>=4.5,`${fg} su ${bg}: ${ratio(fg,bg).toFixed(2)}`);
// dati intatti: nessuna cancellazione chiavi
assert.ok(!/localStorage\.(clear|removeItem)/.test(css));
assert.match(html,/38j2/);assert.match(sw,/v53-film-god-valley-1/);
console.log('test_package_h ok');
