// Ricerca dei professionisti (SRS RF-23): filtri per regione, provincia, professione
// e costo (a pagamento / volontario). Funzioni pure, usate dalla pagina e dai test.

export const PROFESSIONI = [
  'Medico', 'Psicologo', 'Infermiere', 'Fisioterapista',
  'Assistente sociale', 'Esperto welfare',
];

export const COSTI = [
  { id: '', label: 'Tutti' },
  { id: 'pagamento', label: 'A pagamento' },
  { id: 'volontario', label: 'Volontario' },
];

export const FILTRI_VUOTI = { testo: '', regione: '', provincia: '', professione: '', costo: '' };

const normalizza = (v) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/**
 * Province da proporre per la regione scelta: solo quelle in cui c'è almeno un
 * professionista, così il filtro non porta mai a un elenco vuoto.
 */
export function provinceDisponibili(professionisti, regione) {
  if (!regione) return [];
  return [...new Set(professionisti.filter((p) => p.regione === regione).map((p) => p.provincia))].sort((a, b) => a.localeCompare(b, 'it'));
}

export function filtraProfessionisti(professionisti, filtri = FILTRI_VUOTI) {
  const testo = normalizza(filtri.testo);
  return professionisti.filter((p) =>
    (!filtri.regione || p.regione === filtri.regione)
    && (!filtri.provincia || p.provincia === filtri.provincia)
    && (!filtri.professione || p.professione === filtri.professione)
    && (!filtri.costo || (filtri.costo === 'volontario' ? p.volontario : !p.volontario))
    && (!testo || normalizza([p.name, p.professione, p.specializzazione, p.citta, p.provincia].join(' ')).includes(testo)));
}

/** Quanti filtri sono attivi (per il pulsante "Azzera filtri"). */
export function filtriAttivi(filtri) {
  return Object.values({ ...FILTRI_VUOTI, ...filtri }).filter(Boolean).length;
}
