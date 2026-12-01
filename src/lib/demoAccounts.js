// Account di prova mostrati nella pagina di login, pronti da usare durante la demo.
//
// La password è una sola, solo-demo, e arriva da VITE_DEMO_PASSWORD: non è nel repo,
// ma finisce comunque nel bundle pubblico, quindi non va mai riusata altrove. Senza
// la variabile il riquadro non compare. I dati degli account li crea
// supabase/demo.sql, e schema.sql impedisce di eliminare gli account @carmela.test.

export const ACCOUNT_DEMO = [
  { ruolo: 'caregiver', area: 'family', etichetta: 'Caregiver', descrizione: 'Maria, assiste il papà Antonio e la zia Lucia', email: 'caregiver@carmela.test' },
  { ruolo: 'patient', area: 'family', etichetta: 'Paziente', descrizione: 'Antonio, gestisce il suo profilo; Maria e Luca lo aiutano', email: 'paziente@carmela.test' },
  { ruolo: 'caregiver', area: 'family', etichetta: 'Familiare', descrizione: 'Luca, figlio di Antonio, nella sua cerchia', email: 'familiare@carmela.test' },
  { ruolo: 'professional', area: 'professional', etichetta: 'Dottore', descrizione: 'Dott. Marco D., area professionisti', email: 'medico@carmela.test' },
];

/**
 * Tutti gli account demo, prima quelli dell'area scelta (family | professional):
 * così il medico si trova anche dalla scheda Famiglia, e viceversa. [] se manca la password.
 */
export function accountDemo(password, area) {
  const pulita = typeof password === 'string' ? password.trim() : '';
  if (!pulita) return [];
  const primaArea = [...ACCOUNT_DEMO.filter((a) => a.area === area), ...ACCOUNT_DEMO.filter((a) => a.area !== area)];
  return primaArea.map((a) => ({ ...a, password: pulita }));
}
