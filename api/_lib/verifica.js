// TEAM 3 — Controllo in uscita: le cifre della risposta devono venire dalle fonti.
//
// Su importi, percentuali e limiti un errore fa danni veri ("detrazione su 30.000
// euro" quando il limite è un altro). Qui si controlla una cosa precisa: ogni cifra
// della risposta deve comparire nei chunk recuperati (o nella domanda). Non prende
// una cifra vera attribuita all'agevolazione sbagliata: per quello c'è il prompt.

// Numeri con separatore delle migliaia e decimali all'italiana: "2.100", "1.549,37", "4".
const NUMERO = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;

/** "2.100" / "2100" / "2.100,00" → 2100; "1.549,37" → 1549.37. */
const valore = (testo) => Number(testo.replace(/\./g, '').replace(',', '.'));

/**
 * Valori numerici citati in un testo. Non contano i numeri degli elenchi ("1." o
 * "2)" a inizio riga) né i riferimenti alle fonti ("[1]", "Fonte 2", "fonti 1 e 3",
 * la riga finale "FONTI USATE: 1, 3").
 */
export function estraiCifre(testo) {
  const pulito = String(testo || '')
    .replace(/^\s*\**\s*fonti\s+usate\s*\**\s*:.*$/gim, ' ')
    .replace(/\[\s*(fonte\s*)?\d+\s*\]/gi, ' ')
    .replace(/\bfont[ei]\s+\d+(?:\s*(?:,|e|ed)\s*(?:fonte\s+)?\d+)*/gi, ' ')
    .replace(/^\s*(?:[-*]\s*)?\d+[.)]\s/gm, ' ');
  return new Set([...pulito.matchAll(NUMERO)].map((m) => valore(m[0])).filter(Number.isFinite));
}

/** Percentuali citate in un testo ("19%", "19 per cento"). */
const percentuali = (testo) => [...String(testo || '').matchAll(/(\d+(?:,\d+)?)\s*(?:%|per\s*cento)/gi)].map((m) => valore(m[1]));

/**
 * Cifre ammesse: quelle delle fonti e della domanda, più i calcoli diretti
 * "percentuale × importo" sulle cifre delle fonti (il 19% di 2.100 è 399).
 */
function cifreAmmesse(testi) {
  const numeri = new Set(testi.flatMap((t) => [...estraiCifre(t)]));
  const derivate = [];
  for (const p of testi.flatMap(percentuali)) {
    for (const n of numeri) derivate.push(Math.round(p * n) / 100, Math.round((p * n) / 100));
  }
  return new Set([...numeri, ...derivate]);
}

/** Cifre della risposta che non compaiono né nelle fonti né nella domanda, in ordine. */
export function cifreInventate(risposta, { fonti = [], domanda = '' }) {
  const ammesse = cifreAmmesse([domanda, ...fonti.map((f) => `${f.title ?? ''}\n${f.text ?? ''}`)]);
  return [...estraiCifre(risposta)].filter((v) => !ammesse.has(v));
}

const formatta = (v) => v.toLocaleString('it-IT');

/**
 * Chiede la risposta e la controlla. Se contiene cifre che non sono nelle fonti,
 * richiede una volta sola indicando quali; se sbaglia ancora, aggiunge un avviso.
 * `chiedi(utente)` è la chiamata all'LLM (iniettata: qui non si sa quale sia).
 * Restituisce { testo, verifica } con verifica = { tentativi, inventate }.
 */
export async function rispondiVerificato(chiedi, { domanda, fonti }) {
  const prima = await chiedi(domanda);
  const inventate = cifreInventate(prima, { fonti, domanda });
  if (!inventate.length) return { testo: prima, verifica: { tentativi: 1, inventate: [] } };

  const correzione = `${domanda}\n\n(Nota per l'assistente: nella bozza precedente hai scritto cifre che non compaiono nei documenti: ${inventate.map(formatta).join(', ')}. Riscrivi la risposta usando solo cifre presenti nei documenti, ciascuna con l'agevolazione a cui si riferisce. Se un dato non c'è, dillo invece di stimarlo.)`;
  const seconda = await chiedi(correzione);
  const ancora = cifreInventate(seconda, { fonti, domanda });
  if (!ancora.length) return { testo: seconda, verifica: { tentativi: 2, inventate: [] } };

  const avviso = `\n\n⚠️ Attenzione: ${ancora.length === 1 ? 'la cifra' : 'le cifre'} ${ancora.map(formatta).join(', ')} non ${ancora.length === 1 ? 'compare' : 'compaiono'} nelle fonti recuperate. Verificale sui documenti ufficiali prima di usarle.`;
  return { testo: seconda + avviso, verifica: { tentativi: 2, inventate: ancora } };
}
