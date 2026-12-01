import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, radice, terminiDomanda, costruisciIndice, cerca, filtroPertinenza, retrieve } from '../api/_lib/retrieval.js';
import { costruisciIstruzioni } from '../api/_lib/prompt.js';
import { knowledge } from '../api/_data/knowledge.js';
import corpus from '../api/_data/corpus.js';
import vettoriCorpus from '../api/_data/vettori.js';
import { domandeOro } from './domande-oro.js';
import vettoriDomande from './domande-oro.vettori.js';
import { decodifica, preparaDenso, similarita } from '../api/_lib/vettori.js';
import { cercaIbrida, SOGLIA_DENSA } from '../api/_lib/retrieval.js';

const doc = (id, text, extra = {}) => ({ id, title: extra.title ?? '', url: extra.url ?? `https://x.it/${id}`, text, ...extra });
const punteggio = (docs, domanda, id) => cerca(costruisciIndice(docs), domanda, { minimo: 0, perPagina: 99, limite: 99 }).find((r) => r.id === id)?.score ?? 0;

describe('testo → termini', () => {
  it('normalizza accenti ed elimina stopword', () => {
    assert.deepEqual(tokenize('Quali attività nella città?'), ['attivita', 'citta']);
  });
  it('singolare e plurale finiscono sulla stessa radice', () => {
    for (const [a, b] of [['detrazione', 'detrazioni'], ['figlio', 'figli'], ['veicolo', 'veicoli'], ['spesa', 'spese']]) {
      assert.equal(radice(a), radice(b), `${a}/${b}`);
    }
  });
  it('le percentuali restano: "4%" e "4 %" diventano lo stesso token, diverso da "22%"', () => {
    assert.ok(tokenize('Iva al 4%').includes('4pct'));
    assert.deepEqual(tokenize('al 4 %'), tokenize('al 4%'));
    assert.ok(!tokenize('Iva al 22%').includes('4pct'));
  });
  it('parole corte e numeri restano come sono', () => {
    assert.equal(radice('auto'), 'auto');
    assert.equal(radice('104'), '104');
    assert.equal(radice('2026'), '2026');
  });
  it('le parole di tutti i giorni portano con sé quelle delle fonti', () => {
    const t = terminiDomanda('detrazione per la badante');
    for (const atteso of ['badant', radice('addetti'), radice('assistenza'), radice('detrazione')]) assert.ok(t.includes(atteso), atteso);
  });
});

describe('BM25', () => {
  const pagliaio = Array.from({ length: 20 }, (_, i) => doc(`p${i}`, `servizi assistenza informazioni generiche numero ${i}`));

  it('una parola rara pesa più di una comune', () => {
    const docs = [...pagliaio, doc('raro', 'servizi bollo'), doc('comune', 'servizi assistenza')];
    assert.ok(punteggio(docs, 'bollo assistenza', 'raro') > punteggio(docs, 'bollo assistenza', 'comune'));
  });
  it('ripetere una parola aiuta, ma meno che proporzionalmente', () => {
    const docs = [...pagliaio, doc('uno', 'bollo altro altro altro'), doc('tre', 'bollo bollo bollo altro')];
    const s1 = punteggio(docs, 'bollo', 'uno');
    const s3 = punteggio(docs, 'bollo', 'tre');
    assert.ok(s3 > s1 && s3 < 3 * s1);
  });
  it('a parità di testo, la parola nel titolo conta di più', () => {
    const docs = [...pagliaio, doc('titolo', 'testo neutro', { title: 'bollo' }), doc('corpo', 'testo neutro bollo')];
    assert.ok(punteggio(docs, 'bollo', 'titolo') > punteggio(docs, 'bollo', 'corpo'));
  });
  it('un chunk lungo non vince solo perché contiene più parole', () => {
    const docs = [...pagliaio, doc('breve', 'bollo auto'), doc('lungo', `bollo auto ${'riempitivo '.repeat(80)}`)];
    assert.ok(punteggio(docs, 'bollo', 'breve') > punteggio(docs, 'bollo', 'lungo'));
  });
});

