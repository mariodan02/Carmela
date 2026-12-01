import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ETICHETTE_ACCESSO, erroreDb, puo } from '../src/lib/accesso.js';

const schemaSql = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const ACCESSI = Object.keys(ETICHETTE_ACCESSO);

describe('livelli di accesso agli assistiti', () => {
  it('i livelli sono annidati: chi può scrivere può anche leggere', () => {
    const ordine = ['lettura', 'terapie', 'completo', 'proprietario'];
    for (const accesso of ACCESSI) {
      for (let i = 1; i < ordine.length; i += 1) {
        if (puo(accesso, ordine[i])) assert.ok(puo(accesso, ordine[i - 1]), `${accesso}: ${ordine[i]} senza ${ordine[i - 1]}`);
      }
    }
  });

  it('il familiare in lettura non scrive nulla', () => {
    assert.ok(puo('lettura', 'lettura'));
    assert.ok(!puo('lettura', 'terapie') && !puo('lettura', 'completo') && !puo('lettura', 'proprietario'));
  });

  it('il paziente collegato scrive come un membro completo, ma non gestisce cerchio e collegamenti', () => {
    for (const livello of ['lettura', 'terapie', 'completo']) assert.equal(puo('paziente', livello), puo('completo', livello));
    assert.equal(puo('paziente', 'proprietario'), false);
  });

  it('solo il proprietario gestisce cerchio e collegamenti', () => {
    assert.deepEqual(ACCESSI.filter((a) => puo(a, 'proprietario')), ['proprietario']);
  });

  it('accesso sconosciuto, assente o livello inventato: sempre no', () => {
    for (const accesso of [undefined, null, '', 'admin', 'PROPRIETARIO']) {
      for (const livello of ['lettura', 'terapie', 'completo', 'proprietario']) assert.equal(puo(accesso, livello), false);
    }
    assert.equal(puo('proprietario', 'tutto'), false);
  });

  it('coincide con my_recipient_ids di schema.sql', () => {
    // La funzione SQL elenca, per terapie e completo, gli accessi ammessi: devono essere gli stessi.
    const corpo = schemaSql.slice(schemaSql.indexOf('function public.my_recipient_ids'));
    for (const livello of ['terapie', 'completo']) {
      const riga = corpo.match(new RegExp(`livello = '${livello}' and a\\.access in \\(([^)]*)\\)`));
      assert.ok(riga, `livello ${livello} non trovato in schema.sql`);
      const sql = riga[1].split(',').map((s) => s.trim().replace(/'/g, '')).sort();
      assert.deepEqual(sql, ACCESSI.filter((a) => puo(a, livello)).sort());
    }
  });
});

describe('errori del database', () => {
  it('il rifiuto di RLS o dei grant diventa una frase comprensibile', () => {
    for (const e of [
      { code: '42501', message: 'permission denied for table care_recipients' },
      { message: 'new row violates row-level security policy for table "recipient_therapies"' },
      { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' },
    ]) {
      assert.match(erroreDb(e).message, /Non hai il permesso/);
    }
  });
  it('gli altri messaggi restano com’erano, con una riserva se mancano', () => {
    assert.equal(erroreDb({ message: 'Codice non valido' }).message, 'Codice non valido');
    assert.equal(erroreDb(null, 'Riprova.').message, 'Riprova.');
  });
});
