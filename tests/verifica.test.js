import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estraiCifre, cifreInventate, rispondiVerificato } from '../api/_lib/verifica.js';

const valori = (testo) => [...estraiCifre(testo)];
const FONTI = [{ title: 'Addetti all\'assistenza', text: 'Detrazione del 19% su un massimo di 2.100 euro, reddito fino a 40.000 euro. Oneri fino a 1.549,37 euro.' }];

describe('cifre in un testo', () => {
  it('separatori italiani: 2.100, 2100 e 2.100,00 sono la stessa cifra; i decimali restano', () => {
    assert.deepEqual(valori('2.100 e 2100 e 2.100,00'), [2100]);
    assert.deepEqual(valori('fino a 1.549,37 euro'), [1549.37]);
  });
  it('le percentuali contano come numeri', () => {
    assert.deepEqual(valori('Iva al 4% invece del 22 %'), [4, 22]);
  });
  it('non contano i numeri degli elenchi né i riferimenti alle fonti', () => {
    assert.deepEqual(valori('1. Prima voce\n2) Seconda voce\n- 3. terza\nVedi [1] e [FONTE 2].'), []);
  });
  it('nemmeno le fonti citate a parole: "(Fonte 1, Fonte 2)", "fonti 1 e 3"', () => {
    assert.deepEqual(valori('2.100 euro (Fonte 1, Fonte 2, Fonte 3) come dicono le fonti 1 e 3'), [2100]);
  });
  it('un numero dentro la frase conta anche se è piccolo: "rigo 10 o 9"', () => {
    assert.deepEqual(valori('indicala al rigo 10 o 9 del modello'), [10, 9]);
  });
});

describe('cifre inventate', () => {
  it('nessuna, se ogni cifra viene dalle fonti (in qualsiasi formato)', () => {
    assert.deepEqual(cifreInventate('Detrai il 19% fino a 2100 euro, con reddito entro 40.000.', { fonti: FONTI }), []);
  });
  it('trova quelle che le fonti non contengono', () => {
    assert.deepEqual(cifreInventate('Detrai il 19% fino a 30.000 euro, al rigo 10.', { fonti: FONTI }), [30000, 10]);
  });
  it('un calcolo diretto sulle cifre delle fonti è ammesso: il 19% di 2.100 è 399', () => {
    assert.deepEqual(cifreInventate('Al massimo detrai 399 euro (il 19% di 2.100).', { fonti: FONTI }), []);
  });
  it('ma un calcolo con un numero che non è nelle fonti no', () => {
    assert.deepEqual(cifreInventate('Detrai 570 euro (il 19% di 3.000).', { fonti: FONTI }), [570, 3000]);
  });
  it('le cifre scritte dall\'utente nella domanda sono ammesse', () => {
    assert.deepEqual(cifreInventate('Con 1.800 euro di spesa detrai 342 euro.', { fonti: [], domanda: 'ho speso 1800 euro, detraggo 342?' }), []);
  });
});

describe('risposta verificata', () => {
  // LLM finto: restituisce le risposte nell'ordine e registra cosa gli è stato chiesto.
  const llm = (...risposte) => {
    const richieste = [];
    const chiedi = async (utente) => { richieste.push(utente); return risposte[richieste.length - 1]; };
    return { chiedi, richieste };
  };

  it('risposta pulita: una sola chiamata, testo invariato', async () => {
    const { chiedi, richieste } = llm('Detrai il 19% fino a 2.100 euro.');
    const r = await rispondiVerificato(chiedi, { domanda: 'quanto detraggo?', fonti: FONTI });
    assert.equal(richieste.length, 1);
    assert.equal(r.testo, 'Detrai il 19% fino a 2.100 euro.');
    assert.deepEqual(r.verifica, { tentativi: 1, inventate: [] });
  });
  it('cifra inventata: un nuovo tentativo che dice quali cifre togliere, e vale il secondo', async () => {
    const { chiedi, richieste } = llm('Detrai fino a 30.000 euro.', 'Detrai il 19% fino a 2.100 euro.');
    const r = await rispondiVerificato(chiedi, { domanda: 'quanto detraggo?', fonti: FONTI });
    assert.equal(richieste.length, 2);
    assert.match(richieste[1], /quanto detraggo\?/);
    assert.match(richieste[1], /30\.000/);
    assert.equal(r.testo, 'Detrai il 19% fino a 2.100 euro.');
    assert.equal(r.verifica.tentativi, 2);
  });
  it('sbaglia due volte: niente terzo tentativo, la risposta porta un avviso con le cifre', async () => {
    const { chiedi, richieste } = llm('Fino a 30.000 euro.', 'Fino a 30.000 euro, al rigo 10.');
    const r = await rispondiVerificato(chiedi, { domanda: 'quanto detraggo?', fonti: FONTI });
    assert.equal(richieste.length, 2);
    assert.match(r.testo, /^Fino a 30\.000 euro, al rigo 10\.\n\n⚠️ Attenzione: le cifre 30\.000, 10 non compaiono nelle fonti/);
    assert.deepEqual(r.verifica.inventate, [30000, 10]);
  });
  it('un errore del provider non viene nascosto dal controllo', async () => {
    const chiedi = async () => { throw Object.assign(new Error('timeout'), { status: 504 }); };
    await assert.rejects(rispondiVerificato(chiedi, { domanda: 'x', fonti: FONTI }), (e) => e.status === 504);
  });
});
