// Audit contrasto RENDERIZZATO: apre l'app in Chromium (CDP, nessuna dipendenza),
// visita tutte le sezioni + schede + menu in Chiaro e Scuro a 390px e per ogni
// testo visibile calcola colore computato vs sfondo effettivo degli antenati.
// Uso: node scripts/audit-contrast.mjs [urlBase]   (default http://127.0.0.1:8765)
// CHROME=/percorso/chrome per scegliere il binario. Esce 1 se trova testi < soglia.
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] || 'http://127.0.0.1:8765';
const CHROME = process.env.CHROME || '/opt/meta-chromium/chrome';
const PORT = 9333;
const SECTIONS = ['rotta','episodi','mappa','recupera','personaggi','diario','ricompense','filler','progressi','impostazioni','altro','quiz'];

const AUDIT_FN = `(() => {
  const parse = s => { const m = String(s).match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
    const p = m[1].split(',').map(Number); return { r:p[0], g:p[1], b:p[2], a:p.length>3?p[3]:1 }; };
  const lum = c => { const f = v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
    return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); };
  const ratio = (a,b) => { const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m); return (x+0.05)/(y+0.05); };
  const over = (top,bot) => ({ r:top.r*top.a+bot.r*(1-top.a), g:top.g*top.a+bot.g*(1-top.a), b:top.b*top.a+bot.b*(1-top.a), a:1 });
  function effectiveBg(el){
    // sfondo effettivo: primo strato opaco salendo; i gradienti opachi coprono
    // gli antenati (caso peggiore tra le fermate), quelli trasparenti si compongono.
    let acc=null, image=false;
    for(let n=el;n;n=n.parentElement){
      const cs=getComputedStyle(n);
      const img=cs.backgroundImage||'';
      if(img && img!=='none'){
        if(/url\\(/.test(img)) image=true;
        const cols=[...img.matchAll(/rgba?\\([^)]+\\)/g)].map(m=>parse(m[0])).filter(Boolean);
        if(cols.length && cols.every(c=>c.a>=0.99)){
          // gradiente opaco: caso peggiore rispetto al testo, deciso dal chiamante
          return {bg:acc?over(acc,cols[0]):cols[0], image, grad:cols.map(c=>acc?over(acc,c):c)};
        }
        for(const c of cols) if(c.a>0) acc=acc?over(acc,c):c;
      }
      const bg=parse(cs.backgroundColor);
      if(bg&&bg.a>0){ acc=acc?over(acc,bg):bg; if(acc.a>=0.99) return {bg:acc,image}; }
      if(acc&&acc.a>=0.99) return {bg:acc,image};
    }
    return {bg:acc||{r:255,g:255,b:255,a:1},image};
  }
  const out=[];
  const els=document.querySelectorAll('body *');
  for(const el of els){
    if(el.closest('script,style,svg')) continue;
    const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1);
    const isInput=/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if(!own && !isInput) continue;
    const r=el.getBoundingClientRect(); if(r.width<2||r.height<2) continue;
    const cs=getComputedStyle(el);
    if(cs.visibility==='hidden'||cs.display==='none'||Number(cs.opacity)<0.1) continue;
    // testo tagliato fuori schermo orizzontalmente: salta (non visibile)
    if(r.right<0||r.left>innerWidth) continue;
    const text=(isInput?(el.placeholder||el.value||''):el.textContent).trim().replace(/\\s+/g,' ').slice(0,60);
    if(!text) continue;
    let fg=parse(cs.color); if(!fg) continue;
    const {bg,image,grad}=effectiveBg(el);
    let worst=ratio(fg.a<1?over(fg,bg):fg,bg);
    if(grad) for(const c of grad){ const cc=c.a<1?over(c,bg):c; worst=Math.min(worst,ratio(fg,cc)); }
    const size=parseFloat(cs.fontSize), bold=parseInt(cs.fontWeight)>=700;
    const thr=(size>=24||(size>=18.66&&bold))?3:4.5;
    if(worst<thr) out.push({text,cls:(el.className&&el.className.baseVal!==undefined?'':String(el.className)).slice(0,80),
      tag:el.tagName.toLowerCase(),ratio:+worst.toFixed(2),thr,size,
      fg:cs.color,bg:'rgb('+[bg.r,bg.g,bg.b].map(Math.round).join(',')+')',image});
    if(isInput&&el.placeholder){
      try{ const ph=getComputedStyle(el,'::placeholder'); const pc=parse(ph.color);
        if(pc){ const rr=ratio(pc,bg); if(rr<4.5) out.push({text:'placeholder: '+el.placeholder,cls:String(el.className).slice(0,80),
          tag:'::placeholder',ratio:+rr.toFixed(2),thr:4.5,size,fg:ph.color,bg:'rgb('+[bg.r,bg.g,bg.b].map(Math.round).join(',')+')',image}); } }catch(e){}
    }
  }
  return out;
})()`;

