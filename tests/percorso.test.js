import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { indiceValido, leggiPercorso, PASSI, PERCORSO_INIZIALE, passiCompletati, statoPercorso } from '../src/lib/percorso.js';

const R = { id: 'r1', regione: 'Campania', anno_nascita: 1948 };
const del = (extra = {}) => ({ recipient_id: 'r1', ...extra });

describe('percorso guidato (RF-08, UC-02)', () => {
  it('senza assistito nessun passo è fatto e il prossimo è il profilo', () => {
    const s = statoPercorso(passiCompletati({ recipient: null, profilo: {} }));
    assert.equal(s.fatti, 0);
    assert.equal(s.prossimo.id, 'profilo');
    assert.equal(s.totale, PASSI.length);
  });

  it('ricava i passi fatti dai dati, ignorando quelli di altri assistiti', () => {
    const c = passiCompletati({
      recipient: R, profilo: { comune: 'Caserta' },
      patologie: [del()], documenti: [{ recipient_id: 'altro' }], cerchio: [del()],
    });
    assert.deepEqual(c, { profilo: true, salute: true, documenti: false, famiglia: true, bonus: false });
    assert.equal(statoPercorso(c).prossimo.id, 'documenti');
  });

  it('patologie e farmaci: serve almeno una patologia, i farmaci da soli non bastano', () => {
    assert.equal(passiCompletati({ recipient: R, profilo: {}, terapie: [del()] }).salute, false);
    assert.equal(passiCompletati({ recipient: R, profilo: {}, patologie: [del()] }).salute, true);
  });

  it('il profilo richiede almeno 3 informazioni chiave', () => {
    assert.equal(passiCompletati({ recipient: { id: 'r1', regione: 'Lazio' }, profilo: {} }).profilo, false);
  });

  it('un passo saltato torna come prossimo passo solo dopo quelli mai visti', () => {
    const c = { profilo: true, salute: false, documenti: false, famiglia: false, bonus: false };
    const s = statoPercorso(c, ['salute']);
    assert.equal(s.prossimo.id, 'documenti');
    assert.equal(s.passi.find((p) => p.id === 'salute').saltato, true);
    const tuttiSaltati = statoPercorso(c, ['salute', 'documenti', 'famiglia', 'bonus']);
    assert.equal(tuttiSaltati.prossimo.id, 'salute');
  });

  it('un passo saltato ma poi completato non risulta più saltato', () => {
    const s = statoPercorso({ profilo: true, salute: true }, ['salute']);
    assert.equal(s.passi.find((p) => p.id === 'salute').saltato, false);
  });

  it('completo quando tutti i passi sono fatti', () => {
    const s = statoPercorso(Object.fromEntries(PASSI.map((p) => [p.id, true])));
    assert.equal(s.completo, true);
    assert.equal(s.prossimo, null);
  });

  it('legge lo stato salvato e tollera dati corrotti', () => {
    assert.deepEqual(leggiPercorso('non json'), PERCORSO_INIZIALE);
    assert.deepEqual(leggiPercorso('null'), PERCORSO_INIZIALE);
    const letto = leggiPercorso(JSON.stringify({ benvenutoVisto: 1, saltati: ['salute', 'boh'], passoCorrente: 99 }));
    assert.deepEqual(letto, { benvenutoVisto: true, saltati: ['salute'], bonusVisto: false, passoCorrente: 0 });
    assert.equal(indiceValido(3), 3);
    assert.equal(indiceValido(-1), 0);
  });
});

describe('indicatore "per andare avanti"', async () => {
  const { cosaManca } = await import('../src/lib/percorso.js');
  it('dice quante informazioni mancano nel profilo e sparisce quando bastano', () => {
    assert.match(cosaManca('profilo', {}), /nome/);
    assert.match(cosaManca('profilo', { recipient: { id: 'r', regione: 'Lazio' }, profilo: {} }), /ancora 2 informazioni/);
    assert.equal(cosaManca('profilo', { recipient: { id: 'r', regione: 'Lazio', anno_nascita: 1950 }, profilo: { comune: 'Roma' } }), null);
  });
  it('spiega il requisito degli altri passi', () => {
    assert.match(cosaManca('salute'), /almeno una patologia/);
    assert.match(cosaManca('famiglia'), /Invia invito/);
    assert.equal(cosaManca('bonus'), null);
  });
});
