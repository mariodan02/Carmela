// TEAM 3 — Retrieval lessicale BM25 sui chunk del corpus. Funzioni pure.
//
// BM25 è la ricerca per parole "fatta bene": una parola rara nel corpus pesa più
// di una comune, ripeterla in un chunk aiuta ma con rendimento decrescente, e i
// chunk lunghi non vincono solo perché contengono più parole.
// L'indice si costruisce una volta (all'avvio della funzione) e si riusa.
//
// Ricerca ibrida (cercaIbrida): BM25 trova le parole esatte ("Iva al 4%"), gli
// embedding trovano il significato anche con parole diverse ("chi mi aiuta a casa"
// → "addetti all'assistenza"). Le due classifiche si fondono con RRF.

import { similarita } from './vettori.js';

const stopwords = new Set(['come','cosa','quali','quale','quanto','quanti','quando','dove','perche','della','delle','degli','dello','dalla','dalle','dagli','nella','nelle','negli','sulla','sulle','sugli','alla','alle','agli','con','per','una','uno','che','chi','sono','sei','posso','puoi','voglio','vorrei','devo','tra','fra','gli','dai','dei','del','nel','sul','mio','mia','miei','mie','suo','sua','suoi','sue','qual','non','anche','piu','molto','ogni','questo','questa','quello','quella','essere','avere','fare','ho','hai','ha','mi','ti','ci','vi','si','ne','lo','la','le','li','il','un','al','ai','ed','di','da','in','su','e','o','a','i']);

export function tokenize(text) {
  // Le percentuali contano ("Iva al 4%"): diventano un token unico, "4pct".
  const testo = String(text || '').toLowerCase().replace(/(\d+(?:[.,]\d+)?)\s*%/g, (_, n) => ` ${n.replace(/[.,]/g, '')}pct `);
  return (testo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]{2,}/g) || [])
    .filter((word) => !stopwords.has(word));
}

/**
 * Stemming leggero per l'italiano: singolare e plurale, maschile e femminile
 * finiscono sulla stessa radice ("detrazione"/"detrazioni" → "detrazion",
 * "figlio"/"figli" → "figl"). Le parole corte e i numeri restano come sono.
 */
export function radice(parola) {
  if (parola.length <= 4 || /\d/.test(parola)) return parola;
  let r = parola.replace(/[aeiou]$/, '');
  if (r.length > 4 && r.endsWith('i')) r = r.slice(0, -1);
  return r;
}

const termini = (testo) => tokenize(testo).map(radice);

// Le persone chiedono con parole di tutti i giorni, le fonti usano il linguaggio
// amministrativo: "badante" non compare mai, "addetti all'assistenza" sì.
// Le espansioni si aggiungono ai termini della domanda (non li sostituiscono).
// Piccolo e mirato: il rimedio generale sono gli embedding (ricerca semantica).
export const ESPANSIONI = {
  badante: ['addetti', 'assistenza', 'personale'],
  badanti: ['addetti', 'assistenza', 'personale'],
  macchina: ['auto', 'veicoli', 'autovetture'],
  automobile: ['auto', 'veicoli', 'autovetture'],
  auto: ['veicoli', 'autovetture'],
  comprare: ['acquisto'],
  acquistare: ['acquisto'],
  carrozzina: ['ausili', 'locomozione'],
  detrarre: ['detrazione'],
  scaricare: ['detrazione', 'deduzione'],
  bollo: ['tassa', 'automobilistica'],
};

/** Termini della domanda, con le espansioni del linguaggio comune. */
export function terminiDomanda(domanda) {
  const parole = tokenize(domanda);
  const estese = parole.flatMap((p) => [p, ...(ESPANSIONI[p] ?? [])]);
  return [...new Set(estese.map(radice))];
}

const K1 = 1.2;
const B = 0.75;
// Il titolo dice di cosa parla il chunk: le sue parole contano doppio.
const PESO_TITOLO = 2;

