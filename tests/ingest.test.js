import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estraiArticoli, testoDi } from '../scripts/ingest/akn.js';
import { correggiAccenti, htmlInRighe } from '../scripts/ingest/testo.js';
import { raggruppa, chunkDaSezioni } from '../scripts/ingest/chunk.js';
import { filtra, urlArticolo, sezioniNormattiva, estremiDaPagina } from '../scripts/ingest/normattiva.js';
import { estraiPaginaInps, sezioniInps, dataItaliana } from '../scripts/ingest/inps.js';
import { sezioniDaPagine, paragrafi } from '../scripts/ingest/pdf.js';
import { fonti, fontiInAttesa, validaFonti, dominioUfficiale } from '../scripts/ingest/fonti.js';
import { linkCapitoli, estraiPaginaAde, sezioniAde, dataEdizione } from '../scripts/ingest/agenzia-entrate.js';
import { corpusInMarkdown } from '../scripts/ingest/rapporto.js';
import corpus from '../api/_data/corpus.js';

// --- Normattiva -------------------------------------------------------------------

// XML d'esempio con i casi visti nei testi veri di Normattiva (contenuto inventato).
const AKN = `<akomaNtoso><body>
<article eId="art_33"><num>Art. 33.</num><heading/>
  <paragraph><content><p> Agevolazioni </p></content></paragraph>
  <paragraph eId="art_33__para_1"><num>1.</num><content><p>COMMA ABROGATO DAL <ref href="x">D.LGS. 151/2001</ref>.</p></content></paragraph>
  <paragraph><content><p>((</p></content></paragraph>
  <paragraph eId="art_33__para_3"><num>3.</num><content><p>Il lavoratore ha diritto a tre giorni di permesso per la persona con disabilita' grave, ai sensi dell'<ref href="y">articolo 1 della legge n. 76</ref> , con l&apos;assenso.</p></content></paragraph>
  <paragraph><content><p>))</p></content></paragraph>
  <paragraph eId="art_33__para_3-bis"><num>3-bis.</num><content><p>Il comma precedente si applica anche al convivente.</p></content></paragraph>
</article>
<article eId="art_2-bis"><num>Art. 2-bis.</num><heading>(Definizioni)</heading>
  <paragraph eId="art_2-bis__para_1"><num>1.</num><content><p>Ai fini della presente legge si intende:</p><list><point><num>a)</num><content><p>caregiver la persona che assiste;</p></content></point></list></content></paragraph>
</article>
<article eId="art_1"><num>Art. 1.</num><heading/>
  <paragraph><content><p>${'Agli invalidi civili totalmente inabili e concessa un\'indennita\' di accompagnamento. '.repeat(3)}</p></content></paragraph>
  <paragraph><content><p>La medesima indennita' e' concessa ai minori.</p></content></paragraph>
</article>
<article eId="art_9"><num>Art. 9.</num><heading/>
  <paragraph eId="art_9__para_1"><num>1.</num><content><p>COMMA ABROGATO DALLA L. 213/2023.</p></content></paragraph>
</article>
</body></akomaNtoso>`;

const articoli = estraiArticoli(AKN);
const art = (num) => articoli.find((a) => a.num === num);
const FONTE_NORMA = { id: 'prova', titolo: 'L. 1/2000', ente: 'Normattiva', ambito: 'nazionale', tipo: 'norma', urn: 'urn:nir:stato:legge:2000-01-01;1', verificato_il: '2026-11-28' };

