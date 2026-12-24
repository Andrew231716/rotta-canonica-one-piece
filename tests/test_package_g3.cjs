'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const features = read('features.js'), app = read('app.js'), html = read('index.html');
const sw = read('service-worker.js'), css = read('app-v35.css'), gcss = read('package-g3-v42.css');

// Sezione Quiz in menu, routing, render
assert.match(features, /\['quiz','Quiz','Domande senza spoiler','spyglass'\]/);
assert.match(features, /quiz:'quiz'/);
assert.match(app, /quiz:quizView/);
assert.match(app, /'more','quiz','films'\]\.includes\(t\)/);
for (const label of ['Saghe e archi','Personaggi ciurma','Episodi e titoli','Misto','Facile','Normale','Difficile',
  'Fino a 10 domande','solo dai dati veri del catalogo','Ancora pochi dati per questa categoria',
  'Record separati per categoria e difficoltà','I tuoi record'])
  assert.ok(features.includes(label), 'etichetta quiz ' + label);

// Promemoria onesto
for (const label of ['Stato promemoria','App installata sulla schermata Home','Permesso notifiche',
  'solo</b> se apri Rotta Canonica dall’icona sulla schermata Home','nessuna promessa di immediatezza',
  'Prova notifica','Controlla ora nuove puntate','Nessuna data futura verificata nel catalogo',
  'non inventiamo una data per il Calendario','File → Download','Aggiungi al Calendario'])
  assert.ok(features.includes(label), 'etichetta promemoria ' + label);
assert.match(features, /case 'quiz-start'/);
assert.match(features, /case 'quiz-answer'/);
assert.match(features, /case 'release-ics'/);
assert.match(features, /case 'check-new-episodes'/);
assert.match(app, /mergeQuizRecords\(extra\.quizRecords,v\.quizRecords\)/, 'import backup fonde i record senza perderli');
assert.match(features, /quizRecords:sanitizeQuizRecords\(x\.quizRecords\)/);

// Esecuzione vera: pool anti-spoiler, domande, record, ics
const block = features.slice(features.indexOf('/* Pacchetto G tappa 3'), features.indexOf('function moreStats()'));
const catalog = {};
for (let n = 1; n <= 1155; n++) catalog[n] = {title:'Titolo episodio '+n, chapter:String(n), aired:n>900?'2024-01-07':null};
const sandbox = {
  BASE_MAX: 1155,
  filler: new Set([50,51]),
  watched: new Set(Array.from({length:100},(_,i)=>i+1).filter(n=>n!==50&&n!==51)),
  allCanon: Array.from({length:1155},(_,i)=>i+1).filter(n=>n!==50&&n!==51),
  start: 92,
  SAGA_GROUPS: [
    {name:'East Blue',first:1,last:53,emoji:'🌊',description:'inizio'},
    {name:'Alabasta',first:54,last:130,emoji:'☀️',description:'deserto'},
    {name:'Sky Island',first:131,last:206,emoji:'☁️',description:'cielo'},
    {name:'Saga finale',first:1086,last:1155,emoji:'✨',description:'finale'}
  ],
  arcData: [['East Blue — Romance Dawn',1,3,'East Blue'],['Orange Town',4,8,'East Blue'],
    ['Alabasta',92,130,'Alabasta'],['Skypiea',153,195,'Sky Island'],['Egghead',1086,1155,'Saga finale']],
  CHARACTERS: [
    {id:'luffy',name:'Monkey D. Luffy',alias:'Cappello di Paglia',role:'Capitano',org:'Ciurma',unlock:1},
    {id:'zoro',name:'Roronoa Zoro',alias:'Cacciatore di pirati',role:'Spadaccino',org:'Ciurma',unlock:2},
    {id:'nami',name:'Nami',alias:'Gatta ladra',aliasUnlock:320,role:'Navigatrice',org:'Ciurma',unlock:3},
    {id:'usopp',name:'Usopp',alias:'Re dei cecchini',aliasUnlock:278,role:'Tiratore',org:'Ciurma',unlock:9},
    {id:'sanji',name:'Sanji',alias:'Gamba Nera',role:'Cuoco',org:'Ciurma',unlock:20},
    {id:'jinbe',name:'Jinbe',alias:'Cavaliere del mare',role:'Timoniere',org:'Ciurma',unlock:430}
  ],
  extra: {quizRecords:{}, pushEnabled:false},
  catalog,
  weeklyEpisodes: [{number:1180,title:'Puntata passata',aired:'2026-09-27'}],
  cleanText: s => String(s),
  sectionHeader: (t,d) => '<h2>'+t+'</h2><p>'+d+'</p>',
  spoilerLevel: () => sandbox.__level,
  SPOILER_LEVELS: {none:'Nessuno',light:'Leggero',full:'Completi'},
  getNext: () => sandbox.allCanon.find(n=>!sandbox.watched.has(n)) || null,
  episodeArc: n => sandbox.arcData.find(a=>n>=a[1]&&n<=a[2]) || ['Alabasta',92,130,'Alabasta'],
  characterOrg: c => c.org,
  characterSaga: c => sandbox.SAGA_GROUPS.find(g=>c.unlock>=g.first&&c.unlock<=g.last),
  characterAliasThreshold: c => c.aliasUnlock || c.unlock,
  epInfo: n => ({n,title:catalog[n].title,chapter:catalog[n].chapter,aired:catalog[n].aired,
    arc:sandbox.episodeArc(n)[0],saga:sandbox.episodeArc(n)[3]}),
  saveExtra: () => true,
  render: () => {},
  toast: () => {},
  motionScrollBehavior: () => 'instant',
  __level: 'none'
};
const vm = require('node:vm');
vm.createContext(sandbox);
vm.runInContext(block + '\nthis.__g3={buildQuizQuestions,quizAllowedEpisodes,sanitizeQuizRecords,mergeQuizRecords,nextVerifiedRelease,buildReleaseIcs,quizView,nextEpisodeReminderMarkup,finishQuiz};this.__state=()=>quizState;this.__setState=s=>{quizState=s};', sandbox);
const g3 = sandbox.__g3;
let seed = 42;
const rng = () => { seed = (seed*1103515245+12345)%2147483648; return seed/2147483648; };

