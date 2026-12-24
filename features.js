/* Rotta Canonica • Grand Voyage • funzionalità locali estese. Nessun servizio di terze parti. */
'use strict';
const EXTRA_KEY='rotta-canonica-extra-v1';
function validDrafts(value){
 const drafts={};
 for(const [key,text] of Object.entries(value && typeof value==='object'?value:{})){
  if(/^[1-9]\d{0,3}$/.test(key)&&Number(key)<=3000&&typeof text==='string')drafts[key]=text.slice(0,2500);
 }
 return drafts;
}
function loadExtra(){let x={};try{x=JSON.parse(localStorage.getItem(EXTRA_KEY)||'{}')}catch{}
if(!x || typeof x!=='object' || Array.isArray(x))x={};
return {noteDrafts:validDrafts(x.noteDrafts),favorites:Array.isArray(x.favorites)?x.favorites.filter(n=>Number.isInteger(n)&&n>=1&&n<=3000):[],
 characterFavorites:Array.isArray(x.characterFavorites)?x.characterFavorites.filter(id=>typeof id==='string'&&/^[a-z]{2,16}$/.test(id)):[],
 characterFavoriteEdits:x.characterFavoriteEdits&&typeof x.characterFavoriteEdits==='object'?x.characterFavoriteEdits:{},
 notes:x.notes&&typeof x.notes==='object'?x.notes:{},ratings:x.ratings&&typeof x.ratings==='object'?x.ratings:{},watchedAt:x.watchedAt&&typeof x.watchedAt==='object'?x.watchedAt:{},
 spoiler:x.spoiler!==false,spoilerLevel:['none','light','full'].includes(x.spoilerLevel)?x.spoilerLevel:(x.spoiler===false?'full':'none'),reminderDays:Number.isInteger(x.reminderDays)&&x.reminderDays>=0&&x.reminderDays<=30?x.reminderDays:0,
 notifyNewEpisodes:x.notifyNewEpisodes!==false,
 lastNotifiedEpisode:Number.isInteger(x.lastNotifiedEpisode)&&x.lastNotifiedEpisode>=0?x.lastNotifiedEpisode:1155,
 pushEnabled:!!x.pushEnabled,
 theme:['light','ocean'].includes(x.theme)?x.theme:'light',
 colorScheme:['auto','light','dark'].includes(x.colorScheme)?x.colorScheme:(x.appearanceStyle==='night'?'dark':'auto'),
 textSize:['normal','large','xlarge'].includes(x.textSize)?x.textSize:'normal',
 appearanceStyle:['anime','atlas-grid','scenic','ocean','night','classic'].includes(x.appearanceStyle)?x.appearanceStyle:(x.theme==='ocean'?'ocean':'anime'),
 symbolStyle:['anime','vintage','vector'].includes(x.symbolStyle)?x.symbolStyle:'anime',
 colorPalette:['coral','sea','gold','violet','custom'].includes(x.colorPalette)?x.colorPalette:'coral',
 customAccent:typeof x.customAccent==='string'&&/^#[0-9a-fA-F]{6}$/.test(x.customAccent)?x.customAccent:'#dc4c34',
 animationLevel:['full','soft','off'].includes(x.animationLevel)?x.animationLevel:'full',
 hideCompleted:!!x.hideCompleted,watchEdits:x.watchEdits&&typeof x.watchEdits==='object'?x.watchEdits:{},favoriteEdits:x.favoriteEdits&&typeof x.favoriteEdits==='object'?x.favoriteEdits:{},noteEdits:x.noteEdits&&typeof x.noteEdits==='object'?x.noteEdits:{},ratingEdits:x.ratingEdits&&typeof x.ratingEdits==='object'?x.ratingEdits:{},settingsUpdatedAt:Number(x.settingsUpdatedAt)||0,catalogOverride:x.catalogOverride&&typeof x.catalogOverride==='object'?x.catalogOverride:{},
 quizRecords:sanitizeQuizRecords(x.quizRecords),
 seenAchievements:Array.isArray(x.seenAchievements)?x.seenAchievements.filter(id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,40}$/.test(id)).slice(0,80):null}
}
let extra=loadExtra();extra.spoiler=extra.spoilerLevel!=='full';
function writeLocal(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));failedWrites.delete(key)}
 catch{failedWrites.add(key)}
 const warning=document.getElementById('storage-warning');
 if(warning)warning.hidden=failedWrites.size===0;
 return !failedWrites.has(key)
}
const failedWrites=new Set();
function saveExtra(){return writeLocal(EXTRA_KEY,extra)}
function saveAll(){save();saveExtra()}
let episodeQuery='',episodeFilter='canon',episodeSaga='all',episodePage=1,catalog={},catalogDetailsLoaded=false,catalogDetailsPromise=null,detailRequest=0;
let pageMode='default';
let episodeSelectMode=false;
const episodeSelected=new Set();
const PAGE_SIZE=30;
const MIXED_REVIEW=[61,100,101,226,628]; // segnalazioni editoriali da verificare, NON un elenco esaustivo
const MIXED_REVIEW_SET=new Set(MIXED_REVIEW);
const SAGA_GROUPS=[
 {name:'East Blue',first:1,last:53,icon:'saga-east.webp',emoji:'🌊',description:'Il viaggio comincia tra porti, villaggi e nuovi compagni.'},
 {name:'Alabasta',first:54,last:130,icon:'saga-alabasta.webp',emoji:'☀️',description:'Il cammino porta verso il regno del deserto.'},
 {name:'Sky Island',first:131,last:206,icon:'saga-sky.webp',emoji:'☁️',description:'Un viaggio oltre le rotte conosciute.'},
 {name:'Water Seven',first:207,last:325,icon:'saga-enies.webp',emoji:'⚓',description:'Una città costruita sull’acqua e nuove sfide.'},
 {name:'Thriller Bark',first:326,last:384,icon:'saga-wano.webp',emoji:'🌙',description:'Un tratto di mare avvolto nel mistero.'},
 {name:'Guerra dei vertici',first:385,last:516,icon:'saga-egghead.webp',emoji:'🛡️',description:'Un passaggio decisivo per il mondo dei pirati.'},
 {name:'Isola degli Uomini-Pesce',first:517,last:574,icon:'saga-east.webp',emoji:'🐚',description:'Un tratto di rotta sotto il livello del mare.'},
 {name:'Dressrosa',first:575,last:750,icon:'saga-enies.webp',emoji:'🌺',description:'Isole, alleanze e nuovi obiettivi.'},
 {name:'Yonko',first:751,last:889,icon:'saga-wano.webp',emoji:'👑',description:'Una parte impegnativa del grande viaggio.'},
 {name:'Wano',first:890,last:1085,icon:'saga-wano.webp',emoji:'⛩️',description:'Una terra dalle tradizioni particolari.'},
 {name:'Saga finale',first:1086,last:1155,icon:'saga-egghead.webp',emoji:'✨',description:'Gli episodi più avanzati inclusi nell’archivio locale.'}
];
/* Wanted dossiers: optional alias only when safe. No invented Berry bounties.
   aliasUnlock = prima disponibilità narrativa verificabile dell’epiteto (anime).
   Se assente, l’alias segue la soglia del personaggio. */
const CHARACTERS=[
 {id:'luffy',name:'Monkey D. Luffy',alias:'Cappello di Paglia',role:'Capitano',org:'Ciurma di Cappello di Paglia',unlock:1,profile:'Parte all’avventura con il sogno di diventare il Re dei Pirati. Coraggioso, impulsivo e fedele ai propri amici.',tags:'capitano ciurma sogno'},
 {id:'zoro',name:'Roronoa Zoro',alias:'Cacciatore di pirati',role:'Spadaccino',org:'Ciurma di Cappello di Paglia',unlock:2,profile:'Combatte usando tre spade e si allena per diventare il miglior spadaccino del mondo.',tags:'spadaccino spade'},
 // "Gatta ladra": epiteto ufficiale sul primo manifesto di taglia post-Enies Lobby (ep. 320).
 {id:'nami',name:'Nami',alias:'Gatta ladra',aliasUnlock:320,role:'Navigatrice',org:'Ciurma di Cappello di Paglia',unlock:3,profile:'Esperta di rotte, mappe e meteorologia, guida la ciurma attraverso i mari.',tags:'navigatrice cartografia'},
 // "Re dei cecchini" = Sogeking, prima apparizione narrativa ~ep. 278 (Enies Lobby).
 {id:'usopp',name:'Usopp',alias:'Re dei cecchini',aliasUnlock:278,role:'Tiratore',org:'Ciurma di Cappello di Paglia',unlock:9,profile:'Inventore e narratore instancabile, sogna di diventare un coraggioso guerriero del mare.',tags:'tiratore inventore'},
 // "Gamba Nera": noto fin dal debutto al Baratie (soglia personaggio).
 {id:'sanji',name:'Sanji',alias:'Gamba Nera',role:'Cuoco',org:'Ciurma di Cappello di Paglia',unlock:20,profile:'Cuoco del Baratie, porta nella ciurma la sua passione per la cucina e il combattimento.',tags:'cuoco combattente'},
 // Epithet canonico sul manifesto post-Enies Lobby (ep. 320); "Amorevole" non era un epiteto ufficiale.
 {id:'chopper',name:'Tony Tony Chopper',alias:'Amante del cotone dolce',aliasUnlock:320,role:'Medico',org:'Ciurma di Cappello di Paglia',unlock:81,profile:'Un giovane medico e una renna molto speciale che vuole curare ogni malattia.',tags:'medico renna'},
 // "Bambina demoniaca": già nota al pubblico prima della soglia conservativa 130.
 {id:'robin',name:'Nico Robin',alias:'Bambina demoniaca',role:'Archeologa',org:'Ciurma di Cappello di Paglia',unlock:130,profile:'Studia le antiche civiltà, i misteri della storia e le tracce del passato.',tags:'archeologa storia'},
 {id:'franky',name:'Franky',alias:'Cyborg',role:'Carpentiere',org:'Ciurma di Cappello di Paglia',unlock:233,profile:'Un costruttore di navi dall’estro incredibile, appassionato di ingegneria e invenzioni.',tags:'carpentiere invenzioni'},
 {id:'brook',name:'Brook',alias:'Humming',role:'Musicista',org:'Ciurma di Cappello di Paglia',unlock:337,profile:'Musicista e spadaccino dall’umorismo inconfondibile, ama portare musica in ogni viaggio.',tags:'musicista spadaccino'},
 {id:'jinbe',name:'Jinbe',alias:'Cavaliere del mare',role:'Timoniere',org:'Ciurma di Cappello di Paglia',unlock:430,profile:'Esperto uomo-pesce e navigatore con una conoscenza profonda del mare.',tags:'timoniere uomo pesce'},
 // Due incontri illustrati con ritratti fan-made già disponibili nel progetto.
 // Gli sblocchi sono soglie conservative anti-spoiler, non "prima apparizione".
 {id:'ace',name:'Portgas D. Ace',alias:'Fire Fist',role:'Pirata',org:'Incontri',group:'Incontri',unlock:130,profile:'Un pirata determinato dal forte legame con la storia di Luffy. La sua scheda evita sviluppi successivi.',tags:'pirata incontri alleato'},
 {id:'law',name:'Trafalgar D. Water Law',alias:'Surgeon of Death',role:'Capitano e medico',org:'Incontri',group:'Incontri',unlock:405,profile:'Un capitano dalla mente strategica, noto per le sue competenze mediche e il suo equipaggio.',tags:'medico capitano alleato incontri'}
]
const wantedSeen=new Set();
let characterSort='saga';
function characterSaga(c){
 const g=SAGA_GROUPS.find(s=>c.unlock>=s.first&&c.unlock<=s.last);
 return g||SAGA_GROUPS[0];
}
function characterOrg(c){return c.org||(c.group?'Incontri':'Ciurma di Cappello di Paglia')}
function characterAliasThreshold(c){return Number.isInteger(c.aliasUnlock)?c.aliasUnlock:c.unlock}
function characterAliasReady(c){return !characterDetailBlocked(c)&&!!c.alias&&!detailBlocked(characterAliasThreshold(c))}
function characterAliasLabel(c){return characterAliasReady(c)?c.alias:c.role}
function characterCollected(c){return !characterBlocked(c)&&(extra.characterFavorites||[]).includes(c.id)}
function characterIsNew(c){return !characterBlocked(c)&&!wantedSeen.has(c.id)&&!characterCollected(c)}
function wantedPosterSrc(c){return '/assets/character-scenes/'+c.id+'.webp'}
function sortedCharacters(){
 const list=CHARACTERS.slice();
 if(characterSort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'it'));
 else list.sort((a,b)=>a.unlock-b.unlock||a.name.localeCompare(b.name,'it'));
 return list;
}
const ACHIEVEMENTS=[
 {id:'first',title:'Prima vela',detail:'Guarda il tuo primo episodio canonico.',icon:'compass',test:()=>watched.size>=1},
 {id:'ten',title:'Prime dieci miglia',detail:'Completa 10 episodi canonici.',icon:'route',test:()=>counts().done>=10},
 {id:'fifty',title:'Esploratore',detail:'Completa 50 episodi canonici.',icon:'map',test:()=>counts().done>=50},
 {id:'hundred',title:'Navigatore',detail:'Completa 100 episodi canonici.',icon:'wheel',test:()=>counts().done>=100},
 {id:'threehundred',title:'Veterano',detail:'Completa 300 episodi canonici.',icon:'anchor',test:()=>counts().done>=300},
 {id:'fivehundred',title:'Rotta oceanica',detail:'Completa 500 episodi canonici.',icon:'loot',test:()=>counts().done>=500},
 {id:'thousand',title:'Mille avventure',detail:'Completa 1000 episodi canonici.',icon:'chest',test:()=>counts().done>=1000},
 {id:'east',title:'East Blue completato',detail:'Completa i canonici della prima saga.',icon:'flag',test:()=>allCanon.filter(n=>n<=53).every(n=>watched.has(n))},
 {id:'recoveries',title:'Niente dimenticato',detail:'Completa tutti i recuperi dal live action.',icon:'complete',test:()=>recoverData.every(([r])=>range(r).filter(n=>!filler.has(n)).every(n=>watched.has(n)))},
 {id:'fivefavorites',title:'Collezionista',detail:'Aggiungi cinque episodi ai preferiti.',icon:'loot',test:()=>extra.favorites.length>=5},
 {id:'threenotes',title:'Diario di bordo',detail:'Scrivi tre note personali.',icon:'map',test:()=>Object.values(extra.notes).filter(x=>String(x).trim()).length>=3}
];
function spoilerHorizon(){return Math.max(Math.min(start,BASE_MAX),...watched,0)}
/* Pacchetto D: anti-spoiler a 3 livelli.
   none (Nessuno) = niente spoiler: titoli, nomi e dettagli futuri nascosti.
   light (Leggero) = titoli e nomi visibili, sinossi/dettagli futuri nascosti.
   full (Completi) = tutto visibile.
   Predefinito prudente: none. La vecchia impostazione on/off viene migrata
   senza perdere dati; extra.spoiler resta sincronizzato per backup/cloud. */
const SPOILER_LEVELS={none:'Nessuno',light:'Leggero',full:'Completi'};
function spoilerLevel(){return ['none','light','full'].includes(extra.spoilerLevel)?extra.spoilerLevel:(extra.spoiler===false?'full':'none')}
function setSpoilerLevel(level){
 if(!SPOILER_LEVELS[level])return;
 extra.spoilerLevel=level;extra.spoiler=level!=='full';
 extra.settingsUpdatedAt=Date.now();saveExtra();render();
 toast('Protezione spoiler: '+SPOILER_LEVELS[level]);
}
const revealedSpoilers=new Set();
function spoilerRevealed(key){return revealedSpoilers.has(key)}
function blocked(n){return spoilerLevel()==='none'&&n>spoilerHorizon()&&!revealedSpoilers.has('ep:'+n)}
function detailBlocked(n){return spoilerLevel()!=='full'&&n>spoilerHorizon()&&!revealedSpoilers.has('ep:'+n)}
function sagaBlocked(first){return spoilerLevel()==='none'&&first>spoilerHorizon()&&!revealedSpoilers.has('saga:'+first)}
function characterBlocked(c){return spoilerLevel()==='none'&&c.unlock>spoilerHorizon()&&!revealedSpoilers.has('char:'+c.id)}
function characterDetailBlocked(c){return spoilerLevel()!=='full'&&c.unlock>spoilerHorizon()&&!revealedSpoilers.has('char:'+c.id)}
function spoilerName(n,s){return blocked(n)?'Isola inesplorata':s}
function spoilerLevelMarkup(){
 const level=spoilerLevel();
 const desc={none:'Niente spoiler: titoli, nomi di saghe e personaggi e dettagli oltre il tuo punto sono nascosti.',light:'Titoli e nomi visibili, ma sinossi e dettagli oltre il tuo punto restano nascosti.',full:'Tutto visibile, anche oltre il tuo punto della rotta.'}[level];
 return `<div class="spoiler-levels" role="group" aria-label="Livello di protezione spoiler">${Object.entries(SPOILER_LEVELS).map(([value,label])=>`<button type="button" class="button small ${level===value?'primary':'secondary'}" data-action="spoiler-level" data-level="${value}" aria-pressed="${level===value}">${label}</button>`).join('')}</div><small>${desc} Tocca «Mostra comunque» su un singolo elemento per rivelarlo senza cambiare livello. Limite onesto: le illustrazioni delle saghe già raggiunte e i nomi che hai scritto nelle tue note restano visibili.</small>`;
}
function episodeArc(n){return arcData.find(a=>n>=a[1]&&n<=a[2])||['Nuove uscite · saga finale',n,n,'Saga finale']}
function episodeStatus(n){if(n>BASE_MAX)return releaseByNumber(n)?.classification||'unverified';return filler.has(n)?'filler':MIXED_REVIEW_SET.has(n)?'mixed':'canon'}
function usableEpisodeTitle(value,n){
 const title=typeof value==='string'?value.trim():'';
 if(!title||/^(?:navigazione|navigation|curiosit[aà]|note|notes|differenze\s+(?:fra|tra)\s+manga\s+e\s+anime\s*=?|site\s+navigation)$/i.test(title))return 'Episodio '+n;
 return title;
}
function epInfo(n){const arc=episodeArc(n),edit=extra.catalogOverride[n]||{},base=catalog[n]||{},released=n>BASE_MAX?releaseByNumber(n):null;
 const summary=edit.summary||base.summary||released?.summary||null,chapter=edit.chapter||base.chapter||released?.chapter||null;
 return {n,title:usableEpisodeTitle(edit.title||base.title||released?.title,n),arc:arc[0],saga:arc[3],chapter,chapterDetails:base.chapterDetails||released?.chapterDetails||[],chapterStatus:base.chapterStatus||released?.chapterStatus||null,duration:edit.duration||base.duration||released?.duration||null,summary,summaryStatus:base.summaryStatus||released?.summaryStatus||null,summaryLanguage:base.summaryLanguage||released?.summaryLanguage||null,source:base.source||released?.source||null,titleSource:base.titleSource||released?.titleSource||null,summarySource:base.summarySource||released?.summarySource||null,chapterSource:base.chapterSource||released?.chapterSource||null,editorialSource:base.editorialSource||released?.editorialSource||edit.source||null,verifiedAt:base.verifiedAt||released?.verifiedAt||null,status:episodeStatus(n),aired:base.aired||released?.aired||null,editoriallyReviewed:!!(base.editorialSource?.url||base.summarySource?.url||base.chapterSource?.url||released?.summarySource?.url||released?.chapterSource?.url||edit.source?.url)};
}
function epStatusLabel(s){return s==='filler'?'Filler':s==='mixed'?'Misto':s==='unverified'?'Da verificare':'Nel percorso'}
function sectionHeader(title,description){return `<div class="section-header"><div><h2>${title}</h2><p>${description}</p></div></div>`}
function catalogCoverage(){const rows=Object.values(catalog);return {total:BASE_MAX,titles:rows.filter(e=>e.title&&usableEpisodeTitle(e.title,0)!=='Episodio 0').length,chapters:rows.filter(e=>e.chapter).length,summaries:rows.filter(e=>e.summary||e.hasSummary).length}}

