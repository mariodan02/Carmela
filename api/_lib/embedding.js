// TEAM 3 — Adattatore embedding: qualsiasi API compatibile con OpenAI `/embeddings`
// (NVIDIA Build, Mistral, oppure Ollama in locale con bge-m3).
//
// Variabili: EMBED_BASE_URL, EMBED_API_KEY, EMBED_MODEL, EMBED_EXTRA_BODY e
// EMBED_CAMPO_TIPO. Alcuni modelli distinguono il testo da indicizzare dalla
// domanda (NVIDIA: input_type "passage" / "query"): EMBED_CAMPO_TIPO dice come si
// chiama quel campo per il provider; vuoto = il provider non lo prevede.

import { errore, leggiConfig, postJson } from './provider.js';

export function configEmbedding(env = process.env) {
  const base = leggiConfig(env, 'EMBED');
  if (!base) return null;
  return { ...base, campoTipo: (env.EMBED_CAMPO_TIPO || '').trim() || null };
}

/** Normalizza a lunghezza 1: così la similarità coseno è un semplice prodotto scalare. */
export function normalizza(vettore) {
  const norma = Math.hypot(...vettore);
  if (!norma) throw errore(502, 'Il servizio di embedding ha restituito un vettore nullo.');
  return vettore.map((x) => x / norma);
}

/**
 * Embedding di una lista di testi, a lotti. `tipo` è "query" (la domanda) o
 * "passage" (i chunk da indicizzare). Restituisce vettori normalizzati, nello
 * stesso ordine dei testi.
 */
export async function embedda(config, testi, { tipo, lotto = 32, timeoutMs = 8000, fetchFn = fetch }) {
  const vettori = [];
  for (let i = 0; i < testi.length; i += lotto) {
    const parte = testi.slice(i, i + lotto);
    const dati = await postJson(config, '/embeddings', {
      ...config.extra,
      ...(config.campoTipo ? { [config.campoTipo]: tipo } : {}),
      model: config.model,
      input: parte,
      encoding_format: 'float',
    }, { timeoutMs, fetchFn });
    const ricevuti = Array.isArray(dati?.data) ? [...dati.data].sort((a, b) => (a.index ?? 0) - (b.index ?? 0)) : [];
    if (ricevuti.length !== parte.length || !ricevuti.every((d) => Array.isArray(d.embedding) && d.embedding.length)) {
      throw errore(502, 'Il servizio di embedding ha restituito una risposta incompleta.');
    }
    vettori.push(...ricevuti.map((d) => normalizza(d.embedding)));
  }
  const dimensione = vettori[0]?.length;
  if (vettori.some((v) => v.length !== dimensione)) throw errore(502, 'Vettori di dimensioni diverse nella stessa risposta.');
  return vettori;
}
