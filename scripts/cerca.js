// TEAM 3 — Tracing del retrieval da terminale, senza LLM né login.
//
// Uso:  node --env-file=.env.local scripts/cerca.js "quanto si detrae per la badante?"
//       node --env-file=.env.local scripts/cerca.js --tutti "domanda"  (anche sotto soglia)
//
// Mostra quali chunk /api/chat passerebbe all'LLM. Con le variabili EMBED_* usa la
// ricerca ibrida, come il server, e per ogni chunk riporta punteggio BM25,
// similarità semantica e punteggio fuso (RRF). Gli id sono quelli di
// api/_data/corpus.md, dove si legge il testo completo.

import corpus from '../api/_data/corpus.js';
import vettori from '../api/_data/vettori.js';
import { knowledge } from '../api/_data/knowledge.js';
import { cerca, cercaIbrida, costruisciIndice, filtroPertinenza, MINIMO, SOGLIA_DENSA, terminiDomanda } from '../api/_lib/retrieval.js';
import { configEmbedding, embedda } from '../api/_lib/embedding.js';
import { preparaDenso } from '../api/_lib/vettori.js';

const argomenti = process.argv.slice(2);
const tutti = argomenti.includes('--tutti');
const domanda = argomenti.filter((a) => a !== '--tutti').join(' ');
if (!domanda) {
  console.error('Uso: node --env-file=.env.local scripts/cerca.js [--tutti] "domanda"');
  process.exit(1);
}

const documenti = [...corpus.chunks, ...knowledge];
const indice = costruisciIndice(documenti);
const filtro = filtroPertinenza({ oggi: new Date().toISOString().slice(0, 10) });
const soglia = Number(process.env.EMBED_SOGLIA) || SOGLIA_DENSA;
const larghi = tutti ? { limite: 10, minimo: 0, perPagina: 10 } : {};
const configEmb = configEmbedding(process.env);
const denso = configEmb ? preparaDenso(vettori, documenti, configEmb.model) : { motivo: 'variabili EMBED_* non configurate' };

let risultati;
let modalita;
if (denso.vettoriPerId) {
  const [vettoreDomanda] = await embedda(configEmb, [domanda], { tipo: 'query' });
  risultati = cercaIbrida(indice, domanda, { vettoriPerId: denso.vettoriPerId, vettoreDomanda }, { filtro, sogliaDensa: tutti ? -1 : soglia, sogliaSupporto: tutti ? -1 : undefined, ...larghi });
  modalita = `ibrida (${configEmb.model}, soglia semantica ${soglia})`;
} else {
  risultati = cerca(indice, domanda, { filtro, ...larghi });
  modalita = `solo lessicale: ${denso.motivo}`;
}

console.log(`corpus del ${corpus.generato_il} · ${indice.n} documenti · ricerca ${modalita} · soglia BM25 ${MINIMO}`);
console.log(`termini cercati: ${terminiDomanda(domanda).join(', ') || '(nessuno)'}\n`);
if (!risultati.length) console.log('Nessun chunk pertinente: /api/chat risponderebbe "non ho trovato una fonte" senza chiamare l\'LLM.');
for (const r of risultati) {
  const dettagli = 'coseno' in r ? `  bm25 ${r.bm25 ?? '—'} · coseno ${r.coseno ?? '—'}` : '';
  console.log(`${String(r.score).padStart(7)}  ${r.id}${dettagli}\n         ${r.title}\n         ${r.url ?? 'guida interna dell\'app'}\n`);
}
