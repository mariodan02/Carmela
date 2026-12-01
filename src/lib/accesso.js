// Chi può fare cosa su un assistito, lato interfaccia.
//
// È la stessa regola di my_recipient_ids in supabase/schema.sql: la UI la usa solo
// per nascondere i pulsanti che non servono, il controllo vero resta nel database
// (RLS). Livelli di accesso possibili, dal più ampio:
//   proprietario  chi possiede il profilo: il paziente stesso, o il caregiver che
//                 l'ha creato per chi non ha un account;
//   completo      membro del cerchio che legge e scrive tutto (anche il caregiver
//                 collegato a un paziente);
//   paziente      paziente collegato col modello precedente a un profilo rimasto
//                 del caregiver: stessi diritti di 'completo';
//   terapie       membro che in più aggiorna terapie, registro e attività;
//   lettura       membro che vede soltanto.

export const ETICHETTE_ACCESSO = {
  proprietario: 'Caregiver principale',
  completo: 'Permesso completo',
  terapie: 'Aggiorna terapie e registro',
  lettura: 'Solo visualizzazione',
  paziente: 'Il tuo profilo (gestito con il caregiver)',
};

const AMMESSI = {
  lettura: ['proprietario', 'completo', 'terapie', 'lettura', 'paziente'],
  terapie: ['proprietario', 'completo', 'paziente', 'terapie'],
  completo: ['proprietario', 'completo', 'paziente'],
  proprietario: ['proprietario'],
};

/** true se con questo accesso si può fare un'azione che richiede quel livello. */
export function puo(accesso, livello) {
  return Boolean(AMMESSI[livello]?.includes(accesso));
}

/**
 * Errore leggibile da un errore di Supabase. Il rifiuto delle policy (RLS) o dei
 * grant diventa una frase per chi usa l'app; gli altri messaggi restano com'erano.
 */
export function erroreDb(errore, riserva = 'Operazione non riuscita.') {
  const testo = errore?.message || '';
  // PGRST116: un update con .single() che non tocca righe, perché la RLS non lo permette.
  if (['42501', 'PGRST116'].includes(errore?.code) || /row-level security|permission denied/i.test(testo)) {
    return new Error('Non hai il permesso per questa modifica: chiedi al caregiver principale.');
  }
  return new Error(testo || riserva);
}