function episodeView(){let items=availableEpisodeNumbers(),query=episodeQuery.toLocaleLowerCase('it').trim();
 if(episodeFilter==='canon')items=items.filter(n=>n<=BASE_MAX?!filler.has(n):confirmedForRoute(releaseByNumber(n)||{}));
 if(episodeFilter==='filler')items=items.filter(n=>filler.has(n));
 if(episodeFilter==='mixed')items=items.filter(n=>episodeStatus(n)==='mixed');
 if(episodeFilter==='unverified')items=items.filter(n=>episodeStatus(n)==='unverified');
 if(episodeFilter==='unwatched')items=items.filter(n=>allCanon.includes(n)&&!watched.has(n));
 if(episodeFilter==='watched')items=items.filter(n=>watched.has(n));
 if(episodeFilter==='favorites')items=items.filter(n=>extra.favorites.includes(n));
 if(episodeSaga!=='all'){const g=SAGA_GROUPS.find(g=>g.name===episodeSaga);if(g)items=items.filter(n=>n>=g.first&&(n<=g.last||(g.name==='Saga finale'&&n>BASE_MAX)))}
 if(query)items=items.filter(n=>{if(blocked(n))return String(n)===query;const ep=epInfo(n);return /^\d+$/.test(query)?n===Number(query):String(n).includes(query)||ep.arc.toLowerCase().includes(query)||ep.saga.toLowerCase().includes(query)||ep.title.toLowerCase().includes(query)||String(ep.chapter||'').toLowerCase().includes(query)});
 const count=items.length,shown=items.slice(0,episodePage*PAGE_SIZE),next=getNext();
 return `${watchSessionPanel()}<div class="section-shell">${sectionHeader('Guida agli episodi','Cerca per numero o arco. Qui trovi anche le nuove puntate, insieme alle altre.')}${typeof newEpisodesMarkup==='function'?newEpisodesMarkup():''}
 <div class="episode-jump"><label for="jump-episode">Vai all’episodio</label><input id="jump-episode" type="number" min="1" max="${MAX}" placeholder="es. 92" inputmode="numeric"><button class="button small primary" data-action="jump-episode">Apri</button><button class="button small secondary" data-action="filter-unwatched">Solo da vedere</button></div>
 <div class="episode-filters"><label class="search-box">${icon('search')}<input id="episode-search" type="search" autocomplete="off" placeholder="Numero, titolo o arco…" value="${cleanText(episodeQuery)}"></label>
 <label>Tipo<select id="episode-filter"><option value="canon" ${episodeFilter==='canon'?'selected':''}>Percorso senza filler</option><option value="all" ${episodeFilter==='all'?'selected':''}>Tutti</option><option value="filler" ${episodeFilter==='filler'?'selected':''}>Filler</option><option value="mixed" ${episodeFilter==='mixed'?'selected':''}>Misti</option><option value="unverified" ${episodeFilter==='unverified'?'selected':''}>Uscite da verificare</option><option value="unwatched" ${episodeFilter==='unwatched'?'selected':''}>Da vedere</option><option value="watched" ${episodeFilter==='watched'?'selected':''}>Già visti</option><option value="favorites" ${episodeFilter==='favorites'?'selected':''}>Preferiti</option></select></label>
 <label>Saga<select id="episode-saga"><option value="all">Tutte le saghe</option>${SAGA_GROUPS.map(g=>`<option value="${cleanText(g.name)}" ${episodeSaga===g.name?'selected':''}>${sagaBlocked(g.first)?'Isola inesplorata (ep. '+g.first+'–'+g.last+')':cleanText(g.name)}</option>`).join('')}</select></label></div>
 <div class="episode-bulk" aria-label="Segna più episodi">
  <div class="episode-bulk-range">
   <b>Segna un blocco</b>
   <label class="episode-bulk-field">Da<input id="bulk-from" type="number" min="1" max="${MAX}" inputmode="numeric" placeholder="1" aria-label="Episodio iniziale"></label>
   <label class="episode-bulk-field">A<input id="bulk-to" type="number" min="1" max="${MAX}" inputmode="numeric" placeholder="${MAX}" aria-label="Episodio finale"></label>
   <button class="button small primary" data-action="bulk-mark-watched">Segna visti</button>
   <button class="button small secondary" data-action="bulk-mark-unwatched">Da vedere</button>
  </div>
  <button class="button small ${episodeSelectMode?'primary':'secondary'}" data-action="episode-select-mode" aria-pressed="${episodeSelectMode}">${episodeSelectMode?'Chiudi selezione':'Selezione multipla'}</button>
 </div>
 ${episodeSelectMode?`<div class="episode-bulk-bar" role="toolbar" aria-label="Azioni selezione">
  <span><b>${episodeSelected.size}</b> selezionati</span>
  <button class="button small secondary" data-action="bulk-select-visible">Visibili</button>
  <button class="button small primary" data-action="bulk-selected-watched" ${episodeSelected.size?'':'disabled'}>Segna visti</button>
  <button class="button small secondary" data-action="bulk-selected-unwatched" ${episodeSelected.size?'':'disabled'}>Da vedere</button>
  <button class="button small secondary" data-action="bulk-select-clear" ${episodeSelected.size?'':'disabled'}>Svuota</button>
 </div>`:''}
 <div class="result-hint">${count} risultati · ${Math.min(shown.length,count)} mostrati <button class="inline-link" data-action="go-next">${icon('play')} Prossimo: ${next||'completato'}</button></div>
 <div class="episode-list ${episodeSelectMode?'is-selecting':''}">${shown.map(n=>episodeListItem(n)).join('')||'<div class="empty">Nessun episodio trovato. <button class="button small secondary" data-action="clear-episode-filters">Mostra tutti gli episodi</button></div>'}</div>
 ${shown.length<count?`<button class="button secondary show-more" data-action="episodes-more">Carica altri episodi (${count-shown.length} rimasti)</button>`:''}
 </div>`}
function episodeListItem(n){const x=epInfo(n),lock=blocked(n),fave=extra.favorites.includes(n),done=watched.has(n),status=x.status;
 const titleLabel=lock?`Episodio ${n}`:(x.title&&x.title!==`Episodio ${n}`?cleanText(x.title):`Episodio ${n}`);
 const selected=episodeSelected.has(n);
 const markable=status!=='filler'&&status!=='unverified';
 const selectBtn=episodeSelectMode
  ?`<button class="ep-select-check ${selected?'is-on':''}" type="button" data-action="episode-select-one" data-ep="${n}" aria-pressed="${selected}" aria-label="${selected?'Deseleziona':'Seleziona'} episodio ${n}" ${markable?'':'disabled'}>${selected?'☑':'☐'}</button>`
  :'';
 return `<article class="ep-list-item ${done?'is-done':''} ${status==='filler'?'is-filler':''} ${selected?'is-selected':''}">${selectBtn}<div class="ep-list-num">${n}</div><div class="ep-list-copy"><b>${titleLabel}</b><span>${lock?'Contenuti protetti':cleanText(x.arc)} · <span class="ep-tag ${status}">${epStatusLabel(status)}</span>${!detailBlocked(n)&&x.chapter?` · Cap. ${cleanText(x.chapter)}`:''}${(!x.title||x.title===`Episodio ${n}`)?` · <em class="ep-missing">titolo da catalogare</em>`:''}</span></div><div class="ep-list-actions"><button class="icon-action ${fave?'selected':''}" aria-label="${fave?'Rimuovi dai':'Aggiungi ai'} preferiti episodio ${n}" data-action="favorite" data-ep="${n}">★</button><button class="icon-action ${done?'selected':''}" aria-label="${done?'Segna da vedere':'Segna visto'} episodio ${n}" data-action="episode" data-ep="${n}" ${!markable||episodeSelectMode?'disabled title="'+(episodeSelectMode?'Usa la selezione multipla':'Non inserito nel percorso verificato')+'"':''}>${done?'✓':'○'}</button>${!episodeSelectMode&&detailBlocked(n)?`<button class="mini-detail spoiler-reveal" data-action="spoiler-reveal" data-reveal="ep:${n}">Mostra comunque</button>`:''}${episodeSelectMode?'':`<button class="mini-detail" data-action="detail" data-ep="${n}" aria-label="Apri scheda episodio ${n}">Scheda ›</button>`}${!episodeSelectMode&&markable?`<button class="mini-detail ep-until" data-action="bulk-mark-until" data-ep="${n}" aria-label="Segna visti fino all’episodio ${n}">Fino a qui</button>`:''}</div></article>`}
function legalWatchMarkup(n){
 const links=[
  ['Crunchyroll','https://www.crunchyroll.com/it/search?q=One%20Piece'],
  ['Netflix','https://www.netflix.com/search?q=One%20Piece']
 ];
 return `<section class="legal-watch" aria-label="Guarda legalmente episodio ${n}"><b>▶ Guarda legalmente</b><p>Apri una piattaforma ufficiale e cerca l’episodio ${n}. La disponibilità può cambiare per piattaforma e Paese.</p><div class="legal-watch-links">${links.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Guarda One Piece episodio ${n} su ${label} (si apre in una nuova scheda)">${label} ↗</a>`).join('')}</div></section>`;
}
function episodeDetail(n){routeModalOpened('episode',n);const request=++detailRequest;if(n<=BASE_MAX&&!catalogDetailsLoaded)ensureCatalogDetails().then(ok=>{if(ok&&request===detailRequest&&document.querySelector('.episode-detail'))episodeDetail(n)});
 const x=epInfo(n),lock=blocked(n),detailLock=detailBlocked(n),fav=extra.favorites.includes(n),rate=Number(extra.ratings[n]||0),text=extra.noteDrafts[n]??String(extra.notes[n]||''),done=watched.has(n);
 const defaultP=detailLock?'Sinossi nascosta dalla protezione spoiler («'+SPOILER_LEVELS[spoilerLevel()]+'»). Tocca «Mostra comunque» per vedere solo questo episodio.':x.summary||(n<=BASE_MAX&&!catalogDetailsLoaded?'Carico la sinossi e le fonti…':(x.summaryStatus==='missing-source-section'?'La scheda italiana non riporta una sinossi disponibile.':'Sinossi non ancora verificata nel catalogo. Puoi registrare qui le tue note personali.'));
 const chapterLabel=detailLock?'Nascosto':x.chapter?cleanText(x.chapter):x.chapterStatus==='no-manga-mapping'?'Nessun capitolo manga mappato':'Da verificare';
 const safeSourceUrl=url=>/^https:\/\/(?:onepiece\.fandom\.com|myanimelist\.net|www\.crunchyroll\.com)\/[^\s]+$/i.test(String(url||''));
 const sourceLinks=[['Titolo',x.source],['Sinossi',x.summarySource],['Capitoli',x.chapterSource]].filter(([,source])=>!detailLock&&safeSourceUrl(source?.url));
 const sourceMarkup=sourceLinks.length?`<div class="episode-source-links">${sourceLinks.map(([label,source])=>`<a href="${cleanText(source.url)}" target="_blank" rel="noopener noreferrer">${label} · ${cleanText(source.provider||'Fonte')}</a>`).join('')}</div>`:'';
 const chapterItems=!detailLock&&Array.isArray(x.chapterDetails)?x.chapterDetails.slice(0,12).map(item=>{const label=`Cap. ${item.chapter}${item.pages?` · pp. ${cleanText(item.pages)}`:''}`;return safeSourceUrl(item.url)?`<a href="${cleanText(item.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:`<span>${label}</span>`}).join(''):'';
 modal(`<div class="episode-detail"><span class="eyebrow">SCHEDA DELL’EPISODIO</span><h3>${lock?'Episodio '+n:cleanText(x.title)}</h3><div class="detail-sub">Episodio ${n} · ${lock?'Saga nascosta':cleanText(x.arc)}</div><span class="ep-tag ${x.status}">${epStatusLabel(x.status)}</span><p>${cleanText(defaultP)}</p>
 ${detailLock?`<button class="button secondary small spoiler-reveal" data-action="spoiler-reveal" data-reveal="ep:${n}">Mostra comunque questo episodio</button>`:''}<div class="detail-source">Capitoli manga: <b>${chapterLabel}</b> · Durata: <b>${x.duration?cleanText(x.duration):'Da verificare'}</b>${!detailLock&&x.aired?' · Uscita in Giappone: <b>'+(typeof formatItalianDate==='function'?formatItalianDate(x.aired):cleanText(x.aired))+'</b>':''} · ${x.source?'Fonte titolo: '+cleanText(x.source.provider||'Catalogo terzo'):'Metadati del titolo da verificare.'}</div>
 ${chapterItems?`<div class="chapter-details"><b>Pagine adattate nel manga</b><div>${chapterItems}</div></div>`:''}${sourceMarkup}
 ${legalWatchMarkup(n)}
 <div class="detail-actions"><button class="button small ${done?'secondary':'primary'}" data-action="detail-watch" data-ep="${n}" ${x.status==='filler'||x.status==='unverified'?'disabled':''}>${done?'✓ Già visto · annulla':'✓ Segna come visto'}</button>${x.status==='filler'||x.status==='unverified'?'':`<button class="button primary small" data-action="detail-watch-continue" data-ep="${n}">${done?'Continua al successivo':'Segna visto e continua'}</button><button class="button secondary small" data-action="bulk-mark-until" data-ep="${n}">Segna tutti fino a qui</button>`}<button class="button secondary small" data-action="favorite" data-ep="${n}">${fav?'★ Nei preferiti':'☆ Preferito'}</button></div>
 <div class="rating-group" role="group" aria-label="La tua valutazione">Valutazione personale ${[1,2,3,4,5].map(k=>`<button class="rate-star ${rate>=k?'selected':''}" data-action="rate" data-ep="${n}" data-score="${k}" aria-label="${k} stelle">★</button>`).join('')}</div>
 <label class="note-label">Note private <textarea id="detail-notes" data-ep="${n}" maxlength="2500" rows="4" placeholder="Scrivi una nota personale. Viene salvata su questo dispositivo.">${cleanText(text)}</textarea></label><small id="draft-status" role="status">${Object.hasOwn(extra.noteDrafts,n)?"Bozza ripristinata":"Le modifiche vengono salvate in bozza."}</small><div class="modal-buttons"><button class="button secondary" data-action="modal-cancel">Chiudi</button><button class="button primary" data-action="note-save" data-ep="${n}">Salva note</button></div></div>`)}
