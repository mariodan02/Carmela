// TEAM 3 — Fonte PDF: pagine di testo → sezioni (una per pagina).
//
// Legge solo il testo già contenuto nel PDF: niente OCR. Una pagina senza testo
// è quasi sempre una scansione, e va segnalata invece di indicizzarla vuota.

/**
 * Testo di ogni pagina (I/O: usa pdf.js tramite unpdf). unpdf si carica solo qui,
 * così l'ingestion gira anche senza la dipendenza finché non ci sono fonti PDF.
 */
export async function paginePdf(bytes) {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: 0 });
  const { text } = await extractText(pdf, { mergePages: false });
  return text;
}

// Righe che si ripetono su molte pagine: intestazioni e piè di pagina ("Guida
// fiscale — 12"). I numeri si ignorano, così "pag. 3" e "pag. 4" contano uguali.
const forma = (riga) => riga.replace(/\d+/g, '#');

// Una riga chiude un paragrafo se termina con punteggiatura forte; ne apre uno
// nuovo se inizia come un elenco.
const FINE_PARAGRAFO = /[.:;!?]$/;
const INIZIO_ELENCO = /^([•▪●◦–-]|\d{1,2}[.)]\s|[a-z]\)\s)/;

/** Righe di una pagina → paragrafi. */
export function paragrafi(righe) {
  const out = [];
  for (const riga of righe) {
    if (out.length && !FINE_PARAGRAFO.test(out.at(-1)) && !INIZIO_ELENCO.test(riga)) out[out.length - 1] += ' ' + riga;
    else out.push(riga);
  }
  return out;
}

/**
 * Pagine → { sezioni, vuote }. `pagine` filtra un intervallo [da, a] (da 1).
 * `vuote` elenca le pagine senza testo, per avvisare chi lancia l'ingestion.
 */
export function sezioniDaPagine(pagine, url, intervallo) {
  const righe = pagine.map((p) => p.split('\n').map((r) => r.replace(/\s+/g, ' ').trim()).filter(Boolean));
  const conteggi = new Map();
  for (const rs of righe) for (const f of new Set(rs.map(forma))) conteggi.set(f, (conteggi.get(f) ?? 0) + 1);
  const soglia = pagine.length >= 4 ? pagine.length / 2 : Infinity;

  const [da, a] = intervallo ?? [1, pagine.length];
  const sezioni = [];
  const vuote = [];
  for (let n = da; n <= Math.min(a, pagine.length); n++) {
    const utili = righe[n - 1].filter((r) => conteggi.get(forma(r)) <= soglia && !/^\d+$/.test(r));
    if (!utili.length) {
      vuote.push(n);
      continue;
    }
    sezioni.push({
      chiave: `pag${n}`,
      etichetta: `pag. ${n}`,
      url: `${url}#page=${n}`,
      parti: paragrafi(utili).map((testo) => ({ num: null, testo })),
    });
  }
  return { sezioni, vuote };
}