describe('Normattiva: Akoma Ntoso → articoli', () => {
  it('la rubrica breve senza numero diventa la rubrica, non un comma', () => {
    assert.equal(art('33').rubrica, 'Agevolazioni');
    assert.deepEqual(art('33').commi.map((c) => c.num), ['3', '3-bis']);
  });
  it('i commi abrogati spariscono; un articolo tutto abrogato non esiste', () => {
    assert.ok(!art('33').commi.some((c) => /abrogat/i.test(c.testo)));
    assert.equal(art('9'), undefined);
  });
  it('i marcatori (( )) delle modifiche non restano nel testo', () => {
    assert.ok(articoli.every((a) => a.commi.every((c) => !/\(\(|\)\)/.test(c.testo))));
  });
  it('riferimenti senza spazi spuri, entità decodificate, accenti ripristinati', () => {
    assert.match(art('33').commi[0].testo, /disabilità grave, ai sensi dell'articolo 1 della legge n\. 76, con l'assenso\./);
  });
  it('le liste (lettere a, b...) restano dentro il comma', () => {
    assert.match(art('2-bis').commi[0].testo, /si intende: a\) caregiver la persona che assiste;/);
  });
  it('la rubrica tra parentesi perde le parentesi', () => {
    assert.equal(art('2-bis').rubrica, 'Definizioni');
  });
  it('un articolo senza commi numerati non perde il testo (caso L. 18/1980)', () => {
    const a = art('1');
    assert.equal(a.rubrica, '');
    assert.equal(a.commi.length, 1);
    assert.match(a.commi[0].testo, /^Agli invalidi civili[\s\S]*La medesima indennità è concessa ai minori\.$/);
  });
  it('filtra: articolo intero, solo alcuni commi, articoli non richiesti esclusi', () => {
    const r = filtra(articoli, ['2-bis', { art: '33', commi: ['3-bis'] }]);
    assert.deepEqual(r.map((a) => a.num), ['33', '2-bis']);
    assert.deepEqual(r[0].commi.map((c) => c.num), ['3-bis']);
  });
  it('un filtro su commi inesistenti non produce articoli vuoti', () => {
    assert.deepEqual(filtra(articoli, [{ art: '33', commi: ['99'] }]), []);
  });
  it('URL del singolo articolo, anche per i "bis"', () => {
    assert.equal(urlArticolo('urn:nir:stato:legge:1992-02-05;104', '2-bis'), 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1992-02-05;104~art2bis');
  });
  it('un articolo spezzato, o filtrato per commi, dichiara quali commi contiene', () => {
    const spezzato = chunkDaSezioni(FONTE_NORMA, sezioniNormattiva(FONTE_NORMA, [art('33')]), { max: 120 }).map((c) => c.title);
    assert.deepEqual(spezzato, ['L. 1/2000, art. 33, comma 3 — Agevolazioni', 'L. 1/2000, art. 33, comma 3-bis — Agevolazioni']);
    const filtrato = chunkDaSezioni({ ...FONTE_NORMA, articoli: [{ art: '33', commi: ['3-bis'] }] }, sezioniNormattiva({ ...FONTE_NORMA, articoli: [{ art: '33', commi: ['3-bis'] }] }, articoli));
    assert.equal(filtrato[0].title, 'L. 1/2000, art. 33, comma 3-bis — Agevolazioni');
  });
  it('estremi dalla pagina dell\'atto, con & o &amp;; null se mancano', () => {
    for (const sep of ['&', '&amp;']) {
      assert.deepEqual(estremiDaPagina(`href="x?atto.dataPubblicazioneGazzetta=1992-02-17${sep}atto.codiceRedazionale=092G0108"`), { dataGU: '19920217', codiceRedazionale: '092G0108' });
    }
    assert.equal(estremiDaPagina('<html>Errore nel caricamento</html>'), null);
  });
});

describe('pulizia del testo', () => {
  it('accenti della Gazzetta: vocale + apostrofo a fine parola, anche la "è" da sola', () => {
    assert.equal(correggiAccenti("la disabilita' e' grave, perche'"), 'la disabilità è grave, perchè');
  });
  it('le elisioni restano elisioni', () => {
    assert.equal(correggiAccenti("dell'articolo, un'unione, l'indennita'"), "dell'articolo, un'unione, l'indennità");
  });
  it('testoDi non lascia tag né spazi doppi', () => {
    assert.equal(testoDi('<p>  uno <b>due</b>\n\n tre </p>'), 'uno due tre');
  });
  it('HTML: i tag in linea non spezzano le parole, i blocchi separano le righe', () => {
    const righe = htmlInRighe('<p>spettano ai l<strong>avoratori</strong> <a href="#">dipendenti</a></p><ul><li>uno</li><li>due &amp; tre</li></ul><script>alert(1)</script>');
    assert.deepEqual(righe, ['spettano ai lavoratori dipendenti', '- uno', '- due & tre']);
  });
});