/* Interactive Grand Line Atlas — in-memory selection only (no LocalStorage). */
let selectedMapFirst=null;
/* Positions are % of the stage; keep inset so media+label never clip the frame. */
/* v30.2 hardening: pack 11×44px targets inside stage (no overflow clip); pin centers ≥44px on 320. */
const ATLAS_ISLAND_POS=[
 {x:10,y:80},{x:26,y:46},{x:38,y:11},{x:30,y:68},{x:54,y:21},
 {x:44,y:50},{x:60,y:86},{x:70,y:39},{x:77,y:11},{x:82,y:54},{x:86,y:28}
];
const ATLAS_ROUTE_PATH='M10 80 C18 60, 22 50, 26 46 S32 22, 38 11 S34 48, 30 68 S42 36, 54 21 S48 40, 44 50 S52 72, 60 86 S65 54, 70 39 S74 18, 77 11 S80 40, 82 54 S84 38, 86 28';
const ATLAS_ROUTE_ART=[2,5,4,6,2,5,3,1,4,6,2];
function sagaProgress(g){
 const ns=allCanon.filter(n=>n>=g.first&&n<=g.last);
 const done=ns.filter(n=>watched.has(n)).length;
 const pct=ns.length?Math.round(done/ns.length*100):0;
 return {ns,done,total:ns.length,pct};
}
function sagaStatus(g,pct,here){
 if(pct===100)return 'completed';
 if(here||pct>0)return 'active';
 return 'explore';
}
function sagaStatusLabel(status){
 return status==='completed'?'Completata':status==='active'?'In corso':'Da esplorare';
}
function resolveSelectedMap(horizon,next){
 if(selectedMapFirst!=null){
  const g=SAGA_GROUPS.find(s=>s.first===selectedMapFirst);
  if(g&&!sagaBlocked(g.first))return g.first;
 }
 if(next){
  const current=SAGA_GROUPS.find(s=>next>=s.first&&next<=s.last);
  if(current&&!sagaBlocked(current.first))return current.first;
 }
 const firstOpen=SAGA_GROUPS.find(s=>!sagaBlocked(s.first));
 return firstOpen?firstOpen.first:null;
}
function atlasPanelMarkup(g,horizon,next){
 if(!g)return `<aside class="gl-atlas-panel" id="atlas-panel" aria-live="polite"><div class="gl-atlas-panel-empty">${art('compass','gl-atlas-panel-art')}<b>Scegli un’isola</b><p>Tocca una tappa sulla Rotta Maggiore per aprire il diario di navigazione.</p></div></aside>`;
 const lock=sagaBlocked(g.first);
 const {done,total,pct}=sagaProgress(g);
 const here=!!next&&next>=g.first&&next<=g.last;
 const status=lock?'locked':sagaStatus(g,pct,here);
 const title=lock?'Isola inesplorata':cleanText(g.name);
 const desc=lock?'La modalità antispoiler protegge questa tappa finché non avanzi sulla rotta.':cleanText(g.description);
 const meta=lock?'Protetta dagli spoiler':`Ep. ${g.first}–${g.last} · ${done}/${total} · ${pct}%`;
 const nextInSaga=lock?null:allCanon.find(n=>n>=g.first&&n<=g.last&&!watched.has(n));
 return `<aside class="gl-atlas-panel is-${status}" id="atlas-panel" aria-live="polite">
  <div class="gl-atlas-panel-art-wrap"><img class="gl-atlas-panel-scene" src="/assets/${g.icon}" alt="" loading="lazy" decoding="async"><span class="gl-atlas-panel-stamp">${here?'◎ QUI':String(SAGA_GROUPS.indexOf(g)+1).padStart(2,'0')}</span></div>
  <div class="gl-atlas-panel-copy">
   <span class="gl-atlas-kicker">DIARIO DI NAVIGAZIONE</span>
   <h3>${title}</h3>
   <p>${desc}</p>
   <div class="gl-atlas-meta"><span>${meta}</span>${lock?'':`<span class="gl-atlas-status is-${status}">${sagaStatusLabel(status)}</span>`}</div>
   ${lock?'':`<div class="gl-atlas-track" aria-hidden="true"><i style="width:${pct}%"></i></div>`}
   <div class="gl-atlas-panel-actions">
    ${lock?`<button class="button secondary small spoiler-reveal" data-action="spoiler-reveal" data-reveal="saga:${g.first}">Mostra comunque questa isola</button>`:`<button class="button primary small" data-action="map-open-episodes" data-first="${g.first}">${art('episode','button-art')} Apri episodi</button>
    <button class="button secondary small" data-action="map-open-arc" data-first="${g.first}">${art('route','button-art')} ${nextInSaga?`Continua · ep. ${nextInSaga}`:'Apri sulla rotta'}</button>`}
   </div>
  </div>
 </aside>`;
}
function newMapStop(){
 const recent=weeklyEpisodes.filter(confirmedForRoute);if(!recent.length)return '';
 const remaining=recent.filter(e=>!watched.has(e.number)).length;
 const locked=blocked(recent[0].number);
 return `<button class="map-stop map-stop-new gl-atlas-latest ${locked?'fogged':''}" data-action="open-latest" ${locked?'disabled aria-disabled="true"':''} aria-label="${locked?'Rotta ancora inesplorata':'Nuove uscite con fonte editoriale'}">
   <span class="map-stop-number">★</span><img src="/assets/route-6.webp" alt="" loading="lazy" decoding="async"><span class="map-stop-body"><b>${locked?'Rotta inesplorata':'Nuove uscite documentate'}</b><small>${recent.length} nuove puntate · ${remaining} da guardare</small><span class="mini-track"><i style="width:${recent.length?(recent.length-remaining)/recent.length*100:0}%"></i></span></span>
  </button>`;
}
function mapView(){
 const horizon=spoilerHorizon(),next=getNext(),voyage=counts().percent;
 selectedMapFirst=resolveSelectedMap(horizon,next);
 const selected=SAGA_GROUPS.find(g=>g.first===selectedMapFirst)||null;
 const islands=SAGA_GROUPS.map((g,i)=>{
  const {done,total,pct}=sagaProgress(g);
  const lock=sagaBlocked(g.first);
  const here=!!next&&next>=g.first&&next<=g.last;
  const status=lock?'locked':sagaStatus(g,pct,here);
  const selectedCls=selectedMapFirst===g.first?'is-selected':'';
  const pos=ATLAS_ISLAND_POS[i]||{x:10+i*8,y:50};
  const label=lock?'Isola inesplorata':cleanText(g.name);
  const routeArt=`/assets/route-${ATLAS_ROUTE_ART[i%ATLAS_ROUTE_ART.length]}.webp`;
  return `<button type="button" class="gl-island map-stop ${selectedCls} is-${status} ${here?'you-are-here':''} ${lock?'fogged':''}" style="--ix:${pos.x}%;--iy:${pos.y}%" data-action="map-select" data-first="${g.first}" ${lock?'aria-disabled="true" title="Tappa protetta dagli spoiler"':''} aria-pressed="${selectedMapFirst===g.first?'true':'false'}" aria-label="${label}${lock?'':`, episodi ${g.first}-${g.last}, ${pct}%`}">
   <span class="gl-island-pin" aria-hidden="true">${here?'◎':String(i+1).padStart(2,'0')}</span>
   <span class="gl-island-media"><img src="${routeArt}" alt="" loading="lazy" decoding="async"><img class="gl-island-badge" src="/assets/${g.icon}" alt="" loading="lazy" decoding="async"></span>
   <span class="gl-island-label"><b>${label}</b><small>${lock?'Protetta':`${pct}% · ${done}/${total}`}</small></span>
  </button>`;
 }).join('');
 return `<div class="section-shell gl-atlas-shell">${sectionHeader('Atlante della Rotta Maggiore','Esplora le isole della Grand Line, segui il Log Pose e apri gli episodi della tappa scelta.')}
 <div class="gl-atlas map-board" aria-label="Atlante interattivo della Grand Line">
  <div class="gl-atlas-top"><div><span class="gl-atlas-kicker">LA ROTTA DEL NAVIGATORE</span><strong>Grand Line · Archipelago</strong></div><div class="gl-atlas-voyage" aria-label="Progresso complessivo ${voyage} percento"><span class="gl-log-pose-dial gl-atlas-dial" style="--gl-pose:${voyage}%" aria-hidden="true"></span><span>${voyage}% del viaggio</span></div></div>
  <div class="gl-atlas-layout">
   <div class="gl-atlas-stage">
    <div class="gl-atlas-sea" aria-hidden="true"></div>
    <svg class="gl-atlas-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
     <path class="gl-atlas-route-line" d="${ATLAS_ROUTE_PATH}"/>
     <path class="gl-atlas-route-dash" d="${ATLAS_ROUTE_PATH}"/>
    </svg>
    <div class="gl-atlas-islands">${islands}</div>
    <div class="gl-atlas-compass map-compass" aria-hidden="true">${art('compass')}</div>
   </div>
   ${atlasPanelMarkup(selected,horizon,next)}
  </div>
  <div class="gl-atlas-rail" aria-label="Elenco tappe">${SAGA_GROUPS.map((g,i)=>{const lock=sagaBlocked(g.first);const here=!!next&&next>=g.first&&next<=g.last;const {pct}=sagaProgress(g);return `<button type="button" class="gl-atlas-rail-item ${selectedMapFirst===g.first?'is-selected':''} ${lock?'fogged':''} ${here?'you-are-here':''}" data-action="map-select" data-first="${g.first}" ${lock?'aria-disabled="true"':''}>${here?'◎':String(i+1).padStart(2,'0')} <span>${lock?'Isola inesplorata':cleanText(g.name)}</span> <em>${lock?'?':pct+'%'}</em></button>`}).join('')}${newMapStop()}</div>
  <div class="map-bottom gl-atlas-footnote">${art('spyglass')} <span>Atlante tematico della Rotta Maggiore: non è una cartografia ufficiale del mondo di One Piece.</span></div>
 </div>
 </div>`;
}
const v22FeaturedCharacters=['nami','usopp','sanji','chopper'];
const v22PortraitIds=new Set(['luffy','zoro','nami','usopp','sanji','chopper','robin','franky','brook','jinbe']);
const v22RoleIcons={luffy:'flag',zoro:'anchor',nami:'compass',usopp:'spyglass',sanji:'treasure',chopper:'complete',robin:'map',franky:'wheel',brook:'flag',jinbe:'wheel',ace:'flag',law:'complete'};
function characterPortrait(c,locked=false,large=false){
 if(locked)return `<span class="character-portrait portrait-sealed${large?' portrait-large':''}" aria-hidden="true"></span>`;
 const scene=v22PortraitIds.has(c.id)?'/assets/anime-v22-portraits/'+c.id+'.webp':'/assets/character-scenes/'+c.id+'.webp';
 const loading=v22FeaturedCharacters.includes(c.id)?'eager':'lazy';
 return `<img class="character-portrait${large?' portrait-large':''}" src="${scene}?v=22-anime" alt="${cleanText('Ritratto illustrato di '+c.name)}" loading="${loading}" decoding="async">`;
}
let characterQuery='',characterFilter='all';
function toggleCharacterFavorite(id){
 const c=CHARACTERS.find(p=>p.id===id);
 if(!c||characterBlocked(c))return false;
 const old=new Set(extra.characterFavorites||[]);
 if(old.has(id))old.delete(id);else old.add(id);
 extra.characterFavorites=[...old];
 extra.characterFavoriteEdits[id]={value:old.has(id),at:Date.now()};
 saveExtra();return old.has(id);
}
function applyCharacterFilters(){
 const area=document.querySelector('.wanted-section, .character-section');if(!area)return;
 const q=characterQuery.toLocaleLowerCase('it').trim();
 let visible=0;
 for(const card of area.querySelectorAll('.wanted-poster, .char-card')){
  const locked=card.dataset.locked==='true';
  const id=card.dataset.id||'';
  const favorite=!!id&&(extra.characterFavorites||[]).includes(id);
  const group=card.dataset.group||'';
  // Filtri crew/encounters: solo poster sbloccati (i sigillati non espongono il gruppo).
  const eligible=characterFilter==='all'||characterFilter==='discovered'&&!locked||characterFilter==='locked'&&locked||characterFilter==='favorites'&&favorite||characterFilter==='crew'&&!locked&&group==='crew'||characterFilter==='encounters'&&!locked&&group==='encounters';
  const searchHay=card.dataset.search||'';
  const ok=eligible&&(!q||(!locked&&!!id&&searchHay.includes(q)));
  card.hidden=!ok;if(ok)visible++;
 }
 const count=area.querySelector('#character-match-count');if(count)count.textContent=`${visible} ${visible===1?'manifesto trovato':'manifesti trovati'}`;
 const empty=area.querySelector('.character-no-results');if(empty)empty.hidden=visible>0;
}
function wantedPosterMarkup(c,i){
 const locked=characterBlocked(c);
 const collected=characterCollected(c);
 const isNew=characterIsNew(c);
 const saga=characterSaga(c);
 const group=c.group?'encounters':'crew';
 const aliasLabel=characterAliasLabel(c);
 const aliasForSearch=characterAliasReady(c)?c.alias:'';
 const searchable=locked?'':`${c.name} ${aliasForSearch} ${c.role} ${characterOrg(c)} ${saga.name} ${c.tags}`.toLocaleLowerCase('it');
 const stamp=locked?'???':collected?'ARCHIVIATO':isNew?'NUOVO':'SCOPERTO';
 const face=locked
  ?`<span class="wanted-face wanted-face-sealed" aria-hidden="true"><span class="wanted-seal-mark">?</span></span>`
  :`<span class="wanted-face"><img src="${wantedPosterSrc(c)}" alt="" loading="lazy" decoding="async"></span>`;
 // Locked: attributi DOM neutri — niente id, gruppo, soglia, indice o search leak.
 if(locked){
  return `<article class="wanted-poster is-locked" data-locked="true" data-search="">
  <button type="button" class="wanted-open" data-action="wanted-sealed" aria-label="Manifesto ancora sigillato" title="Manifesto ancora sigillato">
   <span class="wanted-frame">
    <span class="wanted-banner">WANTED</span>
    ${face}
    <span class="wanted-name">????????</span>
    <span class="wanted-alias">Identità nascosta</span>
    <span class="wanted-bounty"><em>DEAD OR ALIVE</em><strong>—</strong></span>
    <span class="wanted-meta">Sigillo Marina</span>
    <span class="wanted-stamp is-locked">${stamp}</span>
   </span>
  </button>
  <button type="button" class="spoiler-reveal wanted-reveal" data-action="spoiler-reveal" data-reveal="char:${c.id}">Mostra comunque</button>
 </article>`;
 }
 return `<article class="wanted-poster ${collected?'is-collected':''} ${isNew?'is-new':''}" data-id="${c.id}" data-group="${group}" data-locked="false" data-search="${cleanText(searchable)}" data-unlock="${c.unlock}">
  <button type="button" class="wanted-open" data-action="character-detail" data-character="${i}" aria-label="Apri il dossier di ${cleanText(c.name)}">
   <span class="wanted-frame">
    <span class="wanted-banner">WANTED</span>
    ${face}
    <span class="wanted-name">${cleanText(c.name)}</span>
    <span class="wanted-alias">${cleanText(aliasLabel)}</span>
    <span class="wanted-bounty"><em>DEAD OR ALIVE</em><strong>TAGLIA NON CATALOGATA</strong></span>
    <span class="wanted-meta">${art(v22RoleIcons[c.id]||'compass','char-role-icon')} ${cleanText(characterOrg(c))} · ${cleanText(saga.name)}</span>
    <span class="wanted-stamp is-${collected?'collected':isNew?'new':'open'}">${stamp}</span>
   </span>
  </button>
  <button type="button" class="wanted-collect ${collected?'is-favorite':''}" data-action="character-star" data-character-id="${c.id}" aria-pressed="${collected}" aria-label="${collected?'Rimuovi':'Archivia'} ${cleanText(c.name)} ${collected?'dalla':'nella'} collezione">★</button>
 </article>`;
}
function characterView(){
 const discovered=CHARACTERS.filter(c=>!characterBlocked(c)).length;
 const lockedCount=CHARACTERS.length-discovered;
 const collectedCount=CHARACTERS.filter(characterCollected).length;
 const pct=CHARACTERS.length?Math.round(discovered/CHARACTERS.length*100):0;
 const ordered=sortedCharacters();
 return `<div class="section-shell character-section wanted-section">
 ${sectionHeader('Wanted Collection','Colleziona i manifesti della Marina e apri i dossier man mano che avanzi sulla Rotta Maggiore.')}
 <div class="wanted-stats" aria-label="Progresso collezione">
  <div><b>${discovered}</b><span>Scoperti</span></div>
  <div><b>${lockedCount}</b><span>Da scoprire</span></div>
  <div><b>${collectedCount}</b><span>Archiviati ★</span></div>
  <div><b>${pct}%</b><span>Collezione</span></div>
 </div>
 <p class="wanted-bounty-note">Le taglie in Berry non sono catalogate in Rotta Canonica: mostriamo solo informazioni già presenti e sicure.</p>
 <div class="character-toolbar wanted-toolbar">
  <label class="character-search" for="character-search"><span aria-hidden="true">⌕</span><input id="character-search" type="search" autocomplete="off" placeholder="Cerca tra gli scoperti…" value="${cleanText(characterQuery)}" aria-label="Cerca personaggi già scoperti"></label>
  <div class="wanted-toolbar-filters">
   <label class="character-filter-label"><span>Filtra</span><select id="character-filter" aria-label="Filtra manifesti"><option value="all" ${characterFilter==='all'?'selected':''}>Tutti</option><option value="crew" ${characterFilter==='crew'?'selected':''}>Ciurma</option><option value="encounters" ${characterFilter==='encounters'?'selected':''}>Incontri</option><option value="discovered" ${characterFilter==='discovered'?'selected':''}>Scoperti</option><option value="locked" ${characterFilter==='locked'?'selected':''}>Da scoprire</option><option value="favorites" ${characterFilter==='favorites'?'selected':''}>Archiviati ★ (${collectedCount})</option></select></label>
   <label class="character-filter-label"><span>Ordina</span><select id="character-sort" aria-label="Ordina manifesti"><option value="saga" ${characterSort==='saga'?'selected':''}>Saga / sblocco</option><option value="name" ${characterSort==='name'?'selected':''}>Nome</option><option value="unlock" ${characterSort==='unlock'?'selected':''}>Episodio soglia</option></select></label>
  </div>
 </div>
 <div class="character-utility"><span id="character-match-count">${CHARACTERS.length} manifesti trovati</span><div class="character-spoiler"><span>${icon('shield')} Spoiler: <b>${SPOILER_LEVELS[spoilerLevel()]}</b></span>${spoilerLevelMarkup()}</div></div>
 <div class="wanted-board character-grid">${ordered.map(c=>wantedPosterMarkup(c,CHARACTERS.indexOf(c))).join('')}</div>
 <div class="character-no-results" hidden><img src="/assets/ui-spyglass.webp" alt=""><strong>Nessun manifesto trovato</strong><p>Prova un nome diverso o modifica il filtro. La ricerca non rivela schede ancora sigillate.</p></div>
 <p class="character-source-note">Manifesti tematici fan-made. L’antispoiler nasconde nome, alias, ritratto e dettagli finché non raggiungi la soglia di episodio.</p>
 </div>`;
}
function characterDetail(i){
 const c=CHARACTERS[i];if(!c)return;
 if(characterBlocked(c)){toast('Manifesto ancora sigillato. Avanza sulla Rotta Maggiore o usa «Mostra comunque».');return;}
 routeModalOpened('character',c.id);wantedSeen.add(c.id);
 const saga=characterSaga(c);
 const collected=characterCollected(c);
 const firstCanon=allCanon.find(n=>n>=c.unlock)||c.unlock;
 const aliasShown=characterAliasReady(c);
 modal(`<div class="wanted-dossier character-detail">
  <div class="wanted-dossier-poster" aria-hidden="true">
   <span class="wanted-banner">WANTED</span>
   <img src="${wantedPosterSrc(c)}" alt="" loading="eager" decoding="async">
   <span class="wanted-dossier-dead">DEAD OR ALIVE</span>
  </div>
  <div class="wanted-dossier-copy detail-profile">
   <span class="eyebrow">DOSSIER DELLA MARINA</span>
   <h3>${cleanText(c.name)}</h3>
   <span class="detail-role">${cleanText(characterAliasLabel(c))}</span>
   ${characterDetailBlocked(c)?`<p>Profilo nascosto dalla protezione spoiler («${SPOILER_LEVELS[spoilerLevel()]}»).</p><button class="button secondary small spoiler-reveal" data-action="spoiler-reveal" data-reveal="char:${c.id}">Mostra comunque questo personaggio</button>`:`<p>${cleanText(c.profile)}</p>`}
   <div class="detail-facts wanted-facts">
    <span>Ruolo</span><b>${cleanText(c.role)}</b>
    ${aliasShown?`<span>Epiteto</span><b>${cleanText(c.alias)}</b>`:''}
    <span>Organizzazione</span><b>${cleanText(characterOrg(c))}</b>
    <span>Saga di riferimento</span><b>${cleanText(saga.name)}</b>
    <span>Soglia antispoiler</span><b>Episodio ${c.unlock}</b>
    <span>Taglia</span><b>Non catalogata</b>
   </div>
   <div class="wanted-dossier-actions">
    <button class="button primary small" data-action="character-star" data-character-id="${c.id}">${collected?'★ In archivio':'☆ Salva in archivio'}</button>
    <button class="button secondary small" data-action="wanted-open-episodes" data-first="${saga.first}">${art('episode','button-art')} Episodi · ${cleanText(saga.name)}</button>
    <button class="button secondary small" data-action="wanted-open-saga" data-first="${saga.first}">${art('map','button-art')} Isola sulla mappa</button>
    <button class="button secondary small" data-action="detail" data-ep="${firstCanon}">Scheda ep. ${firstCanon}</button>
   </div>
   <p class="smallprint">Scheda senza anticipazioni importanti. Ritratto fan-made non ufficiale.</p>
   ${crewTechniquesPanel(c)}
   <div class="modal-buttons"><button class="button primary" data-action="modal-cancel">Torna alla collezione</button></div>
  </div>
 </div>`);
}
function notesSummary(){const rows=Object.entries(extra.notes).filter(([n,t])=>String(t).trim()&&Number(n)>=1&&Number(n)<=CATALOG_LIMIT).sort((a,b)=>Number(b[0])-Number(a[0]));return rows}
function journalView(){const dates=Object.values(extra.watchedAt).filter(s=>typeof s==='string').map(s=>s.slice(0,10)).sort().reverse();const unique=[...new Set(dates)].sort().reverse();const latest=unique[0];const rows=notesSummary();const favorites=extra.favorites.slice().sort((a,b)=>a-b);
 return `<div class="section-shell">${sectionHeader('Diario di bordo','Annota gli episodi, tieni i preferiti e conserva i ricordi del tuo viaggio.')}
 ${Object.keys(extra.noteDrafts).length?`<section class="paper-panel"><h3>Bozze da completare</h3><div class="favorite-chips">${Object.keys(extra.noteDrafts).reverse().map(n=>`<button data-action="detail" data-ep="${n}">Riprendi · Ep. ${n}</button>`).join('')}</div></section>`:''}
 <div class="journal-metrics"><div><b>${Object.keys(extra.watchedAt).length}</b><span>Visioni registrate da questa versione</span></div><div><b>${unique.length}</b><span>Giorni di attività</span></div><div><b>${favorites.length}</b><span>Episodi preferiti</span></div><div><b>${rows.length}</b><span>Note personali</span></div></div>
 <div class="journal-columns"><section class="paper-panel"><h3>${art('map')} Appunti di viaggio</h3>${rows.length?rows.slice(0,12).map(([n,t])=>`<button class="journal-entry" data-action="detail" data-ep="${n}"><b>Ep. ${n}</b><span>${cleanText(String(t).slice(0,180))}</span></button>`).join(''):`<div class="gl-empty"><img src="/assets/atlas/nami.webp" alt="" width="72" height="72" loading="lazy" decoding="async"><p>Ancora nessun appunto. Apri la scheda di un episodio e scrivi la tua prima nota.</p></div>`}<button class="button small secondary" data-tab="episodes">Apri guida episodi</button></section>
 <section class="paper-panel"><h3>${art('loot')} I miei tesori</h3>${favorites.length?`<div class="favorite-chips">${favorites.slice(0,50).map(n=>`<button data-action="detail" data-ep="${n}">★ Ep. ${n}</button>`).join('')}</div>`:`<div class="gl-empty"><img src="/assets/atlas/usopp.webp" alt="" width="72" height="72" loading="lazy" decoding="async"><p>Nessun episodio nei preferiti. Premi ★ accanto a una puntata per aggiungerla.</p></div>`}<div class="journal-date">${latest?'Ultima attività registrata: '+cleanText(latest):'Le date vengono registrate quando segni un nuovo episodio visto.'}</div><button class="button small secondary" data-tab="achievements">Visualizza ricompense</button></section></div>
 </div>`}
function achievementView(){const wins=ACHIEVEMENTS.filter(x=>x.test()).length;return `<div class="section-shell">${sectionHeader('Ricompense del viaggio','Le ricompense sono traguardi simbolici, non premi acquistabili.')}
 <div class="achievement-head">${art('chest')}<div><b>${wins} / ${ACHIEVEMENTS.length}</b><span>Obiettivi conquistati</span></div></div>
 <div class="achievement-grid">${ACHIEVEMENTS.map(a=>{const unlocked=a.test();return `<article class="achievement-card ${unlocked?'earned':''}"><div class="achievement-badge">${art(a.icon)}</div><span>${unlocked?'SBLOCCATO':'DA CONQUISTARE'}</span><h3>${cleanText(a.title)}</h3><p>${cleanText(a.detail)}</p></article>`}).join('')}</div></div>`}
function settingsView(){return `<div class="section-shell">${sectionHeader('Impostazioni di bordo','Personalizza il viaggio e proteggi i tuoi dati.')}
 <div class="settings-columns">
 <section class="paper-panel appearance-lab" aria-label="Personalizza grafica dell'app">
   <div class="appearance-head"><div class="appearance-head-art">${art('compass')}</div><div><span class="appearance-kicker">LA BOTTEGA DEL NAVIGATORE</span><h3>Personalizza l'avventura</h3><p>Cambia direttamente grafica, colori, simboli e animazioni. Ogni scelta viene salvata su questo dispositivo.</p></div></div>
   <div class="scheme-box"><b>🎨 Aspetto</b><div class="scheme-levels" role="group" aria-label="Tema chiaro scuro automatico">${[['light','☀️ Chiaro'],['dark','🌙 Scuro'],['auto','📱 Automatico']].map(([v,l])=>`<button type="button" class="button small ${colorSchemeChoice()===v?'primary':'secondary'}" data-action="color-scheme" data-scheme="${v}" aria-pressed="${colorSchemeChoice()===v}">${l}</button>`).join('')}</div><small>${colorSchemeChoice()==='auto'?'Automatico segue il tuo iPhone: ora è '+(effectiveColorScheme()==='dark'?'scuro':'chiaro')+'.':'Tema '+(colorSchemeChoice()==='dark'?'scuro':'chiaro')+' sempre, finché non lo cambi.'} Lo stile che avevi scelto resta nelle opzioni avanzate qui sotto.</small>
   <b>Dimensione testo</b><div class="scheme-levels" role="group" aria-label="Dimensione testo">${[['normal','Normale'],['large','Grande'],['xlarge','Molto grande']].map(([v,l])=>`<button type="button" class="button small ${extra.textSize===v?'primary':'secondary'}" data-action="text-size" data-size="${v}" aria-pressed="${extra.textSize===v}">${l}</button>`).join('')}</div></div>
   <details class="appearance-advanced"><summary>Opzioni avanzate: stile, simboli, colori e animazioni</summary>
   <div class="appearance-preview" aria-label="Anteprima del tema corrente">
     <span class="preview-rays" aria-hidden="true"></span>
     <span class="preview-icon">${art('chest')}</span><span class="preview-icon">${art('compass')}</span><span class="preview-icon">${art('map')}</span>
     <b>La tua rotta, il tuo stile</b>
   </div>
   <div class="appearance-controls">
     <label class="setting-select">Stile grafico
       <select id="visual-style" aria-label="Stile grafico">
         <option value="anime" ${extra.appearanceStyle==='anime'?'selected':''}>Grande Rotta · pergamene illustrate</option>
         <option value="atlas-grid" ${extra.appearanceStyle==='atlas-grid'?'selected':''}>Atlante · tessere illustrate</option>
         <option value="scenic" ${extra.appearanceStyle==='scenic'?'selected':''}>Anime scenografico · v22</option>
         <option value="ocean" ${extra.appearanceStyle==='ocean'?'selected':''}>Oceano celeste · colori vivaci</option>
         <option value="night" ${extra.appearanceStyle==='night'?'selected':''}>Notte dei pirati · blu profondo</option>
         <option value="classic" ${extra.appearanceStyle==='classic'?'selected':''}>Pergamena classica · tradizionale</option>
       </select>
     </label>
     <label class="setting-select">Simboli e icone
       <select id="visual-symbols" aria-label="Stile delle icone">
         <option value="anime" ${extra.symbolStyle==='anime'?'selected':''}>Anime illustrati · dettagliati</option>
         <option value="vintage" ${extra.symbolStyle==='vintage'?'selected':''}>Emblemi nautici · vintage</option>
         <option value="vector" ${extra.symbolStyle==='vector'?'selected':''}>Simboli essenziali · SVG</option>
       </select>
     </label>
     <label class="setting-select">Palette colori
       <select id="visual-palette" aria-label="Palette colori">
         <option value="coral" ${extra.colorPalette==='coral'?'selected':''}>Rosso avventura</option>
         <option value="sea" ${extra.colorPalette==='sea'?'selected':''}>Blu mare</option>
         <option value="gold" ${extra.colorPalette==='gold'?'selected':''}>Oro del tesoro</option>
         <option value="violet" ${extra.colorPalette==='violet'?'selected':''}>Viola misterioso</option>
         <option value="custom" ${extra.colorPalette==='custom'?'selected':''}>Colore personale</option>
       </select>
     </label>
     <label class="setting-select appearance-color">Scegli un colore preciso
       <input id="visual-accent" type="color" value="${extra.customAccent}" aria-label="Scegli colore personalizzato">
     </label>
     <label class="setting-select">Animazioni
       <select id="visual-motion" aria-label="Intensità animazioni">
         <option value="full" ${extra.animationLevel==='full'?'selected':''}>Anime dinamico · completo</option>
         <option value="soft" ${extra.animationLevel==='soft'?'selected':''}>Movimenti delicati</option>
         <option value="off" ${extra.animationLevel==='off'?'selected':''}>Disattivate</option>
       </select>
     </label>
   </div>
   <div class="appearance-footer"><span>Puoi combinare liberamente stili, simboli e colori.</span><button class="button secondary small" data-action="visual-reset">Ripristina la grafica anime</button></div></details>
 </section>
 <section class="paper-panel"><h3>${art('compass')} Navigazione</h3><div class="setting-item spoiler-setting"><div><b>Protezione spoiler</b>${spoilerLevelMarkup()}</div></div>

 <div class="setting-item"><div><b>Nascondi saghe completate</b><small>Nella Home puoi tenere solo le tappe ancora da finire.</small></div><button class="button small secondary" data-action="hide-completed" aria-pressed="${!!extra.hideCompleted}">${extra.hideCompleted?'Mostra tutte':'Nascondi completate'}</button></div>
 <div class="setting-item"><div><b>Riprendi dal numero</b><small>Non modifica gli episodi già segnati come visti.</small></div><button class="button small secondary" data-action="change-start">Ep. ${start}</button></div></section>
 <section class="paper-panel push-notify-panel"><h3>${art('spyglass')} Notifiche nuovi episodi</h3>
 <p><b>Non serve l’account email.</b> Attiva le notifiche su questo dispositivo per sapere quando esce una nuova puntata.</p>
 <div class="setting-item"><div><b>Avviso all’apertura</b><small>Quando apri l’app, se c’è una puntata nuova rispetto all’ultima volta.</small></div>
 <button class="button small ${extra.notifyNewEpisodes?'primary':'secondary'}" data-action="toggle-new-episode-alerts" aria-pressed="${!!extra.notifyNewEpisodes}">${extra.notifyNewEpisodes?'Attivo':'Disattivo'}</button></div>
 ${typeof pushNotifyPanel==='function'?pushNotifyPanel():'<p class="smallprint">Le notifiche push in background si attivano dal pannello sottostante quando disponibili.</p>'}
 ${nextEpisodeReminderMarkup()}
 <p class="smallprint">Su iPhone: apri l’app dalla schermata Home (PWA), poi consenti le notifiche. L’email di accesso non è necessaria.</p>
 </section>
 <section class="paper-panel"><h3>${art('map')} Promemoria visione</h3><p>Il promemoria compare <b>quando apri l’app</b>, se non guardi episodi da alcuni giorni.</p><label class="setting-select">Ricordamelo dopo<select id="reminder-days">${[0,1,2,3,5,7,14,30].map(d=>`<option value="${d}" ${extra.reminderDays===d?'selected':''}>${d===0?'Disattivato':`${d} giorni`}</option>`).join('')}</select></label><button class="button small secondary" data-action="notification-test">Prova notifica</button><p class="smallprint">Locale, senza email.</p></section>
 ${typeof cloudPanel==='function'?cloudPanel():''}
 <section class="paper-panel"><h3>${art('chest')} Backup</h3><p>Esporta o importa i progressi in qualsiasi momento, anche senza account.</p><div class="row-buttons"><button class="button small primary" data-action="export">Esporta backup</button><button class="button small secondary" data-action="import">Importa backup</button><button class="button small secondary" data-action="share-backup">Condividi</button><button class="button small danger" data-action="reset">Azzera</button></div></section>
 <section class="paper-panel"><h3>${art('episode')} Archivio episodi</h3>${(()=>{const cov=catalogCoverage();return `<p class="smallprint">Catalogo: titoli verificati ${cov.titles} su ${cov.total}, capitoli manga ${cov.chapters} su ${cov.total}, sinossi ${cov.summaries} su ${cov.total}. I dati mancanti restano segnalati nelle schede.</p>`})()}<p>Archivio verificato 1–1155; nuove uscite consultabili fino all’episodio ${MAX}. I titoli, le sinossi e le pagine manga riportano la fonte direttamente nella scheda.</p><button class="button small secondary" data-action="catalog-import">Importa metadati (JSON)</button><p class="smallprint">Le puntate 1156 e successive restano fuori dal percorso canonico finché la classificazione non viene documentata.</p></section>
 ${offlinePanelMarkup()}<section class="paper-panel pwa-install-panel"><h3>${art('map')} Installa su iPhone</h3><ol class="ios-install-steps"><li>Apri Rotta Canonica in <b>Safari</b>, non nel browser interno di un social.</li><li>Tocca <b>Condividi</b> e scegli <b>Aggiungi alla schermata Home</b>.</li><li>Conferma con <b>Aggiungi</b> e apri l’app dalla nuova icona.</li></ol><p>Per l’uso offline, apri una volta l’app con la connessione attiva: la preparazione avviene in sottofondo (peso e limite dichiarati qui sopra). Il feed delle nuove puntate viene aggiornato quando torni online.</p><p class="smallprint">L’accesso email non trasferisce progressi o preferiti tra dispositivi. Per farlo manualmente usa Esporta/Importa backup.</p></section>
 <section class="paper-panel"><h3>${art('compass')} Fonti e attribuzioni</h3><p>I titoli e le sinossi italiane sono tratti dalle schede della community di One Piece Wiki Italia; le corrispondenze capitolo/pagina sono tratte da Template:WC. Le attribuzioni e le revisioni sono conservate nei metadati delle singole schede.</p><p>I contenuti della community Fandom sono disponibili con licenza <b>CC BY-SA 3.0</b>, salvo diversa indicazione. I titoli Jikan/MyAnimeList sono usati solo come fallback quando manca una scheda italiana.</p><div class="attribution-links"><a href="https://onepiece.fandom.com/it/wiki/Episodi_e_film" target="_blank" rel="noopener noreferrer">One Piece Wiki Italia</a><a href="https://onepiece.fandom.com/wiki/Template:WC" target="_blank" rel="noopener noreferrer">Template:WC</a><a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">Licenza CC BY-SA 3.0</a></div><p class="smallprint">Rotta Canonica è un progetto fan non ufficiale e non è affiliato a Eiichirō Oda, Shueisha, Toei Animation o Fandom.</p></section></div></div>`}

