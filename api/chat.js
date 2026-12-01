import { authenticateRequest } from './_lib/auth.js';
import { onlyPost, parseBody, send } from './_lib/http.js';
import { cerca, cercaIbrida, costruisciIndice, filtroPertinenza, SOGLIA_DENSA } from './_lib/retrieval.js';
import { knowledge } from './_data/knowledge.js';
import corpus from './_data/corpus.js';
import vettori from './_data/vettori.js';
import { configEmbedding, embedda } from './_lib/embedding.js';
import { preparaDenso } from './_lib/vettori.js';
import { parseRecipientId, loadRecipientContext } from './_lib/recipient.js';
import { costruisciIstruzioni } from './_lib/prompt.js';
import { configLLM, chiediLLM } from './_lib/llm.js';
import { rispondiVerificato } from './_lib/verifica.js';
import { conRisposta, estraiFontiUsate, fontiNumerate, fontiPerRisposta } from './_lib/citazioni.js';
import { errore } from './_lib/provider.js';

// TEAM 3 — Real source-grounded chatbot endpoint; never call the LLM from the browser.
// TODO: verified document ingestion, per-user rate limit, moderation, retrieval quality tests.
// DO NOT allow personal health data in real usage until privacy assessment is completed.

// Indice costruito una volta per istanza della funzione: fonti ufficiali + guida dell'app.
const documenti = [...corpus.chunks, ...knowledge];
const indice = costruisciIndice(documenti);

// Ricerca semantica, se configurata e se i vettori corrispondono al corpus e al
// modello. Altrimenti si resta sulla sola ricerca lessicale, e il motivo si vede nei log.
const configEmb = (() => { try { return configEmbedding(); } catch { return null; } })();
const denso = configEmb ? preparaDenso(vettori, documenti, configEmb.model) : { motivo: 'variabili EMBED_* non configurate' };
if (denso.motivo) console.warn(`[carmelina] ricerca solo lessicale: ${denso.motivo}`);
const SOGLIA = Number(process.env.EMBED_SOGLIA) || SOGLIA_DENSA;

/** Recupera i chunk: ibrida se possibile, altrimenti lessicale. Restituisce anche la modalità usata. */
async function recupera(domanda, filtro) {
  if (!denso.vettoriPerId) return { docs: cerca(indice, domanda, { filtro }), modalita: `lessicale (${denso.motivo})` };
  try {
    // Timeout breve: se l'embedding tarda, meglio rispondere con la sola ricerca lessicale.
    const [vettoreDomanda] = await embedda(configEmb, [domanda], { tipo: 'query', timeoutMs: 3000 });
    return { docs: cercaIbrida(indice, domanda, { vettoriPerId: denso.vettoriPerId, vettoreDomanda }, { filtro, sogliaDensa: SOGLIA }), modalita: 'ibrida' };
  } catch (e) {
    return { docs: cerca(indice, domanda, { filtro }), modalita: `lessicale (embedding non disponibile: ${e.status ?? 'errore'})` };
  }
}

// Con CHAT_DEBUG=1 (variabile del server, non del browser) la risposta include
// quali chunk sono stati recuperati e con che punteggio, per il tracing degli errori.
// Nei log finiscono solo id e punteggi, mai il testo della domanda.
const DEBUG = process.env.CHAT_DEBUG === '1';


export default async function handler(req, res) {
  if (!onlyPost(req,res)) return;
  try {
    const { client } = await authenticateRequest(req); // verifies signed-in user, never trusts client-supplied ID
    const { question, recipient_id } = parseBody(req);
    if (typeof question !== 'string' || question.trim().length < 3 || question.length > 1200) {
      return send(res, 400, { error: 'La domanda deve contenere da 3 a 1200 caratteri.' });
    }
    // Opzionale: domanda posta per conto di un assistito. Il profilo si legge dal
    // database con il JWT dell'utente (RLS), mai dal body della richiesta.
    const contesto = await loadRecipientContext(client, parseRecipientId(recipient_id));
    const oggi = new Date().toISOString().slice(0, 10);
    // Regione dell'assistito: arriverà quando lo schema la conterrà; senza, solo fonti nazionali.
    const { docs, modalita } = await recupera(question.trim(), filtroPertinenza({ oggi, regione: contesto?.regione ?? null }));
    const trace = DEBUG
      ? { corpus: corpus.generato_il, modalita, chunks: docs.map(({ id, score, bm25, coseno }) => ({ id, score, bm25, coseno })) }
      : undefined;
    if (DEBUG) console.log('[carmelina] retrieval', JSON.stringify(trace));
    if (!docs.length) {
      return send(res, 200, {
        reply: 'Non ho trovato una fonte adatta nella documentazione attualmente disponibile. Per favore, consulta i canali istituzionali o rivolgiti a un professionista.',
        sources: [],
        ...(trace ? { trace } : {}),
      });
    }
    const llm = configLLM();
    if (!llm) return send(res, 503, { error: 'API AI non configurata (LLM_BASE_URL, LLM_API_KEY, LLM_MODEL). Vedi .env.example.' });

    const instruction = costruisciIstruzioni(docs, contesto);
    // Le cifre della risposta devono venire dalle fonti: altrimenti un nuovo tentativo, poi un avviso.
    const fonti = fontiNumerate(docs);
    const { testo, verifica } = await rispondiVerificato(
      conRisposta((utente) => chiediLLM(llm, { sistema: instruction, utente }), fonti.length),
      { domanda: question.trim(), fonti: docs },
    );
    // Solo le fonti che la risposta dichiara di aver usato (nessuna se i documenti
    // non rispondono); se il modello non lo dice, tutte, come prima.
    const { testo: reply, usate } = estraiFontiUsate(testo, fonti.length);
    if (!reply) throw errore(502, 'Il modello non ha prodotto una risposta.');
    if (trace) Object.assign(trace, { verifica, fontiUsate: usate });
    if (DEBUG && verifica.tentativi > 1) console.log('[carmelina] verifica cifre', JSON.stringify(verifica));
    return send(res, 200, { reply, sources: fontiPerRisposta(fonti, usate), ...(trace ? { trace } : {}) });
  } catch (error) {
    // Avoid returning raw upstream errors or secrets to the frontend.
    return send(res, error.status || 500, { error: error.status ? error.message : 'Errore temporaneo del servizio. Riprova.' });
  }
}
