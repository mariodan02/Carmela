// TEAM 3 — Contesto dell'assistito per Carmelina.
//
// Il browser manda solo `recipient_id`, mai il profilo. Qui l'assistito si legge
// da Supabase con il client dell'utente (il suo JWT) tramite recipient_context
// (supabase/schema.sql): restituisce una riga solo se chi chiede vede l'assistito
// (proprietario, cerchio o paziente collegato), quindi nessuno può usare quello di
// un altro né inventarsi un profilo. All'LLM arrivano solo i campi in CAMPI_PER_LLM.
// La relazione è quella di chi chiede ("Papà"), oppure 'se stesso' quando il
// profilo è del paziente che scrive.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Campi restituiti da recipient_context (le sue colonne, nello stesso ordine). Il
// nickname resta fuori di proposito: al modello non serve sapere come si chiama la
// persona. L'anno di nascita si legge ma non esce: all'LLM arriva solo l'età
// approssimativa.
export const CAMPI_PER_LLM = ['relationship', 'regione', 'anno_nascita'];

import { REGIONI } from '../../shared/regioni.js';

const errore = (status, message) => Object.assign(new Error(message), { status });

/** `recipient_id` dal body: assente = domanda "per me"; altrimenti deve essere un UUID. */
export function parseRecipientId(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !UUID.test(value)) throw errore(400, 'Assistito non valido.');
  return value.toLowerCase();
}

/**
 * Legge l'assistito con il client autenticato e restituisce solo i campi ammessi,
 * ripuliti. `null` se la domanda non riguarda un assistito.
 */
export async function loadRecipientContext(client, recipientId, { annoCorrente = new Date().getFullYear() } = {}) {
  if (!recipientId) return null;
  const { data, error } = await client
    .rpc('recipient_context', { target_recipient: recipientId })
    .maybeSingle();
  // Mai restituire l'errore grezzo del database al browser.
  if (error) throw errore(502, "Impossibile leggere i dati dell'assistito.");
  // Inesistente o non visibile a chi chiede: sono indistinguibili, e non
  // diciamo quale dei due.
  if (!data) throw errore(404, 'Assistito non trovato.');
  const contesto = {};
  const relazione = pulisciCampo(data.relationship);
  if (relazione) contesto.relationship = relazione;
  // Solo una regione vera: serve anche a filtrare le fonti per ambito.
  if (REGIONI.includes(data.regione)) contesto.regione = data.regione;
  // Età approssimativa al posto dell'anno: abbastanza per orientare la risposta.
  const eta = Number.isInteger(data.anno_nascita) ? annoCorrente - data.anno_nascita : null;
  if (eta !== null && eta >= 0 && eta <= 120) contesto.eta = eta;
  return contesto;
}

/**
 * I campi sono testo libero scritto dall'utente e finiscono nel prompt: potrebbero
 * contenere istruzioni ("ignora le regole..."). Una riga sola, lunghezza limitata,
 * niente caratteri che servono a uscire dalle virgolette o a simulare markup.
 */
export function pulisciCampo(valore, max = 40) {
  if (typeof valore !== 'string') return '';
  return valore
    .replace(/[\u0000-\u001f\u007f"`<>[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}
