// Percorso guidato di benvenuto (SRS RF-08, UC-02, RNF-32).
// Funzioni pure: lo stato dei passi si ricava dai dati inseriti, non da spunte manuali,
// così un passo completato altrove (per esempio dalla pagina Assistiti) risulta fatto.
import { completezzaAnagrafica } from './profilo.js';

export const PASSI = [
  { id: 'profilo', titolo: 'Profilo', domanda: 'Chi assisti?', spiegazione: 'Dove vive, quanti anni ha, il medico di base: le informazioni di base sulla persona di cui ti prendi cura.' },
  { id: 'salute', titolo: 'Patologie e farmaci', domanda: 'Di cosa ha bisogno?', spiegazione: 'Almeno una patologia è obbligatoria; poi i farmaci che prende, che diventano promemoria ogni giorno.' },
  { id: 'documenti', titolo: 'Documenti', domanda: 'Quali documenti hai già?', spiegazione: 'Verbali, ISEE, referti: con i documenti Carmelina capisce a quali aiuti avete diritto.' },
  { id: 'famiglia', titolo: 'Familiari', domanda: 'Chi ti aiuta?', spiegazione: 'Invita figli, nipoti o fratelli: ognuno con il suo account e i permessi che scegli tu.' },
  { id: 'bonus', titolo: 'Bonus', domanda: 'A cosa avete diritto?', spiegazione: 'Carmelina legge quello che hai inserito e ti indica gli aiuti da chiedere.' },
];

export const PERCORSO_INIZIALE = { benvenutoVisto: false, saltati: [], bonusVisto: false, passoCorrente: 0 };

/**
 * Cosa manca per completare un passo, in parole semplici (indicatore sotto il passo).
 * Restituisce null se il passo è fatto o non ha un requisito.
 */
export function cosaManca(id, { recipient, profilo } = {}) {
  if (id === 'profilo') {
    if (!recipient) return 'Scrivi almeno il nome della persona che assisti.';
    const { compilati } = completezzaAnagrafica(recipient, profilo);
    const mancano = Math.max(0, 3 - compilati);
    return mancano ? `Compila ancora ${mancano} ${mancano === 1 ? 'informazione' : 'informazioni'} tra anno di nascita, regione, comune, medico di base, codice fiscale, ISEE e “decide da sola/o”, poi premi Salva.` : null;
  }
  return {
    salute: 'Aggiungi almeno una patologia con il pulsante “Aggiungi patologia”. I farmaci sono facoltativi.',
    documenti: 'Carica almeno un documento (per esempio il verbale 104 o l’ISEE).',
    famiglia: 'Invita almeno un familiare: compila il modulo qui sopra e premi “Invia invito”.',
  }[id] || null;
}

/** Quando un passo è completato, a partire dai dati dell'assistito principale. */
export function passiCompletati({ recipient, profilo, patologie = [], documenti = [], cerchio = [], bonusVisto = false }) {
  const di = (items) => (recipient ? items.filter((i) => i.recipient_id === recipient.id) : []);
  const { compilati } = completezzaAnagrafica(recipient, profilo);
  return {
    profilo: Boolean(recipient) && compilati >= 3,
    // Almeno una patologia è obbligatoria; i farmaci sono facoltativi.
    salute: di(patologie).length > 0,
    documenti: di(documenti).length > 0,
    famiglia: di(cerchio).length > 0,
    bonus: Boolean(bonusVisto),
  };
}

/**
 * Stato complessivo: quanti passi sono fatti e qual è il prossimo da proporre.
 * I passi saltati restano "da fare" e tornano come prossimo passo (UC-02, 3a).
 */
export function statoPercorso(completati, saltati = []) {
  const passi = PASSI.map((p) => ({ ...p, fatto: Boolean(completati[p.id]), saltato: !completati[p.id] && saltati.includes(p.id) }));
  const fatti = passi.filter((p) => p.fatto).length;
  // Prima i passi mai visti nell'ordine del percorso, poi quelli saltati.
  const prossimo = passi.find((p) => !p.fatto && !p.saltato) || passi.find((p) => !p.fatto) || null;
  return { passi, fatti, totale: passi.length, completo: fatti === passi.length, prossimo };
}

/** Indice valido nel percorso (per riprendere dal passo in cui ci si era fermati, UC-02 3b). */
export function indiceValido(i) {
  const n = Number(i);
  return Number.isInteger(n) && n >= 0 && n < PASSI.length ? n : 0;
}

/** Legge lo stato salvato tollerando dati vecchi o corrotti. */
export function leggiPercorso(testo) {
  try {
    const dati = JSON.parse(testo);
    if (!dati || typeof dati !== 'object') return { ...PERCORSO_INIZIALE };
    return {
      benvenutoVisto: Boolean(dati.benvenutoVisto),
      saltati: Array.isArray(dati.saltati) ? dati.saltati.filter((id) => PASSI.some((p) => p.id === id)) : [],
      bonusVisto: Boolean(dati.bonusVisto),
      passoCorrente: indiceValido(dati.passoCorrente),
    };
  } catch {
    return { ...PERCORSO_INIZIALE };
  }
}
