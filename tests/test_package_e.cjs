'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
const features = read('features.js'), app = read('app.js'), html = read('index.html');
const sw = read('service-worker.js'), css = read('app-v35.css'), init = read('theme-init.js');

// Predefinito Automatico, migrazione stile Notte -> Scuro, dati preservati
assert.match(features, /colorScheme:\['auto','light','dark'\]\.includes\(x\.colorScheme\)\?x\.colorScheme:\(x\.appearanceStyle==='night'\?'dark':'auto'\)/);
assert.match(features, /textSize:\['normal','large','xlarge'\]/);
assert.match(app, /extra\.colorScheme=\['auto','light','dark'\]/, 'import backup');
assert.match(features, /data-action="color-scheme"/);
assert.match(features, /data-action="text-size"/);
assert.match(features, /Automatico segue il tuo iPhone/);
assert.match(features, /appearance-advanced"><summary>Opzioni avanzate/);
assert.ok(!features.includes('localStorage.clear'), 'nessun dato eliminato');
assert.ok(!features.includes('removeItem'), 'nessuna chiave rimossa');

// theme-init eseguito davvero: niente lampo, scelta salvata rispettata
function runInit(stored, systemDark) {
  const root = { dataset: {}, style: {} };
  const meta = {};
  const ctx = {
    localStorage: { getItem: () => JSON.stringify(stored) },
    matchMedia: () => ({ matches: systemDark }),
    document: { documentElement: root, querySelector: () => meta },
  };
  vm.createContext(ctx); vm.runInContext(init, ctx);
  return { root, meta };
}
assert.equal(runInit({}, true).root.dataset.colorScheme, 'dark', 'auto segue sistema scuro');
assert.equal(runInit({}, false).root.dataset.colorScheme, 'light', 'auto segue sistema chiaro');
assert.equal(runInit({ colorScheme: 'light' }, true).root.dataset.colorScheme, 'light', 'chiaro forzato');
assert.equal(runInit({ colorScheme: 'dark' }, false).root.dataset.colorScheme, 'dark', 'scuro forzato');
assert.equal(runInit({ appearanceStyle: 'night' }, false).root.dataset.colorScheme, 'dark', 'stile Notte mappato Scuro');
assert.equal(runInit({ textSize: 'xlarge' }, false).root.dataset.textSize, 'xlarge');
assert.ok(html.indexOf('theme-init.js') < html.indexOf('app-v35.css'), 'init prima del CSS');
assert.match(features, /addEventListener\('change'/, 'cambio sistema in Automatico');

// Contrasto coppie principali chiaro e scuro >= 4.5
function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
const pairs = [
  ['#1f3340', '#fff9e8'], ['#405a68', '#fff9e8'], ['#7a5510', '#fff9e8'],
  ['#f3eadb', '#071e2b'], ['#f3eadb', '#102f42'], ['#f3eadb', '#163a50'],
  ['#c7d8df', '#102f42'], ['#c7d8df', '#071e2b'], ['#e9bc66', '#102f42'],
  ['#e9bc66', '#071e2b'], ['#8fd3ea', '#102f42'], ['#fff8e3', '#c63e2c'],
  ['#eafff3', '#1d6b52'], ['#1f3340', '#f3eadb'],
];
for (const [fg, bg] of pairs) assert.ok(ratio(fg, bg) >= 4.5, `contrasto ${fg} su ${bg}: ${ratio(fg, bg).toFixed(2)}`);

// CSS E per ultimo, pulsanti grandi, cache bump
assert.ok(css.lastIndexOf('package-e-v38.css') > css.lastIndexOf('package-d-v37.css'), 'override E per ultimo');
assert.match(css, /\.scheme-levels \.button\{min-height:48px/);
assert.match(css, /html\[data-text-size="xlarge"\] \.shell\{zoom:1\.16\}/);
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
assert.match(html, /38j2/);
console.log('Pacchetto E OK: tema, contrasto', pairs.length, 'coppie, dati intatti');
