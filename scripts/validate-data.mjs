// Deterministic offline checks for catalog provenance, source coverage and release feed.
import {readFile} from 'node:fs/promises';
const read=async f=>JSON.parse(await readFile(f,'utf8'));
const base=await read('data/episodes.json'),feed=await read('data/episodes-latest.json'),index=await read('data/episodes-index.json'),details=await read('data/episodes-details.json');
const BASE=1155,url=s=>typeof s?.url==='string'&&/^https:\/\/[^\s]+$/.test(s.url);
if(!Array.isArray(base.episodes)||base.episodes.length!==BASE)throw Error('Expected 1155 baseline episodes');
let titles=0,summaries=0,chapters=0;
for(let i=0;i<BASE;i++){const ep=base.episodes[i];if(ep?.n!==i+1)throw Error('Missing / duplicate baseline episode '+(i+1));
 if(ep.title){titles++;if(!url(ep.source)&&!url(ep.titleSource))throw Error('Title missing source: '+ep.n)}
 if(ep.summary){summaries++;if(!url(ep.summarySource)&&!url(ep.editorialSource))throw Error('Summary missing source: '+ep.n);if(ep.summary.length>650)throw Error('Summary too long: '+ep.n)}
 if(ep.chapter){chapters++;if(!url(ep.chapterSource)&&!url(ep.editorialSource))throw Error('Chapter mapping missing source: '+ep.n);if(ep.chapter.length>150)throw Error('Chapter field too long: '+ep.n)}
 if(ep.chapterDetails!==undefined&&!Array.isArray(ep.chapterDetails))throw Error('Invalid chapter details: '+ep.n);
 if(Array.isArray(ep.chapterDetails)&&ep.chapterDetails.length>60)throw Error('Too many chapter references: '+ep.n)}
const invalidTitles=base.episodes.filter(e=>/^(?:navigazione|navigation|curiosit[aà]|note|notes|differenze\s+(?:fra|tra)\s+manga\s+e\s+anime\s*=?|site\s+navigation)$/i.test(String(e.title||'').trim())).map(e=>e.n);
if(invalidTitles.length)throw Error('Corrupted episode titles: '+invalidTitles.length+' generic page headings; samples '+invalidTitles.slice(0,8).join(', '));
const allowEmpty=process.argv.includes('--allow-empty');
if(!allowEmpty&&titles<900)throw Error('Verified episode-title coverage unexpectedly dropped: '+titles+'/1155');
if(!allowEmpty&&summaries<900)throw Error('Summary coverage too low: '+summaries+'/1155');
if(!allowEmpty&&chapters<900)throw Error('Chapter coverage too low: '+chapters+'/1155');
if(feed.schemaVersion!==1||!Array.isArray(feed.episodes))throw Error('Bad weekly feed');
const seen=new Set();let latest=BASE;
for(const e of feed.episodes){if(!Number.isInteger(e.number)||e.number<=BASE||e.number>3000||seen.has(e.number))throw Error('Bad episode number '+e.number);seen.add(e.number);latest=Math.max(latest,e.number);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(e.aired||''))throw Error('Aired date missing '+e.number);
 if(Number.isNaN(Date.parse(e.aired))||Date.parse(e.aired)>Date.now()+86400000)throw Error('Future/invalid aired date '+e.number);
 if(!['canon','mixed','filler','unverified'].includes(e.classification))throw Error('Invalid classification '+e.number);
 if(e.title&&!url(e.source)&&!url(e.titleSource))throw Error('New title missing source '+e.number);
 if(e.summary&&!url(e.summarySource)&&!url(e.editorialSource))throw Error('New summary missing source '+e.number);
 if(e.chapter&&!url(e.chapterSource)&&!url(e.editorialSource))throw Error('New chapter mapping missing source '+e.number);
 if(e.classification!=='unverified'&&(!url(e.classificationReview)||!/^\d{4}-\d{2}-\d{2}$/.test(e.classificationReview?.checkedAt||'')))throw Error('Missing classification source '+e.number)}
if(Number(feed.latest||BASE)!==latest)throw Error('Latest episode pointer is stale');
console.log('Catalog provenance OK:',{episodes:BASE,titles,summaries,chapterMappings:chapters,newEpisodes:feed.episodes.length,latest});

// Pacchetto B: indice leggero e dettagli devono rispecchiare episodes.json (rigenera: node scripts/build-catalog.mjs).
if(!Array.isArray(index.episodes)||index.episodes.length!==BASE)throw Error('Indice leggero non allineato: rigenera con build-catalog');
if(!Array.isArray(details.episodes)||details.episodes.length!==BASE)throw Error('Dettagli non allineati: rigenera con build-catalog');
for(let i=0;i<BASE;i++){const ep=base.episodes[i],ix=index.episodes[i],dt=details.episodes[i];
 if(ix.n!==ep.n||(ix.title||null)!==(ep.title||null)||(ix.chapter||null)!==(ep.chapter||null)||!!ix.hasSummary!==!!ep.summary)throw Error('Indice leggero stale episodio '+ep.n+': rigenera con build-catalog');
 if(dt.n!==ep.n||(dt.summary||null)!==(ep.summary||null))throw Error('Dettagli stale episodio '+ep.n+': rigenera con build-catalog');}
console.log('Catalogo diviso OK: indice leggero e dettagli allineati');