/* Sezione Film: separata da anime, manga e THE ONE PIECE.
   Solo annuncio ufficiale, nessuno spoiler aggiuntivo. */
function filmsView(){return `<div class="section-shell"><div class="section-header"><div><h2>Film</h2><p>I film stanno in una sezione a parte: non si mescolano con anime, manga e THE ONE PIECE.</p></div></div>
 <article class="paper-panel film-card">
  <span class="film-badge">Annunciato ufficialmente</span>
  <h3>ONE PIECE FILM GOD VALLEY</h3>
  <p class="film-date"><b>Uscita nei cinema giapponesi: 6 agosto 2027.</b></p>
  <p>Annunciato durante lo stage One Piece di Jump Festa 2027.</p>
  <p>Nel suo messaggio ufficiale del 20 dicembre 2026, Eiichiro Oda ha detto che, una volta lasciato Elbaph, inizierà a disegnare gli sviluppi finali decisi fin dall’inizio della serie.</p>
  <p class="smallprint">Qui trovi solo quanto annunciato ufficialmente, senza spoiler aggiuntivi. La data italiana non è ancora stata annunciata.</p>
  <div class="row-buttons"><a class="button small primary" href="https://www.toei-animation.com/one-piece-film-god-valley-released-date-2027/" target="_blank" rel="noopener noreferrer">Annuncio ufficiale Toei Animation</a></div>
 </article></div>`}
function moreView(){if(isAtlas())return atlasLanding(getNext());return `<div class="section-shell">${sectionHeader('Tutti i servizi','Ogni sezione della tua avventura, sempre a portata di mano.')}
 <div class="more-menu">${toolTile('films','Film','Film separati da anime e manga','episode')}${toolTile('journal','Diario di bordo','Note e preferiti','loot')}${toolTile('characters','Personaggi','Enciclopedia senza spoiler','spyglass')}${toolTile('achievements','Ricompense','Traguardi sbloccabili','chest')}${toolTile('filler','Filler','Episodi fuori rotta','flag')}${toolTile('stats','Progressi','Statistiche del viaggio','progress')}${toolTile('quiz','Quiz','Domande senza spoiler','spyglass')}${toolTile('settings','Impostazioni','Backup e protezione dati','wheel')}</div></div>`}
/* Pacchetto G tappa 2: percorso saghe e statistiche arricchite.
   Solo lettura dei dati esistenti (visti, date di visione, voti,
   preferiti, note): nessun dato eliminato, nessuna nuova chiave. */
