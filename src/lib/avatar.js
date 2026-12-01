// Ritratto illustrato dell'utente, scelto da sesso e fascia d'età.
// Entrambi i dati sono facoltativi: senza sesso resta l'iniziale del nome,
// senza anno di nascita si usa il ritratto adulto.

export const SESSI = [
  { id: 'f', label: 'Donna' },
  { id: 'm', label: 'Uomo' },
];
// Per gli assistiti, che possono essere anche bambini.
export const SESSI_ASSISTITO = [
  { id: 'f', label: 'Femmina' },
  { id: 'm', label: 'Maschio' },
];

/** bambino sotto i 13 anni, giovane sotto i 40, adulto fino a 64, anziano da 65. */
export function fasciaEta(annoNascita, oggi = new Date()) {
  const anno = Number(annoNascita);
  if (!Number.isInteger(anno) || anno < 1900) return 'adulto';
  const eta = oggi.getFullYear() - anno;
  if (eta < 0) return 'adulto';
  if (eta < 13) return 'bambino';
  if (eta < 40) return 'giovane';
  if (eta < 65) return 'adulto';
  return 'anziano';
}

const FILE = {
  f: { bambino: 'persona-f-bambina', giovane: 'persona-f-giovane', adulto: 'persona-f-adulta', anziano: 'persona-f-anziana' },
  m: { bambino: 'persona-m-bambino', giovane: 'persona-m-giovane', adulto: 'persona-m-adulto', anziano: 'persona-m-anziano' },
};

/** URL del ritratto, oppure null se il sesso non è indicato. */
export function avatarPersona({ sesso, annoNascita } = {}, oggi = new Date()) {
  const serie = FILE[sesso];
  return serie ? `/avatars/${serie[fasciaEta(annoNascita, oggi)]}.svg` : null;
}

/** Il ritratto di un assistito: stesse regole, con i nomi delle colonne di care_recipients. */
export function avatarAssistito(recipient, oggi = new Date()) {
  return avatarPersona({ sesso: recipient?.sesso, annoNascita: recipient?.anno_nascita }, oggi);
}