describe('cerca', () => {
  const docs = [
    doc('a1', 'esenzione bollo auto disabili', { url: 'https://x.it/a' }),
    doc('a2', 'bollo auto esenzione domanda', { url: 'https://x.it/a' }),
    doc('a3', 'bollo auto esenzione documenti', { url: 'https://x.it/a' }),
    doc('b1', 'bollo auto esenzione regione', { url: 'https://x.it/b' }),
    doc('vecchio', 'bollo auto esenzione bando', { url: 'https://x.it/v', valido_fino: '2025-12-31' }),
    doc('lombardo', 'bollo auto esenzione lombardia', { url: 'https://x.it/l', ambito: 'Lombardia' }),
    ...Array.from({ length: 10 }, (_, i) => doc(`r${i}`, `rumore generico ${i}`)),
  ];
  const indice = costruisciIndice(docs);

  it('domanda vuota o di sole stopword: nessun risultato', () => {
    assert.deepEqual(cerca(indice, ''), []);
    assert.deepEqual(cerca(indice, 'come quando dove per'), []);
  });
  it('domanda fuori tema: nessun risultato, quindi nessuna chiamata all\'LLM', () => {
    assert.deepEqual(cerca(indice, 'ricetta del gelato al cioccolato'), []);
  });
  it('al massimo `perPagina` chunk dalla stessa pagina', () => {
    const r = cerca(indice, 'esenzione bollo auto', { minimo: 0, perPagina: 2 });
    const perUrl = r.reduce((m, x) => m.set(x.url, (m.get(x.url) ?? 0) + 1), new Map());
    assert.ok([...perUrl.values()].every((n) => n <= 2));
  });
  it('rispetta il limite e ordina per punteggio decrescente', () => {
    const r = cerca(indice, 'esenzione bollo auto', { minimo: 0, limite: 3, perPagina: 9 });
    assert.equal(r.length, 3);
    assert.deepEqual(r.map((x) => x.score), [...r.map((x) => x.score)].sort((a, b) => b - a));
  });
  it('sotto la soglia minima non passa niente', () => {
    assert.deepEqual(cerca(indice, 'esenzione bollo auto', { minimo: 1000 }), []);
  });
  it('filtro: niente fonti scadute, niente regioni diverse; nazionali sempre', () => {
    const filtro = filtroPertinenza({ oggi: '2026-11-28', regione: 'Campania' });
    const ids = cerca(indice, 'esenzione bollo auto', { minimo: 0, limite: 99, perPagina: 99, filtro }).map((x) => x.id);
    assert.ok(!ids.includes('vecchio') && !ids.includes('lombardo'));
    assert.ok(ids.includes('a1') && ids.includes('b1'));
    const lombardia = cerca(indice, 'esenzione bollo auto', { minimo: 0, limite: 99, perPagina: 99, filtro: filtroPertinenza({ oggi: '2026-11-28', regione: 'Lombardia' }) });
    assert.ok(lombardia.some((x) => x.id === 'lombardo'));
  });
  it('compatibilità con lo starter: retrieve rispetta il limite', () => {
    assert.ok(retrieve('servizi caregiver assistenza', knowledge, 1).length <= 1);
  });
});

