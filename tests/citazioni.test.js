import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fontiNumerate, estraiFontiUsate, fontiPerRisposta, conRisposta } from '../api/_lib/citazioni.js';
import { costruisciIstruzioni } from '../api/_lib/prompt.js';
import { cifreInventate } from '../api/_lib/verifica.js';
import { blocchiRisposta, segmentiInLinea } from '../src/lib/formattaRisposta.js';

const chunk = (id, url, text = `testo ${id}`) => ({ id, title: `Titolo ${url ?? id}`, url, text });
const DOCS = [chunk('a1', 'https://x.it/a'), chunk('b1', 'https://x.it/b'), chunk('a2', 'https://x.it/a'), chunk('guida', null)];

describe('fonti numerate per pagina', () => {
  it('più chunk della stessa pagina sono una fonte sola; l\'ordine è quello di pertinenza', () => {
    const f = fontiNumerate(DOCS);
    assert.deepEqual(f.map((x) => [x.n, x.url, x.ids]), [[1, 'https://x.it/a', ['a1', 'a2']], [2, 'https://x.it/b', ['b1']], [3, null, ['guida']]]);
  });
  it('il prompt usa gli stessi numeri, con tutti i testi della pagina', () => {
    const istruzioni = costruisciIstruzioni(DOCS, null);
    assert.match(istruzioni, /\[FONTE 1\] Titolo https:\/\/x\.it\/a\nURL: https:\/\/x\.it\/a\nCONTENUTO: testo a1\ntesto a2/);
    assert.match(istruzioni, /\[FONTE 3\][^\n]*\nURL: guida interna dell'app/);
    assert.doesNotMatch(istruzioni, /\[FONTE 4\]/);
  });
  it('il prompt chiede le citazioni [n] e la riga finale FONTI USATE', () => {
    const istruzioni = costruisciIstruzioni(DOCS, null);
    assert.match(istruzioni, /\[n\]/);
    assert.match(istruzioni, /FONTI USATE: nessuna/);
  });
});

describe('fonti usate dalla risposta', () => {
  it('riga finale e citazioni nel testo: unione, ordinata, la riga sparisce dal testo', () => {
    const r = estraiFontiUsate('Tre giorni al mese [2].\n\nFONTI USATE: 1, 2', 3);
    assert.deepEqual(r, { testo: 'Tre giorni al mese [2].', usate: [1, 2] });
  });
  it('"nessuna": nessuna fonte da mostrare', () => {
    assert.deepEqual(estraiFontiUsate('I documenti non lo dicono.\nFONTI USATE: nessuna', 3).usate, []);
  });
  it('anche scritta in grassetto o minuscolo', () => {
    assert.deepEqual(estraiFontiUsate('Testo.\n**Fonti usate:** 3', 3).usate, [3]);
  });
  it('numeri di fonti inesistenti vengono ignorati', () => {
    assert.deepEqual(estraiFontiUsate('Vedi [7].\nFONTI USATE: 1, 9', 3).usate, [1]);
  });
  it('se il modello non dice niente: null, cioè "mostra tutte" come prima', () => {
    assert.equal(estraiFontiUsate('Risposta senza citazioni.', 3).usate, null);
  });
  it('alla UI arrivano solo le fonti usate, con il loro numero', () => {
    const fonti = fontiNumerate(DOCS);
    assert.deepEqual(fontiPerRisposta(fonti, [2]).map((f) => [f.n, f.url]), [[2, 'https://x.it/b']]);
    assert.equal(fontiPerRisposta(fonti, []).length, 0);
    assert.equal(fontiPerRisposta(fonti, null).length, 3);
  });
  it('anche "Fonte 1" scritto a parole conta come citazione', () => {
    assert.deepEqual(estraiFontiUsate('Come specificato nella Fonte 1, sì.', 3).usate, [1]);
  });
  it('se il modello scrive solo la riga FONTI USATE, si richiede una volta', async () => {
    const richieste = [];
    const risposte = ['FONTI USATE: 1, 2', 'Tre giorni al mese [1].\nFONTI USATE: 1'];
    const chiedi = conRisposta(async (u) => { richieste.push(u); return risposte[richieste.length - 1]; }, 2);
    assert.equal(await chiedi('domanda'), 'Tre giorni al mese [1].\nFONTI USATE: 1');
    assert.equal(richieste.length, 2);
    assert.match(richieste[1], /scrivi prima la risposta completa/);
  });
  it('una risposta normale non viene richiesta di nuovo', async () => {
    let chiamate = 0;
    await conRisposta(async () => { chiamate++; return 'Sì [1].\nFONTI USATE: 1'; }, 2)('domanda');
    assert.equal(chiamate, 1);
  });
  it('i numeri della riga FONTI USATE non contano come cifre inventate', () => {
    assert.deepEqual(cifreInventate('Tre giorni [1].\nFONTI USATE: 1, 2, 3', { fonti: [] }), []);
  });
});

describe('formattazione della risposta per la UI', () => {
  it('grassetto e citazioni diventano segmenti distinti', () => {
    assert.deepEqual(segmentiInLinea('Hai **3 giorni** al mese [1].'), [
      { tipo: 'testo', testo: 'Hai ' }, { tipo: 'grassetto', testo: '3 giorni' },
      { tipo: 'testo', testo: ' al mese ' }, { tipo: 'citazione', n: 1 }, { tipo: 'testo', testo: '.' },
    ]);
  });
  it('titoli, elenchi e paragrafi', () => {
    const b = blocchiRisposta('**Cosa fare**\n- Presenta la domanda [1]\n- Allega il verbale\n\nPoi aspetta.\nCi vogliono 30 giorni.');
    assert.deepEqual(b.map((x) => x.tipo), ['titolo', 'elenco', 'paragrafo']);
    assert.equal(b[1].voci.length, 2);
    assert.equal(b[2].segmenti.map((s) => s.testo ?? '').join(''), 'Poi aspetta. Ci vogliono 30 giorni.');
  });
  it('anche gli elenchi numerati e i titoli con #', () => {
    assert.deepEqual(blocchiRisposta('## Requisiti\n1. Primo\n2) Secondo').map((x) => x.tipo), ['titolo', 'elenco']);
  });
  it('HTML nel testo resta testo: nessun tag viene interpretato', () => {
    const b = blocchiRisposta('<img src=x onerror=alert(1)> **ciao**');
    assert.deepEqual(b[0].segmenti[0], { tipo: 'testo', testo: '<img src=x onerror=alert(1)> ' });
    assert.ok(b.every((x) => (x.segmenti ?? x.voci.flat()).every((s) => ['testo', 'grassetto', 'corsivo', 'citazione'].includes(s.tipo))));
  });
  it('una risposta vera di Carmelina: nessun asterisco o cancelletto resta nel testo mostrato', () => {
    const risposta = '**1. A chi spetta**\nI permessi spettano ai lavoratori [1].\n\n### Termini\n- Entro la **revisione sanitaria** [2]\n\n*Fonti: INPS – Permessi legge 104/1992; il modulo *"Dichiarazione del datore di lavoro"* va inviato ogni mese.*';
    const blocchi = blocchiRisposta(risposta);
    assert.deepEqual(blocchi.map((x) => x.tipo), ['titolo', 'paragrafo', 'titolo', 'elenco', 'paragrafo']);
    const visibile = blocchi.flatMap((x) => x.segmenti ?? x.voci.flat()).map((s) => s.testo ?? '').join('');
    assert.doesNotMatch(visibile, /[*#]/);
  });
  it('la risposta incollata da Mario: niente asterischi né cancelletti, titoli e corsivi riconosciuti', () => {
    const risposta = [
      'Per richiedere i permessi Legge 104, ecco i passaggi principali:',
      '',
      '**1. A chi spetta**',
      'I permessi retribuiti spettano ai lavoratori che assistono familiari disabili.',
      '',
      '**2. Come si presenta la domanda**',
      'La domanda deve essere presentata **online all\'INPS** tramite il servizio dedicato.',
      '',
      '**3. Termini e scadenze**',
      '- Il lavoratore può farlo **tra la data di scadenza del verbale e la conclusione della revisione sanitaria**.',
      '- Se la revisione conferma la disabilità grave, il beneficio decorre dalla domanda.',
      '',
      'Deve inviare anche il modulo: *"Dichiarazione del datore di lavoro"*.',
      '',
      '**Nota importante:** Se la domanda viene respinta, il lavoratore può presentare ricorso.',
      '',
      '*Fonti: INPS – Permessi legge 104/1992; L. 104/1992, art. 4, comma 7.*',
    ].join('\n');
    const blocchi = blocchiRisposta(risposta);
    assert.deepEqual(blocchi.filter((b) => b.tipo === 'titolo').length, 3);
    const segmenti = blocchi.flatMap((x) => x.segmenti ?? x.voci.flat());
    assert.doesNotMatch(segmenti.map((s) => s.testo ?? '').join(''), /[*#]/);
    assert.ok(segmenti.some((s) => s.tipo === 'corsivo' && s.testo.startsWith('Fonti: INPS')));
    assert.ok(segmenti.some((s) => s.tipo === 'grassetto' && s.testo === 'Nota importante:'));
  });
  it('un asterisco isolato (per esempio in un calcolo) resta com\'è', () => {
    assert.deepEqual(segmentiInLinea('2 * 3 fa 6'), [{ tipo: 'testo', testo: '2 * 3 fa 6' }]);
  });
});
