const CACHE='rotta-canonica-v53-film-god-valley-1';
const IMAGE_CACHE='rotta-canonica-images-v1';
const IMAGE_LIMIT=140;
const ASSETS=["/theme-init.js", "/data/episodes-details.json", "/data/episodes-index.json", "/app-v35.css", "/crew-techniques.js", "/assets/atlas/tile-journal.webp", "/assets/atlas/tile-characters.webp", "/assets/atlas/tile-achievements.webp", "/assets/atlas/tile-filler.webp", "/assets/atlas/tile-stats.webp", "/assets/atlas/tile-settings.webp", "/assets/atlas/resume.webp", "/assets/atlas/recover.webp", "/assets/atlas/sagas.webp", "/assets/atlas/achievements.webp", "/assets/atlas/characters.webp", "/assets/atlas/chopper.webp", "/assets/atlas/crew-banner.webp", "/assets/atlas/filler.webp", "/assets/atlas/hero.webp", "/assets/atlas/journal.webp", "/assets/atlas/nami.webp", "/assets/atlas/sanji.webp", "/assets/atlas/settings.webp", "/assets/atlas/stats.webp", "/assets/atlas/usopp.webp", "/assets/route-1.webp", "/assets/route-2.webp", "/assets/route-3.webp", "/assets/route-4.webp", "/assets/route-5.webp", "/assets/route-6.webp", "/assets/character-scenes/luffy.webp", "/assets/character-scenes/zoro.webp", "/assets/character-scenes/nami.webp", "/assets/character-scenes/usopp.webp", "/assets/character-scenes/sanji.webp", "/assets/character-scenes/chopper.webp", "/assets/character-scenes/robin.webp", "/assets/character-scenes/franky.webp", "/assets/character-scenes/brook.webp", "/assets/character-scenes/jinbe.webp", "/", "/index.html", "/app.js", "/features.js", "/polish-v11.js", "/cloud.js", "/icon.svg", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest", "/assets/world-sunset.webp", "/assets/ui-flag.webp", "/assets/icons/ui-compass.svg", "/assets/icons/ui-episode.svg", "/assets/icons/ui-map.svg", "/assets/icons/ui-spyglass.svg", "/assets/icons/ui-loot.svg", "/assets/icons/ui-chest.svg", "/assets/icons/ui-flag.svg", "/assets/icons/ui-wheel.svg", "/assets/icons/ui-progress.svg", "/assets/icons/ui-locator.svg", "/assets/icons/ui-route.svg", "/assets/icons/ui-complete.svg", "/assets/icons/ui-anchor.svg", "/assets/icons/ui-filler.svg", "/data/episodes-latest.json", "/assets/anime-hero-portrait.webp", "/assets/anime-ocean-bg.webp", "/assets/anime-icons/anchor.webp", "/assets/anime-icons/chest.webp", "/assets/anime-icons/compass.webp", "/assets/anime-icons/complete.webp", "/assets/anime-icons/download.webp", "/assets/anime-icons/episode.webp", "/assets/anime-icons/filler.webp", "/assets/anime-icons/flag.webp", "/assets/anime-icons/locator.webp", "/assets/anime-icons/loot.webp", "/assets/anime-icons/map.webp", "/assets/anime-icons/netflix.webp", "/assets/anime-icons/progress.webp", "/assets/anime-icons/route.webp", "/assets/anime-icons/saga.webp", "/assets/anime-icons/sea-divider.webp", "/assets/anime-icons/spyglass.webp", "/assets/anime-icons/treasure.webp", "/assets/anime-icons/warning.webp", "/assets/anime-icons/wheel.webp", "/assets/anime-v22-archipelago.webp", "/assets/anime-v22-sunset.webp", "/assets/anime-v22-portraits/luffy.webp", "/assets/anime-v22-portraits/zoro.webp", "/assets/anime-v22-portraits/nami.webp", "/assets/anime-v22-portraits/usopp.webp", "/assets/anime-v22-portraits/sanji.webp", "/assets/anime-v22-portraits/chopper.webp", "/assets/anime-v22-portraits/robin.webp", "/assets/anime-v22-portraits/franky.webp", "/assets/anime-v22-portraits/brook.webp", "/assets/anime-v22-portraits/jinbe.webp", "/assets/brand-emblem.webp", "/assets/character-scenes/ace.webp", "/assets/character-scenes/law.webp", "/assets/characters/ace.webp", "/assets/characters/brook.webp", "/assets/characters/chopper.webp", "/assets/characters/franky.webp", "/assets/characters/jinbe.webp", "/assets/characters/law.webp", "/assets/characters/luffy.webp", "/assets/characters/nami.webp", "/assets/characters/robin.webp", "/assets/characters/sanji.webp", "/assets/characters/usopp.webp", "/assets/characters/zoro.webp", "/assets/crew-hero.webp", "/assets/island-mobile.webp", "/assets/ornate-banner.webp", "/assets/saga-alabasta.webp", "/assets/saga-east.webp", "/assets/saga-egghead.webp", "/assets/saga-enies.webp", "/assets/saga-sky.webp", "/assets/saga-wano.webp", "/assets/scroll-texture.webp", "/assets/sea-hero.webp", "/assets/section-filler.webp", "/assets/section-progress.webp", "/assets/section-recover.webp", "/assets/ui-anchor.webp", "/assets/ui-chest.webp", "/assets/ui-compass.webp", "/assets/ui-complete.webp", "/assets/ui-episode.webp", "/assets/ui-filler.webp", "/assets/ui-locator.webp", "/assets/ui-loot.webp", "/assets/ui-map.webp", "/assets/ui-progress.webp", "/assets/ui-route.webp", "/assets/ui-spyglass.webp", "/assets/ui-wheel.webp", "/assets/world-sky.webp"];
const NETWORK_FIRST=/\.(?:html?|css|js|json|webmanifest)$|\/$|\/index\.html$/i;
// Pacchetto F: all'installazione solo l'essenziale (circa 0,9 MB). Sinossi e
// illustrazioni principali (limite 140 immagini, totale circa 10,4 MB) si
// preparano in sottofondo su richiesta della pagina, rispettando il risparmio
// dati. La cache immagini sopravvive agli aggiornamenti dell'app.
const OFFLINE_CORE=["/theme-init.js", "/app-v35.css", "/crew-techniques.js", "/index.html", "/app.js", "/features.js", "/cloud.js", "/data/episodes-index.json", "/data/episodes-latest.json"];
const OFFLINE_DETAILS='/data/episodes-details.json';
const IMAGE_ASSETS=ASSETS.filter(x=>/\.(webp|png|svg)$/i.test(x)).slice(0,IMAGE_LIMIT);
const PLACEHOLDER_SVG='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="#102f42"/><circle cx="320" cy="170" r="70" fill="none" stroke="#e9bc66" stroke-width="8"/><path d="M320 120 L345 195 L320 175 L295 195 Z" fill="#e9bc66"/><text x="320" y="300" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#f3eadb">Illustrazione non disponibile offline</text></svg>';
function placeholderResponse(){return new Response(PLACEHOLDER_SVG,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store'}})}
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(OFFLINE_CORE)));
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rotta-canonica-')&&k!==CACHE&&k!==IMAGE_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
let preparingOffline=null;
async function prepareOffline(){
 if(preparingOffline)return preparingOffline;
 preparingOffline=(async()=>{
  const shell=await caches.open(CACHE);
  await shell.add(OFFLINE_DETAILS).catch(()=>{});
  const images=await caches.open(IMAGE_CACHE);
  const existing=new Set((await images.keys()).map(r=>new URL(r.url).pathname));
  const todo=IMAGE_ASSETS.filter(x=>!existing.has(x));
  for(let i=0;i<todo.length;i+=6){
   await Promise.allSettled(todo.slice(i,i+6).map(x=>images.add(x)));
  }
  const clients=await self.clients.matchAll({type:'window'});
  clients.forEach(c=>c.postMessage({type:'ROTTA_OFFLINE_READY'}));
 })().finally(()=>{preparingOffline=null});
 return preparingOffline;
}
self.addEventListener('message',event=>{
 if(event.data?.type==='ROTTA_SKIP_WAITING')self.skipWaiting();
 if(event.data?.type==='ROTTA_PREPARE_OFFLINE')event.waitUntil(prepareOffline());
});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 const isImage=/\.(webp|png|svg)$/i.test(url.pathname);
 const fetchAndStore=(cacheName=CACHE)=>fetch(request,{cache:'no-cache'}).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(cacheName).then(async cache=>{
   if(cacheName===IMAGE_CACHE){const keys=await cache.keys();if(keys.length>=IMAGE_LIMIT&&!keys.some(r=>new URL(r.url).pathname===url.pathname))return}
   await cache.put(request,copy);
 }).catch(()=>{}))}return response});
 if(url.pathname===OFFLINE_DETAILS){
  event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>{const update=fetchAndStore().catch(()=>cached||Response.error());return cached||update}));
  return;
 }
 if(isImage){
  event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>cached||fetchAndStore(IMAGE_CACHE).catch(()=>placeholderResponse())));
  return;
 }
 if(request.mode==='navigate'||NETWORK_FIRST.test(url.pathname)){
  event.respondWith(fetchAndStore().catch(async()=>await caches.match(request,{ignoreSearch:true})||(request.mode==='navigate'?await caches.match('/index.html'):Response.error())));
  return;
 }
 event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>cached||fetchAndStore().catch(()=>Response.error())));
});
self.addEventListener('push',event=>{let data={title:'Rotta Canonica',body:'Nuova puntata disponibile',url:'/'};try{data={...data,...event.data.json()}}catch{}
 event.waitUntil(self.registration.showNotification(data.title,{body:data.body,icon:'/icon-192.png',badge:'/icon-192.png',data:{url:data.url||'/'}}))});
self.addEventListener('notificationclick',event=>{event.notification.close();const target=event.notification.data?.url||'/';event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const client of list){if('focus'in client){client.navigate(target);return client.focus()}}if(clients.openWindow)return clients.openWindow(target)}))});