// --- INPS --------------------------------------------------------------------------

const intestazione = '<h1 id="main" class="h1">Permessi di prova</h1><div>Utilizza il servizio</div><span>Ultimo aggiornamento:</span><span>21 ottobre 2026</span>';
const piede = '<h2 class="h4 modal-title">Finestra</h2><p>testo modale</p><h3>Aggiungi ai preferiti</h3><p>Accedi</p><h2 class="h3">Sedi e Contatti</h2><p>Indirizzi</p>';
// Scheda servizio: sezioni in <h2 class="h3">.
const SCHEDA = `<html>${intestazione}<h2 class="h3">Cos&#39;è</h2><p>Sono permessi retribuiti.</p>
  <h2 class="h3">Come funziona</h2><p>Tre giorni al mese.</p><p>Leggi di più</p><p>Anche frazionati in ore.</p>
  <h2 class="h4 modal-title">Permessi di prova</h2><p>testo modale</p>
  <h3>Servizi correlati</h3><ul><li>Altro servizio</li></ul>${piede}</html>`;
// Scheda informativa: introduzione senza titolo, sezioni in <h3>, piè di pagina dopo un titolo vuoto.
const INFORMATIVA = `<html>${intestazione}<h3 class="sr-only">Dettaglio</h3><p>L'indennità è una prestazione economica.</p>
  <h3>Decorrenza e durata</h3><p>Per il 2026 l'importo è di <strong>551,53</strong> euro.</p>
  <h3><span class="icona"></span></h3><p>Il tuo contributo è prezioso</p></html>`;

describe('INPS: pagina → sezioni', () => {
  it('scheda servizio: titolo, data di aggiornamento e solo le sezioni di contenuto', () => {
    const p = estraiPaginaInps(SCHEDA);
    assert.equal(p.titolo, 'Permessi di prova');
    assert.equal(p.aggiornato_il, '2026-10-21');
    assert.deepEqual(p.sezioni.map((s) => s.titolo), ["Cos'è", 'Come funziona']);
    assert.deepEqual(p.sezioni[1].righe, ['Tre giorni al mese.', 'Anche frazionati in ore.']);
  });
  it('scheda informativa: l\'introduzione diventa "In sintesi", il titolo nascosto non conta', () => {
    const p = estraiPaginaInps(INFORMATIVA);
    assert.deepEqual(p.sezioni.map((s) => s.titolo), ['In sintesi', 'Decorrenza e durata']);
    assert.deepEqual(p.sezioni[0].righe, ["L'indennità è una prestazione economica."]);
    assert.match(p.sezioni[1].righe[0], /551,53 euro/);
  });
  it('niente interfaccia nel contenuto: pulsanti, modali, preferiti, feedback, contatti', () => {
    const tutto = [SCHEDA, INFORMATIVA].flatMap((h) => estraiPaginaInps(h).sezioni.flatMap((s) => [s.titolo, ...s.righe])).join('\n');
    assert.doesNotMatch(tutto, /Leggi di più|Utilizza il servizio|modale|preferiti|contributo è prezioso|Indirizzi|Altro servizio|Ultimo aggiornamento|21 ottobre 2026/);
  });
  it('se il formato cambia (niente "Ultimo aggiornamento"), si ferma invece di indicizzare il menu', () => {
    assert.throws(() => estraiPaginaInps('<html><h1>Pagina</h1><p>menu</p></html>'), /formato cambiato/);
  });
  it('ogni sezione cita la pagina INPS e ha una chiave leggibile', () => {
    const s = sezioniInps({ url: 'https://www.inps.it/x.html' }, estraiPaginaInps(SCHEDA));
    assert.deepEqual(s.map((x) => x.chiave), ['cos-e', 'come-funziona']);
    assert.ok(s.every((x) => x.url === 'https://www.inps.it/x.html'));
  });
  it('date in italiano', () => {
    assert.equal(dataItaliana('Ultimo aggiornamento: 21 ottobre 2026'), '2026-10-21');
    assert.equal(dataItaliana('dal 1° marzo 2026'), '2026-03-01');
    assert.equal(dataItaliana('nessuna data qui'), null);
  });
});