/** Indice BM25 su documenti { id, title, text, ... }. */
export function costruisciIndice(documenti) {
  const docs = documenti.map((doc) => {
    const tutti = [...Array(PESO_TITOLO).fill(termini(doc.title)).flat(), ...termini(doc.text)];
    const tf = new Map();
    for (const t of tutti) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { doc, tf, lunghezza: tutti.length };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const media = docs.reduce((n, d) => n + d.lunghezza, 0) / (docs.length || 1);
  return { docs, df, media, n: docs.length };
}

// Sotto MINIMO nessun chunk è abbastanza pertinente: meglio "non ho una fonte"
// che una risposta costruita su un testo che non c'entra. RELATIVO scarta i chunk
// molto più deboli del migliore. Valori tarati sul corpus con scripts/cerca.js.
export const MINIMO = 3;
export const RELATIVO = 0.35;

/** Punteggi BM25 di tutti i documenti che contengono almeno un termine, in ordine. */
export function punteggiBm25(indice, domanda, filtro = () => true) {
  const richiesti = terminiDomanda(domanda);
  if (!richiesti.length) return [];
  const punteggi = [];
  for (const d of indice.docs) {
    if (!filtro(d.doc)) continue;
    let punteggio = 0;
    for (const t of richiesti) {
      const f = d.tf.get(t);
      if (!f) continue;
      const df = indice.df.get(t);
      const idf = Math.log(1 + (indice.n - df + 0.5) / (df + 0.5));
      punteggio += idf * (f * (K1 + 1)) / (f + K1 * (1 - B + (B * d.lunghezza) / indice.media));
    }
    if (punteggio > 0) punteggi.push({ doc: d.doc, punteggio });
  }
  return punteggi.sort((a, b) => b.punteggio - a.punteggio);
}

/** Primi `limite` documenti, al massimo `perPagina` dalla stessa pagina. */
function seleziona(ordinati, { limite, perPagina }) {
  const scelti = [];
  const perUrl = new Map();
  for (const voce of ordinati) {
    if (scelti.length >= limite) break;
    const chiave = voce.doc.url ?? voce.doc.id;
    if ((perUrl.get(chiave) ?? 0) >= perPagina) continue;
    perUrl.set(chiave, (perUrl.get(chiave) ?? 0) + 1);
    scelti.push(voce);
  }
  return scelti;
}

const arrotonda = (x, cifre = 2) => Math.round(x * 10 ** cifre) / 10 ** cifre;

/**
 * Ricerca solo lessicale: i chunk più pertinenti con il loro punteggio BM25.
 * `filtro(doc)` esclude a monte (es. ambito, validità); `perPagina` limita i
 * chunk dalla stessa pagina, per non riempire il contesto con un solo documento.
 */
export function cerca(indice, domanda, { limite = 4, perPagina = 2, filtro = () => true, minimo = MINIMO } = {}) {
  const punteggi = punteggiBm25(indice, domanda, filtro);
  const soglia = Math.max(minimo, (punteggi[0]?.punteggio ?? 0) * RELATIVO);
  const sopra = punteggi.filter((p) => p.punteggio >= soglia);
  return seleziona(sopra, { limite, perPagina }).map(({ doc, punteggio }) => ({ ...doc, score: arrotonda(punteggio) }));
}

// Similarità coseno minima perché un chunk conti come pertinente. Dipende dal
// modello: 0,18 è tarato su nemotron-3.5-embed-1b con tests/domande-oro.js (in tema
// la similarità massima è ≥ 0,22, fuori tema ≤ 0,15). Con un altro modello va
// ritarata (variabile EMBED_SOGLIA; i test della ricerca ibrida la verificano).
export const SOGLIA_DENSA = 0.18;
// Un chunk trovato solo dalle parole entra se è almeno debolmente collegato per
// significato: "farmacia" compare nelle spese sanitarie, ma "orari della farmacia di
// turno" non c'entra (coseno 0,12), e nemmeno il chunk sugli addetti all'assistenza
// che BM25 trova per "montascale a casa" (coseno 0,09).
export const SOGLIA_SUPPORTO = 0.1;
// Costante di RRF: smorza il peso delle prime posizioni. 60 è il valore classico.
const K_RRF = 60;

/**
 * Ricerca ibrida. Decide la pertinenza il significato, ordinano entrambi:
 *  - se nessun chunk raggiunge SOGLIA_DENSA, la domanda è fuori tema: risultato
 *    vuoto, niente LLM (BM25 da solo non lo sa distinguere: "farmacia di turno"
 *    ha un punteggio BM25 più alto di molte domande vere);
 *  - candidati semantici: coseno ≥ SOGLIA_DENSA;
 *  - candidati lessicali: sopra le soglie BM25 e con coseno ≥ SOGLIA_SUPPORTO
 *    (un documento senza vettore entra con le sole soglie BM25);
 *  - RRF ordina, sommando 1/(K + posizione) per ogni classifica in cui compaiono.
 *
 * `denso` = { vettoriPerId, vettoreDomanda }. Ogni risultato riporta score (RRF),
 * bm25 e coseno, per il tracing.
 */
export function cercaIbrida(indice, domanda, denso, { limite = 4, perPagina = 2, filtro = () => true, minimo = MINIMO, sogliaDensa = SOGLIA_DENSA, sogliaSupporto = SOGLIA_SUPPORTO } = {}) {
  const coseni = new Map();
  for (const d of indice.docs) {
    const v = denso.vettoriPerId.get(d.doc.id);
    if (v && filtro(d.doc)) coseni.set(d.doc.id, similarita(denso.vettoreDomanda, v));
  }
  const semantici = indice.docs
    .filter((d) => (coseni.get(d.doc.id) ?? -1) >= sogliaDensa)
    .map((d) => ({ doc: d.doc, coseno: coseni.get(d.doc.id) }))
    .sort((a, b) => b.coseno - a.coseno);
  // Nessun chunk pertinente per significato: domanda fuori tema.
  if (coseni.size > 0 && !semantici.length) return [];

  const bm = punteggiBm25(indice, domanda, filtro);
  const sogliaBm = Math.max(minimo, (bm[0]?.punteggio ?? 0) * RELATIVO);
  const lessicali = bm.filter((p) => {
    if (p.punteggio < sogliaBm) return false;
    const coseno = coseni.get(p.doc.id);
    return coseno === undefined || coseno >= sogliaSupporto;
  });

  const fusi = new Map();
  const voce = (doc) => fusi.get(doc.id) ?? fusi.set(doc.id, { doc, rrf: 0, bm25: null, coseno: null }).get(doc.id);
  lessicali.forEach((p, i) => { const v = voce(p.doc); v.rrf += 1 / (K_RRF + i + 1); v.bm25 = p.punteggio; v.coseno ??= coseni.get(p.doc.id) ?? null; });
  semantici.forEach((p, i) => { const v = voce(p.doc); v.rrf += 1 / (K_RRF + i + 1); v.coseno = p.coseno; });
  // A parità di RRF, prima chi ha la similarità semantica più alta.
  const ordinati = [...fusi.values()].sort((a, b) => b.rrf - a.rrf || (b.coseno ?? 0) - (a.coseno ?? 0));

  return seleziona(ordinati, { limite, perPagina }).map(({ doc, rrf, bm25, coseno }) => ({
    ...doc,
    score: arrotonda(rrf, 4),
    bm25: bm25 === null ? null : arrotonda(bm25),
    coseno: coseno === null ? null : arrotonda(coseno, 3),
  }));
}

/**
 * Esclude i chunk scaduti (valido_fino passato) e quelli di altre regioni.
 * Senza regione si usano solo le fonti nazionali.
 */
export function filtroPertinenza({ oggi, regione = null }) {
  return (doc) =>
    (!doc.valido_fino || doc.valido_fino >= oggi) && (!doc.ambito || doc.ambito === 'nazionale' || doc.ambito === regione);
}

/** Compatibilità con lo starter: indice costruito al volo su pochi documenti. */
export function retrieve(question, documents, limit = 3) {
  return cerca(costruisciIndice(documents), question, { limite: limit, minimo: 0 });
}
