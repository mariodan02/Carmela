import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configEmbedding, embedda, normalizza } from '../api/_lib/embedding.js';
import { codifica, decodifica, similarita, preparaDenso } from '../api/_lib/vettori.js';
import { costruisciIndice, cercaIbrida, cerca } from '../api/_lib/retrieval.js';
import corpus from '../api/_data/corpus.js';
import vettoriCorpus from '../api/_data/vettori.js';
import { knowledge } from '../api/_data/knowledge.js';

const documenti = [...corpus.chunks, ...knowledge];

const ENV = { EMBED_BASE_URL: 'https://emb.example/v1', EMBED_API_KEY: 'k', EMBED_MODEL: 'm', EMBED_CAMPO_TIPO: 'input_type' };

// fetch finto: registra le chiamate e risponde con un vettore per ogni input.
function fetchFinto(rispondi) {
  const chiamate = [];
  const fn = async (url, opzioni) => {
    const corpo = JSON.parse(opzioni.body);
    chiamate.push({ url, corpo });
    const risposta = rispondi(corpo);
    return { ok: true, status: 200, json: async () => risposta };
  };
  return { fn, chiamate };
}
const vettoreDi = (testo) => [testo.length, 1, 0];
const rispostaNormale = (corpo) => ({ data: corpo.input.map((t, index) => ({ index, embedding: vettoreDi(t) })) });

// Numeri pseudo-casuali ripetibili, per i test sulla compressione.
function casuale(seme) {
  let s = seme;
  return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * 2 - 1;
}
const vettoriCasuali = (n, dim, seme) => {
  const r = casuale(seme);
  return Array.from({ length: n }, () => normalizza(Array.from({ length: dim }, r)));
};

describe('adattatore embedding', () => {
  it('senza chiave verso un servizio remoto non è configurato; in locale sì', () => {
    assert.equal(configEmbedding({ ...ENV, EMBED_API_KEY: '' }), null);
    assert.ok(configEmbedding({ EMBED_BASE_URL: 'http://localhost:11434/v1', EMBED_MODEL: 'bge-m3' }));
  });
  it('manda il tipo (query/passage) solo se il provider lo prevede', async () => {
    const con = fetchFinto(rispostaNormale);
    await embedda(configEmbedding(ENV), ['a'], { tipo: 'query', fetchFn: con.fn });
    assert.equal(con.chiamate[0].corpo.input_type, 'query');
    const senza = fetchFinto(rispostaNormale);
    await embedda(configEmbedding({ ...ENV, EMBED_CAMPO_TIPO: '' }), ['a'], { tipo: 'query', fetchFn: senza.fn });
    assert.equal('input_type' in senza.chiamate[0].corpo, false);
  });
  it('divide in lotti e restituisce i vettori nell\'ordine dei testi, anche se il provider li rimescola', async () => {
    const { fn, chiamate } = fetchFinto((corpo) => ({ data: corpo.input.map((t, index) => ({ index, embedding: vettoreDi(t) })).reverse() }));
    const testi = ['a', 'bb', 'ccc', 'dddd', 'eeeee'];
    const v = await embedda(configEmbedding(ENV), testi, { tipo: 'passage', lotto: 2, fetchFn: fn });
    assert.deepEqual(chiamate.map((c) => c.corpo.input.length), [2, 2, 1]);
    assert.deepEqual(v, testi.map((t) => normalizza(vettoreDi(t))));
  });
  it('vettori normalizzati: la similarità coseno è un prodotto scalare', async () => {
    const { fn } = fetchFinto(rispostaNormale);
    const [v] = await embedda(configEmbedding(ENV), ['abc'], { tipo: 'query', fetchFn: fn });
    assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9);
  });
  it('i parametri extra non possono sovrascrivere modello o testi', async () => {
    const { fn, chiamate } = fetchFinto(rispostaNormale);
    await embedda(configEmbedding({ ...ENV, EMBED_EXTRA_BODY: '{"truncate":"END","model":"altro","input":["x"]}' }), ['vero'], { tipo: 'query', fetchFn: fn });
    assert.equal(chiamate[0].corpo.truncate, 'END');
    assert.equal(chiamate[0].corpo.model, 'm');
    assert.deepEqual(chiamate[0].corpo.input, ['vero']);
  });
  it('risposte incomplete o strane: 502, invece di vettori sbagliati', async () => {
    const config = configEmbedding(ENV);
    for (const rotta of [
      { data: [] },
      { data: [{ index: 0, embedding: [] }] },
      { data: [{ index: 0, embedding: [0, 0, 0] }] },
      null,
    ]) {
      const { fn } = fetchFinto(() => rotta);
      await assert.rejects(embedda(config, ['a'], { tipo: 'query', fetchFn: fn }), (e) => e.status === 502, JSON.stringify(rotta));
    }
    const { fn } = fetchFinto(() => ({ data: [{ index: 0, embedding: [1, 0] }, { index: 1, embedding: [1, 0, 0] }] }));
    await assert.rejects(embedda(config, ['a', 'b'], { tipo: 'query', fetchFn: fn }), (e) => e.status === 502);
  });
});