// --- PDF ---------------------------------------------------------------------------

describe('PDF: pagine → sezioni', () => {
  const intestata = (n, corpo) => `Guida fiscale 2026\n${corpo}\nPagina ${n} di 6`;
  const pagine = [
    '', // copertina: solo un'immagine
    intestata(2, 'Le agevolazioni spettano\nai familiari a carico.\n• IVA al 4%\n• detrazione del 19%'),
    intestata(3, 'Il veicolo deve essere\nadattato.'),
    intestata(4, 'Per la detrazione serve\nil certificato.'),
    intestata(5, 'Testo della pagina cinque.'),
    intestata(6, 'Testo della pagina sei.'),
  ];

  it('toglie intestazioni e piè di pagina ripetuti, anche con numeri diversi', () => {
    const { sezioni } = sezioniDaPagine(pagine, 'https://x.gov.it/guida.pdf');
    const testo = sezioni.flatMap((s) => s.parti.map((p) => p.testo)).join('\n');
    assert.doesNotMatch(testo, /Guida fiscale 2026|Pagina \d di 6/);
  });
  it('ricompone le righe in paragrafi, gli elenchi restano voci separate', () => {
    const { sezioni } = sezioniDaPagine(pagine, 'https://x.gov.it/guida.pdf');
    assert.deepEqual(sezioni[0].parti.map((p) => p.testo), ['Le agevolazioni spettano ai familiari a carico.', '• IVA al 4%', '• detrazione del 19%']);
  });
  it('segnala le pagine vuote invece di indicizzarle, e cita la pagina esatta', () => {
    const { sezioni, vuote } = sezioniDaPagine(pagine, 'https://x.gov.it/guida.pdf');
    assert.deepEqual(vuote, [1]);
    assert.equal(sezioni[0].url, 'https://x.gov.it/guida.pdf#page=2');
    assert.equal(sezioni[0].etichetta, 'pag. 2');
  });
  it('rispetta l\'intervallo di pagine richiesto', () => {
    const { sezioni } = sezioniDaPagine(pagine, 'u', [3, 4]);
    assert.deepEqual(sezioni.map((s) => s.chiave), ['pag3', 'pag4']);
  });
  it('con poche pagine non scambia il contenuto per un\'intestazione', () => {
    const { sezioni } = sezioniDaPagine(['Titolo\nUno.', 'Titolo\nDue.'], 'u');
    assert.equal(sezioni[0].parti[0].testo, 'Titolo Uno.');
  });
  it('paragrafi: una riga che finisce con punteggiatura chiude il paragrafo', () => {
    assert.deepEqual(paragrafi(['Prima riga', 'continua.', 'Nuovo:', 'a) voce']), ['Prima riga continua.', 'Nuovo:', 'a) voce']);
  });
});

// --- Agenzia delle Entrate -----------------------------------------------------------

const PIEDE_ADE = '<h2>L&#39;Agenzia</h2><a href="/portale/web/guest/agenzia/chi-siamo">Chi siamo</a><a href="/portale/piede">Piede</a><h3 class="modal-title">WhatsApp</h3>';
const INDICE_ADE = `<html><h1 class="visually-hidden">Menu principale</h1><a href="/portale/da-menu-principale">No</a>
  <h1 class="sidebar-title">Menu della sezione Guida</h1><nav><a href="https://www.agenziaentrate.gov.it/portale/introduzione">Introduzione</a></nav>
  <nav><a href="/portale/introduzione">Introduzione</a><a href="/portale/documents/d/guest/guida-pdf">PDF</a></nav>
  <h1 class="underline-blue pb-2">La guida di prova</h1><p>Data di aggiornamento: <strong>4</strong>&nbsp;<strong>Febbraio 2026</strong></p>
  <p>Indice:</p><ul><li><a href="/portale/l-agevolazione-iva">L'agevolazione Iva</a></li><li><a href="/portale/web/guest/servizi">Servizi</a></li>
  <li><a href="https://www.altrosito.it/portale/x">Esterno</a></li><li><a href="/portale/l-agevolazione-iva#nota">Iva, nota</a></li></ul>${PIEDE_ADE}</html>`;
