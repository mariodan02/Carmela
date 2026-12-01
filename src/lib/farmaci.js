// Elenco RIDOTTO di farmaci per la demo (SRS 2.6: "Database dei farmaci (AIFA) — elenco ridotto").
// Nomi e principi attivi sono reali e pubblici; i codici AIC qui sotto sono FITTIZI,
// servono solo a provare la scansione del bollino. In produzione: open data AIFA.
export const FARMACI_DEMO = [
  { aic: '012745093', nome: 'Tachipirina 500 mg compresse', principio_attivo: 'Paracetamolo', forma: 'compresse' },
  { aic: '024840074', nome: 'Cardioaspirin 100 mg compresse gastroresistenti', principio_attivo: 'Acido acetilsalicilico', forma: 'compresse' },
  { aic: '023005014', nome: 'Eutirox 50 microgrammi compresse', principio_attivo: 'Levotiroxina sodica', forma: 'compresse' },
  { aic: '029112016', nome: 'Metformina 500 mg compresse', principio_attivo: 'Metformina cloridrato', forma: 'compresse' },
  { aic: '026089025', nome: 'Ramipril 5 mg compresse', principio_attivo: 'Ramipril', forma: 'compresse' },
  { aic: '033267018', nome: 'Atorvastatina 20 mg compresse', principio_attivo: 'Atorvastatina', forma: 'compresse' },
  { aic: '027923014', nome: 'Omeprazolo 20 mg capsule', principio_attivo: 'Omeprazolo', forma: 'capsule' },
  { aic: '035619026', nome: 'Donepezil 5 mg compresse', principio_attivo: 'Donepezil cloridrato', forma: 'compresse' },
  { aic: '028744031', nome: 'Lasix 25 mg compresse', principio_attivo: 'Furosemide', forma: 'compresse' },
  { aic: '031402047', nome: 'Amlodipina 5 mg compresse', principio_attivo: 'Amlodipina', forma: 'compresse' },
  { aic: '036510013', nome: 'Madopar 100 mg + 25 mg compresse', principio_attivo: 'Levodopa + Benserazide', forma: 'compresse' },
  { aic: '025731029', nome: 'Coumadin 5 mg compresse', principio_attivo: 'Warfarin sodico', forma: 'compresse' },
];

const normalizza = (testo) => String(testo ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Ricerca per nome commerciale o principio attivo (RF-13). Restituisce al massimo `limite` risultati. */
export function cercaFarmaci(query, { catalogo = FARMACI_DEMO, limite = 8 } = {}) {
  const q = normalizza(query);
  if (q.length < 2) return [];
  return catalogo
    .filter((f) => normalizza(f.nome).includes(q) || normalizza(f.principio_attivo).includes(q))
    .slice(0, limite);
}

/**
 * Estrae il codice AIC (9 cifre) dal contenuto di un codice a barre (RF-19).
 * Il bollino farmaceutico italiano riporta il codice AIC in Code 39, con una "A"
 * iniziale seguita da 9 cifre. Restituisce null se il testo non contiene un AIC:
 * in quel caso l'interfaccia chiede di cercare il farmaco per nome.
 */
export function estraiAic(testo) {
  const pulito = String(testo ?? '').trim().toUpperCase().replace(/\s+/g, '');
  const bollino = pulito.match(/^A?(\d{9})$/);
  return bollino ? bollino[1] : null;
}

export function trovaPerAic(aic, catalogo = FARMACI_DEMO) {
  return catalogo.find((f) => f.aic === aic) || null;
}
