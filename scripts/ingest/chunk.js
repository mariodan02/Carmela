// TEAM 3 — Sezioni di una fonte → chunk pronti per il retrieval. Funzioni pure.
//
// Una "sezione" è l'unità naturale della fonte: un articolo di legge, una
// sezione di una scheda INPS, una pagina di un PDF. Ogni estrattore produce:
//   { chiave, etichetta, rubrica?, url, parti: [{ num, testo }], nomeParti?, mostraParti? }
// Qui non si sa da dove venga: aggiungere una fonte non tocca questo file.
//
// Un chunk = una sezione, se è abbastanza corta. Altrimenti si spezza per gruppi
// di parti consecutive, mai a metà di una parte (un comma, un paragrafo).

export const MAX_CARATTERI = 1500;

const testoParte = (p) => (p.num ? `${p.num}. ${p.testo}` : p.testo);

/** Gruppi di parti consecutive, ciascuno entro `max` caratteri (una parte lunga resta da sola). */
export function raggruppa(parti, max = MAX_CARATTERI) {
  const gruppi = [];
  let corrente = [];
  let lunghezza = 0;
  for (const p of parti) {
    const l = testoParte(p).length + 1;
    if (corrente.length && lunghezza + l > max) {
      gruppi.push(corrente);
      corrente = [];
      lunghezza = 0;
    }
    corrente.push(p);
    lunghezza += l;
  }
  if (corrente.length) gruppi.push(corrente);
  return gruppi;
}

function etichettaParti(gruppo, [singolare, plurale]) {
  const numeri = gruppo.map((p) => p.num).filter(Boolean);
  if (!numeri.length) return '';
  return numeri.length === 1 ? `, ${singolare} ${numeri[0]}` : `, ${plurale} ${numeri[0]}-${numeri.at(-1)}`;
}

/**
 * Produce i chunk di una fonte. Ogni chunk porta con sé i metadata della fonte:
 * servono a citare (title, url) e a filtrare la ricerca (ambito, valido_fino).
 * `meta` aggiunge dati letti dal documento stesso (es. la data di aggiornamento).
 */
export function chunkDaSezioni(fonte, sezioni, { max = MAX_CARATTERI, meta = {} } = {}) {
  const chunk = [];
  for (const s of sezioni) {
    const gruppi = raggruppa(s.parti, max);
    for (const [i, gruppo] of gruppi.entries()) {
      const rubrica = s.rubrica ? ` — ${s.rubrica}` : '';
      const parti = s.nomeParti && (gruppi.length > 1 || s.mostraParti) ? etichettaParti(gruppo, s.nomeParti) : '';
      chunk.push({
        id: `${fonte.id}-${s.chiave}${gruppi.length > 1 ? `-${i + 1}` : ''}`,
        title: `${fonte.titolo}, ${s.etichetta}${parti}${rubrica}`,
        url: s.url,
        text: gruppo.map(testoParte).join('\n'),
        fonte: fonte.id,
        ente: fonte.ente,
        ambito: fonte.ambito,
        tipo: fonte.tipo,
        verificato_il: fonte.verificato_il,
        ...(fonte.valido_fino ? { valido_fino: fonte.valido_fino } : {}),
        ...meta,
      });
    }
  }
  return chunk;
}