function sagaCanonNumbers(g){return allCanon.filter(n=>n>=g.first&&(n<=g.last||(g.name==='Saga finale'&&n>BASE_MAX)))}
function arcCanonNumbers(a){return allCanon.filter(n=>n>=a[1]&&n<=a[2])}
function g2ProgressBar(label,done,total){
 const pct=total?Math.round(done/total*100):100;
 return `<span class="g2-bar" role="progressbar" aria-label="${cleanText(label)}: ${done} di ${total} episodi visti" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="width:${pct}%"></span></span>`;
}
function sagaPathMarkup(){
 const next=getNext(),c=counts();
 const arcs=arcData.map((a,i)=>({a,i})).filter(({a})=>a[1]<=BASE_MAX);
 const nextSaga=next?SAGA_GROUPS.find(g=>next>=g.first&&(next<=g.last||(g.name==='Saga finale'&&next>BASE_MAX))):null;
 const nextLock=next?blocked(next):false;
 const rows=SAGA_GROUPS.map((g,gi)=>{
  const lock=sagaBlocked(g.first);
  const nums=sagaCanonNumbers(g),done=nums.filter(n=>watched.has(n)).length;
  const pct=nums.length?Math.round(done/nums.length*100):100;
  const here=!!next&&nextSaga===g;
  const status=lock?'Protetta dagli spoiler':pct===100?'Completata':here?'Sei qui':done>0?'In corso':'Da esplorare';
  const sagaArcs=arcs.filter(({a})=>a[3]===g.name);
  const arcRows=sagaArcs.map(({a,i})=>{
   const an=arcCanonNumbers(a),ad=an.filter(n=>watched.has(n)).length;
   const aLock=blocked(a[1]);
   const aHere=!!next&&next>=a[1]&&next<=a[2];
   return `<div class="g2-arc-row ${aHere?'is-next':''}">
    <div class="g2-arc-copy"><b>${aHere?'▶ ':''}${cleanText(aLock?'Arco inesplorato':a[0])}</b><small>Ep. ${a[1]}–${a[2]} · ${ad}/${an.length} visti${aHere?' · prossimo passo: ep. '+next:''}</small>${g2ProgressBar(aLock?'Arco protetto':a[0],ad,an.length)}</div>
    ${aLock?`<button type="button" class="button small secondary g2-btn" data-action="spoiler-reveal" data-reveal="ep:${a[1]}">Mostra comunque</button>`:`<button type="button" class="button small secondary g2-btn" data-action="g2-open-arc" data-arc="${i}">Apri arco</button>`}
   </div>`;
  }).join('');
  return `<details class="g2-saga ${here?'is-next':''} ${lock?'is-locked':''}" ${here?'open':''}>
   <summary class="g2-saga-head">
    <span class="g2-saga-badge" aria-hidden="true">${lock?'?':g.emoji}</span>
    <span class="g2-saga-copy"><b>${gi+1}. ${cleanText(lock?'Isola inesplorata':g.name)}${here?' <span class="g2-next-badge">▶ Prossimo passo</span>':''}</b>
    <small>Ep. ${g.first}–${g.last} · ${done}/${nums.length} visti · ${pct}% · ${status}</small>
    ${g2ProgressBar(lock?'Saga protetta':g.name,done,nums.length)}</span>
   </summary>
   <div class="g2-saga-body">
    ${lock?`<p>La protezione spoiler «${SPOILER_LEVELS[spoilerLevel()]}» nasconde nome e archi di questa saga finché non avanzi.</p>
    <div class="g2-actions"><button type="button" class="button small secondary g2-btn" data-action="spoiler-reveal" data-reveal="saga:${g.first}">Mostra comunque questa saga</button></div>`
    :`<p>${cleanText(g.description)}</p>
    <div class="g2-actions">
     <button type="button" class="button small primary g2-btn" data-action="map-open-episodes" data-first="${g.first}">Apri episodi</button>
     <button type="button" class="button small secondary g2-btn" data-action="g2-saga-all" data-first="${g.first}">${done===nums.length&&nums.length?'Rimetti saga da vedere':'Segna saga vista'}</button>
    </div>
    <div class="g2-arc-list">${arcRows}</div>`}
   </div>
  </details>`;
 }).join('');
 return `<section class="paper-panel g2-saga-path" aria-label="Percorso delle saghe">
  <div class="g2-head"><div><span class="g2-kicker">PERCORSO DELLE SAGHE</span>
  <h3>11 saghe · ${arcs.length} archi, in ordine</h3>
  <p>${c.done} di ${c.total} episodi del percorso visti (${c.percent}%). Tocca una saga per vedere i suoi archi.</p></div>
  ${next?`<div class="g2-next-box"><span>▶ Prossimo passo</span><b>Episodio ${next}${nextLock?'':' · '+cleanText(nextSaga?nextSaga.name:'')}</b>
  <button type="button" class="button primary g2-btn g2-go-next" data-action="g2-go-next">Vai al prossimo passo</button></div>`
  :`<div class="g2-next-box"><span>▶ Prossimo passo</span><b>Percorso completato 🎉</b></div>`}
  </div>
  <div class="g2-saga-list">${rows}</div>
 </section>`;
}
function computeVoyageStats(nowMs){
 const now=Number.isFinite(nowMs)?nowMs:Date.now(),DAY=86400000;
 const c=counts();
 const fillerSeen=[...watched].filter(n=>filler.has(n)).length;
 const dated=Object.entries(extra.watchedAt||{})
  .map(([k,v])=>({n:Number(k),t:Date.parse(v)}))
  .filter(x=>Number.isInteger(x.n)&&watched.has(x.n)&&Number.isFinite(x.t)&&x.t<=now);
 const last30=dated.filter(x=>x.t>now-30*DAY).length;
 const last28=dated.filter(x=>x.t>now-28*DAY).length;
 const weeklyAvg=last28/4;
 const months=[];
 for(let i=5;i>=0;i--){
  const d=new Date(now);d.setDate(1);d.setMonth(d.getMonth()-i);
  const y=d.getFullYear(),m=d.getMonth();
  months.push({label:d.toLocaleDateString('it-IT',{month:'short'}),count:dated.filter(x=>{const t=new Date(x.t);return t.getFullYear()===y&&t.getMonth()===m}).length});
 }
 const undated=Math.max(0,c.done-dated.length);
 const ratings=[0,0,0,0,0];let ratingSum=0,ratingCount=0;
 for(const v of Object.values(extra.ratings||{})){
  const r=Math.round(Number(v));
  if(r>=1&&r<=5){ratings[r-1]++;ratingSum+=r;ratingCount++}
 }
 const next=getNext();
 const nextSaga=next?SAGA_GROUPS.find(g=>next>=g.first&&(next<=g.last||(g.name==='Saga finale'&&next>BASE_MAX))):null;
 const sagaRemaining=nextSaga?sagaCanonNumbers(nextSaga).filter(n=>!watched.has(n)).length:0;
 const etaDate=weeklyAvg>0&&c.remaining>0?new Date(now+(c.remaining/weeklyAvg)*7*DAY):null;
 const sagaEtaDate=weeklyAvg>0&&sagaRemaining>0?new Date(now+(sagaRemaining/weeklyAvg)*7*DAY):null;
 return {
  done:c.done,total:c.total,remaining:c.remaining,percent:c.percent,
  fillerTotal:filler.size,fillerSeen,catalogTotal:BASE_MAX,
  watchedHours:c.done*24/60,remainingHours:c.remaining*24/60,
  datedCount:dated.length,undated,last30,weeklyAvg,months,
  ratings,ratingCount,ratingAvg:ratingCount?ratingSum/ratingCount:0,
  favorites:(extra.favorites||[]).length,
  notes:notesSummary().length,
  achievements:ACHIEVEMENTS.filter(a=>a.test()).length,achievementsTotal:ACHIEVEMENTS.length,
  next,nextSaga,sagaRemaining,etaDate,sagaEtaDate,
  sagas:SAGA_GROUPS.map(g=>{const nums=sagaCanonNumbers(g);return{g,done:nums.filter(n=>watched.has(n)).length,total:nums.length,lock:sagaBlocked(g.first)}}),
  arcs:arcData.map((a,i)=>({a,i})).filter(({a})=>a[1]<=BASE_MAX).map(({a,i})=>{const nums=arcCanonNumbers(a);return{a,i,done:nums.filter(n=>watched.has(n)).length,total:nums.length,lock:blocked(a[1])}})
 };
}
function g2Hours(hours){
 if(hours<1)return Math.round(hours*60)+' minuti';
 const h=Math.floor(hours),m=Math.round((hours-h)*60);
 return 'circa '+h+(h===1?' ora':' ore')+(m?' e '+m+' minuti':'');
}
function g2DateLabel(d){return d?d.toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'}):null}
function voyageStatsMarkup(){
 const s=computeVoyageStats();
 const maxMonth=Math.max(1,...s.months.map(m=>m.count));
 const maxRating=Math.max(1,...s.ratings);
 const sagaRows=s.sagas.map(({g,done,total,lock})=>`<div class="g2-stat-row">
   <div class="g2-stat-copy"><b>${cleanText(lock?'Isola inesplorata':g.name)}</b><small>Ep. ${g.first}–${g.last} · ${done}/${total} · ${total?Math.round(done/total*100):100}%</small>${g2ProgressBar(lock?'Saga protetta':g.name,done,total)}</div></div>`).join('');
 const arcRows=s.arcs.map(({a,done,total,lock})=>`<div class="g2-stat-row">
   <div class="g2-stat-copy"><b>${cleanText(lock?'Arco inesplorato':a[0])}</b><small>Ep. ${a[1]}–${a[2]} · ${done}/${total} · ${total?Math.round(done/total*100):100}%</small>${g2ProgressBar(lock?'Arco protetto':a[0],done,total)}</div></div>`).join('');
 return `<section class="paper-panel g2-stats" aria-label="Statistiche del viaggio">
  <span class="g2-kicker">STATISTICHE DEL VIAGGIO</span>
  <h3>I tuoi numeri veri</h3>
  <div class="g2-metric-grid">
   <div class="g2-metric"><b>${s.done}/${s.total}</b><span>Episodi del percorso visti (${s.percent}%)</span></div>
   <div class="g2-metric"><b>${s.remaining}</b><span>Episodi del percorso da vedere</span></div>
   <div class="g2-metric"><b>${s.fillerTotal}</b><span>Filler esclusi dal percorso</span></div>
   <div class="g2-metric"><b>${s.catalogTotal}</b><span>Episodi nel catalogo</span></div>
   <div class="g2-metric"><b>${g2Hours(s.watchedHours)}</b><span>Tempo guardato (stima: circa 24 minuti a episodio)</span></div>
   <div class="g2-metric"><b>${g2Hours(s.remainingHours)}</b><span>Tempo per finire il percorso (stima)</span></div>
  </div>
  <h4>Il tuo ritmo</h4>
  ${s.datedCount?`<div class="g2-metric-grid">
   <div class="g2-metric"><b>${s.last30}</b><span>Episodi visti negli ultimi 30 giorni</span></div>
   <div class="g2-metric"><b>${s.weeklyAvg.toLocaleString('it-IT',{maximumFractionDigits:1})}</b><span>Episodi a settimana (media ultime 4 settimane)</span></div>
   <div class="g2-metric"><b>${s.undated}</b><span>Visti senza data registrata</span></div>
  </div>
  <div class="g2-months" aria-label="Episodi visti negli ultimi sei mesi">${s.months.map(m=>`<div class="g2-month"><span class="g2-month-bar"><span style="height:${Math.round(m.count/maxMonth*100)}%"></span></span><b>${m.count}</b><small>${cleanText(m.label)}</small></div>`).join('')}</div>
  <p class="g2-note">${s.etaDate?`A questo ritmo (stima) finirai ${s.nextSaga&&!sagaBlocked(s.nextSaga.first)?'la saga '+cleanText(s.nextSaga.name)+' intorno al <b>'+g2DateLabel(s.sagaEtaDate)+'</b> e ':''}tutto il percorso intorno al <b>${g2DateLabel(s.etaDate)}</b>. È una stima dal tuo ritmo recente, non una promessa.`:'Negli ultimi 28 giorni non risultano visioni datate: la data stimata di fine percorso non è calcolabile.'}
  ${s.undated?` ${s.undated} episodi risultano visti senza data (segnati prima della registrazione delle date o importati): non vengono inventate date per loro, quindi il ritmo usa solo le ${s.datedCount} visioni datate.`:''}</p>`
  :`<p class="g2-note">Ancora nessuna visione con data registrata: il ritmo apparirà quando segnerai nuovi episodi visti. ${s.undated?s.undated+' episodi risultano visti senza data e non vengono inventate date per loro.':''}</p>`}
  <h4>Progressi per saga</h4>
  <div class="g2-stat-list">${sagaRows}</div>
  <details class="g2-arc-details"><summary>Progressi per arco (${s.arcs.length} archi)</summary>
  <div class="g2-stat-list">${arcRows}</div></details>
  <h4>I tuoi voti</h4>
  ${s.ratingCount?`<p class="g2-note">Media <b>${s.ratingAvg.toLocaleString('it-IT',{maximumFractionDigits:1})} su 5</b> · ${s.ratingCount} episodi valutati.</p>
  <div class="g2-ratings">${[5,4,3,2,1].map(r=>`<div class="g2-rating-row"><span>${'★'.repeat(r)}</span><span class="g2-bar"><span style="width:${Math.round(s.ratings[r-1]/maxRating*100)}%"></span></span><b>${s.ratings[r-1]}</b></div>`).join('')}</div>`
  :`<p class="g2-note">Nessun voto ancora: apri la scheda di un episodio e tocca le stelle.</p>`}
  <div class="g2-metric-grid">
   <div class="g2-metric"><b>${s.favorites}</b><span>Episodi preferiti</span></div>
   <div class="g2-metric"><b>${s.notes}</b><span>Note nel diario</span></div>
   <div class="g2-metric"><b>${s.achievements}/${s.achievementsTotal}</b><span>Ricompense sbloccate</span></div>
  </div>
 </section>`;
}
/* Pacchetto G tappa 3: quiz anti-spoiler e promemoria nuovi episodi.
   Domande solo dai dati veri del catalogo; con protezione Nessuno/Leggero
   il quiz usa solo episodi visti più il prossimo del percorso, con
   Completi tutto il catalogo. Record separati per categoria e
   difficoltà, salvati in extra (backup incluso), mai dati eliminati. */
const QUIZ_CATEGORIES={saghe:'Saghe e archi',personaggi:'Personaggi ciurma',episodi:'Episodi e titoli',misto:'Misto'};
const QUIZ_DIFFICULTIES={
 easy:{label:'Facile',desc:'Domande di base: saghe, ruoli e titoli.'},
 normal:{label:'Normale',desc:'Archi, epiteti, capitoli manga e anni di uscita.'},
 hard:{label:'Difficile',desc:'Intervalli di episodi, soglie dei personaggi e ordine nella storia.'}
};
function sanitizeQuizRecords(value){
 const out={};
 if(!value||typeof value!=='object'||Array.isArray(value))return out;
 for(const [key,rec] of Object.entries(value)){
  if(!/^(saghe|personaggi|episodi|misto):(easy|normal|hard)$/.test(key))continue;
  if(!rec||typeof rec!=='object')continue;
  const best=Math.max(0,Math.min(10,Math.floor(Number(rec.best)||0)));
  const total=Math.max(best,Math.min(10,Math.floor(Number(rec.total)||0)));
  const plays=Math.max(0,Math.min(100000,Math.floor(Number(rec.plays)||0)));
  const lastScore=Math.max(0,Math.min(10,Math.floor(Number(rec.lastScore)||0)));
  const lastAt=Number.isFinite(Number(rec.lastAt))&&Number(rec.lastAt)>0?Number(rec.lastAt):0;
  if(plays>0||best>0)out[key]={best,total,plays,lastScore,lastAt};
 }
 return out;
}
function mergeQuizRecords(current,incoming){
 const merged=sanitizeQuizRecords(current);
 for(const [key,rec] of Object.entries(sanitizeQuizRecords(incoming))){
  const old=merged[key];
  if(!old){merged[key]=rec;continue}
  merged[key]={
   best:Math.max(old.best,rec.best),
   total:Math.max(old.total,rec.total),
   plays:Math.max(old.plays,rec.plays),
   lastScore:rec.lastAt>=old.lastAt?rec.lastScore:old.lastScore,
   lastAt:Math.max(old.lastAt,rec.lastAt)
  };
 }
 return merged;
}
function quizAllowedEpisodes(){
 const canon=allCanon.filter(n=>n<=BASE_MAX);
 if(spoilerLevel()==='full')return canon;
 const allowed=new Set(canon.filter(n=>watched.has(n)));
 const next=getNext();
 if(next&&next<=BASE_MAX)allowed.add(next);
 return [...allowed].sort((a,b)=>a-b);
}
function quizAllowedMax(allowed){return allowed.length?Math.max(...allowed):0}
function quizCharacters(allowed){
 if(spoilerLevel()==='full')return CHARACTERS.slice();
 const max=quizAllowedMax(allowed);
 return CHARACTERS.filter(c=>c.unlock<=max);
}
function quizSagas(allowed){
 if(spoilerLevel()==='full')return SAGA_GROUPS.slice();
 const max=quizAllowedMax(allowed);
 return SAGA_GROUPS.filter(g=>g.first<=max&&allowed.some(n=>n>=g.first&&n<=g.last));
}
function quizArcs(allowed){
 const arcs=arcData.map((a,i)=>({a,i})).filter(({a})=>a[1]<=BASE_MAX);
 if(spoilerLevel()==='full')return arcs;
 const max=quizAllowedMax(allowed);
 return arcs.filter(({a})=>a[1]<=max&&allowed.some(n=>n>=a[1]&&n<=a[2]));
}
function quizShuffle(list,rng){
 const out=list.slice();
 for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
 return out;
}
function quizQuestion(text,correct,distractors,explanation,rng){
 const seen=new Set([String(correct)]);
 const wrong=[];
 for(const d of quizShuffle(distractors.map(String),rng)){
  if(seen.has(d))continue;
  seen.add(d);wrong.push(d);
  if(wrong.length===3)break;
 }
 if(wrong.length<3)return null;
 const options=quizShuffle([String(correct),...wrong],rng);
 return {text,options,answer:options.indexOf(String(correct)),explanation};
}
function quizNumericDistractors(correct,pool,rng){
 const out=new Set(pool.filter(n=>Number.isInteger(n)&&n!==correct).map(String));
 for(const delta of [1,-1,2,-2,5,-5,10,-10,25,-25]){
  if(out.size>=8)break;
  if(correct+delta>=1)out.add(String(correct+delta));
 }
 return quizShuffle([...out],rng);
}
function quizSagaQuestions(allowed,diff,rng){
 const sagas=quizSagas(allowed),arcs=quizArcs(allowed),qs=[];
 const sagaNames=sagas.map(g=>g.name),arcNames=arcs.map(({a})=>a[0]);
 for(const n of allowed){
  const arc=episodeArc(n);
  if(diff==='easy'){
   const q=quizQuestion(`In quale saga si trova l’episodio ${n}?`,arc[3],sagaNames.filter(s=>s!==arc[3]),
    `L’episodio ${n} è nell’arco «${arc[0]}», saga ${arc[3]} (ep. ${SAGA_GROUPS.find(g=>g.name===arc[3])?.first}–${SAGA_GROUPS.find(g=>g.name===arc[3])?.last}).`,rng);
   if(q)qs.push(q);
  }else if(diff==='normal'){
   const q=quizQuestion(`In quale arco si trova l’episodio ${n}?`,arc[0],arcNames.filter(s=>s!==arc[0]),
    `L’episodio ${n} appartiene all’arco «${arc[0]}» (ep. ${arc[1]}–${arc[2]}), saga ${arc[3]}.`,rng);
   if(q)qs.push(q);
  }
 }
 for(const g of sagas){
  if(diff==='easy'){
   const q=quizQuestion(`Da quale episodio comincia la saga ${g.name}?`,g.first,
    quizNumericDistractors(g.first,sagas.map(x=>x.first),rng),
    `La saga ${g.name} copre gli episodi ${g.first}–${g.last}.`,rng);
   if(q)qs.push(q);
  }
  if(diff==='easy'){
   const rangeLabel=`Episodi ${g.first}–${g.last}`;
   const span=g.last-g.first;
   const q=quizQuestion(`Quali episodi copre la saga ${g.name}?`,rangeLabel,
    [1,2,3].map(k=>`Episodi ${g.first+k*span}–${g.last+k*span}`),
    `La saga ${g.name} copre gli episodi ${g.first}–${g.last}.`,rng);
   if(q)qs.push(q);
   const canonCount=allCanon.filter(n=>n>=g.first&&n<=g.last).length;
   const q2=quizQuestion(`Quanti episodi del percorso senza filler ha la saga ${g.name}?`,canonCount,
    quizNumericDistractors(canonCount,[10,25,40,60,90,120],rng),
    `La saga ${g.name} (ep. ${g.first}–${g.last}) ha ${canonCount} episodi nel percorso senza filler.`,rng);
   if(q2)qs.push(q2);
  }
  if(diff==='hard'){
   const q=quizQuestion(`Qual è l’ultimo episodio della saga ${g.name} nel catalogo?`,g.last,
    quizNumericDistractors(g.last,sagas.map(x=>x.last),rng),
    `La saga ${g.name} copre gli episodi ${g.first}–${g.last}.`,rng);
   if(q)qs.push(q);
  }
 }
 for(const {a,i} of arcs){
  if(diff==='normal'){
   const q=quizQuestion(`A quale saga appartiene l’arco «${a[0]}»?`,a[3],sagaNames.filter(s=>s!==a[3]),
    `L’arco «${a[0]}» (ep. ${a[1]}–${a[2]}) fa parte della saga ${a[3]}.`,rng);
   if(q)qs.push(q);
  }
  if(diff==='normal'){
   const q2=quizQuestion(`Da quale episodio comincia l’arco «${a[0]}»?`,a[1],
    quizNumericDistractors(a[1],arcs.map(({a:x})=>x[1]),rng),
    `L’arco «${a[0]}» copre gli episodi ${a[1]}–${a[2]}, saga ${a[3]}.`,rng);
   if(q2)qs.push(q2);
   const arcCanon=allCanon.filter(n=>n>=a[1]&&n<=a[2]).length;
   const q3=quizQuestion(`Quanti episodi del percorso senza filler ha l’arco «${a[0]}»?`,arcCanon,
    quizNumericDistractors(arcCanon,[3,5,8,12,20,35],rng),
    `L’arco «${a[0]}» (ep. ${a[1]}–${a[2]}) ha ${arcCanon} episodi nel percorso senza filler.`,rng);
   if(q3)qs.push(q3);
  }
  if(diff==='hard'){
   const rangeLabel=`Episodi ${a[1]}–${a[2]}`;
   const span=a[2]-a[1]+1;
   const q=quizQuestion(`Quali episodi copre l’arco «${a[0]}»?`,rangeLabel,
    [...arcs.filter(x=>x.i!==i).map(({a:x})=>`Episodi ${x[1]}–${x[2]}`),
     ...[1,2,3].map(k=>`Episodi ${a[1]+k*span}–${a[2]+k*span}`)],
    `L’arco «${a[0]}» copre gli episodi ${a[1]}–${a[2]}, saga ${a[3]}.`,rng);
   if(q)qs.push(q);
   const nextArc=arcs.find(x=>x.i===i+1);
   if(nextArc){
    const q2=quizQuestion(`Quale arco viene subito dopo «${a[0]}»?`,nextArc.a[0],
     arcNames.filter(s=>s!==nextArc.a[0]&&s!==a[0]),
     `Dopo «${a[0]}» (ep. ${a[1]}–${a[2]}) viene «${nextArc.a[0]}» (ep. ${nextArc.a[1]}–${nextArc.a[2]}).`,rng);
    if(q2)qs.push(q2);
   }
  }
 }
 return qs;
}
function quizCharacterQuestions(allowed,diff,rng){
 const chars=quizCharacters(allowed),max=quizAllowedMax(allowed),qs=[];
 const names=chars.map(c=>c.name),roles=chars.map(c=>c.role),orgs=[...new Set(chars.map(c=>characterOrg(c)))];
 for(const c of chars){
  if(diff==='easy'){
   const q=quizQuestion(`Qual è il ruolo di ${c.name} nella ciurma?`,c.role,roles.filter(r=>r!==c.role),
    `${c.name} è ${c.role.toLowerCase()} (${characterOrg(c)}).`,rng);
   if(q)qs.push(q);
   const sameRole=chars.filter(x=>x.role===c.role);
   if(sameRole.length===1){
    const q2=quizQuestion(`Chi è ${c.role.toLowerCase()} nella ciurma?`,c.name,names.filter(n=>n!==c.name),
     `${c.name} è ${c.role.toLowerCase()} (${characterOrg(c)}).`,rng);
    if(q2)qs.push(q2);
   }
  }else if(diff==='normal'){
   const aliasAt=characterAliasThreshold(c);
   if(c.alias&&(spoilerLevel()==='full'||aliasAt<=max)){
    const aliases=chars.filter(x=>x.alias&&(spoilerLevel()==='full'||characterAliasThreshold(x)<=max)).map(x=>x.alias);
    const q=quizQuestion(`Qual è l’epiteto di ${c.name}?`,c.alias,aliases.filter(a=>a!==c.alias),
     `${c.name} è noto come «${c.alias}».`,rng);
    if(q)qs.push(q);
   }
   if(c.alias&&(spoilerLevel()==='full'||aliasAt<=max)){
    const q3=quizQuestion(`Chi è noto come «${c.alias}»?`,c.name,names.filter(n=>n!==c.name),
     `«${c.alias}» è l’epiteto di ${c.name} (${c.role}).`,rng);
    if(q3)qs.push(q3);
   }
   if(orgs.length>=4){
    const q=quizQuestion(`A quale gruppo appartiene ${c.name} nella guida?`,characterOrg(c),orgs.filter(o=>o!==characterOrg(c)),
     `${c.name} è nella sezione ${characterOrg(c)} (ruolo: ${c.role}).`,rng);
    if(q)qs.push(q);
   }
   const saga=characterSaga(c);
   const sagaNames=quizSagas(allowed).map(g=>g.name);
   const q=quizQuestion(`In quale saga si sblocca la scheda di ${c.name}?`,saga.name,sagaNames.filter(s=>s!==saga.name),
    `La scheda di ${c.name} si sblocca all’episodio ${c.unlock}, saga ${saga.name}.`,rng);
   if(q)qs.push(q);
  }else if(diff==='hard'){
   const q=quizQuestion(`A quale episodio si sblocca la scheda di ${c.name} in Rotta Canonica?`,c.unlock,
    quizNumericDistractors(c.unlock,chars.map(x=>x.unlock),rng),
    `La scheda di ${c.name} si sblocca all’episodio ${c.unlock}: è una soglia anti-spoiler prudente, non necessariamente la prima apparizione.`,rng);
   if(q)qs.push(q);
   const aliasAt=characterAliasThreshold(c);
   if(c.alias&&aliasAt!==c.unlock&&(spoilerLevel()==='full'||aliasAt<=max)){
    const q2=quizQuestion(`Da quale episodio l’epiteto «${c.alias}» di ${c.name} è visibile nella guida?`,aliasAt,
     quizNumericDistractors(aliasAt,chars.map(x=>characterAliasThreshold(x)),rng),
     `L’epiteto «${c.alias}» diventa visibile dall’episodio ${aliasAt}.`,rng);
    if(q2)qs.push(q2);
   }
  }
 }
 return qs;
}
function quizEpisodeQuestions(allowed,diff,rng){
 const qs=[];
 const titled=allowed.filter(n=>{const t=epInfo(n).title;return t&&t!==`Episodio ${n}`});
 const watchedTitled=titled.filter(n=>watched.has(n)||spoilerLevel()==='full');
 const titles=titled.map(n=>epInfo(n).title);
 for(const n of watchedTitled){
  const ep=epInfo(n);
  if(diff==='easy'){
   const q=quizQuestion(`Qual è il titolo dell’episodio ${n}?`,ep.title,titles.filter(t=>t!==ep.title),
    `L’episodio ${n} si intitola «${ep.title}» (arco ${ep.arc}).`,rng);
   if(q)qs.push(q);
   const q2=quizQuestion(`Che numero ha l’episodio «${ep.title}»?`,n,
    quizNumericDistractors(n,allowed,rng),
    `«${ep.title}» è l’episodio ${n} (arco ${ep.arc}).`,rng);
   if(q2)qs.push(q2);
  }else if(diff==='normal'){
   if(ep.chapter){
    const chapters=titled.map(m=>epInfo(m).chapter).filter(Boolean);
    const q=quizQuestion(`Quali capitoli del manga copre l’episodio ${n}?`,ep.chapter,
     chapters.filter(c=>String(c)!==String(ep.chapter)),
     `L’episodio ${n} «${ep.title}» copre i capitoli ${ep.chapter}.`,rng);
    if(q)qs.push(q);
   }
   if(ep.aired&&/^\d{4}-/.test(ep.aired)){
    const year=Number(ep.aired.slice(0,4));
    const q=quizQuestion(`In che anno è uscito in Giappone l’episodio ${n}?`,year,
     quizNumericDistractors(year,[1999,2005,2010,2015,2020,2024],rng),
     `L’episodio ${n} «${ep.title}» è uscito il ${ep.aired}.`,rng);
    if(q)qs.push(q);
   }
  }else if(diff==='hard'){
   if(ep.chapter){
    const q=quizQuestion(`L’episodio «${ep.title}» copre quali capitoli del manga?`,ep.chapter,
     titled.map(m=>epInfo(m).chapter).filter(c=>c&&String(c)!==String(ep.chapter)),
     `«${ep.title}» è l’episodio ${n} e copre i capitoli ${ep.chapter}.`,rng);
    if(q)qs.push(q);
   }
   const others=watchedTitled.filter(m=>m!==n);
   if(others.length>=3){
    const picks=quizShuffle(others,rng).slice(0,3);
    const all=[n,...picks].sort((a,b)=>a-b);
    const first=all[0],firstTitle=epInfo(first).title;
    const q=quizQuestion('Quale di questi episodi viene prima nella storia?',firstTitle,
     picks.map(m=>epInfo(m).title),
     `«${firstTitle}» è l’episodio ${first}, prima di ${picks.map(m=>`«${epInfo(m).title}» (ep. ${m})`).join(', ')}.`,rng);
    if(q)qs.push(q);
   }
  }
 }
 return qs;
}
function buildQuizQuestions(category,difficulty,rng){
 const random=typeof rng==='function'?rng:Math.random;
 const allowed=quizAllowedEpisodes();
 let pool=[];
 if(category==='saghe')pool=quizSagaQuestions(allowed,difficulty,random);
 else if(category==='personaggi')pool=quizCharacterQuestions(allowed,difficulty,random);
 else if(category==='episodi')pool=quizEpisodeQuestions(allowed,difficulty,random);
 else if(category==='misto')pool=[
  ...quizSagaQuestions(allowed,difficulty,random),
  ...quizCharacterQuestions(allowed,difficulty,random),
  ...quizEpisodeQuestions(allowed,difficulty,random)
 ];
 const seen=new Set(),unique=[];
 for(const q of quizShuffle(pool,random)){
  if(seen.has(q.text))continue;
  seen.add(q.text);unique.push(q);
  if(unique.length>=10)break;
 }
 return {questions:unique,allowedCount:allowed.length};
}
let quizState={category:'misto',difficulty:'easy',questions:[],index:0,score:0,selected:null,finished:false,started:false};
function quizRecordLabel(category,difficulty){
 const rec=sanitizeQuizRecords(extra.quizRecords)[category+':'+difficulty];
 return rec?`Record ${rec.best}/${rec.total} · ${rec.plays} ${rec.plays===1?'partita':'partite'}`:'Nessun record ancora';
}
function quizView(){
 const level=spoilerLevel();
 const allowed=quizAllowedEpisodes();
 const catalogReady=Object.keys(catalog||{}).length>0;
 const poolNote=level==='full'
  ?'Protezione spoiler Completi: le domande usano tutto il catalogo.'
  :`Protezione spoiler ${SPOILER_LEVELS[level]}: le domande usano solo i ${allowed.filter(n=>watched.has(n)).length} episodi che hai visto più il prossimo del percorso. Niente nomi o titoli oltre il tuo punto.`;
 const catButtons=Object.entries(QUIZ_CATEGORIES).map(([value,label])=>
  `<button type="button" class="button small ${quizState.category===value?'primary':'secondary'} g3-btn" data-action="quiz-category" data-category="${value}" aria-pressed="${quizState.category===value}">${label}</button>`).join('');
 const diffButtons=Object.entries(QUIZ_DIFFICULTIES).map(([value,d])=>
  `<button type="button" class="button small ${quizState.difficulty===value?'primary':'secondary'} g3-btn" data-action="quiz-difficulty" data-difficulty="${value}" aria-pressed="${quizState.difficulty===value}">${d.label}</button>`).join('');
 let body='';
 if(quizState.started&&quizState.questions.length&&!quizState.finished){
  const q=quizState.questions[quizState.index];
  const answered=quizState.selected!==null;
  body=`<section class="paper-panel g3-quiz-card" aria-label="Domanda ${quizState.index+1} di ${quizState.questions.length}">
   <div class="g3-quiz-meta"><span>Domanda ${quizState.index+1} di ${quizState.questions.length}</span><span>Punteggio ${quizState.score}</span></div>
   <div class="g3-progress" role="progressbar" aria-label="Avanzamento quiz" aria-valuemin="0" aria-valuemax="${quizState.questions.length}" aria-valuenow="${quizState.index+(answered?1:0)}"><span style="width:${Math.round((quizState.index+(answered?1:0))/quizState.questions.length*100)}%"></span></div>
   <h3 class="g3-question">${cleanText(q.text)}</h3>
   <div class="g3-options">${q.options.map((option,i)=>{
     const cls=answered?(i===q.answer?'is-correct':i===quizState.selected?'is-wrong':''):'';
     return `<button type="button" class="button secondary g3-option ${cls}" data-action="quiz-answer" data-option="${i}" ${answered?'disabled':''} aria-pressed="${quizState.selected===i}">${cleanText(option)}</button>`;
   }).join('')}</div>
   ${answered?`<div class="g3-feedback ${quizState.selected===q.answer?'is-correct':'is-wrong'}" role="status">
     <b>${quizState.selected===q.answer?'✅ Giusto!':'❌ Non è questa.'}</b>
     <p>${cleanText(q.explanation)}</p>
     <button type="button" class="button primary g3-btn" data-action="quiz-next">${quizState.index+1>=quizState.questions.length?'Vedi il risultato':'Prossima domanda'}</button>
   </div>`:''}
   <div class="g3-actions"><button type="button" class="button small secondary g3-btn" data-action="quiz-quit">Esci dal quiz</button></div>
  </section>`;
 }else if(quizState.finished){
  body=`<section class="paper-panel g3-quiz-card" aria-label="Risultato quiz">
   <span class="g3-kicker">RISULTATO</span>
   <h3>Hai fatto ${quizState.score} su ${quizState.questions.length}</h3>
   <p>${quizState.score===quizState.questions.length?'Perfetto, capitano! 🏴‍☠️':quizState.score>=Math.ceil(quizState.questions.length/2)?'Ottima rotta: continua così.':'La rotta è lunga: riprova quando vuoi.'}</p>
   <p class="g3-note">${QUIZ_CATEGORIES[quizState.category]} · ${QUIZ_DIFFICULTIES[quizState.difficulty].label} — ${quizRecordLabel(quizState.category,quizState.difficulty)}. Il record è salvato sul dispositivo e nel backup.</p>
   <div class="g3-actions">
    <button type="button" class="button primary g3-btn" data-action="quiz-start">Gioca ancora</button>
    <button type="button" class="button secondary g3-btn" data-action="quiz-quit">Cambia categoria</button>
   </div>
  </section>`;
 }else{
  const preview=buildQuizQuestions(quizState.category,quizState.difficulty,()=>0.5);
  const enough=preview.questions.length>=3;
  body=`<section class="paper-panel g3-quiz-card" aria-label="Scegli il quiz">
   <span class="g3-kicker">QUIZ ANTI-SPOILER</span>
   <h3>Quanto conosci la tua rotta?</h3>
   <p>${poolNote}</p>
   <b>Categoria</b>
   <div class="g3-choices" role="group" aria-label="Categoria quiz">${catButtons}</div>
   <b>Difficoltà</b>
   <div class="g3-choices" role="group" aria-label="Difficoltà quiz">${diffButtons}</div>
   <p class="g3-note">${QUIZ_DIFFICULTIES[quizState.difficulty].desc} Fino a 10 domande, solo dai dati veri del catalogo, con spiegazione dopo ogni risposta.</p>
   <p class="g3-note">${QUIZ_CATEGORIES[quizState.category]} · ${QUIZ_DIFFICULTIES[quizState.difficulty].label} — ${quizRecordLabel(quizState.category,quizState.difficulty)}.</p>
   ${!catalogReady?'<p class="g3-note" role="status">Catalogo in caricamento: aspetta un attimo e il quiz sarà pronto.</p>'
    :enough?`<button type="button" class="button primary g3-btn g3-start" data-action="quiz-start">Inizia il quiz (${preview.questions.length} domande)</button>`
    :`<div class="g3-feedback is-wrong" role="status"><b>Ancora pochi dati per questa categoria.</b><p>Con la protezione spoiler ${SPOILER_LEVELS[level]} e gli episodi visti finora non ci sono abbastanza domande sicure (${preview.questions.length} disponibili, ne servono almeno 3). Guarda qualche episodio in più, prova un’altra categoria, oppure alza la protezione a Completi nelle Impostazioni se non temi gli spoiler.</p></div>`}
  </section>`;
 }
 const records=sanitizeQuizRecords(extra.quizRecords);
 const recordRows=Object.entries(QUIZ_CATEGORIES).map(([cat,label])=>
  `<div class="g3-record-row"><b>${label}</b>${Object.entries(QUIZ_DIFFICULTIES).map(([diff,d])=>{
    const rec=records[cat+':'+diff];
    return `<span>${d.label}: ${rec?rec.best+'/'+rec.total:'—'}</span>`;
  }).join('')}</div>`).join('');
 return `<div class="section-shell">${sectionHeader('Quiz della rotta','Domande senza spoiler oltre il tuo punto: saghe, personaggi ed episodi che hai già incontrato.')}
 ${body}
 <section class="paper-panel g3-records" aria-label="I tuoi record quiz">
  <h3>I tuoi record</h3>
  <p class="g3-note">Record separati per categoria e difficoltà, salvati sul dispositivo e inclusi nel backup. Importare un backup non cancella i record migliori.</p>
  ${recordRows}
 </section></div>`;
}
function startQuiz(){
 const built=buildQuizQuestions(quizState.category,quizState.difficulty);
 if(built.questions.length<3){toast('Ancora pochi dati per questo quiz: guarda qualche episodio in più');render();return}
 quizState={...quizState,questions:built.questions,index:0,score:0,selected:null,finished:false,started:true};
 render();
 window.scrollTo({top:0,behavior:motionScrollBehavior()});
}
function finishQuiz(){
 if(quizState.finished)return;
 quizState.finished=true;
 const key=quizState.category+':'+quizState.difficulty;
 const records=sanitizeQuizRecords(extra.quizRecords);
 const old=records[key]||{best:0,total:0,plays:0,lastScore:0,lastAt:0};
 records[key]={
  best:Math.max(old.best,quizState.score),
  total:Math.max(old.total,quizState.questions.length),
  plays:old.plays+1,
  lastScore:quizState.score,
  lastAt:Date.now()
 };
 extra.quizRecords=records;
 extra.settingsUpdatedAt=Date.now();
 saveExtra();
}
/* Promemoria nuovi episodi: push esistente spiegato onestamente,
   stato del permesso chiaro, prova notifica e file Calendario solo
   con una data futura verificata (mai date inventate). */
function nextVerifiedRelease(releases,today){
 const day=typeof today==='string'?today:new Date().toISOString().slice(0,10);
 const future=(Array.isArray(releases)?releases:[])
  .filter(e=>e&&Number.isInteger(Number(e.number))&&typeof e.aired==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.aired)&&e.aired>day)
  .sort((a,b)=>a.aired.localeCompare(b.aired)||Number(a.number)-Number(b.number));
 return future[0]||null;
}
function icsEscape(text){return String(text||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function buildReleaseIcs(release,now){
 if(!release||!/^\d{4}-\d{2}-\d{2}$/.test(release.aired||''))return '';
 const stamp=(now instanceof Date?now:new Date()).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const date=release.aired.replace(/-/g,'');
 const title=release.title?`One Piece episodio ${release.number}: ${release.title}`:`One Piece episodio ${release.number}`;
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rotta Canonica//Promemoria nuovi episodi//IT','BEGIN:VEVENT',
  `UID:rotta-canonica-episodio-${release.number}@rotta-canonica-one-piece.vercel.app`,
  `DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${date}`,
  `SUMMARY:${icsEscape(title)}`,
  `DESCRIPTION:${icsEscape('Nuova puntata di One Piece secondo il catalogo verificato di Rotta Canonica. Apri la guida: https://rotta-canonica-one-piece.vercel.app/#/episodi/'+release.number)}`,
  'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY',`DESCRIPTION:${icsEscape('Domani esce '+title)}`,'END:VALARM',
  'END:VEVENT','END:VCALENDAR'].join('\r\n')+'\r\n';
}
function isStandaloneApp(){
 try{return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true}catch{return false}
}
function nextEpisodeReminderMarkup(){
 const permission=typeof Notification!=='undefined'?Notification.permission:'non disponibile';
 const standalone=isStandaloneApp();
 const pushOn=!!extra.pushEnabled;
 const release=nextVerifiedRelease(typeof weeklyEpisodes!=='undefined'?weeklyEpisodes:[]);
 const latest=typeof weeklyEpisodes!=='undefined'&&weeklyEpisodes.length?weeklyEpisodes[weeklyEpisodes.length-1]:null;
 const permLabel=permission==='granted'?'concesso ✅':permission==='denied'?'negato ❌ (riattivalo nelle impostazioni dell’iPhone)':permission==='default'?'non ancora chiesto':'non disponibile in questo browser';
 return `<div class="g3-reminder">
  <div class="setting-item"><div><b>Stato promemoria</b>
  <small>App installata sulla schermata Home: <b>${standalone?'sì':'no'}</b> · Permesso notifiche: <b>${permLabel}</b> · Push in background: <b>${pushOn?'attive su questo dispositivo':'non attive'}</b>.</small>
  <small>Su iPhone le notifiche push arrivano <b>solo</b> se apri Rotta Canonica dall’icona sulla schermata Home (app installata) e hai concesso il permesso: da Safari in una scheda normale non arrivano a app chiusa. Il controllo delle nuove puntate è settimanale, quindi l’avviso può arrivare con qualche giorno di ritardo: nessuna promessa di immediatezza. Senza push resta l’avviso all’apertura qui sopra.</small></div></div>
  <div class="row-buttons">
   <button type="button" class="button small secondary g3-btn" data-action="notification-test">Prova notifica</button>
   <button type="button" class="button small secondary g3-btn" data-action="check-new-episodes">Controlla ora nuove puntate</button>
   ${release?`<button type="button" class="button small primary g3-btn" data-action="release-ics">Aggiungi al Calendario: ep. ${release.number} (${cleanText(release.aired)})</button>`:''}
  </div>
  <p class="smallprint">${release
   ?`Prossima uscita con data verificata nel catalogo: episodio ${release.number} il ${cleanText(release.aired)}. Il pulsante scarica un file Calendario (.ics) con avviso il giorno prima: aprilo e tocca «Aggiungi» nel Calendario dell’iPhone; se non si apre, cercalo in File → Download.`
   :`Nessuna data futura verificata nel catalogo${latest?` (ultima puntata nota: ep. ${latest.number} del ${(typeof formatItalianDate==='function'?formatItalianDate(latest.aired):cleanText(latest.aired))})`:''}: non inventiamo una data per il Calendario. Quando il controllo settimanale registrerà una prossima uscita con data verificata, qui comparirà il pulsante per aggiungerla al Calendario dell’iPhone.`}</p>
 </div>`;
}
function downloadReleaseIcs(){
 const release=nextVerifiedRelease(typeof weeklyEpisodes!=='undefined'?weeklyEpisodes:[]);
 if(!release){toast('Nessuna data futura verificata: niente file Calendario inventato');return}
 const blob=new Blob([buildReleaseIcs(release)],{type:'text/calendar;charset=utf-8'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;a.download=`one-piece-episodio-${release.number}.ics`;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2500);
 toast('File Calendario pronto: aprilo e tocca Aggiungi (se non si apre, File → Download)');
}
function moreStats(){return voyageStatsMarkup()+ `<div class="paper-panel extras-quick"><div><h3>Il viaggio continua</h3><p>${extra.favorites.length} episodi preferiti · ${notesSummary().length} note · ${ACHIEVEMENTS.filter(a=>a.test()).length} ricompense.</p></div><div class="row-buttons"><button class="button small secondary" data-tab="journal">Diario</button><button class="button small secondary" data-tab="achievements">Ricompense</button><button class="button small secondary" data-tab="settings">Impostazioni</button></div></div>`}
async function loadCatalog(){try{const r=await fetch('/data/episodes-index.json');if(!r.ok)throw Error('catalog unavailable');const d=await r.json();if(!Array.isArray(d.episodes))throw Error('invalid data');const obj={};for(const e of d.episodes){if(Number.isInteger(e.n)&&e.n>=1&&e.n<=BASE_MAX)obj[e.n]={title:typeof e.title==='string'&&e.title.trim()?e.title:null,chapter:typeof e.chapter==='string'?e.chapter:null,chapterStatus:e.chapterStatus||null,duration:typeof e.duration==='string'?e.duration:null,aired:typeof e.aired==='string'?e.aired:null,hasSummary:e.hasSummary?1:0,summaryStatus:e.summaryStatus||null,summary:null,chapterDetails:[],source:null,titleSource:null,summarySource:null,chapterSource:null,editorialSource:null,verifiedAt:null,summaryLanguage:null}}catalog=obj;render()}catch(e){console.warn('Catalog offline: fallback numerico',e)}}
function ensureCatalogDetails(){if(catalogDetailsLoaded)return Promise.resolve(true);if(catalogDetailsPromise)return catalogDetailsPromise;catalogDetailsPromise=(async()=>{try{const r=await fetch('/data/episodes-details.json');if(!r.ok)throw Error('details unavailable');const d=await r.json();if(!Array.isArray(d.episodes))throw Error('invalid details');for(const e of d.episodes){const base=catalog[e.n];if(!base)continue;base.summary=typeof e.summary==='string'?e.summary:null;base.summaryLanguage=e.summaryLanguage||null;base.chapterDetails=Array.isArray(e.chapterDetails)?e.chapterDetails:[];base.source=e.source||null;base.titleSource=e.titleSource||null;base.summarySource=e.summarySource||null;base.chapterSource=e.chapterSource||null;base.editorialSource=e.editorialSource||null;base.verifiedAt=e.verifiedAt||null}catalogDetailsLoaded=true;return true}catch(e){console.warn('Dettagli catalogo non caricati',e);catalogDetailsPromise=null;return false}})();return catalogDetailsPromise}
function trackWatched(n,nowWatched){extra.watchEdits[n]={value:!!nowWatched,at:Date.now()};if(nowWatched)extra.watchedAt[n]=new Date().toISOString();else delete extra.watchedAt[n]}
/* Pacchetto A: rete di sicurezza progressi. Nessun dato viene eliminato:
   Annulla ripristina visti, date di visione ed edit di sincronizzazione
   (con timestamp nuovo, così anche il cloud riceve il ripristino). */
let pendingBulkRun=null;
function snapshotWatched(numbers){
 return numbers.map(n=>({n,was:watched.has(n),at:Object.hasOwn(extra.watchedAt,n)?extra.watchedAt[n]:null}));
}
function restoreWatchedSnapshot(snapshot){
 const now=Date.now();
 for(const {n,was,at} of snapshot){
  if(was)watched.add(n);else watched.delete(n);
  if(at)extra.watchedAt[n]=at;else delete extra.watchedAt[n];
  extra.watchEdits[n]={value:was,at:now};
 }
 saveAll();if(typeof closeModal==='function')closeModal(false);render();toast('Fatto: progressi ripristinati come prima');
}
function toastWithUndo(message,snapshot){
 const t=document.getElementById('toast');if(!t){toast(message);return}
 t.replaceChildren();
 const text=document.createElement('span');text.textContent=message;
 const btn=document.createElement('button');btn.type='button';btn.className='toast-undo';btn.textContent='Annulla';
 btn.addEventListener('click',()=>{window.__rottaUndoToastUntil=0;t.classList.remove('visible');restoreWatchedSnapshot(snapshot)});
 t.append(text,btn);t.classList.add('visible');window.__rottaUndoToastUntil=Date.now()+9000;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),9000);
}
function changedByBulk(numbers,asWatched){
 return numbers.filter(n=>Number.isInteger(n)&&!filler.has(n)&&episodeStatus(n)!=='unverified'&&watched.has(n)!==asWatched);
}
function applyBulkWithUndo(numbers,asWatched,message){
 const changed=changedByBulk(numbers,asWatched);
 if(!changed.length){toast(asWatched?'Già tutti segnati come visti':'Già tutti da vedere');return 0}
 const snapshot=snapshotWatched(changed);
 applyWatchedBulk(changed,asWatched);
 render();
 toastWithUndo(message(changed.length),snapshot);
 return changed.length;
}
function confirmBulk(numbers,asWatched,what){
 const changed=changedByBulk(numbers,asWatched);
 if(!changed.length){toast(asWatched?'Già tutti segnati come visti':'Già tutti da vedere');return}
 pendingBulkRun=()=>applyBulkWithUndo(numbers,asWatched,
  count=>asWatched?`${count} episodi segnati come visti`:`${count} episodi rimessi da vedere`);
 modal(`<h3>${what}</h3><p><b>${changed.length}</b> ${changed.length===1?'episodio cambierà':'episodi cambieranno'}: ${asWatched?'verranno segnati come visti':'verranno rimessi da vedere'}. Gli altri episodi e tutti i tuoi dati restano come sono. Subito dopo potrai toccare <b>Annulla</b> per tornare indietro.</p><div class="modal-buttons"><button class="button secondary" data-action="bulk-cancel">Non fare nulla</button><button class="button primary" data-action="bulk-confirm">${asWatched?'Segna visti':'Rimetti da vedere'}</button></div>`);
}
function arcAllAction(i){
 const a=arcData[i];if(!a)return;
 const ns=Array.from({length:a[2]-a[1]+1},(_,k)=>a[1]+k).filter(n=>!filler.has(n));
 const allDone=ns.length&&ns.every(n=>watched.has(n));
 confirmBulk(ns,!allDone,allDone?`Rimettere da vedere l’arco?`:`Segnare visto tutto l’arco?`);
}
function recoverAction(rangeLabel){
 const ns=range(rangeLabel).filter(n=>!filler.has(n));
 const allDone=ns.length&&ns.every(n=>watched.has(n));
 confirmBulk(ns,!allDone,allDone?'Rimettere da vedere questi episodi?':'Segnare recuperati questi episodi?');
}
function toggleEpisodeWithUndo(n){
 if(filler.has(n))return;
 const before=unlockedAchievementIds();
 const snapshot=snapshotWatched([n]);
 const nowWatched=!watched.has(n);
 if(nowWatched)watched.add(n);else watched.delete(n);
 trackWatched(n,nowWatched);saveAll();render();
 celebrateNewAchievements(before);
 toastWithUndo(nowWatched?`Episodio ${n} segnato come visto`:`Episodio ${n} rimesso da vedere`,snapshot);
}

