// Pacchetto B: genera indice leggero (avvio) e dettagli (scheda, lazy) da episodes.json.
// episodes.json resta la fonte completa e verificata; questi sono derivati rigenerabili.
// Nessun dato utente coinvolto: solo metadati catalogo.
import {readFile, writeFile} from 'node:fs/promises';
const doc = JSON.parse(await readFile('data/episodes.json', 'utf8'));
if (!Array.isArray(doc.episodes)) throw Error('episodes.json non valido');
const index = {
  app: doc.app, version: doc.version, kind: 'index',
  note: 'Indice leggero generato da episodes.json: titoli e capitoli per ricerca e liste. Sinossi e fonti in episodes-details.json.',
  episodes: doc.episodes.map(e => ({
    n: e.n,
    title: e.title ?? null,
    chapter: e.chapter ?? null,
    chapterStatus: e.chapterStatus ?? null,
    duration: e.duration ?? null,
    aired: e.aired ?? null,
    hasSummary: e.summary ? 1 : 0,
    summaryStatus: e.summaryStatus ?? null
  }))
};
const details = {
  app: doc.app, version: doc.version, kind: 'details',
  note: 'Dettagli generati da episodes.json: sinossi, pagine manga e fonti, caricati solo aprendo una scheda.',
  episodes: doc.episodes.map(e => ({
    n: e.n,
    summary: e.summary ?? null,
    summaryLanguage: e.summaryLanguage ?? null,
    chapterDetails: Array.isArray(e.chapterDetails) ? e.chapterDetails : [],
    source: e.source ?? null,
    titleSource: e.titleSource ?? null,
    summarySource: e.summarySource ?? null,
    chapterSource: e.chapterSource ?? null,
    editorialSource: e.editorialSource ?? null,
    verifiedAt: e.verifiedAt ?? null
  }))
};
await writeFile('data/episodes-index.json', JSON.stringify(index) + '\n');
await writeFile('data/episodes-details.json', JSON.stringify(details) + '\n');
console.log('Catalogo diviso:', index.episodes.length, 'episodi · indice', JSON.stringify(index).length, 'byte · dettagli', JSON.stringify(details).length, 'byte');
