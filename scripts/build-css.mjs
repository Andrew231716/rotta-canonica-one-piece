// Pacchetto B: unisce i fogli di stile in uno solo, nello STESSO ordine di cascata
// che index.html usava prima. Nessuna regola rimossa o riscritta: aspetto identico,
// una sola richiesta invece di trenta. I file sorgente restano nel repo.
import {readFile, writeFile} from 'node:fs/promises';
export const CSS_ORDER = [
  'styles.css','features.css','cloud.css','characters-v8.css','enhancements-v9.css',
  'characters-v10.css','enhancements-audit.css','polish-v11.css','refinement-v12.css',
  'characters-v13.css','art-direction-v15.css','design-system-v16.css','nautical-finish-v18.css',
  'catalog-pwa-v19.css','anime-art-direction-v21.css','anime-scenic-v22.css','atlas.css',
  'mobile-quality-fixes.css','mobile-visual-repair-v26.css','premium-grand-line.css',
  'interactive-atlas-v28.css','wanted-dossiers-v28.css','mobile-ux-polish-v29.css',
  'mobile-fixed-nav-v291.css','mobile-iphone-top-v292.css','watch-session-v31.css',
  'layout-fix-v32.css','layout-fix-v33.css','crew-techniques.css','package-a-v34.css','package-c-v36.css','package-d-v37.css','package-e-v38.css','package-f-v39.css','package-g1-v40.css','package-g2-v41.css','package-g3-v42.css','package-h-v43.css','package-i-v44.css'
];
if (import.meta.url === `file://${process.argv[1]}`) {
  const parts = [];
  for (const file of CSS_ORDER) {
    parts.push(`/* ===== ${file} ===== */\n` + await readFile(file, 'utf8'));
  }
  const bundle = parts.join('\n');
  await writeFile('app-v35.css', bundle);
  console.log('CSS unito:', CSS_ORDER.length, 'fogli ->', bundle.length, 'byte');
}