function playAchievement(){const k=ACHIEVEMENTS.filter(a=>a.test()).length;return k}
function unlockedAchievementIds(){return ACHIEVEMENTS.filter(a=>a.test()).map(a=>a.id)}
function seedSeenAchievements(){
 if(Array.isArray(extra.seenAchievements))return;
 extra.seenAchievements=unlockedAchievementIds();
 saveExtra();
}
function celebrateNewAchievements(beforeIds){
 seedSeenAchievements();
 const before=Array.isArray(beforeIds)?beforeIds:[];
 const newly=unlockedAchievementIds().filter(id=>!before.includes(id));
 if(!newly.length)return;
 const unseen=newly.filter(id=>!(extra.seenAchievements||[]).includes(id));
 extra.seenAchievements=[...new Set([...(extra.seenAchievements||[]),...newly])];
 saveExtra();
 if(!unseen.length)return;
 rewardModal(unseen.map(id=>ACHIEVEMENTS.find(a=>a.id===id)).filter(Boolean));
}
function daysSinceLastWatch(){
 const times=Object.values(extra.watchedAt||{}).map(x=>Date.parse(x)).filter(Number.isFinite);
 if(!times.length)return null;
 return Math.floor((Date.now()-Math.max(...times))/86400000);
}
function sessionEpisodeTitle(n){
 if(!Number.isInteger(n))return 'Episodio';
 if(blocked(n))return 'Episodio '+n;
 const info=epInfo(n);
 const title=info?.title&&info.title!==`Episodio ${n}`?info.title:`Episodio ${n}`;
 return title;
}
/* Pacchetto C: Continua a guardare vero. Stessi dati di sempre:
   nessun dato eliminato, nessuna nuova chiave di salvataggio. */
