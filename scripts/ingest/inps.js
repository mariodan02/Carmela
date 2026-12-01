// TEAM 3 — Fonte INPS: pagina di una prestazione → sezioni. Funzioni pure.
//
// Due formati sul sito INPS, stessa logica:
//   - "scheda servizio" (dettaglio-scheda...):        sezioni in <h2 class="h3">
//   - "scheda informativa" (dettaglio-approfondimento): sezioni in <h3>
// Il contenuto utile va da "Ultimo aggiornamento: <data>" al riquadro
// "Sedi e Contatti"; prima e dopo ci sono menu, pulsanti e piè di pagina.

import { MESI, dataItaliana, htmlInRighe } from './testo.js';

export { dataItaliana };
import { dividiPerTitoli, slug, tagliaAlPrimoTitolo, titoloDi } from './html.js';

const DATA = `\\d{1,2}°?\\s+(${MESI.join('|')})\\s+\\d{4}`;
const SOLO_DATA = new RegExp(`^${DATA}$`, 'i');
// Con o senza la data sulla stessa riga ("Ultimo aggiornamento:21 ottobre 2026").
const RIGA_AGGIORNAMENTO = new RegExp(`^Ultimo aggiornamento:?\\s*(${DATA})?$`, 'i');

// Testi dei pulsanti e dei controlli della pagina: non sono contenuto.
const INTERFACCIA = /^(leggi di più|leggi meno|utilizza il servizio|stampa la pagina|condividi|copia link|copiato|vai al servizio)$/i;

// Titoli che chiudono il contenuto. Un titolo vuoto (solo un'icona) apre sempre
// una parte di interfaccia, mai una sezione vera.
const FINE_CONTENUTO = /^$|^(aggiungi ai preferiti|ti potrebbero interessare|servizi correlati|documenti|sedi e contatti|il tuo contributo|valuta|software|note legali|app mobile)/i;

/**
 * Estrae { titolo, aggiornato_il, sezioni }. Le sezioni sono [{ titolo, righe }]:
 * il testo prima del primo titolo di sezione diventa "In sintesi".
 */
export function estraiPaginaInps(html) {
  const titolo = titoloDi(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
  const inizio = html.indexOf('Ultimo aggiornamento');
  if (inizio < 0) throw new Error('pagina INPS senza "Ultimo aggiornamento": formato cambiato?');
  // Il contenuto finisce al primo titolo che appartiene all'interfaccia: preferiti,
  // suggerimenti, feedback, finestre modali, piè di pagina.
  const corpo = tagliaAlPrimoTitolo(html.slice(inizio), (classi, testo) => /modal/.test(classi) || FINE_CONTENUTO.test(testo));
  const aggiornato_il = dataItaliana(htmlInRighe(corpo.slice(0, 600)).slice(0, 3).join(' '));
  const sezioni = dividiPerTitoli(corpo, { titoloIntro: 'In sintesi', scarta: (r) => INTERFACCIA.test(r) });

  // "Ultimo aggiornamento:" e la riga con la sola data non sono contenuto.
  const prima = sezioni[0];
  if (prima?.titolo === 'In sintesi') {
    prima.righe = prima.righe.filter((r) => !RIGA_AGGIORNAMENTO.test(r) && !SOLO_DATA.test(r));
    if (!prima.righe.length) sezioni.shift();
  }
  return { titolo, aggiornato_il, sezioni };
}

/** Pagina INPS → sezioni generiche per il chunking. Ogni riga è una parte. */
export function sezioniInps(fonte, pagina) {
  return pagina.sezioni.map((s) => ({
    chiave: slug(s.titolo) || 'sezione',
    etichetta: s.titolo,
    url: fonte.url,
    parti: s.righe.map((testo) => ({ num: null, testo })),
  }));
}
