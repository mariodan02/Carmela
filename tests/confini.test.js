import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// In sviluppo Vite inoltra ogni indirizzo /api/* al server delle API: un modulo del
// frontend importato da api/ non si caricherebbe (schermata bianca). Il codice
// condiviso tra frontend e backend sta in shared/.
function fileJs(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    return statSync(percorso).isDirectory() ? fileJs(percorso) : /\.(jsx?|mjs)$/.test(nome) ? [percorso] : [];
  });
}

describe('confini tra frontend e backend', () => {
  it('il frontend (src/) non importa nulla da api/', () => {
    const colpevoli = fileJs('src').filter((f) => /from\s+['"][^'"]*\/api\//.test(readFileSync(f, 'utf8')));
    assert.deepEqual(colpevoli, []);
  });
});