function formatWatchEstimate(episodes){
 const minutes=Math.max(0,episodes)*24;
 if(minutes<60)return minutes+' minuti';
 const hours=Math.floor(minutes/60),rest=minutes%60;
 return hours+(hours===1?' ora':' ore')+(rest?' e '+rest+' minuti':'');
}
function continueProgressBar(label,done,total){
 const pct=total?Math.round(done/total*100):100;
 return `<div class="continue-progress"><span>${label}: <b>${done} di ${total}</b> (${pct}%)</span><span class="continue-bar" role="progressbar" aria-label="${label}: ${done} di ${total} episodi visti" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="width:${pct}%"></span></span></div>`;
}
function watchSessionPanel(){
 const next=getNext();
 const days=daysSinceLastWatch();
 const pauseNote=days!==null&&days>=3
  ?`<p class="watch-session-pause">Torni dopo ${days} giorni. Riprendi senza spoiler dal punto sicuro della tua rotta.</p>`
  :'' ;
 const c=counts();
 if(!next){
  return `<section class="watch-session continue-watch is-complete" aria-label="Continua a guardare" data-session="complete">
   <div class="watch-session-copy"><span class="watch-session-kicker">CONTINUA A GUARDARE · PERCORSO COMPLETATO</span>
   <b>Rotta completata 🎉</b><small>Hai visto tutti i ${c.total} episodi del percorso. Puoi esplorare i filler, controllare le nuove uscite o rivedere i tuoi preferiti.</small>${pauseNote}
   ${continueProgressBar('Percorso',c.done,c.total)}</div>
   <div class="watch-session-actions"><button type="button" class="button primary small" data-tab="episodes">${art('episode','button-art')} Nuove uscite</button><button type="button" class="button secondary small" data-tab="filler">${art('flag','button-art')} Filler</button><button type="button" class="button secondary small" data-tab="achievements">${art('chest','button-art')} Ricompense</button><button type="button" class="button secondary small" data-tab="journal">${art('loot','button-art')} Diario</button></div>
  </section>`;
 }
 const arc=episodeArc(next);
 const arcIndex=arcData.findIndex(a=>next>=a[1]&&next<=a[2]);
 const lock=blocked(next);
 const sagaLabel=spoilerName(next,arc[3]||arc[0]||'Rotta');
 const arcLabel=lock?'Arco protetto dagli spoiler':arc[0];
 const title=sessionEpisodeTitle(next);
 const titleMissing=!lock&&title===`Episodio ${next}`;
 const status=epStatusLabel(episodeStatus(next));
 const sagaGroup=SAGA_GROUPS.find(g=>next>=g.first&&(next<=g.last||(g.name==='Saga finale'&&next>BASE_MAX)));
 const sagaNumbers=sagaGroup?allCanon.filter(n=>n>=sagaGroup.first&&(n<=sagaGroup.last||(sagaGroup.name==='Saga finale'&&n>BASE_MAX))):[];
 const sagaDone=sagaNumbers.filter(n=>watched.has(n)).length;
 const arcNumbers=arcIndex>=0?allCanon.filter(n=>n>=arcData[arcIndex][1]&&n<=arcData[arcIndex][2]):[];
 const arcDone=arcNumbers.filter(n=>watched.has(n)).length;
 const sagaRemaining=sagaNumbers.length-sagaDone;
 const noProgress=c.done===0;
 const cover=arcIndex>=0?routeArt(arcIndex):sagaRibbon(arc[3]);
 return `<section class="watch-session continue-watch" aria-label="Continua a guardare" data-session-ep="${next}">
  <div class="continue-cover"><img src="${cover}" alt="${lock?'Paesaggio marino, prossima tappa protetta dagli spoiler':'Illustrazione della saga '+cleanText(sagaLabel)}" loading="lazy" decoding="async" class="${lock?'continue-cover-fog':''}"><span class="continue-ep-badge">EP. ${next}</span></div>
  <div class="watch-session-copy">
   <span class="watch-session-kicker">${noProgress?'INIZIA IL PERCORSO':'CONTINUA A GUARDARE'}</span>
   <b>${cleanText(title)}</b>
   <small>Episodio ${next} · ${cleanText(sagaLabel===arcLabel?sagaLabel:sagaLabel+' · '+arcLabel)} · ${status}${titleMissing?' · titolo non ancora nel catalogo':''}</small>
   ${noProgress?`<p class="watch-session-pause">Questo è il tuo primo episodio del percorso: i filler sono esclusi e la protezione spoiler è «${SPOILER_LEVELS[spoilerLevel()]}».</p>`:pauseNote}
   ${continueProgressBar('Percorso',c.done,c.total)}
   ${sagaNumbers.length?continueProgressBar(lock?'Saga attuale':'Saga '+sagaLabel,sagaDone,sagaNumbers.length):''}
   ${arcNumbers.length?continueProgressBar('Arco attuale',arcDone,arcNumbers.length):''}
   <p class="continue-estimate">Tempo stimato per finire${sagaNumbers.length?' la saga: <b>circa '+formatWatchEstimate(sagaRemaining)+'</b> ·':''} il percorso: <b>circa ${formatWatchEstimate(c.remaining)}</b> (stima: circa 24 minuti a episodio). I filler sono esclusi dal percorso${showFiller?', anche se li vedi nelle liste':''}.</p>
  </div>
  <div class="watch-session-actions">
   <button type="button" class="button primary small" data-action="session-watch" data-ep="${next}">✓ Segna visto</button>
   <button type="button" class="button secondary small" data-action="detail" data-ep="${next}">Apri la scheda</button>
   <button type="button" class="button secondary small" data-action="session-watch-continue" data-ep="${next}">${art('route','button-art')} Segna visto e continua</button>
  </div>
  ${legalWatchMarkup(next)}
 </section>`;
}
function markableEpisodeNumbers(from,to){
 const a=Math.min(Number(from),Number(to)),b=Math.max(Number(from),Number(to));
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b>MAX)return[];
 return allCanon.filter(n=>n>=a&&n<=b&&episodeStatus(n)!=='unverified');
}
function applyWatchedBulk(numbers,asWatched){
 const before=typeof unlockedAchievementIds==='function'?unlockedAchievementIds():[];
 let changed=0;
 for(const n of numbers){
  if(!Number.isInteger(n)||filler.has(n)||episodeStatus(n)==='unverified')continue;
  if(asWatched){
   if(!watched.has(n)){watched.add(n);trackWatched(n,true);changed++}
  }else if(watched.has(n)){watched.delete(n);trackWatched(n,false);changed++}
 }
 if(changed){saveAll();if(typeof celebrateNewAchievements==='function')celebrateNewAchievements(before)}
 return changed;
}
function readBulkRange(){
 const from=Number(document.getElementById('bulk-from')?.value);
 const to=Number(document.getElementById('bulk-to')?.value);
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<1||from>MAX||to>MAX)return null;
 return markableEpisodeNumbers(from,to);
}
function markEpisodeSeen(n){
 if(!Number.isInteger(n)||n<1||n>CATALOG_LIMIT)return {ok:false,reason:'invalid'};
 if(filler.has(n))return {ok:false,reason:'filler'};
 if(!allCanon.includes(n))return {ok:false,reason:'not-canon'};
 if(watched.has(n))return {ok:true,changed:false};
 const before=unlockedAchievementIds();
 watched.add(n);
 trackWatched(n,true);
 saveAll();
 celebrateNewAchievements(before);
 return {ok:true,changed:true};
}
function toggleFavorite(n){if(extra.favorites.includes(n))extra.favorites=extra.favorites.filter(v=>v!==n);else extra.favorites.push(n);extra.favoriteEdits[n]={value:extra.favorites.includes(n),at:Date.now()};saveExtra();return extra.favorites.includes(n)}
function downloadJSON(obj,name){const b=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function refreshEpisodeDetail(n){
 const draft=document.getElementById('detail-notes')?.value;
 closeModal(false,{keepRoute:true});render();episodeDetail(n);
 if(draft!==undefined)document.getElementById('detail-notes').value=draft;
}
async function handleExtraAction(action,t){const n=Number(t.dataset.ep);
 switch(action){
 case 'wanted-sealed':{toast('Manifesto ancora sigillato. Avanza sulla Rotta Maggiore o disattiva la protezione spoiler.');return true;}
 case 'character-detail':{const i=Number(t.dataset.character);if(Number.isInteger(i)&&i>=0&&i<CHARACTERS.length)characterDetail(i);return true;}
 case 'character-star':{const id=t.dataset.characterId;if(!id)return true;const selected=toggleCharacterFavorite(id);t.classList.toggle('is-favorite',selected);t.classList.toggle('is-collected',selected);t.setAttribute('aria-pressed',String(selected));const c=CHARACTERS.find(x=>x.id===id);t.setAttribute('aria-label',`${selected?'Rimuovi':'Archivia'} ${c?.name||'personaggio'} ${selected?'dalla':'nella'} collezione`);const opt=document.querySelector('#character-filter option[value=\"favorites\"]');if(opt)opt.textContent=`Archiviati ★ (${extra.characterFavorites.length})`;document.querySelector(`.wanted-poster[data-id="${id}"]`)?.classList.toggle('is-collected',selected);if(characterFilter==='favorites')applyCharacterFilters();if(document.querySelector('.wanted-dossier')&&c){const idx=CHARACTERS.indexOf(c);if(idx>=0)characterDetail(idx)}toast(selected?'Manifesto archiviato':'Manifesto rimosso dall’archivio');return true;}
 case 'crew-technique-detail':{crewTechniqueDetail(t.dataset.technique);return true;}
 case 'crew-technique-episode':{crewTechniqueOpenEpisode(n);return true;}
 case 'wanted-open-episodes':{const first=Number(t.dataset.first);const group=SAGA_GROUPS.find(g=>g.first===first);if(!group||sagaBlocked(first)){toast('Saga ancora protetta dagli spoiler');return true}closeModal(false);episodeSaga=group.name;episodeFilter='canon';episodeQuery='';episodePage=1;setTab('episodes');toast('Episodi di '+group.name);return true}
 case 'wanted-open-saga':{const first=Number(t.dataset.first);if(sagaBlocked(first)){toast('Isola ancora protetta dagli spoiler');return true}closeModal(false);selectedMapFirst=first;setTab('map');document.getElementById('atlas-panel')?.scrollIntoView({block:'nearest',behavior:motionScrollBehavior()});return true}
 case 'route-search':modal('<h3>Cerca nella rotta</h3><label class="note-label">Episodi, saghe e diario<input type="search" id="route-query" autocomplete="off" placeholder="Numero, titolo, saga o nota"></label><p role="status" id="route-count"></p><div id="route-results"></div>');document.getElementById('route-query').focus();return true;
 case 'search-more':showRouteResults(Number(t.dataset.limit));return true;
 case 'search-map':{const first=Number(t.dataset.first);if(blocked(first))return true;selectedMapFirst=first;closeModal(false);setTab('map');const stop=document.querySelector('.gl-island[data-first="'+first+'"],.map-stop[data-first="'+first+'"]');stop?.focus({preventScroll:true});stop?.scrollIntoView({block:'center',behavior:motionScrollBehavior()});document.getElementById('atlas-panel')?.scrollIntoView({block:'nearest',behavior:motionScrollBehavior()});return true}
 case 'go-next':openEpisode(getNext()||start);return true;
 case 'g2-go-next':{const next=getNext();if(!next){toast('Percorso completato 🎉');return true}openEpisode(next);return true}
 case 'g2-open-arc':{const i=Number(t.dataset.arc);if(!arcData[i])return true;tab='path';search='';openArc=i;render();syncRoute('push');setTimeout(()=>document.getElementById('arc-'+i)?.scrollIntoView({behavior:motionScrollBehavior(),block:'center'}),50);return true}
 case 'g2-saga-all':{const g=SAGA_GROUPS.find(x=>x.first===Number(t.dataset.first));if(!g||sagaBlocked(g.first)){toast('Saga ancora protetta dagli spoiler');return true}const ns=sagaCanonNumbers(g);const allDone=ns.length&&ns.every(n=>watched.has(n));confirmBulk(ns,!allDone,allDone?'Rimettere da vedere tutta la saga?':'Segnare vista tutta la saga?');return true}
 case 'detail':if(Number.isInteger(n)&&n>=1&&(n<=BASE_MAX||!!releaseByNumber(n)))episodeDetail(n);return true;
 case 'detail-watch':if(allCanon.includes(n)){const before=unlockedAchievementIds();const snapshot=snapshotWatched([n]);const nowWatched=!watched.has(n);nowWatched?(watched.add(n),trackWatched(n,true)):(watched.delete(n),trackWatched(n,false));saveAll();refreshEpisodeDetail(n);celebrateNewAchievements(before);toastWithUndo(nowWatched?`Episodio ${n} segnato come visto`:`Episodio ${n} rimesso da vedere`,snapshot)}return true;
 case 'session-watch':{const snapshot=snapshotWatched([n]);const r=markEpisodeSeen(n);if(!r.ok){toast(r.reason==='filler'?'I filler non entrano nel percorso':'Episodio non disponibile');return true}render();const following=getNext();if(r.changed)toastWithUndo(following?`Episodio ${n} visto · prossimo: ${following}`:`Episodio ${n} visto · percorso completato`,snapshot);else toast('Già segnato come visto');return true}
 case 'session-continue':
 case 'session-watch-continue':
 case 'detail-watch-continue':{
  const fromDetail=action==='detail-watch-continue';
  if(action!=='session-continue'){
   const r=markEpisodeSeen(n);
   if(!r.ok){toast(r.reason==='filler'?'I filler non entrano nella sessione':'Episodio non disponibile');return true}
  }
  if(fromDetail)closeModal(false);
  const following=getNext();
  render();
  if(following){openEpisode(following);toast('Prossimo: episodio '+following)}
  else toast('Rotta completata sul percorso attuale');
  return true;
 }
 case 'favorite':{const f=toggleFavorite(n);if(document.querySelector('.modal-layer'))refreshEpisodeDetail(n);else render();toast(f?'Aggiunto ai preferiti':'Rimosso dai preferiti');return true}
 case 'rate':extra.ratings[n]=Number(t.dataset.score);extra.ratingEdits[n]=Date.now();saveExtra();refreshEpisodeDetail(n);return true;
 case 'note-save':{const val=String(document.getElementById('detail-notes')?.value||'').slice(0,2500);if(val.trim())extra.notes[n]=val;else delete extra.notes[n];extra.noteEdits[n]=Date.now();delete extra.noteDrafts[n];const saved=saveExtra();closeModal();render();toast(saved?'Nota salvata':'Nota in memoria: esporta i progressi');return true}
 case 'clear-episode-filters':episodeFilter='all';episodeSaga='all';episodeQuery='';episodePage=1;render();syncRoute('replace');return true;
 case 'episodes-more':episodePage++;render();syncRoute('replace');return true;
 case 'open-latest':{if(blocked(weeklyEpisodes.filter(confirmedForRoute)[0]?.number||0)){toast('Rotta protetta dagli spoiler');return true}episodeFilter='all';episodeSaga='Saga finale';episodeQuery='';episodePage=1;setTab('episodes');return true}
 case 'map-select':{const first=Number(t.dataset.first);if(!Number.isInteger(first))return true;if(sagaBlocked(first)){toast('Isola ancora protetta dagli spoiler');return true}selectedMapFirst=first;render();syncRoute('push');document.getElementById('atlas-panel')?.scrollIntoView({block:'nearest',behavior:motionScrollBehavior()});document.querySelector('.gl-island[data-first="'+first+'"]')?.focus({preventScroll:true});return true}
 case 'map-open-episodes':{const first=Number(t.dataset.first);const group=SAGA_GROUPS.find(g=>g.first===first);if(!group||sagaBlocked(first)){toast('Isola ancora protetta dagli spoiler');return true}episodeSaga=group.name;episodeFilter='canon';episodeQuery='';episodePage=1;setTab('episodes');toast('Episodi di '+group.name);return true}
 case 'map-open-arc':
 case 'map-saga':{let first=Number(t.dataset.first);if(sagaBlocked(first)){toast('Isola ancora protetta dagli spoiler');return true}selectedMapFirst=first;const group=SAGA_GROUPS.find(g=>g.first===first);const firstCanon=allCanon.find(n=>n>=first&&n<=(group?.last||1155))||first;const nextIn=allCanon.find(n=>n>=first&&n<=(group?.last||1155)&&!watched.has(n));const target=nextIn||firstCanon;const arc=arcData.findIndex(a=>a[1]<=target&&a[2]>=target);tab='path';openArc=arc>=0?arc:null;search='';render();syncRoute('push');setTimeout(()=>document.getElementById(`arc-${arc}`)?.scrollIntoView({behavior:motionScrollBehavior(),block:'center'}),50);return true}
 case 'jump-episode':{const raw=document.getElementById('jump-episode')?.value;const n=Number(raw);if(!Number.isInteger(n)||n<1||n>MAX){toast('Inserisci un numero episodio valido');return true}openEpisode(n);return true}
 case 'filter-unwatched':episodeFilter='unwatched';episodePage=1;render();syncRoute('replace');return true;
 case 'episode-select-mode':{
  episodeSelectMode=!episodeSelectMode;
  if(!episodeSelectMode)episodeSelected.clear();
  render();return true;
 }
 case 'episode-select-one':{
  if(!episodeSelectMode)return true;
  if(filler.has(n)||episodeStatus(n)==='unverified'){toast('Questo episodio non è nel percorso verificato');return true}
  if(episodeSelected.has(n))episodeSelected.delete(n);else episodeSelected.add(n);
  render();return true;
 }
 case 'bulk-select-clear':episodeSelected.clear();render();return true;
 case 'bulk-select-visible':{
  document.querySelectorAll('.episode-list .ep-select-check:not([disabled])').forEach(btn=>{
   const ep=Number(btn.dataset.ep);if(Number.isInteger(ep))episodeSelected.add(ep);
  });
  render();toast(episodeSelected.size+' episodi selezionati');return true;
 }
 case 'bulk-mark-watched':
 case 'bulk-mark-unwatched':{
  const ns=readBulkRange();
  if(!ns){toast('Inserisci un intervallo valido (Da / A)');return true}
  if(!ns.length){toast('Nessun episodio del percorso in questo intervallo');return true}
  confirmBulk(ns,action==='bulk-mark-watched',action==='bulk-mark-watched'?'Segnare visti questi episodi?':'Rimettere da vedere questi episodi?');
  return true;
 }
 case 'bulk-selected-watched':
 case 'bulk-selected-unwatched':{
  const ns=[...episodeSelected].sort((a,b)=>a-b);
  if(!ns.length){toast('Seleziona almeno un episodio');return true}
  const asWatched=action==='bulk-selected-watched';
  episodeSelected.clear();
  episodeSelectMode=false;
  render();
  confirmBulk(ns,asWatched,asWatched?'Segnare visti gli episodi selezionati?':'Rimettere da vedere gli episodi selezionati?');
  return true;
 }
 case 'bulk-mark-until':{
  if(!Number.isInteger(n)||n<1||n>MAX){toast('Episodio non valido');return true}
  const ns=markableEpisodeNumbers(1,n);
  if(!ns.length){toast('Nessun episodio del percorso fino a qui');return true}
  if(typeof closeModal==='function'){const under=underlyingRoute();closeModal(false,{silent:true});replaceRoute(under)}
  confirmBulk(ns,true,`Segnare visti tutti fino all’episodio ${n}?`);
  return true;
 }
 case 'bulk-confirm':{const run=pendingBulkRun;pendingBulkRun=null;closeModal(false);if(run)run();return true;}
 case 'bulk-cancel':pendingBulkRun=null;closeModal();return true;
 case 'jump-current':{const n=getNext();if(!n){toast('Hai completato la rotta');return true}openEpisode(n);return true}
 case 'hide-completed':extra.hideCompleted=!extra.hideCompleted;extra.settingsUpdatedAt=Date.now();saveExtra();render();toast(extra.hideCompleted?'Saghe completate nascoste':'Tutte le saghe visibili');return true;
 case 'spoiler-level':setSpoilerLevel(t.dataset.level);return true;
 case 'spoiler-reveal':{const key=t.dataset.reveal;if(key){revealedSpoilers.add(key);if(document.querySelector('.modal-layer')){const under=underlyingRoute();closeModal(false,{silent:true});replaceRoute(under)}render();toast('Mostrato solo questo elemento. Il livello spoiler non cambia.')}return true}
 case 'spoiler-toggle':setSpoilerLevel(spoilerLevel()==='full'?'none':'full');return true;
 case 'color-scheme':{const v=t.dataset.scheme;if(!['auto','light','dark'].includes(v))return true;extra.colorScheme=v;extra.settingsUpdatedAt=Date.now();saveExtra();applyTheme();render();toast('Aspetto: '+(v==='auto'?'Automatico, segue il tuo iPhone':v==='dark'?'Scuro':'Chiaro'));return true}
 case 'text-size':{const v=t.dataset.size;if(!['normal','large','xlarge'].includes(v))return true;extra.textSize=v;extra.settingsUpdatedAt=Date.now();saveExtra();applyTheme();render();toast('Dimensione testo aggiornata');return true}
 case 'theme-toggle':extra.appearanceStyle=extra.appearanceStyle==='anime'?'ocean':'anime';extra.theme=extra.appearanceStyle==='ocean'?'ocean':'light';extra.settingsUpdatedAt=Date.now();saveExtra();applyTheme();render();return true;
 case 'visual-reset':extra.colorScheme='auto';extra.textSize='normal';extra.appearanceStyle='anime';extra.symbolStyle='anime';extra.colorPalette='coral';extra.customAccent='#dc4c34';extra.animationLevel='full';extra.theme='light';extra.settingsUpdatedAt=Date.now();saveExtra();applyTheme();render();toast('Grafica anime ripristinata');return true;
 case 'share-backup':{const backup={app:'Rotta Canonica',version:5,exported:new Date().toISOString(),start,watched:[...watched],extras:extra};const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});const file=new File([blob],'rotta-canonica-backup.json',{type:'application/json'});try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Backup Rotta Canonica'});toast('Backup condiviso')}else exportProgress()}catch(e){if(e.name!=='AbortError'){exportProgress();toast('Backup scaricato per condividerlo manualmente')}}return true}
 case 'notification-test':{if(!('Notification' in window)){toast('Notifiche non disponibili in questo browser: su iPhone apri l’app dalla schermata Home');return true}try{const p=await Notification.requestPermission();if(p!=='granted'){toast('Permesso notifiche non concesso: riattivalo nelle impostazioni dell’iPhone');if(tab==='settings')render();return true}let shown=false;try{const reg=await navigator.serviceWorker?.ready;if(reg?.showNotification){await reg.showNotification('Rotta Canonica',{body:'Prova riuscita: le notifiche funzionano su questo dispositivo.',icon:'/icon-192.png',badge:'/icon-192.png'});shown=true}}catch{}if(!shown){try{new Notification('Rotta Canonica',{body:'Prova riuscita: le notifiche funzionano su questo dispositivo.'});shown=true}catch{}}toast(shown?'Notifica di prova inviata':'Permesso concesso, ma la notifica di prova non è partita qui');if(tab==='settings')render()}catch{toast('Notifiche non disponibili qui')}return true}
 case 'toggle-new-episode-alerts':{
  extra.notifyNewEpisodes=!extra.notifyNewEpisodes;saveExtra();
  if(extra.notifyNewEpisodes){
   try{if('Notification' in window){const p=await Notification.requestPermission();if(p!=='granted')toast('Consenti le notifiche per ricevere gli avvisi')}}catch{}
   if(typeof checkNewEpisodeAlerts==='function')checkNewEpisodeAlerts(true);
  }
  toast(extra.notifyNewEpisodes?'Avvisi nuovi episodi attivati':'Avvisi nuovi episodi disattivati');
  render();return true;
 }
 case 'quiz-category':{if(QUIZ_CATEGORIES[t.dataset.category]){quizState.category=t.dataset.category;quizState.started=false;quizState.finished=false;render()}return true}
 case 'quiz-difficulty':{if(QUIZ_DIFFICULTIES[t.dataset.difficulty]){quizState.difficulty=t.dataset.difficulty;quizState.started=false;quizState.finished=false;render()}return true}
 case 'quiz-start':startQuiz();return true;
 case 'quiz-answer':{const i=Number(t.dataset.option);if(!quizState.started||quizState.finished||quizState.selected!==null)return true;const q=quizState.questions[quizState.index];if(!q||!Number.isInteger(i)||i<0||i>=q.options.length)return true;quizState.selected=i;if(i===q.answer)quizState.score++;render();return true}
 case 'quiz-next':{if(quizState.selected===null)return true;if(quizState.index+1>=quizState.questions.length){finishQuiz()}else{quizState.index++;quizState.selected=null}render();window.scrollTo({top:0,behavior:motionScrollBehavior()});return true}
 case 'quiz-quit':{quizState={...quizState,questions:[],index:0,score:0,selected:null,finished:false,started:false};render();return true}
 case 'check-new-episodes':{if(typeof loadWeeklyEpisodes==='function')await loadWeeklyEpisodes();if(typeof checkNewEpisodeAlerts==='function')await checkNewEpisodeAlerts(true);else toast('Controllo nuove puntate non disponibile');if(tab==='settings')render();return true}
 case 'release-ics':downloadReleaseIcs();return true;
 case 'push-enable':{if(typeof enableDevicePush==='function')await enableDevicePush();return true}
 case 'push-disable':{if(typeof disableDevicePush==='function')await disableDevicePush();return true}
 case 'offline-prepare':requestOfflinePrepare(true);toast('Preparazione offline avviata in sottofondo');setTimeout(refreshOfflineStatus,3000);return true;
 case 'catalog-import':modal('<h3>Importa metadati degli episodi</h3><p>JSON con <code>{"episodes":[{"n":92,"chapter":"130","summary":"Testo originale","source":{"url":"https://fonte.example/...","checkedAt":"2026-11-24"}}]}</code>. Occorre una fonte HTTPS; non modifica la classificazione filler/canonico.</p><input id="catalog-file" type="file" accept=".json,application/json"><div class="modal-buttons"><button class="button secondary" data-action="modal-cancel">Annulla</button><button class="button primary" data-action="catalog-confirm">Importa</button></div>');return true;
 case 'catalog-confirm':{const f=document.getElementById('catalog-file')?.files?.[0];if(!f){toast('Seleziona un file JSON');return true}try{if(f.size>1000000)throw Error('file too large');const d=JSON.parse(await f.text());if(!Array.isArray(d.episodes)||d.episodes.length>1155)throw Error('bad schema');let count=0;for(const ep of d.episodes){if(!Number.isInteger(ep.n)||ep.n<1||ep.n>BASE_MAX)continue;
 if(typeof ep.source?.url!=='string'||!/^https:\/\/[^\s]+$/i.test(ep.source.url)||!/^\d{4}-\d{2}-\d{2}$/.test(ep.source.checkedAt||''))continue;
 const clean={};for(const k of ['title','chapter','duration','summary'])if(typeof ep[k]==='string'&&ep[k].trim())clean[k]=ep[k].slice(0,k==='summary'?650:170);
 if(Object.keys(clean).length){extra.catalogOverride[ep.n]={...clean,source:{url:ep.source.url,checkedAt:ep.source.checkedAt}};count++}}saveExtra();closeModal();render();toast(`${count} schede importate`)}catch{toast('JSON non valido o troppo grande')}return true}
 default:return false;
 }}
/* Pacchetto E: Chiaro/Scuro/Automatico. Automatico predefinito segue iPhone;
   chi aveva scelto lo stile Notte viene mappato a Scuro, gli altri stili restano
   nelle Avanzate. Nessun dato viene eliminato. */
