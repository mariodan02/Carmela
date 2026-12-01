// TEAM 3 — Adattatore LLM: qualsiasi API compatibile con OpenAI `/chat/completions`
// (NVIDIA Build, Mistral, oppure Ollama / vLLM / llama.cpp in locale).
// chat.js non sa quale provider c'è dietro: per cambiarlo si cambiano le variabili
// d'ambiente, non il codice.

import { errore, leggiConfig, postJson } from './provider.js';

/**
 * Legge la configurazione da `env` (LLM_BASE_URL, LLM_API_KEY, LLM_MODEL,
 * LLM_EXTRA_BODY). null se manca qualcosa di indispensabile (chat.js risponde 503);
 * lancia 503 se LLM_EXTRA_BODY non è JSON valido.
 */
export function configLLM(env = process.env) {
  return leggiConfig(env, 'LLM');
}

// Alcuni modelli "ragionano" e mettono il ragionamento nel testo tra <think>…</think>:
// all'utente va solo la risposta.
function togliRagionamento(testo) {
  return testo.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

/** Una domanda, una risposta. Errori già tradotti in status HTTP per il browser. */
export async function chiediLLM(config, { sistema, utente, maxTokens = 600, timeoutMs = 18000, fetchFn = fetch }) {
  // `extra` va per primo: i parametri specifici del provider non possono
  // sovrascrivere modello, messaggi o limiti decisi qui.
  const dati = await postJson(config, '/chat/completions', {
    ...config.extra,
    model: config.model,
    messages: [
      { role: 'system', content: sistema },
      { role: 'user', content: utente },
    ],
    temperature: 0.2,
    max_tokens: maxTokens,
    stream: false,
  }, { timeoutMs, fetchFn });
  const testo = dati?.choices?.[0]?.message?.content;
  const pulito = typeof testo === 'string' ? togliRagionamento(testo) : '';
  if (!pulito) throw errore(502, 'Il modello non ha prodotto una risposta.');
  return pulito;
}