const CAPITOLO_ADE = `<html><h1 class="sidebar-title">Menu della sezione Altre agevolazioni</h1><nav><a href="/portale/introduzione">Intro</a></nav>
  <h1 class="underline-blue pb-2">La detrazione di prova</h1><p>Detrazione del 19% su <strong>2.100</strong> euro.</p>
  <h2 class="minore">Altre precisazioni</h2><p>Pagamenti tracciabili.</p>${PIEDE_ADE}</html>`;

describe('Agenzia delle Entrate: guida a capitoli', () => {
  it('capitoli da menu e indice, in ordine e senza doppioni; esclusi PDF, navigazione, siti esterni, piè di pagina', () => {
    assert.deepEqual(linkCapitoli(INDICE_ADE), [
      'https://www.agenziaentrate.gov.it/portale/introduzione',
      'https://www.agenziaentrate.gov.it/portale/l-agevolazione-iva',
    ]);
  });
  it('pagina senza menu della guida: nessun capitolo', () => {
    assert.deepEqual(linkCapitoli('<html><h1>Altro</h1><a href="/portale/x">x</a></html>'), []);
  });
  it('titolo dal primo <h1> visibile, non dal menu; testo fino al piè di pagina', () => {
    const p = estraiPaginaAde(CAPITOLO_ADE);
    assert.equal(p.titolo, 'La detrazione di prova');
    assert.deepEqual(p.sezioni.map((s) => s.titolo), ['La detrazione di prova', 'Altre precisazioni']);
    assert.doesNotMatch(p.sezioni.flatMap((s) => s.righe).join('\n'), /Intro|Chi siamo|Piede|WhatsApp/);
  });
  it('la data di aggiornamento diventa metadato e sparisce dal testo', () => {
    const p = estraiPaginaAde(INDICE_ADE);
    assert.equal(p.edizione, '2026-02-04');
    assert.doesNotMatch(p.sezioni.flatMap((s) => s.righe).join('\n'), /Febbraio 2026/);
  });
  it('date di edizione: completa, solo mese e anno, assente', () => {
    assert.equal(dataEdizione(['Data di aggiornamento: 4 Febbraio 2026']), '2026-02-04');
    assert.equal(dataEdizione(['Febbraio 2026']), '2026-02-01');
    assert.equal(dataEdizione(['Il 2026 è un anno']), null);
  });
  it('pagina senza titolo di contenuto: errore esplicito, non un corpus vuoto', () => {
    assert.throws(() => estraiPaginaAde('<h1 class="sidebar-title">Menu</h1><p>x</p>'), /formato cambiato/);
  });
  it('etichette: con il titolo del capitolo in una guida, senza in una pagina singola; chiavi dall\'URL', () => {
    const p = estraiPaginaAde(CAPITOLO_ADE);
    const url = 'https://www.agenziaentrate.gov.it/portale/la-detrazione-di-prova';
    const guida = sezioniAde(p, url);
    assert.deepEqual(guida.map((s) => s.etichetta), ['La detrazione di prova', 'La detrazione di prova — Altre precisazioni']);
    assert.deepEqual(guida.map((s) => s.chiave), ['la-detrazione-di-prova', 'la-detrazione-di-prova-altre-precisazioni']);
    assert.equal(sezioniAde(p, url, { conTitoloPagina: false })[1].etichetta, 'Altre precisazioni');
  });
});

