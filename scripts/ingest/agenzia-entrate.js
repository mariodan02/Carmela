// TEAM 3 — Fonte Agenzia delle Entrate: pagine del portale → sezioni. Funzioni pure.
//
// La guida "Le agevolazioni fiscali per le persone con disabilità" è un indice
// con un capitolo per pagina, elencati nel menu laterale ("Menu della sezione").
// Si seguono solo quei link, non il resto del sito.
// In ogni pagina il contenuto va dal titolo principale (<h1> visibile) al piè di
// pagina, che si apre con il titolo "L'Agenzia".

import { dividiPerTitoli, slug, tagliaAlPrimoTitolo, titoloDi } from './html.js';
import { MESI, dataItaliana, htmlInRighe } from './testo.js';

const BASE = 'https://www.agenziaentrate.gov.it';

const FINE_CONTENUTO = /^(l'agenzia|l’agenzia|servizi|strumenti|sede legale|contatti e assistenza|seguici su|altre informazioni)$/i;

// I capitoli della guida hanno indirizzi di un solo livello ("/portale/l-agevolazione-iva");
// la navigazione del sito ne ha di più ("/portale/web/guest/...") e i PDF stanno in
// "/portale/documents/...".
const CAPITOLO = /^\/portale\/[^/]+$/;

/**
 * Link ai capitoli, in ordine e senza doppioni. Si cercano dal menu laterale fino
 * al piè di pagina: nell'indice l'elenco completo dei capitoli sta nel contenuto.
 */
export function linkCapitoli(html) {
  const inizio = html.search(/<h1\b[^>]*class="[^"]*sidebar-title/);
  if (inizio < 0) return [];
  const zona = tagliaAlPrimoTitolo(html.slice(inizio), (classi, testo) => FINE_CONTENUTO.test(testo));
  const visti = new Set();
  for (const [, href] of zona.matchAll(/<a\b[^>]*href="([^"#]+)"/g)) {
    const url = new URL(href.replaceAll('&amp;', '&'), BASE);
    if (url.hostname !== new URL(BASE).hostname || !CAPITOLO.test(url.pathname)) continue;
    visti.add(url.href);
  }
  return [...visti];
}

const RIGA_DATA = new RegExp(`^(data di aggiornamento:?\\s*)?(\\d{1,2}°?\\s+)?(${MESI.join('|')})\\s+\\d{4}$`, 'i');

/**
 * Data dell'edizione: "Data di aggiornamento: 4 Febbraio 2026" → "2026-02-04";
 * solo mese e anno ("Febbraio 2026") → il primo del mese. null se non c'è.
 */
export function dataEdizione(righe) {
  for (const riga of righe) {
    if (!RIGA_DATA.test(riga)) continue;
    return dataItaliana(riga) ?? dataItaliana(`1 ${riga.replace(/^data di aggiornamento:?\s*/i, '')}`);
  }
  return null;
}

/** Estrae { titolo, edizione, sezioni } da una pagina del portale. */
export function estraiPaginaAde(html) {
  const h1 = [...html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/g)].find((m) => !/visually-hidden|sidebar-title/.test(m[1]));
  if (!h1) throw new Error('pagina senza titolo di contenuto: formato cambiato?');
  const titolo = titoloDi(h1[2]);
  const dopo = html.slice(h1.index + h1[0].length);
  const corpo = tagliaAlPrimoTitolo(dopo, (classi, testo) => /modal/.test(classi) || FINE_CONTENUTO.test(testo));
  const sezioni = dividiPerTitoli(corpo, { titoloIntro: titolo });
  const edizione = dataEdizione(htmlInRighe(corpo).slice(0, 10));
  // La riga dell'edizione ("Febbraio 2026") è un metadato, non contenuto.
  for (const s of sezioni) s.righe = s.righe.filter((r) => !RIGA_DATA.test(r));
  return { titolo, edizione, sezioni: sezioni.filter((s) => s.righe.length) };
}

/**
 * Pagina → sezioni generiche per il chunking. La chiave parte dall'ultimo pezzo
 * dell'URL, così resta unica anche tra capitoli con sottosezioni omonime.
 */
export function sezioniAde(pagina, url, { conTitoloPagina = true } = {}) {
  const pagina_ = slug(decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).at(-1)));
  return pagina.sezioni.map((s) => ({
    chiave: s.titolo === pagina.titolo ? pagina_ : `${pagina_}-${slug(s.titolo)}`,
    etichetta: s.titolo === pagina.titolo || !conTitoloPagina ? s.titolo : `${pagina.titolo} — ${s.titolo}`,
    url,
    parti: s.righe.map((testo) => ({ num: null, testo })),
  }));
}
