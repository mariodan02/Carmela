// TEAM 3 — Fonte Normattiva: scarica l'XML Akoma Ntoso di una norma e lo
// trasforma in sezioni (una per articolo, con i commi come parti).
//
// Normattiva serve l'esportazione solo dentro la sessione in cui l'atto è stato
// aperto: prima la pagina dell'URN (imposta i cookie e contiene data di
// pubblicazione e codice redazionale), poi l'XML con gli stessi cookie.

import { leggiCache, scarica, scriviCache } from './scarica.js';

const BASE = 'https://www.normattiva.it';

/** Data di pubblicazione in GU e codice redazionale, dai link della pagina dell'atto. */
export function estremiDaPagina(html) {
  const m = html.match(/dataPubblicazioneGazzetta=(\d{4})-(\d{2})-(\d{2})&(?:amp;)?atto\.codiceRedazionale=([0-9A-Z]+)/);
  if (!m) return null;
  return { dataGU: `${m[1]}${m[2]}${m[3]}`, codiceRedazionale: m[4] };
}

/** XML Akoma Ntoso della norma, nella versione vigente a `vigenza` (AAAAMMGG). */
export async function scaricaAKN(urn, { vigenza, usaCache = true } = {}) {
  const chiave = `${urn}@${vigenza}`;
  if (usaCache) {
    const inCache = await leggiCache(chiave, 'xml');
    if (inCache) return { xml: inCache.toString('utf8'), daCache: true };
  }
  const pagina = await scarica(`${BASE}/uri-res/N2Ls?${urn}`);
  const estremi = estremiDaPagina(pagina.corpo.toString('utf8'));
  if (!estremi) throw new Error(`${urn}: estremi dell'atto non trovati (URN errato?)`);
  const url = `${BASE}/do/atto/caricaAKN?dataGU=${estremi.dataGU}&codiceRedaz=${estremi.codiceRedazionale}&dataVigenza=${vigenza}`;
  const xml = (await scarica(url, { cookie: pagina.cookie })).corpo.toString('utf8');
  // Se la sessione non è valida Normattiva risponde 200 con una pagina HTML d'errore.
  if (!xml.includes('<akomaNtoso')) throw new Error(`${urn}: Normattiva non ha restituito l'XML (sessione?)`);
  await scriviCache(chiave, 'xml', xml);
  return { xml, daCache: false };
}

// Normattiva accetta l'URN con il riferimento all'articolo: "~art33", "~art2bis".
export function urlArticolo(urn, num) {
  return `${BASE}/uri-res/N2Ls?${urn}~art${num.replace(/-/g, '')}`;
}

/** Quali articoli (e commi) tenere secondo `fonte.articoli`. Senza filtro: tutti. */
export function filtra(articoli, filtro) {
  if (!filtro) return articoli;
  const richiesti = new Map(filtro.map((a) => (typeof a === 'string' ? [a, null] : [a.art, new Set(a.commi)])));
  return articoli
    .filter((a) => richiesti.has(a.num))
    .map((a) => {
      const commi = richiesti.get(a.num);
      return commi ? { ...a, commi: a.commi.filter((c) => commi.has(c.num)), parziale: true } : a;
    })
    .filter((a) => a.commi.length > 0);
}

/** Articoli → sezioni generiche per il chunking. */
export function sezioniNormattiva(fonte, articoli) {
  return filtra(articoli, fonte.articoli).map((a) => ({
    chiave: `art${a.num}`,
    etichetta: `art. ${a.num}`,
    rubrica: a.rubrica,
    url: urlArticolo(fonte.urn, a.num),
    parti: a.commi,
    nomeParti: ['comma', 'commi'],
    // Se si indicizzano solo alcuni commi, il titolo deve dire quali.
    mostraParti: Boolean(a.parziale),
  }));
}
