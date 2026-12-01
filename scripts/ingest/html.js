// TEAM 3 — Pagine web istituzionali → sezioni, comune agli estrattori HTML
// (INPS, Agenzia delle Entrate, ...). Funzioni pure.

import { htmlInRighe } from './testo.js';

/** Testo di un titolo o di un breve frammento HTML, su una riga. */
export const titoloDi = (html) => htmlInRighe(html).join(' ').trim();

// Titoli nascosti alla vista, scritti per gli screen reader ("Dettaglio"):
// non aprono e non chiudono sezioni.
const NASCOSTO = /sr-only|visually-hidden/;

/**
 * Taglia la pagina al primo titolo (h2-h4) per cui `chiude(classi, testo)` è vero:
 * da lì in poi ci sono menu, finestre modali, piè di pagina.
 */
export function tagliaAlPrimoTitolo(html, chiude) {
  for (const m of html.matchAll(/<h[2-4]\b([^>]*)>([\s\S]*?)<\/h[2-4]>/g)) {
    if (NASCOSTO.test(m[1])) continue;
    if (chiude(m[1], titoloDi(m[2]))) return html.slice(0, m.index);
  }
  return html;
}

/**
 * Divide il contenuto in sezioni ai titoli h2/h3: [{ titolo, righe }].
 * Il testo prima del primo titolo va nella sezione `titoloIntro`.
 * `scarta` toglie le righe che non sono contenuto (testi dei pulsanti).
 */
export function dividiPerTitoli(corpo, { titoloIntro, scarta = () => false }) {
  const sezioni = [];
  let corrente = { titolo: titoloIntro, righe: [] };
  let ultimo = 0;
  const aggiungi = (frammento) => corrente.righe.push(...htmlInRighe(frammento).filter((r) => !scarta(r)));
  for (const m of corpo.matchAll(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/g)) {
    aggiungi(corpo.slice(ultimo, m.index));
    ultimo = m.index + m[0].length;
    if (NASCOSTO.test(m[2])) continue;
    if (corrente.righe.length) sezioni.push(corrente);
    corrente = { titolo: titoloDi(m[3]), righe: [] };
  }
  aggiungi(corpo.slice(ultimo));
  if (corrente.righe.length) sezioni.push(corrente);
  return sezioni;
}

/** Identificativo leggibile e stabile da un titolo: "Cos'è" → "cos-e". */
export const slug = (testo) =>
  testo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
