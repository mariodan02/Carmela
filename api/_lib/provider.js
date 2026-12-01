// TEAM 3 — Chiamata HTTP a un provider AI (LLM o embedding), comune agli adattatori.
// Traduce gli errori in status HTTP per il browser, senza mai inoltrare il
// messaggio del provider (può contenere dettagli interni o pezzi di chiave).

export const errore = (status, message) => Object.assign(new Error(message), { status });

// In locale (Ollama, llama.cpp) la chiave non serve; verso un servizio remoto sì.
export const LOCALE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/;

/** Configurazione comune: { baseUrl, apiKey, model, extra } oppure null se incompleta. */
export function leggiConfig(env, prefisso) {
  const baseUrl = (env[`${prefisso}_BASE_URL`] || '').trim().replace(/\/+$/, '');
  const apiKey = (env[`${prefisso}_API_KEY`] || '').trim();
  const model = (env[`${prefisso}_MODEL`] || '').trim();
  if (!baseUrl || !model) return null;
  if (!apiKey && !LOCALE.test(baseUrl)) return null;
  let extra = {};
  const grezzo = env[`${prefisso}_EXTRA_BODY`];
  if (grezzo?.trim()) {
    try {
      extra = JSON.parse(grezzo);
    } catch {
      throw errore(503, `Configurazione AI non valida (${prefisso}_EXTRA_BODY).`);
    }
    if (!extra || typeof extra !== 'object' || Array.isArray(extra)) {
      throw errore(503, `Configurazione AI non valida (${prefisso}_EXTRA_BODY).`);
    }
  }
  return { baseUrl, apiKey, model, extra };
}

/** POST JSON con timeout. Restituisce il corpo JSON; errori già tradotti in 429/502/504. */
export async function postJson(config, percorso, corpo, { timeoutMs, fetchFn = fetch }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const risposta = await fetchFn(`${config.baseUrl}${percorso}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify(corpo),
    });
    if (risposta.status === 429) throw errore(429, 'Carmelina è molto richiesta in questo momento. Riprova tra poco.');
    if (!risposta.ok) throw errore(502, 'Servizio AI temporaneamente non disponibile.');
    return await risposta.json().catch(() => null);
  } catch (e) {
    if (e.name === 'AbortError') throw errore(504, 'Il servizio AI non ha risposto in tempo. Riprova.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
