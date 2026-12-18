// Pacchetto D: importa i titoli mancanti dalle schede One Piece Wiki Italia
// (campo "titolotrad" del Profilo episodio) e la data giapponese ("datajp").
// Fonte già usata dal catalogo, CC BY-SA 3.0. Nessun titolo inventato:
// se la scheda non ha il campo, l'episodio resta senza titolo e viene contato.
import {readFile,writeFile} from 'node:fs/promises';
const API='https://onepiece.fandom.com/it/api.php';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const doc=JSON.parse(await readFile('data/episodes.json','utf8'));
if(!Array.isArray(doc.episodes))throw Error('Catalogo non valido');
const missing=doc.episodes.filter(e=>!e.title||/^Episodio \d+$/.test(e.title));
console.log('Titoli mancanti prima:',missing.length);
const months={gennaio:1,febbraio:2,marzo:3,aprile:4,maggio:5,giugno:6,luglio:7,agosto:8,settembre:9,ottobre:10,novembre:11,dicembre:12};
function field(text,name){
 const m=String(text).match(new RegExp('^\\s*\\|\\s*'+name+'\\s*=\\s*([^\\n|]+)','im'));
 return m?m[1].replace(/<[^>]*>/g,'').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g,'$2').replace(/\[\[([^\]]+)\]\]/g,'$1').trim():'';
}
function airDate(text){
 const raw=field(text,'datajp');
 const it=raw.match(/(\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\s+(\d{4})/i);
 if(it)return it[3]+'-'+String(months[it[2].toLowerCase()]).padStart(2,'0')+'-'+String(it[1]).padStart(2,'0');
 const iso=raw.match(/(\d{4})-(\d{2})-(\d{2})/);
 return iso?iso[0]:null;
}
async function queryPages(numbers){
 const titles=numbers.map(n=>'Episodio_'+n).join('|');
 const url=API+'?action=query&prop=revisions&rvprop=ids|timestamp|content&rvslots=main&format=json&formatversion=2&titles='+encodeURIComponent(titles);
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch(url,{headers:{Accept:'application/json','User-Agent':'RottaCanonicaMetadataBot/1.0 (https://github.com/Andrew231716/rotta-canonica-one-piece)'},signal:AbortSignal.timeout(45000)});
   if(r.status===429||r.status>=500){await wait((attempt+1)*3000);continue}
   if(!r.ok)throw Error('Wiki HTTP '+r.status);
   const j=await r.json();
   if(Array.isArray(j?.query?.pages))return j.query.pages;
   throw Error('Risposta Wiki non valida');
  }catch(e){if(attempt===3)throw e;await wait((attempt+1)*2000)}
 }
 throw Error('Wiki non disponibile');
}
let imported=0,dated=0;const stillMissing=[];
for(let i=0;i<missing.length;i+=25){
 const batch=missing.slice(i,i+25);
 const pages=await queryPages(batch.map(e=>e.n));
 const byNumber=new Map();
 for(const p of pages){
  const m=String(p.title||'').match(/Episodio\s+(\d+)/i);
  if(m&&!p.missing)byNumber.set(Number(m[1]),p);
 }
 for(const ep of batch){
  const page=byNumber.get(ep.n);
  const text=page?.revisions?.[0]?.slots?.main?.content||'';
  const title=field(text,'titolotrad')||field(text,'titolo');
  const aired=airDate(text);
  if(!title||title.length<5||title.length>180){stillMissing.push(ep.n);continue}
  const rev=page.revisions[0];
  const source={provider:'One Piece Wiki Italia / Fandom',url:'https://onepiece.fandom.com/it/wiki/Episodio_'+ep.n,revisionId:rev.revid||null,checkedAt:rev.timestamp||new Date().toISOString(),license:'CC BY-SA 3.0',fields:aired?['title','aired']:['title']};
  ep.title=title;ep.titleLanguage='it';ep.source=source;ep.titleSource=source;ep.verifiedAt=source.checkedAt;
  if(aired&&!ep.aired){ep.aired=aired;dated++}
  imported++;
 }
 if(i+25<missing.length)await wait(750);
}
if(imported>0){
 doc.lastTitleImport=new Date().toISOString();
 if(doc.metadataCoverage)doc.metadataCoverage.titles=doc.episodes.filter(e=>e.title).length;
 await writeFile('data/episodes.json',JSON.stringify(doc,null,2)+'\n','utf8');
}
console.log('Titoli importati da One Piece Wiki Italia (titolotrad):',imported,'· date giapponesi aggiunte:',dated,'· ancora senza titolo:',stillMissing.length,stillMissing.slice(0,20).join(','));