describe('vettori compressi in 8 bit', () => {
  const vettori = vettoriCasuali(40, 64, 7);
  const domande = vettoriCasuali(10, 64, 99);
  const decodificati = decodifica(codifica(vettori));

  it('andata e ritorno: stessa forma, vettori ancora normalizzati', () => {
    assert.equal(decodificati.length, vettori.length);
    assert.ok(decodificati.every((v) => v.length === 64 && Math.abs(Math.hypot(...v) - 1) < 1e-5));
  });
  it('la similarità cambia di pochissimo', () => {
    for (const q of domande) {
      for (let i = 0; i < vettori.length; i++) assert.ok(Math.abs(similarita(q, vettori[i]) - similarita(q, decodificati[i])) < 0.01);
    }
  });
  it('l\'ordine tra due documenti chiaramente diversi (scarto > 0,02) non cambia mai', () => {
    for (const q of domande) {
      const prima = vettori.map((v) => similarita(q, v));
      const dopo = decodificati.map((v) => similarita(q, v));
      for (let i = 0; i < vettori.length; i++) {
        for (let j = 0; j < vettori.length; j++) {
          if (prima[i] - prima[j] > 0.02) assert.ok(dopo[i] > dopo[j], `${i} e ${j} scambiati`);
        }
      }
    }
  });
  it('dati corrotti: errore esplicito', () => {
    const c = codifica(vettori);
    assert.throws(() => decodifica({ ...c, dimensione: 63 }), /corrotti/);
  });
});

describe('preparazione della ricerca semantica', () => {
  const chunks = [{ id: 'a' }, { id: 'b' }];
  const file = { modello: 'm', ids: ['a', 'b'], ...codifica(vettoriCasuali(2, 8, 3)) };
  it('vettori utilizzabili: una mappa id → vettore', () => {
    const p = preparaDenso(file, chunks, 'm');
    assert.deepEqual([...p.vettoriPerId.keys()], ['a', 'b']);
  });
  it('ogni incoerenza spegne la ricerca semantica e dice perché', () => {
    assert.match(preparaDenso(null, chunks, 'm').motivo, /assenti/);
    assert.match(preparaDenso(file, chunks, 'altro').motivo, /calcolati con m/);
    assert.match(preparaDenso(file, [{ id: 'a' }, { id: 'c' }], 'm').motivo, /non allineati/);
    assert.match(preparaDenso(file, [{ id: 'a' }], 'm').motivo, /non allineati/);
  });
});

