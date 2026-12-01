import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { avatarAssistito, avatarPersona, fasciaEta } from '../src/lib/avatar.js';
import { demoRecipients } from '../src/lib/demoData.js';
import { profiloPredefinito, pulisciProfilo } from '../src/lib/profiloPersonale.js';
import { ACCOUNT_DEMO } from '../src/lib/demoAccounts.js';

const oggi = new Date('2026-11-29T12:00:00Z');

describe('ritratto del profilo da sesso ed età', () => {
  it('fasce: bambino sotto i 13, giovane sotto i 40, adulto fino a 64, anziano da 65', () => {
    assert.equal(fasciaEta(2020, oggi), 'bambino');
    assert.equal(fasciaEta(2014, oggi), 'bambino');
    assert.equal(fasciaEta(2013, oggi), 'giovane');
    assert.equal(fasciaEta(1990, oggi), 'giovane');
    assert.equal(fasciaEta(1987, oggi), 'giovane');
    assert.equal(fasciaEta(1986, oggi), 'adulto');
    assert.equal(fasciaEta(1962, oggi), 'adulto');
    assert.equal(fasciaEta(1961, oggi), 'anziano');
    assert.equal(fasciaEta(1948, oggi), 'anziano');
  });
  it('anno mancante o impossibile: ritratto adulto', () => {
    for (const a of ['', null, undefined, 'abc', 1850, 2030]) assert.equal(fasciaEta(a, oggi), 'adulto');
  });
  it('senza sesso resta l’iniziale (nessun ritratto)', () => {
    assert.equal(avatarPersona({ sesso: '', annoNascita: 1948 }, oggi), null);
    assert.equal(avatarPersona({ sesso: 'x' }, oggi), null);
    assert.equal(avatarPersona(undefined, oggi), null);
  });
  it('ogni combinazione punta a un file esistente', () => {
    for (const sesso of ['f', 'm']) {
      for (const anno of [2018, 1995, 1975, 1945, '']) {
        const src = avatarPersona({ sesso, annoNascita: anno }, oggi);
        assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
      }
    }
    assert.equal(avatarPersona({ sesso: 'm', annoNascita: 1948 }, oggi), '/avatars/persona-m-anziano.svg');
    assert.equal(avatarPersona({ sesso: 'f', annoNascita: 1998 }, oggi), '/avatars/persona-f-giovane.svg');
  });
});

describe('profilo personale: sesso e anno di nascita', () => {
  it('pulisce valori non validi', () => {
    const p = pulisciProfilo({ displayName: 'Anna', sesso: 'z', annoNascita: '1850' }, null, oggi);
    assert.equal(p.sesso, '');
    assert.equal(p.annoNascita, '');
    assert.equal(pulisciProfilo({ annoNascita: '2027' }, null, oggi).annoNascita, '');
  });
  it('conserva valori validi, anno come numero', () => {
    const p = pulisciProfilo({ displayName: 'Anna', sesso: 'f', annoNascita: ' 1974 ' }, null, oggi);
    assert.equal(p.sesso, 'f');
    assert.equal(p.annoNascita, 1974);
  });
  it('gli account demo hanno già un ritratto', () => {
    for (const { email } of ACCOUNT_DEMO) {
      assert.ok(avatarPersona(profiloPredefinito({ email, name: 'X' }), oggi), email);
    }
  });
  it('un account normale parte senza sesso né anno', () => {
    const p = profiloPredefinito({ email: 'nuovo@example.com', name: 'Nuovo' });
    assert.equal(p.sesso, '');
    assert.equal(p.annoNascita, '');
  });
});

describe('ritratto degli assistiti', () => {
  it('usa sesso e anno_nascita di care_recipients', () => {
    assert.equal(avatarAssistito({ sesso: 'm', anno_nascita: 1948 }, oggi), '/avatars/persona-m-anziano.svg');
    assert.equal(avatarAssistito({ sesso: 'f', anno_nascita: 2019 }, oggi), '/avatars/persona-f-bambina.svg');
    assert.equal(avatarAssistito({ sesso: null, anno_nascita: 1948 }, oggi), null);
    assert.equal(avatarAssistito(undefined, oggi), null);
  });
  it('gli assistiti demo hanno un ritratto', () => {
    assert.ok(demoRecipients.every((r) => avatarAssistito(r, oggi)));
  });
});
