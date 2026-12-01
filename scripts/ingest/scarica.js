// TEAM 3 — Download con cache su disco, comune a tutte le fonti. Qui si fa I/O.
//
// La cache sta in node_modules/.cache (già esclusa da git): rilanciare
// l'ingestion non riscarica tutto e non tempesta i siti istituzionali.

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const AGENTE = 'Mozilla/5.0 (compatible; carmela-ingest/0.1; prototipo hackathon)';
const CACHE = join(process.cwd(), 'node_modules', '.cache', 'carmela-ingest');

const percorso = (chiave, estensione) => join(CACHE, `${createHash('sha1').update(chiave).digest('hex')}.${estensione}`);

export async function leggiCache(chiave, estensione) {
  return readFile(percorso(chiave, estensione)).catch(() => null);
}

export async function scriviCache(chiave, estensione, dati) {
  await mkdir(CACHE, { recursive: true });
  await writeFile(percorso(chiave, estensione), dati);
}

/** GET con User-Agent dichiarato e timeout. Restituisce corpo, content-type e cookie ricevuti. */
export async function scarica(url, { cookie, timeoutMs = 60_000 } = {}) {
  const risposta = await fetch(url, {
    headers: { 'User-Agent': AGENTE, ...(cookie ? { Cookie: cookie } : {}) },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!risposta.ok) throw new Error(`HTTP ${risposta.status} da ${url}`);
  const nuovi = risposta.headers.getSetCookie().map((c) => c.split(';')[0]);
  return {
    corpo: Buffer.from(await risposta.arrayBuffer()),
    tipo: risposta.headers.get('content-type') ?? '',
    cookie: [cookie, ...nuovi].filter(Boolean).join('; '),
  };
}

/** Scarica un file (pagina o PDF) passando dalla cache. */
export async function scaricaConCache(url, { usaCache = true, estensione = 'bin' } = {}) {
  if (usaCache) {
    const inCache = await leggiCache(url, estensione);
    if (inCache) return { corpo: inCache, daCache: true };
  }
  const { corpo } = await scarica(url);
  await scriviCache(url, estensione, corpo);
  return { corpo, daCache: false };
}
