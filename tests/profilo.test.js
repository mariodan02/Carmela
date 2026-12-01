import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cercaFarmaci, estraiAic, trovaPerAic, FARMACI_DEMO } from '../src/lib/farmaci.js';
import { creaChiave, cifra, decifra } from '../src/lib/cifratura.js';
import {
  RAPPORTI, checklistDocumenti, codiceFiscaleValido, completezzaAnagrafica, erroreFile, htmlPerMedico,
  MAX_BYTES, normalizzaInvito, normalizzaProfilo, normalizzaTerapia, parseOrari,
} from '../src/lib/profilo.js';

describe('farmaci (RF-13, RF-19)', () => {
  it('cerca per nome commerciale e per principio attivo, senza accenti né maiuscole', () => {
    assert.equal(cercaFarmaci('TACHIPIRINA')[0].principio_attivo, 'Paracetamolo');
    assert.ok(cercaFarmaci('metformina').some((f) => f.nome.startsWith('Metformina')));
    assert.deepEqual(cercaFarmaci('m'), [], 'serve almeno 2 caratteri');
    assert.deepEqual(cercaFarmaci('farmacoinesistente'), []);
  });

  it('estrae il codice AIC dal bollino (A + 9 cifre) e rifiuta il resto', () => {
    assert.equal(estraiAic('A012745093'), '012745093');
    assert.equal(estraiAic(' a 012745093 '), '012745093');
    assert.equal(estraiAic('012745093'), '012745093');
    assert.equal(estraiAic('8001234567890'), null);
    assert.equal(estraiAic('ciao'), null);
    assert.equal(estraiAic(undefined), null);
  });

  it('trova il farmaco dal codice, null se non è in elenco', () => {
    assert.equal(trovaPerAic(FARMACI_DEMO[0].aic), FARMACI_DEMO[0]);
    assert.equal(trovaPerAic('999999999'), null);
  });
});

describe('cifratura AES-256-GCM (RF-14)', () => {
  it('cifra e decifra lo stesso contenuto, con un iv diverso ogni volta', async () => {
    const chiave = await creaChiave();
    const dati = new TextEncoder().encode('verbale di esempio');
    const a = await cifra(chiave, dati);
    const b = await cifra(chiave, dati);
    assert.notDeepEqual(a.iv, b.iv);
    assert.notDeepEqual(a.cifrato, dati);
    assert.equal(new TextDecoder().decode(await decifra(chiave, a)), 'verbale di esempio');
  });

  it('rifiuta un contenuto alterato o una chiave diversa', async () => {
    const chiave = await creaChiave();
    const c = await cifra(chiave, new Uint8Array([1, 2, 3]));
    const alterato = { iv: c.iv, cifrato: c.cifrato.slice() };
    alterato.cifrato[0] ^= 1;
    await assert.rejects(decifra(chiave, alterato), /danneggiato/);
    await assert.rejects(decifra(await creaChiave(), c), /danneggiato/);
  });
});

describe('anagrafica (RF-03)', () => {
  it('controlla il formato del codice fiscale', () => {
    assert.ok(codiceFiscaleValido('RSSMRA48A01B963X'));
    assert.ok(codiceFiscaleValido(''));
    assert.ok(!codiceFiscaleValido('RSSMRA48A01'));
    assert.ok(!codiceFiscaleValido('1234567890123456'));
  });

  it('normalizza i campi e converte i numeri', () => {
    const p = normalizzaProfilo({ codice_fiscale: 'rssmra48a01b963x', comune: '  Caserta ', isee_valore: '14200,50', isee_anno: '2026', invalidita_percentuale: '75', legge104: 'art3c3', capacita: 'capace' }, { annoCorrente: 2026 });
    assert.equal(p.codice_fiscale, 'RSSMRA48A01B963X');
    assert.equal(p.comune, 'Caserta');
    assert.equal(p.isee_valore, 14200.5);
    assert.equal(p.isee_anno, 2026);
    assert.equal(p.invalidita_percentuale, 75);
    assert.equal(p.accompagnamento, false);
  });

  it('lascia null i numeri vuoti e rifiuta valori impossibili', () => {
    const p = normalizzaProfilo({});
    assert.equal(p.isee_valore, null);
    assert.equal(p.invalidita_percentuale, null);
    assert.throws(() => normalizzaProfilo({ codice_fiscale: 'ABC' }), /codice fiscale/);
    assert.throws(() => normalizzaProfilo({ isee_valore: '-5' }), /ISEE/);
    assert.throws(() => normalizzaProfilo({ invalidita_percentuale: '120' }), /0 a 100/);
    assert.throws(() => normalizzaProfilo({ legge104: 'boh' }), /104/);
    assert.throws(() => normalizzaProfilo({ medico_telefono: 'chiamami' }), /numero del medico/);
    assert.throws(() => normalizzaProfilo({ medico_email: 'studio' }), /email del medico/);
    const medico = normalizzaProfilo({ medico_telefono: ' +39 0823 123456 ', medico_email: 'studio@esempio.it' });
    assert.deepEqual([medico.medico_telefono, medico.medico_email], ['+39 0823 123456', 'studio@esempio.it']);
  });

  it('conta i campi chiave compilati', () => {
    assert.deepEqual(completezzaAnagrafica({ regione: 'Campania', anno_nascita: 1948 }, { comune: 'Caserta', isee_valore: 0 }), { compilati: 4, totale: 7 });
  });
});