describe('istruzioni per l\'LLM', () => {
  it('ogni fonte porta la data di aggiornamento, se c\'è; la guida dell\'app è dichiarata interna', () => {
    const testo = costruisciIstruzioni([doc('1', 'testo', { title: 'Guida', aggiornato_il: '2026-02-04' }), { ...knowledge[0] }], null);
    assert.match(testo, /\[FONTE 1\] Guida\nURL: https:\/\/x\.it\/1\nAGGIORNATO IL: 2026-02-04/);
    assert.match(testo, /\[FONTE 2\][^\n]*\nURL: guida interna dell'app\nCONTENUTO/);
  });
});

// Domande vere sul corpus committato: il criterio di completamento del team
// ("fonte corretta; domanda non prevista → nessuna invenzione") reso un test.
// Se una modifica a retrieval o corpus peggiora i risultati, fallisce qui.
describe('qualità del retrieval sul corpus', () => {
  const indice = costruisciIndice([...corpus.chunks, ...knowledge]);
  const filtro = filtroPertinenza({ oggi: '2026-11-28' });
  const primi = (domanda, n = 3) => cerca(indice, domanda, { filtro }).slice(0, n);
  const urlCon = (r, pezzo) => r.some((x) => (x.url ?? '').includes(pezzo));

  const casi = [
    ['quanto posso detrarre per la badante?', 'la-detrazione-per-gli-addetti-all-assistenza'],
    ['esenzione dal bollo auto per disabili', 'esenzione-permanente-dal-pagamento-del-bollo'],
    ['detrazione per eliminare le barriere architettoniche in casa', 'eliminazione-delle-barriere-architettoniche'],
    ['IVA agevolata al 4% per comprare l\'auto', 'agevolazione-iva'],
    ['quanti giorni di permesso dal lavoro dà la legge 104?', 'indennit-per-permessi-fruiti'],
    ['cos\'è il congedo straordinario retribuito di due anni', 'congedi-straordinari-assistenza-familiari'],
    ['come si presenta la domanda di invalidità civile', 'domanda-invalidita-civile'],
    ['chi è il caregiver familiare secondo la legge', ';205~art1'],
  ];
  for (const [domanda, pagina] of casi) {
    it(`"${domanda}" → ${pagina} tra i primi 3`, () => {
      assert.ok(urlCon(primi(domanda), pagina), JSON.stringify(primi(domanda).map((x) => x.id)));
    });
  }
  it('le domande sull\'uso dell\'app vanno alla guida interna', () => {
    assert.equal(primi('come organizzo gli impegni della settimana?', 1)[0]?.id, 'app-organizzazione');
  });
  it('domande fuori tema senza parole in comune con il corpus: nessun chunk', () => {
    for (const d of ['ricetta del gelato al cioccolato', 'chi ha vinto il campionato di calcio']) assert.deepEqual(primi(d), [], d);
  });
  // Limite noto della sola ricerca lessicale: "che tempo fa" trova "Tempi di
  // lavorazione", "farmacia di turno" trova le spese sanitarie. Per questo, quando
  // gli embedding ci sono, decide la parte semantica (vedi sotto).
  it('l\'importo dell\'accompagnamento viene da INPS, non dal testo storico della L. 18/1980 (in lire)', () => {
    const r = primi('quanto è l\'indennità di accompagnamento?', 4);
    assert.ok(r.some((x) => x.fonte === 'inps-accompagnamento'));
    assert.ok(!r.some((x) => x.fonte === 'l18-1980'));
  });
  it('legge 104 e agevolazioni fiscali: fonti dell\'Agenzia delle Entrate', () => {
    const r = primi('agevolazioni fiscali per chi ha la legge 104');
    assert.ok(r.length > 0 && r.every((x) => x.url.startsWith('https://www.agenziaentrate.gov.it/')));
  });
});

// La stessa prova con la ricerca ibrida, usando i vettori veri del modello (salvati
// dall'ingestion): verifica la taratura di SOGLIA_DENSA e SOGLIA_SUPPORTO senza rete.
describe('qualità della ricerca ibrida sul corpus (vettori veri)', () => {
  const documenti = [...corpus.chunks, ...knowledge];
  const indice = costruisciIndice(documenti);
  const { vettoriPerId } = preparaDenso(vettoriCorpus, documenti, vettoriCorpus.modello);
  const vettori = decodifica(vettoriDomande);
  const filtro = filtroPertinenza({ oggi: '2026-11-28' });

  it('i vettori delle domande sono aggiornati: stesso modello e stesse domande del file', () => {
    assert.equal(vettoriDomande.modello, vettoriCorpus.modello);
    assert.deepEqual(vettoriDomande.domande, domandeOro.map((d) => d.domanda));
  });
  it('la soglia semantica ha margine: in tema ≥ soglia + 0,02, fuori tema ≤ soglia − 0,02', () => {
    const MARGINE = 0.02;
    for (const [i, { domanda, atteso }] of domandeOro.entries()) {
      if (atteso === 'app-organizzazione') continue; // trovata per parole, non per significato
      const massimo = Math.max(...[...vettoriPerId.values()].map((v) => similarita(vettori[i], v)));
      if (atteso) assert.ok(massimo >= SOGLIA_DENSA + MARGINE, `${domanda}: ${massimo.toFixed(3)}`);
      else assert.ok(massimo <= SOGLIA_DENSA - MARGINE, `${domanda}: ${massimo.toFixed(3)}`);
    }
  });
  for (const [i, { domanda, atteso }] of domandeOro.entries()) {
    it(atteso ? `"${domanda}" → ${atteso} tra i primi 3` : `"${domanda}" → fuori tema, nessun chunk`, () => {
      const r = cercaIbrida(indice, domanda, { vettoriPerId, vettoreDomanda: vettori[i] }, { filtro }).slice(0, 3);
      if (!atteso) return assert.deepEqual(r.map((x) => x.id), []);
      assert.ok(r.some((x) => x.id === atteso || (x.url ?? '').includes(atteso)), JSON.stringify(r.map((x) => [x.id, x.bm25, x.coseno])));
    });
  }
});
