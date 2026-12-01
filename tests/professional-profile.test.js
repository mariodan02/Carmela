import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ORDINI_PROFESSIONALI,
  proInitials,
  sanitizeAvatarSrc,
  sanitizeExternalUrl,
  validateProRegistration,
} from '../src/lib/professionalProfile.js';

describe('profilo e verifica professionista (stile MioDottore PRO)', () => {
  it('accetta solo URL esterni http/https sicuri e blocca schemi pericolosi', () => {
    assert.equal(
      sanitizeExternalUrl('https://www.linkedin.com/in/dott-rossi'),
      'https://www.linkedin.com/in/dott-rossi'
    );
    assert.equal(
      sanitizeExternalUrl('www.studiomedicorossi.it'),
      'https://www.studiomedicorossi.it/'
    );
    assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeExternalUrl('data:text/html,<h1>x</h1>'), '');
    assert.equal(sanitizeExternalUrl('non-un-dominio'), '');
  });

  it('valida sorgenti immagine profilo locali, https e data image base64', () => {
    assert.equal(sanitizeAvatarSrc('/avatars/doctor-male.svg'), '/avatars/doctor-male.svg');
    assert.equal(sanitizeAvatarSrc('/avatars/../secret.png'), '');
    assert.equal(
      sanitizeAvatarSrc('data:image/png;base64,iVBORw0KGgo='),
      'data:image/png;base64,iVBORw0KGgo='
    );
    assert.equal(sanitizeAvatarSrc('javascript:alert(1)'), '');
  });

  it('estrae correttamente le iniziali ignorando il titolo professionale', () => {
    assert.equal(proInitials('Dott. Marco D.'), 'MD');
    assert.equal(proInitials('Dott.ssa Elena Rossi'), 'ER');
  });

  it('richiede i dati di iscrizione all’Ordine nella registrazione medico', () => {
    const base = {
      name: 'Dott. Marco Rossi',
      categoria: 'Medico chirurgo',
      specializzazione: 'Geriatria',
      ordine: ORDINI_PROFESSIONALI[0],
      provinciaOrdine: 'Caserta',
      numeroIscrizione: 'CE-04821',
      annoIscrizione: '2016',
      email: 'marco.rossi@ordine.it',
      password: 'PasswordSicura1!',
      acceptedVerification: true,
    };

    assert.equal(validateProRegistration(base), '');
    assert.match(
      validateProRegistration({ ...base, numeroIscrizione: '' }),
      /numero di iscrizione/i
    );
    assert.match(
      validateProRegistration({ ...base, ordine: '' }),
      /Ordine o Albo/i
    );
    assert.match(
      validateProRegistration({ ...base, acceptedVerification: false }),
      /Albo professionale/i
    );
  });
});

describe('categorie professionali senza avvocati e OSS', () => {
  it('Avvocato, OSS e Ordine degli Avvocati non sono selezionabili', async () => {
    const { PRO_CATEGORIES: cat, ORDINI_PROFESSIONALI: ord } = await import('../src/lib/professionalProfile.js');
    assert.ok(!cat.some((c) => /avvocat|\bOSS\b/i.test(c)));
    assert.ok(!ord.some((o) => /avvocat/i.test(o)));
    assert.ok(cat.includes('Esperto welfare'));
  });
});
