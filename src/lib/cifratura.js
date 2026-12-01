// Cifratura dei documenti dell'archivio (RF-14, RNF-15): AES-256-GCM con Web Crypto.
// Funziona nel browser e in Node 22 (globalThis.crypto.subtle).
//
// DEMO: la chiave è generata nella sessione, non è estraibile e sparisce al refresh,
// insieme ai documenti. PRODUZIONE: la chiave non deve vivere nel browser; serve
// cifratura lato server con chiavi in un secret manager (docs/SECURITY.md, punto 3).

const ALGORITMO = { name: 'AES-GCM', length: 256 };
const IV_BYTES = 12;

function subtle() {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new Error('Il browser non supporta la cifratura: usa una versione aggiornata.');
  return s;
}

export async function creaChiave() {
  return subtle().generateKey(ALGORITMO, false, ['encrypt', 'decrypt']);
}

/** Cifra dei byte. Restituisce iv e testo cifrato; il tag GCM è incluso nel cifrato. */
export async function cifra(chiave, dati) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cifrato = await subtle().encrypt({ name: 'AES-GCM', iv }, chiave, dati);
  return { iv, cifrato: new Uint8Array(cifrato) };
}

/** Decifra; lancia un errore se il contenuto è stato alterato o la chiave è sbagliata. */
export async function decifra(chiave, { iv, cifrato }) {
  try {
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv }, chiave, cifrato));
  } catch {
    throw new Error('Impossibile aprire il documento: il file è danneggiato o la chiave non è valida.');
  }
}
