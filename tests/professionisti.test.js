import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demoProfessionals } from '../src/lib/demoData.js';
import { PROFESSIONI, FILTRI_VUOTI, filtraProfessionisti, filtriAttivi, provinceDisponibili } from '../src/lib/professionisti.js';

const P = [
  { id: 1, name: 'Anna V.', professione: 'Psicologo', specializzazione: 'Alzheimer', citta: 'Caserta', provincia: 'Caserta', regione: 'Campania', volontario: true },
  { id: 2, name: 'Marco D.', professione: 'Medico', specializzazione: 'Geriatria', citta: 'Salerno', provincia: 'Salerno', regione: 'Campania', volontario: false },
  { id: 3, name: 'Luca F.', professione: 'Assistente sociale', specializzazione: 'Servizi ASL', citta: 'Roma', provincia: 'Roma', regione: 'Lazio', volontario: false },
  { id: 4, name: 'Elena P.', professione: 'Psicologo', specializzazione: 'Caregiver', citta: 'Aversa', provincia: 'Caserta', regione: 'Campania', volontario: false },
];
const ids = (r) => r.map((p) => p.id);
const f = (extra) => ({ ...FILTRI_VUOTI, ...extra });

describe('ricerca professionisti (RF-23)', () => {
  it('senza filtri restituisce tutti', () => {
    assert.deepEqual(ids(filtraProfessionisti(P)), [1, 2, 3, 4]);
  });

  it('filtra per regione e provincia', () => {
    assert.deepEqual(ids(filtraProfessionisti(P, f({ regione: 'Campania' }))), [1, 2, 4]);
    assert.deepEqual(ids(filtraProfessionisti(P, f({ regione: 'Campania', provincia: 'Caserta' }))), [1, 4]);
  });

  it('filtra per professione', () => {
    assert.deepEqual(ids(filtraProfessionisti(P, f({ professione: 'Psicologo' }))), [1, 4]);
  });

  it('filtra a pagamento o volontari', () => {
    assert.deepEqual(ids(filtraProfessionisti(P, f({ costo: 'volontario' }))), [1]);
    assert.deepEqual(ids(filtraProfessionisti(P, f({ costo: 'pagamento' }))), [2, 3, 4]);
  });

  it('combina i filtri e cerca nel testo senza badare ad accenti e maiuscole', () => {
    assert.deepEqual(ids(filtraProfessionisti(P, f({ regione: 'Campania', professione: 'Psicologo', costo: 'pagamento' }))), [4]);
    assert.deepEqual(ids(filtraProfessionisti(P, f({ testo: 'ALZHEIMER' }))), [1]);
    assert.deepEqual(ids(filtraProfessionisti(P, f({ testo: 'aversa' }))), [4]);
  });

  it('propone solo le province della regione scelta in cui ci sono professionisti', () => {
    assert.deepEqual(provinceDisponibili(P, 'Campania'), ['Caserta', 'Salerno']);
    assert.deepEqual(provinceDisponibili(P, ''), []);
    assert.deepEqual(provinceDisponibili(P, 'Molise'), []);
  });

  it('conta i filtri attivi', () => {
    assert.equal(filtriAttivi(FILTRI_VUOTI), 0);
    assert.equal(filtriAttivi(f({ regione: 'Lazio', costo: 'volontario' })), 2);
  });

  it('avvocati e OSS non sono tra le professioni cercabili', () => {
    for (const tolta of ['Avvocato', 'OSS']) {
      assert.ok(!PROFESSIONI.includes(tolta), tolta);
      assert.ok(!demoProfessionals.some((p) => p.professione === tolta), tolta);
    }
  });
});
