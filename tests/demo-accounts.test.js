import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCOUNT_DEMO, accountDemo } from '../src/lib/demoAccounts.js';

const demoSql = readFileSync(new URL('../supabase/demo.sql', import.meta.url), 'utf8');
const schemaSql = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');

describe('account demo nella pagina di login', () => {
  it('senza password (variabile assente, vuota o solo spazi) il riquadro non compare', () => {
    for (const p of [undefined, null, '', '   ', 42]) {
      assert.deepEqual(accountDemo(p, 'family'), []);
      assert.deepEqual(accountDemo(p, 'professional'), []);
    }
  });
  it('in ogni scheda ci sono tutti gli account, prima quelli della scheda', () => {
    const tutte = ACCOUNT_DEMO.map((a) => a.email).sort();
    for (const area of ['family', 'professional']) {
      const lista = accountDemo('pw-demo', area);
      assert.deepEqual(lista.map((a) => a.email).sort(), tutte);
      assert.ok(lista.every((a) => a.password === 'pw-demo'));
      // gli account dell'area scelta vengono prima di tutti gli altri
      const primoAltro = lista.findIndex((a) => a.area !== area);
      assert.ok(primoAltro > 0 && lista.slice(primoAltro).every((a) => a.area !== area));
    }
    assert.equal(accountDemo('pw-demo', 'family').at(-1).ruolo, 'professional');
    assert.equal(accountDemo('pw-demo', 'professional')[0].ruolo, 'professional');
  });
  it('la password si usa senza gli spazi copiati per sbaglio', () => {
    assert.equal(accountDemo('  pw-demo \n', 'family')[0].password, 'pw-demo');
  });
  it('demo.sql assegna a ogni email il ruolo mostrato nel riquadro', () => {
    for (const { email, ruolo } of ACCOUNT_DEMO) {
      const riga = new RegExp(`set role = '${ruolo}'[^;]*u\\.email = '${email.replace('.', '\\.')}'`);
      assert.match(demoSql, riga, `${email} non ha il ruolo ${ruolo} in demo.sql`);
    }
  });
  it('tutti gli account con credenziali pubbliche sono protetti dalla cancellazione', () => {
    const dominio = schemaSql.match(/email like '%(@[^']+)'[^;]*\n\s*raise exception 'Gli account demo non si possono eliminare/);
    assert.ok(dominio, 'delete_my_account non protegge gli account demo');
    assert.ok(ACCOUNT_DEMO.every((a) => a.email.endsWith(dominio[1])));
  });
});
