import { htmlPerMedico } from './profilo.js';

/** Apre il riepilogo per il medico in una nuova finestra e avvia la stampa (RF-17). */
export function esportaPerMedico(dati) {
  const finestra = window.open('', '_blank');
  if (!finestra) throw new Error('Il browser ha bloccato la nuova finestra: consenti i pop-up e riprova.');
  finestra.document.write(htmlPerMedico(dati));
  finestra.document.close();
  finestra.focus();
  finestra.print();
}