function colorSchemeChoice(){return ['auto','light','dark'].includes(extra.colorScheme)?extra.colorScheme:(extra.appearanceStyle==='night'?'dark':'auto')}
function effectiveColorScheme(){const c=colorSchemeChoice();if(c!=='auto')return c;try{return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch{return 'light'}}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(colorSchemeChoice()==='auto'){applyTheme();if(typeof render==='function'&&typeof tab!=='undefined'&&tab==='settings')render()}})}catch{}
function applyTheme(){
 const root=document.documentElement;
 const scheme=effectiveColorScheme();
 root.dataset.colorScheme=scheme;root.dataset.colorSchemeChoice=colorSchemeChoice();
 root.dataset.textSize=['normal','large','xlarge'].includes(extra.textSize)?extra.textSize:'normal';
 root.style.colorScheme=scheme;
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=scheme==='dark'?'#071E2B':'#0B3A4F';
 const style=['anime','atlas-grid','scenic','ocean','night','classic'].includes(extra.appearanceStyle)?extra.appearanceStyle:'anime';
 const symbols=['anime','vintage','vector'].includes(extra.symbolStyle)?extra.symbolStyle:'anime';
 const palette=['coral','sea','gold','violet','custom'].includes(extra.colorPalette)?extra.colorPalette:'coral';
 const motion=['full','soft','off'].includes(extra.animationLevel)?extra.animationLevel:'full';
 const colors={coral:'#d94d34',sea:'#117fa9',gold:'#b98524',violet:'#8355bb',custom:extra.customAccent};
 root.dataset.theme=style==='ocean'||style==='night'?'ocean':'light';
 root.dataset.atlas=style==='atlas-grid'?'atlas-grid':(style==='anime'?'anime':'off');
 root.dataset.visualStyle=['atlas-grid','scenic'].includes(style)?'anime':style;root.dataset.symbolStyle=symbols;root.dataset.colorPalette=palette;root.dataset.animationLevel=motion;
 const hex=/^#[0-9a-fA-F]{6}$/.test(colors[palette])?colors[palette]:'#d94d34';
 root.style.setProperty('--anime-accent',hex);
 root.style.setProperty('--gl-coral',hex);
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4));
 const lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 root.style.setProperty('--anime-accent-ink',lum>0.37?'#2d2018':'#fff8e3');
 /* color-scheme impostato sopra dal Pacchetto E */
}
function checkReminder(){if(!extra.reminderDays||!Object.keys(extra.watchedAt).length)return;const d=Math.max(...Object.values(extra.watchedAt).map(x=>Date.parse(x)).filter(Number.isFinite));if(Date.now()-d>extra.reminderDays*86400000)setTimeout(()=>toast('La tua rotta ti aspetta: scegli il prossimo episodio canonico.'),1800)}

function rewardModal(items){
 const list=Array.isArray(items)?items.filter(Boolean):[];
 const primary=list[0];
 const title=primary?cleanText(primary.title):'Ricompensa sbloccata!';
 const detail=primary?cleanText(primary.detail):(list.length?`${list.length} nuovi traguardi.`:'Hai raggiunto un nuovo traguardo.');
 const more=list.length>1?`<ul class="reward-list">${list.slice(1).map(a=>`<li><b>${cleanText(a.title)}</b> — ${cleanText(a.detail)}</li>`).join('')}</ul>`:'';
 modal(`<div class="reward-celebration"><span class="eyebrow">TESORO SCOPERTO!</span><div class="reward-open-art">${art('chest','reward-closed')}${art(primary?.icon||'loot','reward-open')}</div><h3>${title}</h3><p>${detail}</p>${more}<div class="modal-buttons"><button class="button primary" data-action="modal-cancel">Continua l’avventura</button><button class="button secondary" data-tab="achievements">Ricompense</button></div></div>`);
}

/* v8 · Ricerca istantanea senza ricostruire le card e perdere il focus. */
document.addEventListener('input',e=>{if(e.target?.id==='character-search'){characterQuery=e.target.value;applyCharacterFilters();syncRoute('replace')}});
document.addEventListener('change',e=>{
 if(e.target?.id==='character-filter'){characterFilter=e.target.value;applyCharacterFilters();syncRoute('replace')}
 if(e.target?.id==='character-sort'){characterSort=['name','unlock','saga'].includes(e.target.value)?e.target.value:'saga';render();syncRoute('replace')}
});

function searchKey(value){
 return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('it');
}
function routeResults(query){
 const term=searchKey(query);
 if(!term)return [];
 const horizon=spoilerLevel()==='none'?spoilerHorizon():Infinity;
 const groups=[];
 const sagas=SAGA_GROUPS.filter(g=>g.first<=horizon&&searchKey(g.name).includes(term));
 groups.push(['Saghe sulla mappa',sagas.map(g=>({label:g.name,action:'search-map',id:g.first}))]);
 const episodes=[],notes=[];
 for(const n of availableEpisodeNumbers()){
  const exact=String(n)===term;
  if(n>horizon){
   if(exact)episodes.push({label:'Episodio '+n+' · Contenuti protetti',action:'detail',id:n});
   continue;
  }
  const ep=epInfo(n);
  if(exact||[ep.title,ep.arc,ep.saga].some(t=>searchKey(t).includes(term))){
   const label='Episodio '+n;
   episodes.push({label:ep.title===label?label:label+' · '+ep.title,action:'detail',id:n});
  }
  for(const [kind,value] of [['Nota',extra.notes[n]],['Bozza',extra.noteDrafts[n]]]){
   if(value && (exact||searchKey(value).includes(term)))notes.push({label:kind+' · Ep. '+n+' · '+String(value).slice(0,90),action:'detail',id:n});
  }
 }
 return [...groups,['Diario',notes],['Episodi',episodes]];
}
function showRouteResults(limit=12){
 const input=document.getElementById('route-query'),target=document.getElementById('route-results');
 if(!input||!target)return;
 const groups=routeResults(input.value),total=groups.reduce((sum,[,items])=>sum+items.length,0);
 target.innerHTML=groups.filter(([,items])=>items.length).map(([name,items])=>`<section><h4>${name} (${items.length})</h4>${items.slice(0,limit).map(item=>`<button class="button small secondary route-result" data-action="${item.action}" data-first="${item.id}" data-ep="${item.id}">${cleanText(item.label)}</button>`).join(' ')}</section>`).join('')+(groups.some(([,items])=>items.length>limit)?`<button class="button small" data-action="search-more" data-limit="${limit+24}">Mostra altri risultati</button>`:'');
 document.getElementById('route-count').textContent=input.value.trim()?(total?total+' risultati':'Nessun risultato'):'';
}
document.addEventListener('input',e=>{
 if(e.target.id==='route-query')showRouteResults();
 if(e.target.id!=='detail-notes')return;
 const n=e.target.dataset.ep,text=e.target.value;
 if(text===String(extra.notes[n]||''))delete extra.noteDrafts[n];
 else extra.noteDrafts[n]=text;
 const ok=saveExtra();
 document.getElementById('draft-status').textContent=ok?(Object.hasOwn(extra.noteDrafts,n)?'Bozza salvata sul dispositivo':'Nessuna modifica in bozza'):'Memoria non disponibile: esporta i progressi.';
});


/* Pacchetto G tappa 1: menu completo col pollice. Foglio dal basso con
   tutte le sezioni reali; non crea voci di cronologia (routing F intatto),
   la sezione Altro esistente resta raggiungibile come voce del menu. */
const ALL_MENU_SECTIONS=[
 ['path','Home','La tua rotta e Continua a guardare','compass'],
 ['episodes','Episodi','Guida e ricerca puntate','episode'],
 ['map','Mappa','Saghe e isole','map'],
 ['recover','Recupera','Dal live action all’anime','locator'],
 ['films','Film','Film separati da anime e manga','episode'],
 ['characters','Personaggi','Enciclopedia senza spoiler','spyglass'],
 ['journal','Diario','Note, preferiti e voti','loot'],
 ['achievements','Ricompense','Traguardi sbloccabili','chest'],
 ['filler','Filler','Episodi fuori rotta','flag'],
 ['stats','Progressi','Statistiche del viaggio','progress'],
 ['quiz','Quiz','Domande senza spoiler','spyglass'],
 ['settings','Impostazioni','Aspetto, backup e offline','wheel'],
 ['more','Altro','Tutti i servizi insieme','treasure']
];
let allMenuReturnFocus=null;
function closeAllMenu(){
 document.querySelector('.all-menu-layer')?.remove();
 document.getElementById('app')?.removeAttribute('inert');
 document.querySelector('[data-action="open-all-menu"]')?.setAttribute('aria-expanded','false');
 if(allMenuReturnFocus&&document.contains(allMenuReturnFocus))allMenuReturnFocus.focus({preventScroll:true});
 allMenuReturnFocus=null;
}
function openAllMenu(){
 closeAllMenu();
 allMenuReturnFocus=document.activeElement;
 const items=ALL_MENU_SECTIONS.map(([id,label,hint,asset])=>`<button type="button" class="all-menu-item ${tab===id?'active':''}" data-tab="${id}" aria-current="${tab===id?'page':'false'}">${art(asset,'all-menu-art')}<span class="all-menu-copy"><b>${label}</b><small>${hint}</small></span>${tab===id?'<span class="all-menu-here">Sei qui</span>':''}</button>`).join('');
 document.body.insertAdjacentHTML('beforeend',`<div class="all-menu-layer" data-action="close-all-menu-bg"><div class="all-menu-sheet" role="dialog" aria-modal="true" aria-label="Tutte le sezioni" tabindex="-1"><div class="all-menu-head"><div><h2>Tutte le sezioni</h2><p>Tocca una sezione per andarci subito.</p></div><button type="button" class="all-menu-close" data-action="close-all-menu" aria-label="Chiudi il menu">✕</button></div><button type="button" class="all-menu-search" data-action="all-menu-search">${icon('search')} Cerca nella rotta</button><div class="all-menu-grid">${items}</div></div></div>`);
 document.getElementById('app')?.setAttribute('inert','');
 document.querySelector('[data-action="open-all-menu"]')?.setAttribute('aria-expanded','true');
 document.querySelector('.all-menu-close')?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-action="open-all-menu"],[data-action="close-all-menu"],[data-action="close-all-menu-bg"],[data-action="all-menu-search"]');
 const tabBtn=e.target.closest('.all-menu-item[data-tab]');
 if(tabBtn){closeAllMenu();return} // setTab gestito dal listener principale
 if(!t)return;
 if(t.dataset.action==='open-all-menu'){e.preventDefault();openAllMenu()}
 else if(t.dataset.action==='close-all-menu'){e.preventDefault();closeAllMenu()}
 else if(t.dataset.action==='close-all-menu-bg'&&e.target===t){closeAllMenu()}
 else if(t.dataset.action==='all-menu-search'){e.preventDefault();closeAllMenu();document.querySelector('[data-action="route-search"]')?.click()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.all-menu-layer'))closeAllMenu()});

/* Pacchetto F: navigazione vera con indirizzo hash, indietro/avanti veri,
   ricarica sul posto, aggiornamento su tocco e offline onesto.
   Nessun dato viene eliminato: le rotte vivono solo nell'indirizzo. */
const ROUTE_SLUGS={path:'rotta',episodes:'episodi',map:'mappa',recover:'recupera',filler:'filler',stats:'progressi',characters:'personaggi',journal:'diario',achievements:'ricompense',settings:'impostazioni',more:'altro',quiz:'quiz',films:'film'};
const ROUTE_TABS=Object.fromEntries(Object.entries(ROUTE_SLUGS).map(([t,s])=>[s,t]));
let applyingRoute=false,modalRoute=null,lastRouteHash=null,routeScrollTimer=null;
function routeParams(pairs){const p=new URLSearchParams();for(const[k,v]of pairs)if(v!==null&&v!==undefined&&v!==''&&v!==false)p.set(k,String(v));const s=p.toString();return s?'?'+s:''}
function buildRoute(){
 if(modalRoute?.kind==='episode')return '#/episodi/'+modalRoute.n;
 if(modalRoute?.kind==='character')return '#/personaggi/'+encodeURIComponent(modalRoute.id);
 const slug=ROUTE_SLUGS[tab]||'rotta';
 if(tab==='path')return '#/rotta'+routeParams([['arco',openArc],['q',search]]);
 if(tab==='episodes')return '#/episodi'+routeParams([['tipo',episodeFilter!=='canon'?episodeFilter:null],['saga',episodeSaga!=='all'?episodeSaga:null],['q',episodeQuery],['pagina',episodePage>1?episodePage:null]]);
 if(tab==='map')return '#/mappa'+routeParams([['isola',selectedMapFirst]]);
 if(tab==='characters')return '#/personaggi'+routeParams([['q',characterQuery],['filtro',characterFilter!=='all'?characterFilter:null],['ordine',characterSort!=='saga'?characterSort:null]]);
 return '#/'+slug;
}
function parseRoute(hash){
 const raw=String(hash||'').replace(/^#\/?/,'');
 const [pathPart,queryPart='']=raw.split('?');
 const parts=pathPart.split('/').filter(Boolean).map(s=>{try{return decodeURIComponent(s)}catch{return s}});
 const q=new URLSearchParams(queryPart);
 const slug=parts[0]||'rotta';
 const route={tab:ROUTE_TABS[slug]||'path',params:q,detail:null,character:null};
 if(slug==='episodi'&&parts[1]){const n=Number(parts[1]);if(Number.isInteger(n)&&n>=1&&n<=CATALOG_LIMIT)route.detail=n;route.tab='episodes'}
 if(slug==='personaggi'&&parts[1]){route.character=parts[1];route.tab='characters'}
 if(slug==='rotta'&&parts[1]==='arco'&&parts[2]!==undefined)q.set('arco',parts[2]);
 if(slug==='mappa'&&parts[1])q.set('isola',parts[1]);
 return route;
}
function saveRouteScroll(){try{history.replaceState({...history.state,rottaScroll:window.scrollY},'',location.hash||buildRoute())}catch{}}
function pushRoute(hash){
 if(applyingRoute||!hash||hash===location.hash){lastRouteHash=location.hash;return}
 saveRouteScroll();
 try{history.pushState({rottaScroll:0,rottaModal:!!modalRoute},'',hash)}catch{}
 lastRouteHash=hash;
}
function replaceRoute(hash){
 if(applyingRoute||!hash)return;
 try{history.replaceState({...history.state,rottaScroll:window.scrollY},'',hash)}catch{}
 lastRouteHash=hash;
}
function syncRoute(mode='replace'){const hash=buildRoute();if(mode==='push')pushRoute(hash);else replaceRoute(hash)}
function routeModalOpened(kind,value){
 const next=kind==='episode'?{kind,n:value}:{kind,id:value};
 const same=modalRoute&&modalRoute.kind===next.kind&&(modalRoute.n===next.n&&modalRoute.id===next.id);
 modalRoute=next;
 if(!applyingRoute&&!same)pushRoute(buildRoute());
}
function underlyingRoute(){
 if(modalRoute?.kind==='episode')return '#/episodi'+routeParams([['tipo',episodeFilter!=='canon'?episodeFilter:null],['saga',episodeSaga!=='all'?episodeSaga:null],['q',episodeQuery],['pagina',episodePage>1?episodePage:null]]);
 if(modalRoute?.kind==='character')return '#/personaggi'+routeParams([['q',characterQuery],['filtro',characterFilter!=='all'?characterFilter:null],['ordine',characterSort!=='saga'?characterSort:null]]);
 return buildRoute();
}
function applyRoute(route,state={},opts={}){
 applyingRoute=true;
 try{
  if(typeof closeModal==='function')closeModal(false,{silent:true});
  modalRoute=null;
  tab=route.tab;
  if(tab==='path'){
   const arco=Number(route.params.get('arco'));
   openArc=Number.isInteger(arco)&&arco>=0&&arco<arcData.length?arco:null;
   search=route.params.get('q')||'';
  }else{openArc=null;search=''}
  if(tab==='episodes'){
   episodeFilter=['canon','all','filler','mixed','unverified','unwatched','watched','favorites'].includes(route.params.get('tipo'))?route.params.get('tipo'):'canon';
   episodeSaga=SAGA_GROUPS.some(g=>g.name===route.params.get('saga'))?route.params.get('saga'):'all';
   episodeQuery=route.params.get('q')||'';
   const pagina=Number(route.params.get('pagina'));
   episodePage=Number.isInteger(pagina)&&pagina>=1&&pagina<=100?pagina:1;
  }
  if(tab==='map'){
   const isola=Number(route.params.get('isola'));
   selectedMapFirst=SAGA_GROUPS.some(g=>g.first===isola)?isola:null;
  }
  if(tab==='characters'){
   characterQuery=route.params.get('q')||'';
   characterFilter=['all','crew','encounters','discovered','locked','favorites'].includes(route.params.get('filtro'))?route.params.get('filtro'):'all';
   characterSort=['saga','name','unlock'].includes(route.params.get('ordine'))?route.params.get('ordine'):'saga';
  }
  render();
  const names={path:'La tua rotta',episodes:'Guida episodi',map:'Mappa',recover:'Live action',filler:'Filler',stats:'Progressi',characters:'Personaggi',journal:'Diario',achievements:'Ricompense',settings:'Impostazioni',more:'Altre sezioni',quiz:'Quiz',films:'Film'};
  document.title=(names[tab]||'Rotta Canonica')+' — Rotta Canonica';
  if(route.detail){modalRoute={kind:'episode',n:route.detail};episodeDetail(route.detail)}
  else if(route.character){
   const idx=CHARACTERS.findIndex(c=>c.id===route.character);
   if(idx>=0&&!characterBlocked(CHARACTERS[idx])){modalRoute={kind:'character',id:route.character};characterDetail(idx)}
   else if(idx>=0)toast('Manifesto ancora sigillato. Avanza sulla Rotta Maggiore o usa «Mostra comunque».');
  }
  const scroll=Number(state?.rottaScroll);
  if(Number.isFinite(scroll)&&scroll>0)requestAnimationFrame(()=>window.scrollTo({top:scroll,behavior:'instant'}));
  else if(tab==='path'&&openArc!==null&&!opts.keepScroll)requestAnimationFrame(()=>document.getElementById('arc-'+openArc)?.scrollIntoView({behavior:'instant',block:'center'}));
  else if(tab==='map'&&selectedMapFirst!==null&&!opts.keepScroll)requestAnimationFrame(()=>document.getElementById('atlas-panel')?.scrollIntoView({behavior:'instant',block:'nearest'}));
  else if(!route.detail&&!route.character&&!opts.keepScroll)window.scrollTo({top:0,behavior:'instant'});
 }finally{applyingRoute=false;lastRouteHash=location.hash}
}
function initRouting(){
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 const hasHash=!!location.hash&&location.hash!=='#';
 if(!hasHash){try{history.replaceState({rottaScroll:0},'','#/rotta')}catch{}}
 else if(parseRoute(location.hash).detail||parseRoute(location.hash).character){
  try{history.replaceState({...history.state,rottaCold:true,rottaModal:true},'',location.hash)}catch{}
 }
 applyRoute(parseRoute(location.hash),history.state||{});
 window.addEventListener('popstate',e=>{
  if(location.hash===lastRouteHash&&!document.querySelector('.modal-layer'))return;
  applyRoute(parseRoute(location.hash),e.state||{});
 });
 window.addEventListener('hashchange',()=>{
  if(location.hash==='#app'){replaceRoute(lastRouteHash||'#/rotta');document.getElementById('app')?.focus({preventScroll:true});return}
  if(location.hash===lastRouteHash)return;
  applyRoute(parseRoute(location.hash),history.state||{});
 });
 window.addEventListener('scroll',()=>{
  clearTimeout(routeScrollTimer);
  routeScrollTimer=setTimeout(saveRouteScroll,250);
 },{passive:true});
}
/* Offline onesto: peso e limite dichiarati, preparazione in sottofondo. */
const OFFLINE_INFO={coreMB:'circa 0,9 MB',fullMB:'circa 10,4 MB',imageLimit:140};
function offlineSaveData(){try{const c=navigator.connection;return !!(c&&(c.saveData||/2g/.test(c.effectiveType||'')))}catch{return false}}
function offlinePanelMarkup(){
 return `<section class="paper-panel offline-panel"><h3>${art('download')} Uso senza connessione</h3>
 <p>All’installazione prepariamo subito l’essenziale (${OFFLINE_INFO.coreMB}: app, indice episodi e nuove uscite). Con una connessione normale prepariamo poi in sottofondo sinossi e illustrazioni principali, fino a <b>${OFFLINE_INFO.imageLimit} immagini</b>, per un totale di <b>${OFFLINE_INFO.fullMB}</b> sul dispositivo. Così, dopo la prima apertura online, la guida resta completa anche offline.</p>
 <p class="smallprint">${offlineSaveData()?'Sul tuo dispositivo è attivo il risparmio dati (o una connessione lenta): non scarichiamo nulla in sottofondo. Puoi preparare tutto ora con il pulsante qui sotto.':'Se attivi il risparmio dati, la preparazione in sottofondo si ferma: restano l’essenziale e ciò che hai già aperto.'} Se un’illustrazione non è ancora stata preparata, offline vedrai un segnaposto chiaro invece di uno spazio vuoto.</p>
 <p class="smallprint" id="offline-status" role="status">Controllo cosa è già pronto sul dispositivo…</p>
 <div class="row-buttons"><button class="button small primary" data-action="offline-prepare">Prepara ora per l’offline</button></div></section>`;
}
async function refreshOfflineStatus(){
 const el=document.getElementById('offline-status');if(!el)return;
 try{
  const keys=await caches.keys();
  let images=0,details=false;
  for(const key of keys){
   const cache=await caches.open(key);
   const reqs=await cache.keys();
   images+=reqs.filter(r=>/\.(webp|png|svg)$/i.test(new URL(r.url).pathname)).length;
   if(reqs.some(r=>new URL(r.url).pathname==='/data/episodes-details.json'))details=true;
  }
  let usage='';
  if(navigator.storage?.estimate){const est=await navigator.storage.estimate();if(est.usage)usage=' Spazio usato dall’app: circa '+(est.usage/1048576).toFixed(1).replace('.',',')+' MB.'}
  el.textContent=`Pronti sul dispositivo: ${Math.min(images,OFFLINE_INFO.imageLimit)} illustrazioni su ${OFFLINE_INFO.imageLimit}${details?', sinossi complete':', sinossi non ancora preparate'}.${usage}`;
 }catch{el.textContent='Non riesco a controllare la preparazione offline su questo dispositivo.'}
}
function requestOfflinePrepare(manual=false){
 if(!manual&&offlineSaveData())return;
 if(!('serviceWorker' in navigator))return;
 navigator.serviceWorker.ready.then(reg=>{
  const target=reg.active||navigator.serviceWorker.controller;
  target?.postMessage({type:'ROTTA_PREPARE_OFFLINE',manual:!!manual});
 }).catch(()=>{});
}
function updateOfflineBanner(){
 const banner=document.getElementById('offline-banner');
 if(banner)banner.hidden=navigator.onLine;
}
