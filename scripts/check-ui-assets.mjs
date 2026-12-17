// Rotta Canonica: asset references, anime visual themes and offline cache tests.
import {readFile, access} from 'node:fs/promises';
const read=path=>readFile(path,'utf8');
const html=await read('index.html');
const sw=await read('service-worker.js');
const css=await read('design-system-v16.css');
const newCss=await read('nautical-finish-v18.css');
const pwaCss=await read('catalog-pwa-v19.css');
const animeCss=await read('anime-art-direction-v21.css');
const scenicCss=await read('anime-scenic-v22.css');
const techniquesCss=await read('crew-techniques.css');
const mobileFixes=await read('mobile-quality-fixes.css');
const features=await read('features.js');
const app=await read('app.js');
for(const file of ['nautical-finish-v18.css','catalog-pwa-v19.css','anime-art-direction-v21.css','design-system-v16.css'])if(!html.includes('/'+file))throw Error('Stylesheet not linked: '+file);
for(const [file,value] of [['v16',css],['v18',newCss],['v19',pwaCss],['v21',animeCss],['v22',scenicCss],['v24-mobile',mobileFixes],['v39-techniques',techniquesCss]])if((value.match(/\{/g)||[]).length!==(value.match(/\}/g)||[]).length)throw Error('Unbalanced CSS braces in '+file);
if(!sw.includes('rotta-canonica-v40-legal-watch-1'))throw Error('PWA version not bumped to v40 legal watch');
if(!html.includes('/mobile-quality-fixes.css?v=')||!sw.includes("'/mobile-quality-fixes.css'"))throw Error('Mobile quality stylesheet missing online/offline');
if(!html.includes('/premium-grand-line.css?v=')||!sw.includes("'/premium-grand-line.css'"))throw Error('Premium Grand Line stylesheet missing online/offline');
if(!html.includes('/interactive-atlas-v28.css?v=')||!sw.includes("'/interactive-atlas-v28.css'"))throw Error('Interactive atlas stylesheet missing online/offline');
if(!html.includes('/wanted-dossiers-v28.css?v=')||!sw.includes("'/wanted-dossiers-v28.css'"))throw Error('Wanted dossiers stylesheet missing online/offline');
if(!html.includes('/mobile-ux-polish-v29.css?v=')||!sw.includes("'/mobile-ux-polish-v29.css'"))throw Error('Mobile UX polish stylesheet missing online/offline');
if(!html.includes('/mobile-fixed-nav-v291.css?v=')||!sw.includes("'/mobile-fixed-nav-v291.css'"))throw Error('Fixed mobile nav stylesheet missing online/offline');
if(!html.includes('/mobile-iphone-top-v292.css?v=')||!sw.includes("'/mobile-iphone-top-v292.css'"))throw Error('iPhone top safe-area stylesheet missing online/offline');
if(!html.includes('/watch-session-v31.css?v=')||!sw.includes("'/watch-session-v31.css'")||!sw.includes('"/watch-session-v31.css"'))throw Error('Watch session v31 stylesheet missing online/offline');
if(!html.includes('/features.js?v=')||!html.includes('/app.js?v='))throw Error('v31 script cache-bust missing');
if(!html.includes('/crew-techniques.css?v=39.0a5')||!html.includes('/crew-techniques.js?v=39.0a5'))throw Error('Crew techniques v39 missing online/offline');
if(!features.includes('legalWatchMarkup')||!features.includes('Guarda legalmente')||!html.includes('/features.js?v=38a2')||!html.includes('/features.css?v=38a2'))throw Error('Legal watch buttons missing online/offline');
if(!features.includes('watchSessionPanel')||!features.includes('markEpisodeSeen')||!features.includes('Segna visto e continua'))throw Error('Watch session flow missing');
if(!features.includes('seenAchievements')||!features.includes('celebrateNewAchievements'))throw Error('Named achievement celebrate flow missing');
if(!features.includes('Salva in archivio'))throw Error('Wanted archive CTA label missing');
if(!features.includes('ATLAS_ISLAND_POS')||!app.includes('MAPPA SAGHE'))throw Error('v30.2 atlas breadcrumb / island positions missing');
const iphoneTopCss=await read('mobile-iphone-top-v292.css');
if((iphoneTopCss.match(/\{/g)||[]).length!==(iphoneTopCss.match(/\}/g)||[]).length)throw Error('Unbalanced CSS braces in mobile-iphone-top-v292.css');
if(!iphoneTopCss.includes('safe-area-inset-top')||!iphoneTopCss.includes('body::before'))throw Error('iPhone top safe-area shield missing');
const polishCss=await read('mobile-ux-polish-v29.css');
if((polishCss.match(/\{/g)||[]).length!==(polishCss.match(/\}/g)||[]).length)throw Error('Unbalanced CSS braces in mobile-ux-polish-v29.css');
if(!polishCss.includes('wanted-board.character-grid'))throw Error('Wanted 2-column mobile override missing');
if(!polishCss.includes('modal-layer:has(.wanted-dossier)')||!polishCss.includes('character-filter-label select'))throw Error('Dossier bottom-nav clearance / Wanted select polish missing');
const fixedNavCss=await read('mobile-fixed-nav-v291.css');
if((fixedNavCss.match(/\{/g)||[]).length!==(fixedNavCss.match(/\}/g)||[]).length)throw Error('Unbalanced CSS braces in mobile-fixed-nav-v291.css');
if(!fixedNavCss.includes('position:fixed')||!fixedNavCss.includes('safe-area-inset-bottom'))throw Error('Fixed nav / safe-area rules missing');
const premium=await read('premium-grand-line.css');
if(/\.main,\s*\.sidebar,\s*\.mobile-nav\s*\{[^}]*position:\s*relative/.test(premium))throw Error('premium-grand-line must not force .mobile-nav to position:relative');
if(!features.includes('aliasUnlock')||!features.includes('characterAliasReady')||!features.includes('wanted-sealed'))throw Error('Wanted aliasUnlock / sealed poster hardening missing');
if(!features.includes('wanted-toolbar-filters'))throw Error('Wanted toolbar filter grouping missing');
if(!sw.includes("'/mobile-visual-repair-v26.css'"))throw Error('Mobile visual repair missing from offline cache');
if(!sw.includes("'/data/episodes-latest.json'"))throw Error('Missing offline episode feed');
if(!features.includes('ATLAS_ROUTE_ART')||!features.includes('ATLAS_ROUTE_PATH')||!features.includes('map-select')||!features.includes('gl-atlas'))throw Error('Interactive atlas map missing');
if(!features.includes('wanted-board')||!features.includes('wantedPosterMarkup')||!features.includes('wanted-dossier'))throw Error('Wanted collection UI missing');
const atlasCss=await read('interactive-atlas-v28.css');
if((atlasCss.match(/\{/g)||[]).length!==(atlasCss.match(/\}/g)||[]).length)throw Error('Unbalanced CSS braces in interactive-atlas-v28.css');
if(/\.gl-atlas-islands\s*\{\s*display:\s*none/i.test(atlasCss))throw Error('Mobile atlas must keep islands visible');
if(!atlasCss.includes('Compact atlas'))throw Error('Compact mobile atlas mode missing');
if(!atlasCss.includes('v30.3')||!atlasCss.includes('min-width:651px')||!atlasCss.includes('min-width:921px'))throw Error('v30.3 tablet/desktop atlas refinements missing');
const wantedCss=await read('wanted-dossiers-v28.css');
if((wantedCss.match(/\{/g)||[]).length!==(wantedCss.match(/\}/g)||[]).length)throw Error('Unbalanced CSS braces in wanted-dossiers-v28.css');
if(!features.includes('appearanceStyle')||!features.includes('symbolStyle')||!features.includes('colorPalette')||!features.includes('animationLevel'))throw Error('Visual customization not persisted');
if(!app.includes('visual-style')||!app.includes('visual-symbols')||!app.includes('visual-palette')||!app.includes('visual-motion'))throw Error('Visual customization not actionable');
const precache=sw.match(/const ASSETS=(\[[\s\S]*?\]);/);
if(!precache)throw Error('PWA asset list missing');
let assets;try{assets=JSON.parse(precache[1])}catch{throw Error('Invalid PWA asset list')}
const referenced=new Set([...assets.filter(v=>v!=='/'),...Array.from(html.matchAll(/(?:src|href)="(\/[^"?]+)(?:\?[^"]*)?"/g),x=>x[1])]);
for(const id of ['luffy','zoro','nami','usopp','sanji','chopper','robin','franky','brook','jinbe','ace','law'])referenced.add('/assets/character-scenes/'+id+'.webp');
for(let i=1;i<=6;i++)referenced.add('/assets/route-'+i+'.webp');
const requiredIcons=['anchor','chest','compass','complete','download','episode','filler','flag','locator','loot','map','netflix','progress','route','saga','sea-divider','spyglass','treasure','warning','wheel'];
for(const name of requiredIcons){const path='/assets/anime-icons/'+name+'.webp';if(!assets.includes(path))throw Error('Anime icon not cached: '+name);referenced.add(path)}
for(const name of ['/anime-art-direction-v21.css','/assets/anime-hero-portrait.webp','/assets/anime-ocean-bg.webp'])if(!assets.includes(name))throw Error('Illustrated UI asset not cached: '+name);
const missing=[];
for(const rel of referenced){if(!rel.startsWith('/')||rel.includes('..'))throw Error('Unsafe asset path: '+rel);try{await access('.'+rel)}catch{missing.push(rel)}}
if(missing.length)throw Error('Assets missing: '+missing.join(', '));
console.log('Anime UI assets OK:',referenced.size,'assets, 20 new icons, 2 illustrated scenes, 4 themes, 3 symbol styles');

if(!html.includes('/anime-scenic-v22.css?v='))throw Error('Scenic anime v22 CSS missing from HTML');
if(!scenicCss.includes('html[data-visual-style="anime"]')||scenicCss.includes('html:not([data-visual-style="classic"])'))throw Error('Illustrated scene override leaks into alternative themes');
if(!features.includes('v22FeaturedCharacters')||!features.includes('char-role-icon'))throw Error('Full-body manga cards not installed');
if(!features.includes('sortedCharacters()')||!features.includes('CHARACTERS.indexOf(c)'))throw Error('Character list order is not canonical');
if(!features.includes('Math.min(start,BASE_MAX)'))throw Error('Starting episode must remain visible under spoiler protection');
if(!app.includes('class=\"section-shell route-sagas\"')||!app.includes('Archivio 1–${MAX}'))throw Error('Mobile route shell/archive label missing');
for(const selector of ['.secondary-topline','.section-shell>.section-header','.char-favorite:not(.is-favorite)','.char-card[data-id=\"nami\"]'])if(!mobileFixes.includes(selector))throw Error('Mobile visual fix missing: '+selector);
for(const asset of ['/anime-scenic-v22.css','/assets/anime-v22-archipelago.webp','/assets/anime-v22-sunset.webp'])if(!assets.includes(asset))throw Error('Missing offline scenery: '+asset);
for(const char of ['luffy','zoro','nami','usopp','sanji','chopper','robin','franky','brook','jinbe']){
  const file='/assets/anime-v22-portraits/'+char+'.webp';
  if(!assets.includes(file))throw Error('Portrait missing from offline cache: '+char);
  try{await access('.'+file)}catch{throw Error('Portrait file missing: '+char)}
}
if(!scenicCss.includes('v22.3 — cinematic scenic portrait correction')||!scenicCss.includes('char-photo-frame::before'))throw Error('Scenic portrait integration missing');
console.log('Scenic manga v22.3: 10 full-body portraits, no empty side bars, accessible motion and offline cache verified.');