async function main(){
  const chrome=spawn(CHROME,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu',
    `--remote-debugging-port=${PORT}`,'--window-size=390,844','about:blank'],{stdio:'ignore'});
  try{
    let targets;
    for(let i=0;i<50;i++){ try{ targets=await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; }catch{ await sleep(200); } }
    const page=targets.find(t=>t.type==='page');
    const ws=new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r=>ws.addEventListener('open',r,{once:true}));
    let id=0; const pending=new Map();
    ws.addEventListener('message',e=>{ const m=JSON.parse(e.data);
      if(m.id&&pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); } });
    const send=(method,params={})=>new Promise(res=>{ const i=++id; pending.set(i,res);
      ws.send(JSON.stringify({id:i,method,params})); });
    const evaluate=async expr=>{ const m=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
      if(m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0,400));
      return m.result?.result?.value; };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
    let totalBad=0, totalChecked=0; const report={};
    for(const scheme of ['dark','light']){
      const seed=`try{localStorage.setItem('rotta-canonica-v1',JSON.stringify({watched:Array.from({length:91},(_,i)=>i+1).filter(n=>![50,51,54,55,56,57,58,59,60].includes(n)),start:92,showFiller:false}));
        localStorage.setItem('rotta-canonica-extra-v1',JSON.stringify({colorScheme:'${scheme}',spoilerLevel:'none',favorites:[1,92],notes:{1:'Nota di prova'},ratings:{1:5},watchedAt:{1:Date.now()-86400000,90:Date.now()}}));}catch(e){}`;
      await send('Page.navigate',{url:`${BASE}/#/rotta`}); await sleep(1500);
      await evaluate(seed+'location.reload()'); await sleep(1800);
      for(const sec of SECTIONS){
        await send('Page.navigate',{url:`${BASE}/#/${sec}`});
        await sleep(1600);
        // apri la prima tappa/scheda utile per coprire i dettagli
        if(sec==='rotta') await evaluate(`document.querySelector('[data-action="toggle-arc"]')?.click()`);
        if(sec==='personaggi') await evaluate(`document.querySelector('.wanted-open[data-action="character-detail"]')?.click()`);
        if(sec==='episodi') await evaluate(`document.querySelector('.ep-list-item [data-action="detail"]')?.click()`);
        await sleep(700);
        if(process.env.SHOTS){ const fs=await import('node:fs'); fs.mkdirSync(process.env.SHOTS,{recursive:true});
          const shot=await send('Page.captureScreenshot',{format:'png'});
          fs.writeFileSync(`${process.env.SHOTS}/${scheme}-${sec}.png`,Buffer.from(shot.result.data,'base64')); }
        const bad=await evaluate(AUDIT_FN) || [];
        // dedupe per classe+testo
        const seen=new Map();
        for(const b of bad){ const k=b.cls+'|'+b.text+'|'+b.fg+'|'+b.bg; if(!seen.has(k)) seen.set(k,b); }
        const list=[...seen.values()];
        report[`${scheme}/${sec}`]=list; totalBad+=list.length;
        console.log(`\n== ${scheme} / ${sec}: ${list.length} testi sotto soglia ==`);
        for(const b of list.slice(0,40)) console.log(`  ${b.ratio} (<${b.thr}) ${b.tag}.${b.cls} "${b.text}" fg=${b.fg} bg=${b.bg}${b.image?' [su immagine]':''}`);
        if(list.length>40) console.log(`  … e altri ${list.length-40}`);
        await evaluate(`document.querySelector('[data-action="modal-cancel"],.modal-close,[data-action="close-modal"]')?.click()`);
      }
      // menu Tutte
      await send('Page.navigate',{url:`${BASE}/#/rotta`}); await sleep(1400);
      await evaluate(`document.querySelector('[data-action="open-all-menu"]')?.click()`); await sleep(600);
      const bad=await evaluate(AUDIT_FN)||[];
      const seen=new Map(); for(const b of bad){ const k=b.cls+'|'+b.text; if(!seen.has(k)) seen.set(k,b); }
      report[`${scheme}/menu-tutte`]=[...seen.values()]; totalBad+=seen.size;
      console.log(`\n== ${scheme} / menu-tutte: ${seen.size} testi sotto soglia ==`);
      for(const b of [...seen.values()].slice(0,40)) console.log(`  ${b.ratio} (<${b.thr}) ${b.tag}.${b.cls} "${b.text}" fg=${b.fg} bg=${b.bg}`);
    }
    console.log(`\nTOTALE testi sotto soglia (deduplicati per sezione): ${totalBad}`);
    if(process.env.AUDIT_JSON) { const fs=await import('node:fs'); fs.writeFileSync(process.env.AUDIT_JSON,JSON.stringify(report,null,1)); }
    ws.close();
    process.exitCode = totalBad?1:0;
  } finally { chrome.kill(); }
}
main().catch(e=>{ console.error(e); process.exitCode=2; });