describe('ricerca ibrida', () => {
  // Vettori a mano in 3 dimensioni: asse 0 = "assistenza", asse 1 = "auto", asse 2 = altro.
  const docs = [
    { id: 'badante', title: 'Addetti all\'assistenza', text: 'detrazione per gli addetti all\'assistenza personale', url: 'u/1', v: [1, 0, 0] },
    { id: 'iva', title: 'Iva al 4%', text: 'iva agevolata auto acquisto', url: 'u/2', v: [0, 1, 0] },
    { id: 'bollo', title: 'Bollo', text: 'esenzione bollo auto', url: 'u/3', v: [0, 0.9, 0.44] },
    { id: 'altro', title: 'Altro', text: 'testo che non c\'entra', url: 'u/4', v: [0, 0, 1] },
    ...Array.from({ length: 8 }, (_, i) => ({ id: `r${i}`, title: '', text: `rumore generico ${i}`, url: `r/${i}`, v: [0.05, 0.05, 1] })),
  ];
  const indice = costruisciIndice(docs);
  const vettoriPerId = new Map(docs.map((d) => [d.id, normalizza(d.v)]));
  const ibrida = (domanda, vettore, opz = {}) => cercaIbrida(indice, domanda, { vettoriPerId, vettoreDomanda: normalizza(vettore) }, { minimo: 0.5, sogliaDensa: 0.5, ...opz });

  it('trova per significato anche senza parole in comune', () => {
    const r = ibrida('chi mi aiuta a casa con la mamma', [1, 0, 0]);
    assert.equal(r[0]?.id, 'badante');
    assert.equal(r[0].bm25, null);
  });
  it('trova per parola esatta anche se il vettore della domanda è vago', () => {
    const r = ibrida('iva 4%', [0.3, 0.3, 0.9]);
    assert.ok(r.some((x) => x.id === 'iva' && x.bm25 > 0));
  });
  it('un chunk trovato da entrambe le ricerche precede uno trovato da una sola', () => {
    const r = ibrida('esenzione bollo', [0, 0.95, 0.3]);
    assert.equal(r[0].id, 'bollo');
    assert.ok(r[0].bm25 !== null && r[0].coseno !== null);
  });
  it('se nessuna delle due trova qualcosa di pertinente: vuoto, quindi niente LLM', () => {
    assert.deepEqual(ibrida('ricetta del gelato', [0.6, -0.6, -0.5], { sogliaDensa: 0.9 }), []);
  });
  it('una parola che combacia non basta se la domanda non c\'entra per significato (caso "farmacia di turno")', () => {
    assert.deepEqual(ibrida('esenzione bollo auto', [0.6, -0.6, -0.5], { sogliaDensa: 0.9 }), []);
  });
  it('un chunk trovato solo dalle parole entra solo se ha un minimo di affinità di significato', () => {
    // Domanda sull'assistenza (vettore sull'asse 0) che contiene anche "bollo": il
    // chunk del bollo combacia per parola ma non per significato, e resta fuori.
    const r = ibrida('assistenza a casa e bollo', [1, 0, 0], { sogliaSupporto: 0.3 });
    assert.ok(r.some((x) => x.id === 'badante'));
    assert.ok(!r.some((x) => x.id === 'bollo'));
  });
  it('il filtro vale anche per la ricerca semantica', () => {
    const r = ibrida('chi mi aiuta a casa', [1, 0, 0], { filtro: (d) => d.id !== 'badante' });
    assert.ok(!r.some((x) => x.id === 'badante'));
  });
  it('un documento senza vettore resta trovabile con BM25, se la domanda è in tema', () => {
    const senza = new Map([...vettoriPerId].filter(([id]) => id !== 'iva'));
    // La domanda è in tema (vicina a "badante"), e "iva" entra per le parole.
    const r = cercaIbrida(indice, 'assistenza personale e iva agevolata', { vettoriPerId: senza, vettoreDomanda: normalizza([1, 0, 0]) }, { minimo: 0.5, sogliaDensa: 0.5 });
    assert.ok(r.some((x) => x.id === 'iva' && x.coseno === null));
  });
});

describe('vettori committati', () => {
  it('allineati al corpus e al modello dichiarato nel corpus', () => {
    assert.ok(vettoriCorpus, 'vettori.js vuoto: ingestion senza EMBED_*');
    assert.equal(vettoriCorpus.modello, corpus.embedding?.modello);
    const p = preparaDenso(vettoriCorpus, documenti, corpus.embedding.modello);
    assert.equal(p.motivo, undefined);
    assert.equal(p.vettoriPerId.size, documenti.length); // corpus + guida dell'app
  });
  it('codifica integra: il vettore di un chunk, usato come domanda, ritrova quel chunk per primo', () => {
    const { vettoriPerId } = preparaDenso(vettoriCorpus, documenti, vettoriCorpus.modello);
    for (const id of [corpus.chunks[0].id, corpus.chunks[50].id, corpus.chunks.at(-1).id]) {
      const q = vettoriPerId.get(id);
      const primo = [...vettoriPerId].map(([altro, v]) => [similarita(q, v), altro]).sort((a, b) => b[0] - a[0])[0][1];
      assert.equal(primo, id);
    }
  });
  it('senza ricerca semantica, la lessicale da sola risponde ancora', () => {
    assert.ok(cerca(costruisciIndice(corpus.chunks), 'esenzione bollo auto').length > 0);
  });
});