describe('rapporto leggibile del corpus', () => {
  const fontiProva = [{ id: 'f1', titolo: 'Fonte | uno', url: 'https://www.inps.it/a', verificato_il: '2026-11-28' }];
  const corpusProva = {
    generato_il: '2026-11-28',
    avvisi: [{ fonte: 'f1', testo: 'capitolo non raggiungibile' }],
    chunks: [
      { id: 'f1-a', fonte: 'f1', title: 'T1', url: 'https://www.inps.it/a', text: 'riga uno\nriga due', aggiornato_il: '2026-10-21' },
      { id: 'f1-b', fonte: 'f1', title: 'T2', url: 'https://www.inps.it/a#2', text: 'tre' },
    ],
  };
  const md = corpusInMarkdown(corpusProva, fontiProva);

  it('ogni chunk compare con il suo id e il testo completo', () => {
    for (const c of corpusProva.chunks) assert.ok(md.includes(`### \`${c.id}\``), c.id);
    assert.match(md, /> riga uno\n> riga due/);
  });
  it('gli avvisi sono in cima, la tabella conta pagine e chunk e non si rompe con il carattere |', () => {
    const avviso = md.indexOf('- **f1**: capitolo non raggiungibile');
    assert.ok(avviso >= 0, 'avviso assente');
    assert.ok(avviso < md.indexOf('## Fonti'));
    assert.match(md, /\| `f1` \| \[Fonte \\\| uno\]\(https:\/\/www\.inps\.it\/a\) \| 2 \| 2 \| 2026-10-21 \|/);
  });
});

// --- Chunking ----------------------------------------------------------------------

describe('sezioni → chunk', () => {
  // Parti di lunghezza pseudo-casuale ma ripetibile.
  const parti = Array.from({ length: 40 }, (_, i) => ({ num: String(i + 1), testo: 'x'.repeat(((i * 7919) % 900) + 50) }));

  it('raggruppa non spezza mai una parte e non ne perde né duplica nessuna', () => {
    for (const max of [200, 800, 1500, 5000]) {
      const gruppi = raggruppa(parti, max);
      assert.deepEqual(gruppi.flat(), parti, `max ${max}`);
      for (const g of gruppi) {
        const lunghezza = g.reduce((n, p) => n + p.num.length + 2 + p.testo.length + 1, 0);
        assert.ok(g.length === 1 || lunghezza <= max, `gruppo oltre ${max} con più parti`);
      }
    }
  });
  it('ogni chunk porta i metadata della fonte e del documento, con id unico', () => {
    const chunk = chunkDaSezioni({ ...FONTE_NORMA, valido_fino: '2027-12-31' }, sezioniNormattiva(FONTE_NORMA, articoli), { max: 120, meta: { aggiornato_il: '2026-10-21' } });
    assert.equal(new Set(chunk.map((c) => c.id)).size, chunk.length);
    for (const c of chunk) {
      assert.equal(c.ambito, 'nazionale');
      assert.equal(c.valido_fino, '2027-12-31');
      assert.equal(c.aggiornato_il, '2026-10-21');
    }
  });
  it('valido_fino compare solo se la fonte lo ha', () => {
    assert.ok(chunkDaSezioni(FONTE_NORMA, sezioniNormattiva(FONTE_NORMA, articoli)).every((c) => !('valido_fino' in c)));
  });
});

// --- Elenco delle fonti --------------------------------------------------------------

describe('elenco delle fonti', () => {
  it('le fonti vere sono valide, anche quelle in attesa (devono restare pronte da attivare)', () => {
    assert.deepEqual(validaFonti([...fonti, ...fontiInAttesa]), []);
  });
  it('solo domini istituzionali in https, senza trucchi sui nomi', () => {
    assert.ok(dominioUfficiale('https://www.inps.it/x.html'));
    assert.ok(dominioUfficiale('https://agenziaentrate.gov.it/guida.pdf'));
    for (const url of ['http://www.inps.it/x', 'https://inps.it.truffa.com/x', 'https://falsoinps.it/x', 'https://www.blog-caregiver.it/x', 'non un url']) {
      assert.equal(dominioUfficiale(url), false, url);
    }
  });
  it('raccoglie tutti gli errori insieme, non solo il primo', () => {
    const norma = fonti.find((f) => f.sorgente === 'normattiva');
    const inps = fonti.find((f) => f.sorgente === 'inps');
    const ade = fonti.find((f) => f.sorgente === 'ade');
    const errori = validaFonti([
      norma,
      { ...norma, ambito: 'Campagna', verificato_il: '28/11/2026' }, // id e urn duplicati + 2 errori
      { ...norma, id: 'altra', urn: 'legge 104', articoli: [] },
      { ...inps, id: 'blog', url: 'https://www.blog-caregiver.it/104' },
      { ...inps, id: 'fuori-inps', url: 'https://www.agenziaentrate.gov.it/guida.pdf' },
      { ...inps, id: 'pagine-html', url: 'https://www.inps.it/altra.html', pagine: [1, 3] },
      { ...inps, id: 'ignota', sorgente: 'ftp' },
      { ...ade, id: 'ade-su-inps', url: 'https://www.inps.it/x.html' },
      { ...inps, id: 'capitoli-inps', url: 'https://www.inps.it/y.html', capitoli: true },
    ]);
    for (const atteso of ['id duplicato', 'urn duplicato', 'ambito sconosciuto', 'verificato_il', 'urn non valido', 'articoli non valido', 'fuori dai domini ufficiali', 'solo pagine di inps.it', 'solo per i PDF', 'sorgente sconosciuta', 'solo pagine di agenziaentrate.gov.it', 'solo per la sorgente ade']) {
      assert.ok(errori.some((e) => e.includes(atteso)), atteso);
    }
  });
});