describe('terapie (RF-13)', () => {
  it('legge gli orari in formati diversi e li ordina', () => {
    assert.deepEqual(parseOrari('20:00, 8:00; 8.00 13'), ['08:00', '13:00', '20:00']);
    assert.throws(() => parseOrari('25:00'), /non valido/);
  });

  it('richiede farmaco, dose e almeno un orario', () => {
    assert.throws(() => normalizzaTerapia({ dose: '1', orari: '8' }), /farmaco/);
    assert.throws(() => normalizzaTerapia({ farmaco: 'X', orari: '8' }), /dose/);
    assert.throws(() => normalizzaTerapia({ farmaco: 'X', dose: '1', orari: '' }), /orario/);
    assert.throws(() => normalizzaTerapia({ farmaco: 'X', dose: '1', orari: '8', aic: '12' }), /AIC/);
    const t = normalizzaTerapia({ farmaco: ' Ramipril ', dose: '1 compressa', orari: '8:00', aic: '' });
    assert.deepEqual({ farmaco: t.farmaco, orari: t.orari, aic: t.aic }, { farmaco: 'Ramipril', orari: ['08:00'], aic: null });
  });
});

describe('documenti (RF-14, RF-21, RF-38)', () => {
  it('accetta solo PDF e immagini fino a 10 MB', () => {
    assert.equal(erroreFile({ size: 1000, type: 'application/pdf' }), null);
    assert.match(erroreFile({ size: 1000, type: 'text/plain' }), /PDF o foto/);
    assert.match(erroreFile({ size: MAX_BYTES + 1, type: 'image/png' }), /10 MB/);
    assert.match(erroreFile({ size: 0, type: 'image/png' }), /vuoto/);
  });

  it('la checklist segna i presenti e chiede la delega solo se la persona non è autonoma', () => {
    const autonoma = checklistDocumenti({ capacita: 'capace' }, [{ tipo: 'isee' }]);
    assert.ok(!autonoma.some((v) => v.tipo === 'delega'));
    assert.ok(!autonoma.some((v) => v.tipo === 'tessera_sanitaria'), 'il codice fiscale sta nell’anagrafica');
    assert.equal(autonoma.find((v) => v.tipo === 'isee').presente, true);
    assert.equal(autonoma.find((v) => v.tipo === 'verbale_104').presente, false);
    const rappresentata = checklistDocumenti({ capacita: 'non_autonomo' }, []);
    assert.equal(rappresentata[0].tipo, 'delega');
    assert.equal(rappresentata[0].obbligatoria, true);
  });
});

describe('cerchio familiare (RF-04)', () => {
  it('accetta un’email (l’invito arriva all’account) e un permesso valido', () => {
    assert.equal(normalizzaInvito({ nome: 'Luca', contatto: 'luca@esempio.it', permesso: 'lettura' }).permesso, 'lettura');
    assert.equal(normalizzaInvito({ nome: 'Luca', contatto: ' Luca@Esempio.IT ', permesso: 'lettura' }).contatto, 'luca@esempio.it');
    assert.throws(() => normalizzaInvito({ nome: 'Anna', contatto: '+39 333 1234567', permesso: 'terapie' }), /email/);
    assert.throws(() => normalizzaInvito({ nome: 'Luca', contatto: 'luca', permesso: 'lettura' }), /email/);
    assert.throws(() => normalizzaInvito({ nome: 'Luca', contatto: 'luca@esempio.it', permesso: 'admin' }), /permesso/);
    assert.throws(() => normalizzaInvito({ nome: ' ', contatto: 'luca@esempio.it', permesso: 'lettura' }), /nome/);
    assert.ok(RAPPORTI.includes('Infermiere/a') && !RAPPORTI.some((r) => r.startsWith('OSS')));
    assert.equal(normalizzaInvito({ nome: 'Rosa', contatto: 'rosa@esempio.it', rapporto: 'Infermiere/a', permesso: 'terapie' }).rapporto, 'Infermiere/a');
  });
});

describe('esportazione per il medico (RF-17)', () => {
  const base = {
    recipient: { nickname: 'Antonio <b>', anno_nascita: 1948 },
    profilo: { medico_base: 'Dott. Esempio', codice_fiscale: 'RSSMRA48A01B963X' },
    patologie: [{ nome: 'Ipertensione', data_diagnosi: '2015-03-01', note: '' }],
    terapie: [{ farmaco: 'Ramipril 5 mg', principio_attivo: 'Ramipril', dose: '1 compressa', orari: ['08:00'], indicazione: 'Pressione', note: '' }],
    oggi: new Date('2026-11-28T10:00:00'),
  };

  it('contiene patologie, terapie, orari ed età, ma non il codice fiscale', () => {
    const html = htmlPerMedico(base);
    for (const atteso of ['Ipertensione', 'Ramipril 5 mg', '08:00', '78 anni circa', 'Dott. Esempio']) assert.ok(html.includes(atteso), atteso);
    assert.ok(!html.includes('RSSMRA48A01B963X'));
  });

  it('esegue l’escape dell’HTML inserito dall’utente', () => {
    const html = htmlPerMedico(base);
    assert.ok(html.includes('Antonio &lt;b&gt;'));
    assert.ok(!html.includes('Antonio <b>'));
  });

  it('dice chiaramente quando gli elenchi sono vuoti', () => {
    const html = htmlPerMedico({ ...base, patologie: [], terapie: [] });
    assert.ok(html.includes('Nessuna patologia inserita'));
    assert.ok(html.includes('Nessuna terapia inserita'));
  });
});
