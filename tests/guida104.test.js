import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { GUIDA_104, proceduraPer, provinciaDaComune } from '../src/lib/guide/legge104Campania.js';
import { VIDEO_104 } from '../src/lib/guide/legge104Video.js';

describe('guida Legge 104 Campania (RF-20)', () => {
  it('Napoli, Avellino e Benevento: procedura ordinaria con domanda INPS', () => {
    for (const provincia of ['Napoli', 'Avellino', 'Benevento']) {
      assert.equal(proceduraPer({ provincia }).procedura, 'ordinaria', provincia);
    }
    assert.equal(GUIDA_104.procedure.ordinaria.domandaInps, true);
  });

  it('Salerno e Caserta: nuova procedura senza seconda domanda', () => {
    assert.equal(proceduraPer({ provincia: 'Salerno' }).procedura, 'nuova');
    assert.match(proceduraPer({ provincia: 'Caserta' }).motivo, /1° marzo 2026/);
    assert.equal(GUIDA_104.procedure.nuova.domandaInps, false);
  });

  it('over 70 non autosufficienti a Salerno e Caserta tornano alla procedura ordinaria', () => {
    assert.equal(proceduraPer({ provincia: 'Caserta', over70: true, condizioniOver70: true }).procedura, 'ordinaria');
    const daVerificare = proceduraPer({ provincia: 'Salerno', over70: true });
    assert.equal(daVerificare.procedura, 'nuova');
    assert.equal(daVerificare.verificaOver70, true);
    assert.equal(proceduraPer({ provincia: 'Napoli', over70: true, condizioniOver70: true }).procedura, 'ordinaria');
  });

  it('fuori dalla Campania non indica una procedura', () => {
    const r = proceduraPer({ provincia: '' });
    assert.equal(r.procedura, null);
    assert.match(r.motivo, /Campania/);
  });

  it('ricava la provincia dal comune capoluogo, senza badare alle maiuscole', () => {
    assert.equal(provinciaDaComune(' caserta '), 'Caserta');
    assert.equal(provinciaDaComune('Aversa'), '');
    assert.equal(provinciaDaComune(undefined), '');
  });

  it('ogni procedura ha 7 passi e i link sono istituzionali, senza parametri di tracciamento', () => {
    assert.equal(GUIDA_104.procedure.ordinaria.passi.length, 7);
    assert.equal(GUIDA_104.procedure.nuova.passi.length, 7);
    const link = [...GUIDA_104.fonti, ...GUIDA_104.agevolazioni.filter((a) => a.url), GUIDA_104.procedure.ordinaria.fonte, GUIDA_104.procedure.nuova.fonte].map((f) => f.url);
    for (const url of link) {
      assert.match(url, /^https:\/\/(www\.inps\.it|riformadisabilita\.gov\.it|aslnapoli3sud\.it)\//, url);
      assert.ok(!url.includes('utm_'), url);
    }
  });

  it('i 5 video esistono in public/, ognuno con copertina e trascrizione', () => {
    assert.deepEqual(VIDEO_104.map((v) => v.n), [1, 2, 3, 4, 5]);
    for (const v of VIDEO_104) {
      assert.ok(existsSync(`public${v.src}`), v.src);
      assert.ok(existsSync(`public${v.poster}`), v.poster);
      assert.ok(v.trascrizione.length > 100, `trascrizione parte ${v.n}`);
    }
  });

  it('la versione testuale contiene anche i consigli e i contatti dei video', () => {
    assert.ok(GUIDA_104.consigli.some((c) => /patronato/i.test(c.testo)));
    assert.ok(GUIDA_104.consigli.some((c) => /domicilio/i.test(c.testo)));
    assert.equal(GUIDA_104.contattiInps.fisso, '803 164');
    assert.ok(VIDEO_104[4].trascrizione.includes('803 164'));
  });

  it('ha l’immagine di copertina con un testo alternativo', () => {
    assert.ok(existsSync(`public${GUIDA_104.immagine.src}`));
    assert.ok(GUIDA_104.immagine.alt.length > 20);
  });
});