// --- Il corpus committato ------------------------------------------------------------

describe('corpus committato', () => {
  const rapporto = readFileSync(new URL('../api/_data/corpus.md', import.meta.url), 'utf8');
  const di = (fonte) => corpus.chunks.filter((c) => c.fonte === fonte);

  it('id unici, testo e URL istituzionale per ogni chunk', () => {
    assert.equal(new Set(corpus.chunks.map((c) => c.id)).size, corpus.chunks.length);
    assert.ok(corpus.chunks.every((c) => c.text.trim() && dominioUfficiale(c.url)));
  });
  it('contiene solo le fonti attive, e ognuna ha prodotto chunk', () => {
    const attive = new Set(fonti.map((f) => f.id));
    assert.ok(corpus.chunks.every((c) => attive.has(c.fonte)));
    for (const f of fonti) assert.ok(di(f.id).length > 0, f.id);
  });
  it('la guida porta la data della sua edizione, le schede INPS la loro data di aggiornamento', () => {
    assert.ok(di('ade-guida-disabilita').every((c) => c.aggiornato_il === '2026-02-04'));
    for (const f of fonti.filter((x) => x.sorgente === 'inps')) assert.match(di(f.id)[0]?.aggiornato_il ?? '', /^\d{4}-\d{2}-\d{2}$/, f.id);
  });
  it('fatti chiave nel posto giusto: tre giorni di permesso (L. 104, art. 33) e accompagnamento 2026 (INPS)', () => {
    assert.ok(corpus.chunks.find((c) => c.text.includes('tre giorni di permesso mensile'))?.url.endsWith(';104~art33'));
    assert.ok(di('inps-accompagnamento').some((c) => c.text.includes('551,53')));
  });
  it('un fatto chiave sta nel capitolo giusto: addetti all\'assistenza, 2.100 euro e reddito fino a 40.000', () => {
    const capitolo = di('ade-guida-disabilita').filter((x) => x.url.endsWith('/la-detrazione-per-gli-addetti-all-assistenza-a-persone-non-autosufficienti'));
    assert.ok(capitolo.length > 0);
    const testo = capitolo.map((x) => x.text).join('\n');
    assert.match(testo, /2\.100 euro/);
    assert.match(testo, /40\.000 euro/);
  });
  it('nessun residuo di interfaccia web nel testo', () => {
    assert.doesNotMatch(corpus.chunks.map((c) => c.text).join('\n'), /Leggi di più|Aggiungi ai preferiti|Chi siamo|Seguici su|WhatsApp/);
  });
  it('il rapporto leggibile è allineato al corpus: stessa data, stessi chunk, stessi avvisi', () => {
    assert.ok(rapporto.includes(`Generato il ${corpus.generato_il}`));
    for (const c of corpus.chunks) assert.ok(rapporto.includes(`### \`${c.id}\``), c.id);
    for (const a of corpus.avvisi) assert.ok(rapporto.includes(a.testo), a.testo);
  });
});
