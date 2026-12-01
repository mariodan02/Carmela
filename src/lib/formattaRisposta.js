// TEAM 3 — Testo della risposta di Carmelina → blocchi da mostrare in React.
//
// L'LLM scrive un Markdown minimo (grassetto, elenchi "- ", titoli in grassetto su
// una riga, citazioni [n]). Qui diventa una struttura di dati, che la pagina
// trasforma in elementi React: il testo del modello non viene MAI inserito come
// HTML (niente dangerouslySetInnerHTML), quindi non può iniettare codice.

/** Riga → segmenti in linea: testo, grassetto, corsivo, citazione di una fonte. */
export function segmentiInLinea(riga) {
  const segmenti = [];
  const schema = /\*\*([^*]+)\*\*|\*([^*\s][^*]*?)\*|\[(\d+)\]/g;
  let ultimo = 0;
  for (const m of riga.matchAll(schema)) {
    if (m.index > ultimo) segmenti.push({ tipo: 'testo', testo: riga.slice(ultimo, m.index) });
    if (m[1] !== undefined) segmenti.push({ tipo: 'grassetto', testo: m[1] });
    else if (m[2] !== undefined) segmenti.push({ tipo: 'corsivo', testo: m[2] });
    else segmenti.push({ tipo: 'citazione', n: Number(m[3]) });
    ultimo = m.index + m[0].length;
  }
  if (ultimo < riga.length) segmenti.push({ tipo: 'testo', testo: riga.slice(ultimo) });
  // Asterischi rimasti attaccati a una parola sono resti di formattazione non chiusa
  // o annidata: si tolgono. Uno tra due spazi ("2 * 3") è testo e resta.
  for (const s of segmenti) if (s.testo) s.testo = s.testo.replace(/\*+(?=\S)|(?<=\S)\*+/g, '');
  return segmenti;
}

const VOCE = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/;
const TITOLO = /^\s*(?:#{1,4}\s+(.+?)|\*\*([^*]+)\*\*:?)\s*$/;

/**
 * Testo → blocchi: { tipo: 'titolo' | 'paragrafo', segmenti } oppure
 * { tipo: 'elenco', voci: [segmenti] }. Le righe consecutive di un elenco stanno
 * nello stesso blocco; una riga vuota separa i paragrafi.
 */
export function blocchiRisposta(testo) {
  const blocchi = [];
  for (const riga of String(testo || '').split('\n')) {
    if (!riga.trim()) {
      blocchi.push(null); // separatore
      continue;
    }
    const titolo = riga.match(TITOLO);
    const voce = riga.match(VOCE);
    const ultimo = blocchi.at(-1);
    if (titolo) blocchi.push({ tipo: 'titolo', segmenti: segmentiInLinea(titolo[1] ?? titolo[2]) });
    else if (voce && ultimo?.tipo === 'elenco') ultimo.voci.push(segmentiInLinea(voce[1]));
    else if (voce) blocchi.push({ tipo: 'elenco', voci: [segmentiInLinea(voce[1])] });
    else if (ultimo?.tipo === 'paragrafo') ultimo.segmenti.push({ tipo: 'testo', testo: ' ' }, ...segmentiInLinea(riga.trim()));
    else blocchi.push({ tipo: 'paragrafo', segmenti: segmentiInLinea(riga.trim()) });
  }
  return blocchi.filter(Boolean);
}