// Nessuno: solo visti + prossimo (101), niente nomi futuri
assert.equal(Math.max(...g3.quizAllowedEpisodes()), 101);
for (const cat of ['saghe','personaggi','episodi','misto']) {
  for (const diff of ['easy','normal','hard']) {
    const built = g3.buildQuizQuestions(cat, diff, rng);
    assert.ok(built.questions.length >= 3 && built.questions.length <= 10, cat+'/'+diff+' domande: '+built.questions.length);
    for (const q of built.questions) {
      assert.equal(q.options.length, 4);
      assert.ok(q.answer >= 0 && q.answer < 4);
      assert.ok(q.explanation.length > 5, 'spiegazione presente');
      const all = q.text+' '+q.options.join(' ')+' '+q.explanation;
      assert.ok(!all.includes('Saga finale') && !all.includes('Egghead') && !all.includes('Jinbe') && !all.includes('Sky Island'),
        'spoiler futuro in '+cat+'/'+diff+': '+all);
      assert.ok(!all.includes('Gatta ladra'), 'alias non ancora sbloccato rivelato');
    }
  }
}
// Completi: tutto il catalogo
sandbox.__level = 'full';
assert.equal(Math.max(...g3.quizAllowedEpisodes()), 1155);
const full = g3.buildQuizQuestions('misto','hard',rng);
assert.ok(full.questions.length === 10);
sandbox.__level = 'light';
assert.equal(Math.max(...g3.quizAllowedEpisodes()), 101, 'Leggero: solo visti + prossimo');

// Pochi dati: nessun visto, prossimo solo -> poche domande dichiarate
const savedWatched = sandbox.watched;
sandbox.watched = new Set();
const few = g3.buildQuizQuestions('episodi','easy',rng);
assert.ok(few.questions.length < 3, 'pochi dati rilevati: '+few.questions.length);
sandbox.watched = savedWatched;

// Record: sanitize + merge senza perdere i migliori
assert.deepEqual({...g3.sanitizeQuizRecords({'misto:easy':{best:99,total:99,plays:2,lastScore:7,lastAt:5},'bogus':{best:1}})},
  {'misto:easy':{best:10,total:10,plays:2,lastScore:7,lastAt:5}});
const merged = g3.mergeQuizRecords({'misto:easy':{best:8,total:10,plays:3,lastScore:8,lastAt:100}},
  {'misto:easy':{best:5,total:10,plays:1,lastScore:5,lastAt:50},'saghe:hard':{best:4,total:10,plays:1,lastScore:4,lastAt:60}});
assert.equal(merged['misto:easy'].best, 8, 'record migliore conservato');
assert.equal(merged['saghe:hard'].best, 4);

// Promemoria: nessuna data futura verificata -> niente ics inventato
assert.equal(g3.nextVerifiedRelease([{number:1180,aired:'2026-09-27'}],'2026-12-18'), null);
const future = g3.nextVerifiedRelease(
  [{number:1181,aired:'2027-01-03',title:'Nuova; puntata, speciale'},{number:1182,aired:'2027-01-10'}],'2026-12-18');
assert.equal(future.number, 1181);
const ics = g3.buildReleaseIcs(future, new Date('2026-12-18T10:00:00Z'));
assert.match(ics, /BEGIN:VCALENDAR/);
assert.match(ics, /DTSTART;VALUE=DATE:20270103/);
assert.match(ics, /SUMMARY:One Piece episodio 1181: Nuova\\; puntata\\, speciale/);
assert.match(ics, /TRIGGER:-P1D/);
assert.match(ics, /#\/episodi\/1181/);
assert.equal(g3.buildReleaseIcs({number:1,aired:'domani'}), '');
const reminder = g3.nextEpisodeReminderMarkup();
assert.match(reminder, /Stato promemoria/);
assert.match(reminder, /Nessuna data futura verificata/);
assert.ok(!reminder.includes('release-ics'), 'niente pulsante Calendario senza data verificata');

// Vista quiz renderizzata con selettori e record
sandbox.__level = 'none';
const view = g3.quizView();
assert.match(view, /Quiz della rotta/);
assert.match(view, /Inizia il quiz/);
assert.match(view, /I tuoi record/);

// CSS e bump
assert.match(gcss, /\.g3-btn\{min-height:48px\}/);
assert.match(gcss, /\.g3-option\{min-height:52px/);
assert.match(gcss, /html\[data-color-scheme="dark"\] \.g3-feedback/);
assert.ok(css.lastIndexOf('package-g3-v42.css') > css.lastIndexOf('package-g2-v41.css'), 'override G3 per ultimo');
assert.match(sw, /rotta-canonica-v53-film-god-valley-1/);
assert.match(html, /38j2/);
assert.ok(!features.includes('localStorage.clear'), 'nessuna cancellazione dati');
console.log('Pacchetto G tappa 3 OK: quiz anti-spoiler, record, promemoria onesto, dati intatti');
