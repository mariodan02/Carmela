// TEAM 3 — Fonti numerate per pagina e fonti effettivamente usate dalla risposta.
//
// Nel prompt e nella UI le fonti hanno lo stesso numero: una per pagina, nell'ordine
// di pertinenza (più chunk della stessa pagina sono una fonte sola). Il modello cita
// nel testo con [n] e chiude con una riga "FONTI USATE: 1, 3" (o "nessuna"): così
// la UI mostra solo le fonti usate, e nessuna quando i documenti non rispondono.

/** Raggruppa i chunk per pagina: [{ n, title, url, aggiornato_il, testi[], ids[] }]. */
export function fontiNumerate(docs) {
  const perPagina = new Map();
  for (const d of docs) {
    const chiave = d.url ?? d.id;
    if (!perPagina.has(chiave)) {
      perPagina.set(chiave, { n: perPagina.size + 1, title: d.title, url: d.url ?? null, aggiornato_il: d.aggiornato_il ?? null, testi: [], ids: [] });
    }
    const fonte = perPagina.get(chiave);
    fonte.testi.push(d.text);
    fonte.ids.push(d.id);
  }
  return [...perPagina.values()];
}

const RIGA_FONTI = /^\s*\**\s*fonti\s+usate\s*\**\s*:\s*(.*)$/gim;

/**
 * Toglie dalla risposta la riga "FONTI USATE: …" e dice quali fonti sono state
 * usate. `usate` è l'unione della riga finale e delle citazioni [n] nel testo,
 * limitata alle fonti esistenti; null se il modello non ha scritto né l'una né le
 * altre (in quel caso chi chiama mostra tutte le fonti, come prima).
 */
export function estraiFontiUsate(testo, quanteFonti) {
  let dichiarate = null;
  const pulito = testo.replace(RIGA_FONTI, (_, elenco) => {
    dichiarate = /nessuna/i.test(elenco) ? [] : [...elenco.matchAll(/\d+/g)].map((m) => Number(m[0]));
    return '';
  }).replace(/\n{3,}/g, '\n\n').trim();
  // Citazioni nel testo: "[2]", ma anche "Fonte 2" scritto a parole.
  const citate = [...pulito.matchAll(/\[(\d+)\]|\bfonte\s+(\d+)\b/gi)].map((m) => Number(m[1] ?? m[2]));
  if (dichiarate === null && !citate.length) return { testo: pulito, usate: null };
  const usate = [...new Set([...(dichiarate ?? []), ...citate])]
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= quanteFonti)
    .sort((a, b) => a - b);
  return { testo: pulito, usate };
}

/** Fonti per la UI: { n, id, title, url }, solo quelle usate (tutte se `usate` è null). */
export function fontiPerRisposta(fonti, usate) {
  return fonti
    .filter((f) => usate === null || usate.includes(f.n))
    .map(({ n, ids, title, url }) => ({ n, id: ids[0], title, url }));
}

/**
 * A volte il modello scrive solo la riga "FONTI USATE" senza la risposta. Avvolge
 * la chiamata all'LLM: se, tolta quella riga, non resta testo, richiede una volta
 * ricordando di scrivere la risposta. Il secondo risultato si restituisce comunque:
 * se è ancora vuoto, chi chiama risponde con un errore invece di un fumetto vuoto.
 */
export function conRisposta(chiedi, quanteFonti) {
  return async (utente) => {
    const prima = await chiedi(utente);
    if (estraiFontiUsate(prima, quanteFonti).testo) return prima;
    return chiedi(`${utente}\n\n(Nota per l'assistente: scrivi prima la risposta completa per l'utente, poi la riga FONTI USATE.)`);
  };
}
