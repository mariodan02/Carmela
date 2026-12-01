import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Check, Clock3, ExternalLink, FileText, MapPin, Phone, PlayCircle, ShieldAlert } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import { GUIDA_104, proceduraPer, provinciaDaComune } from '../lib/guide/legge104Campania.js';
import { VIDEO_104 } from '../lib/guide/legge104Video.js';
import './guida.css';

const SEZIONI_TESTO = [
  ['procedura', 'La tua procedura'], ['consigli', 'Consigli'], ['documenti', 'Documenti'],
  ['tempi', 'Tempi'], ['esiti', 'Esiti'], ['agevolazioni', 'Agevolazioni'], ['fonti', 'Fonti'],
];

// RF-20 / UC-09: tutorial sulla Legge 104. Prima si sceglie come seguirlo: 5 brevi video
// oppure lo stesso contenuto in testo. In entrambi i casi restano la procedura
// personalizzata per provincia ed età e la checklist dei documenti (RF-21).
export default function GuidePage({ navigate, tutorial }) {
  return tutorial === 'legge104' ? <Tutorial104 navigate={navigate} /> : <ElencoTutorial navigate={navigate} />;
}

// Sezione "Tutorial" del menu: l'elenco dei tutorial disponibili (per ora la Legge 104).
function ElencoTutorial({ navigate }) {
  const g = GUIDA_104;
  return <div className="screen-enter guide-screen">
    <PageHeader eyebrow="UN PASSO ALLA VOLTA" title="Tutorial" description="Guide pratiche sulle pratiche burocratiche, in video e in testo." />
    <div className="tutorial-list">
      <button type="button" className="tutorial-card" onClick={() => navigate('guide-104')}>
        <img className="tutorial-card-img" src={g.immagine.src} alt={g.immagine.alt} width="932" height="620" />
        <span className="tutorial-card-body">
          <strong>Tutorial Legge 104</strong>
          <span>{g.titolo}: documenti, medico, domanda, visita e agevolazioni.</span>
          <small><PlayCircle size={13}/> 5 video · <BookOpen size={13}/> versione testuale · aggiornato al {g.aggiornataAl}</small>
        </span>
        <ArrowRight size={20}/>
      </button>
    </div>
    <p className="quiet">Presto anche invalidità civile, accompagnamento e altre misure.</p>
  </div>;
}

function Tutorial104({ navigate }) {
  const g = GUIDA_104;
  const [formato, setFormato] = useState(null); // null | 'video' | 'testo'
  const scegli = (f) => { setFormato(f); window.scrollTo({ top: 0 }); };

  return <div className="screen-enter guide-screen">
    <button type="button" className="text-link guide-back" onClick={() => navigate('guide')}><ArrowLeft size={15}/> Tutti i tutorial</button>
    <PageHeader eyebrow="TUTORIAL · LEGGE 104" title={g.titolo} description={g.sottotitolo}
      aside={<span className="guide-updated"><Clock3 size={14}/> Aggiornata al {g.aggiornataAl}</span>} />

    <figure className="guide-hero">
      <img src={g.immagine.src} alt={g.immagine.alt} width="932" height="620" />
    </figure>

    {!formato && <section className="panel guide-choice" aria-labelledby="guida-scelta">
      <h2 id="guida-scelta">Come preferisci seguire la guida?</h2>
      <p>Il contenuto è lo stesso: scegli il modo più comodo per te. Puoi cambiare in qualsiasi momento.</p>
      <div className="guide-choice-buttons">
        <button type="button" className="guide-choice-btn" onClick={() => scegli('video')}>
          <PlayCircle size={34} strokeWidth={1.5}/><strong>Versione con video</strong><span>5 brevi video con i sottotitoli, circa 4 minuti in tutto</span>
        </button>
        <button type="button" className="guide-choice-btn" onClick={() => scegli('testo')}>
          <BookOpen size={34} strokeWidth={1.5}/><strong>Versione testuale</strong><span>Da leggere con calma, passo per passo</span>
        </button>
      </div>
    </section>}

    {formato && <div className="guide-switch" role="status">
      <span>{formato === 'video' ? <><PlayCircle size={16}/> Versione con video</> : <><BookOpen size={16}/> Versione testuale</>}</span>
      <button type="button" className="text-link" onClick={() => scegli(formato === 'video' ? 'testo' : 'video')}>
        {formato === 'video' ? 'Preferisci leggere? Passa alla versione testuale' : 'Preferisci guardare? Passa alla versione con video'} <ArrowRight size={15}/>
      </button>
    </div>}

    {formato === 'video' && <>
      <VideoGuida />
      <SezioneProcedura g={g} />
      <SezioneDocumenti g={g} navigate={navigate} />
      <SezioneFonti g={g} />
    </>}

    {formato === 'testo' && <>
      <nav className="guide-index" aria-label="In questa guida">
        {SEZIONI_TESTO.map(([id, label]) => <a key={id} href={`#guida-${id}`}>{label}</a>)}
      </nav>
      <SezioneProcedura g={g} />
      <SezioneConsigli g={g} />
      <SezioneDocumenti g={g} navigate={navigate} />
      <SezioneTempi g={g} />
      <SezioneEsiti g={g} />
      <SezioneAgevolazioni g={g} />
      <SezioneFonti g={g} />
    </>}
  </div>;
}

// 5 video verticali, uno alla volta, con avanzamento e trascrizione.
function VideoGuida() {
  const [parte, setParte] = useState(0);
  const [viste, setViste] = useState({});
  const [errore, setErrore] = useState(false);
  const videoRef = useRef(null);
  const v = VIDEO_104[parte];
  const ultima = parte === VIDEO_104.length - 1;
  const vai = (i) => { setParte(i); setErrore(false); };

  useEffect(() => { videoRef.current?.load(); }, [parte]);

  return <section id="guida-video" className="panel guide-section guide-videos" aria-labelledby="guida-video-titolo">
    <span className="eyebrow">VIDEO · PARTE {v.n} DI {VIDEO_104.length}</span>
    <h2 id="guida-video-titolo">{v.titolo}</h2>
    <ol className="video-parts" aria-label="Parti del video">
      {VIDEO_104.map((p, i) => <li key={p.n}>
        <button type="button" className={`video-part ${i === parte ? 'current' : ''} ${viste[i] ? 'seen' : ''}`} aria-current={i === parte ? 'step' : undefined} onClick={() => vai(i)}>
          <span className="video-part-n">{viste[i] ? <Check size={13}/> : p.n}</span><span className="video-part-title">{p.titolo}</span>
        </button>
      </li>)}
    </ol>
    <div className="video-stage">
      {errore
        ? <div className="inline-banner"><PlayCircle size={18}/><span>Il video non si carica. Qui sotto trovi cosa dice; tutta la guida è anche nella versione testuale.</span></div>
        : <video ref={videoRef} key={v.src} controls preload="metadata" playsInline poster={v.poster}
            onEnded={() => setViste((m) => ({ ...m, [parte]: true }))} onError={() => setErrore(true)}
            aria-label={`Video parte ${v.n}: ${v.titolo}`}>
            <source src={v.src} type="video/mp4" onError={() => setErrore(true)} />
          </video>}
      <div className="video-side">
        <p className="guide-video-note"><PlayCircle size={15}/> Sottotitoli già inclusi nel video.</p>
        <section className="guide-details" aria-label="Cosa dice questo video">
          <h3 className="guide-details-title">Cosa dice questo video</h3>
          <p className="video-transcript">{v.trascrizione}</p>
        </section>
        <div className="video-nav">
          {parte > 0 && <button type="button" className="btn btn-outline" onClick={() => vai(parte - 1)}><ArrowLeft size={16}/> Parte {parte}</button>}
          {!ultima && <button type="button" className="btn btn-primary" onClick={() => { setViste((m) => ({ ...m, [parte]: true })); vai(parte + 1); }}>Parte {parte + 2}: {VIDEO_104[parte + 1].titolo} <ArrowRight size={16}/></button>}
          {ultima && <a className="btn btn-primary" href="#guida-procedura">Ora scopri la tua procedura <ArrowRight size={16}/></a>}
        </div>
      </div>
    </div>
  </section>;
}

function SezioneProcedura({ g }) {
  const { recipients } = useCareData();
  const { profiloDi } = useProfileData();
  const [perChi, setPerChi] = useState(recipients[0]?.id || '');
  const [provincia, setProvincia] = useState('');
  const [over70, setOver70] = useState(false);
  const [condizioni, setCondizioni] = useState(false);
  const [passiFatti, setPassiFatti] = useState({});

  // Compila provincia ed età a partire dal profilo dell'assistito scelto.
  useEffect(() => {
    const r = recipients.find((x) => x.id === perChi);
    if (!r) return;
    const daComune = provinciaDaComune(profiloDi(r.id).comune);
    if (daComune) setProvincia(daComune);
    if (r.anno_nascita) setOver70(new Date().getFullYear() - r.anno_nascita >= 70);
  }, [perChi, recipients, profiloDi]);

  const esito = proceduraPer({ provincia, over70, condizioniOver70: condizioni });
  const procedura = esito.procedura ? g.procedure[esito.procedura] : null;
  const provinciaNuova = g.province.find((p) => p.nome === provincia)?.procedura === 'nuova';
  const chiavePasso = (i) => `${esito.procedura}-${i}`;
  const fatti = procedura ? procedura.passi.filter((_, i) => passiFatti[chiavePasso(i)]).length : 0;

  return <section id="guida-procedura" className="panel guide-section" aria-labelledby="guida-procedura-titolo">
    <span className="eyebrow">QUALE PROCEDURA TI RIGUARDA</span>
    <h2 id="guida-procedura-titolo">La tua procedura, passo per passo</h2>
    <p className="guide-lead">In Campania la procedura cambia in base alla provincia in cui vive la persona. Rispondi a due domande: la guida si adatta.</p>
    <div className="guide-form">
      {recipients.length > 0 && <label>Per chi?<select value={perChi} onChange={(e) => setPerChi(e.target.value)}>
        {recipients.map((r) => <option key={r.id} value={r.id}>{r.nickname}{r.relationship ? ` (${r.relationship})` : ''}</option>)}
      </select></label>}
      <label>Provincia in cui vive<select value={provincia} onChange={(e) => setProvincia(e.target.value)}>
        <option value="">Scegli la provincia…</option>
        {g.province.map((p) => <option key={p.nome}>{p.nome}</option>)}
        <option value="altra">Fuori dalla Campania</option>
      </select></label>
      <fieldset className="guide-age"><legend>Età</legend>
        <label className="guide-radio"><input type="radio" name="eta" checked={!over70} onChange={() => setOver70(false)} /> Meno di 70 anni</label>
        <label className="guide-radio"><input type="radio" name="eta" checked={over70} onChange={() => setOver70(true)} /> 70 anni o più</label>
      </fieldset>
    </div>
    {over70 && provinciaNuova && <label className="guide-check">
      <input type="checkbox" checked={condizioni} onChange={(e) => setCondizioni(e.target.checked)} />
      <span>Ha <strong>patologie croniche rilevanti</strong> e una <strong>progressiva perdita di autonomia</strong>. <small>{g.eccezioneOver70.nota}</small></span>
    </label>}

    {!provincia && <p className="quiet">Scegli la provincia per vedere i passi da seguire.</p>}
    {provincia === 'altra' && <div className="inline-banner"><MapPin size={18}/><span>Questa guida vale per la Campania. Per le altre regioni consulta il <a href={g.portaleInps} target="_blank" rel="noopener noreferrer">portale INPS</a> o chiedi a Carmelina. {g.notaNazionale}</span></div>}
    {procedura && <div className="guide-result">
      <div className={`guide-result-head ${esito.procedura === 'nuova' ? 'is-new' : ''}`}>
        <strong>{procedura.titolo}</strong>
        <span>{esito.motivo}</span>
        <span>{procedura.riassunto}</span>
      </div>
      {esito.verificaOver70 && !condizioni && <div className="inline-banner warn-banner"><AlertTriangle size={18}/><span>Ha 70 anni o più: se è anche non autosufficiente vale la procedura ordinaria. {g.eccezioneOver70.nota}</span></div>}
      <div className="guide-steps-head"><span>{fatti} di {procedura.passi.length} passi fatti</span><div className="progress-track" aria-hidden="true"><span style={{ width: `${(fatti / procedura.passi.length) * 100}%` }} /></div></div>
      <ol className="guide-steps">
        {procedura.passi.map((p, i) => {
          const fatto = Boolean(passiFatti[chiavePasso(i)]);
          return <li key={p.titolo} className={fatto ? 'is-done' : ''}>
            <button type="button" className={`task-toggle ${fatto ? 'completed' : ''}`} aria-pressed={fatto}
              aria-label={`${fatto ? 'Segna da fare' : 'Segna come fatto'}: ${p.titolo}`}
              onClick={() => setPassiFatti((m) => ({ ...m, [chiavePasso(i)]: !fatto }))}>{fatto ? <Check size={15}/> : i + 1}</button>
            <div><strong>{p.titolo}</strong><p>{p.testo}</p></div>
          </li>;
        })}
      </ol>
      <div className="guide-actions">
        <a className="btn btn-primary" href={g.portaleInps} target="_blank" rel="noopener noreferrer">Vai al portale INPS <ExternalLink size={16}/></a>
        <small>Fonte: <a href={procedura.fonte.url} target="_blank" rel="noopener noreferrer">{procedura.fonte.titolo}</a></small>
      </div>
    </div>}

    <section className="guide-details" aria-label="Le due procedure provincia per provincia">
      <h3 className="guide-details-title">Le due procedure, provincia per provincia</h3>
      <table className="guide-table">
        <thead><tr><th>Provincia</th><th>Procedura</th><th>Domanda all’INPS</th></tr></thead>
        <tbody>{g.province.map((p) => <tr key={p.nome}><td>{p.nome}</td><td>{p.procedura === 'nuova' ? `Nuova, dal ${p.dal}` : 'Ordinaria'}</td><td>{p.procedura === 'nuova' ? 'Non necessaria*' : 'Necessaria'}</td></tr>)}</tbody>
      </table>
      <p className="small-note">* Tranne per chi ha almeno 70 anni ed è non autosufficiente: {g.eccezioneOver70.condizioni.join(' ')} {g.notaNazionale}</p>
    </section>
  </section>;
}

function SezioneConsigli({ g }) {
  return <section id="guida-consigli" className="panel guide-section" aria-labelledby="guida-consigli-titolo">
    <span className="eyebrow">CONSIGLI UTILI</span>
    <h2 id="guida-consigli-titolo">Domanda, visita e verbale</h2>
    <ul className="guide-tips">{g.consigli.map((c) => <li key={c.titolo}><strong>{c.titolo}</strong><p>{c.testo}</p></li>)}</ul>
  </section>;
}

function SezioneDocumenti({ g, navigate }) {
  const [pronti, setPronti] = useState({});
  const quanti = useMemo(() => g.documenti.filter((d) => pronti[d]).length, [pronti, g.documenti]);
  return <section id="guida-documenti" className="panel guide-section" aria-labelledby="guida-documenti-titolo">
    <span className="eyebrow">DA PREPARARE</span>
    <h2 id="guida-documenti-titolo">Documenti da preparare <span className="count-pill">{quanti}/{g.documenti.length}</span></h2>
    <p className="guide-lead">Spunta quelli che hai già. {g.notaDocumenti}</p>
    <ul className="guide-docs">
      {g.documenti.map((d) => <li key={d}><label className="guide-check">
        <input type="checkbox" checked={Boolean(pronti[d])} onChange={(e) => setPronti((m) => ({ ...m, [d]: e.target.checked }))} />
        <span>{d}</span>
      </label></li>)}
    </ul>
    <button type="button" className="btn btn-outline" onClick={() => navigate('recipients')}><FileText size={16}/> Conserva i documenti nell’archivio <ArrowRight size={16}/></button>
  </section>;
}

function SezioneTempi({ g }) {
  return <section id="guida-tempi" className="panel guide-section" aria-labelledby="guida-tempi-titolo">
    <span className="eyebrow">QUANTO CI VUOLE</span>
    <h2 id="guida-tempi-titolo">Tempi della nuova procedura</h2>
    <p className="guide-lead">{g.tempi.intro}</p>
    <div className="guide-times">{g.tempi.voci.map((t) => <div key={t.giorni}><strong>{t.giorni}</strong><span>giorni</span><small>{t.label}</small></div>)}</div>
    <p className="small-note">{g.tempi.nota}</p>
  </section>;
}

function SezioneEsiti({ g }) {
  return <section id="guida-esiti" className="panel guide-section" aria-labelledby="guida-esiti-titolo">
    <span className="eyebrow">COSA C’È SCRITTO NEL VERBALE</span>
    <h2 id="guida-esiti-titolo">I possibili esiti</h2>
    <table className="guide-table"><thead><tr><th>Esito</th><th>Cosa significa</th></tr></thead>
      <tbody>{g.esiti.map((e) => <tr key={e.esito}><td><strong>{e.esito}</strong></td><td>{e.significato}</td></tr>)}</tbody></table>
  </section>;
}

function SezioneAgevolazioni({ g }) {
  return <section id="guida-agevolazioni" className="panel guide-section" aria-labelledby="guida-agevolazioni-titolo">
    <span className="eyebrow">DOPO IL RICONOSCIMENTO</span>
    <h2 id="guida-agevolazioni-titolo">Le agevolazioni per assistito e caregiver</h2>
    <p className="guide-lead">Con il riconoscimento e i requisiti specifici si può accedere a:</p>
    <table className="guide-table"><thead><tr><th>Agevolazione</th><th>Per chi</th></tr></thead>
      <tbody>{g.agevolazioni.map((a) => <tr key={a.nome}><td>{a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer">{a.nome} <ExternalLink size={12}/></a> : a.nome}</td><td>{a.perChi}</td></tr>)}</tbody></table>
    <div className="inline-banner"><BookOpen size={18}/><span>{g.notaAgevolazioni}</span></div>
  </section>;
}

function SezioneFonti({ g }) {
  return <section id="guida-fonti" className="panel guide-section" aria-labelledby="guida-fonti-titolo">
    <span className="eyebrow">CONTATTI E FONTI UFFICIALI</span>
    <h2 id="guida-fonti-titolo">Hai dubbi? Chiedi all’INPS</h2>
    <p className="guide-contacts"><Phone size={17}/> <span><a href={`tel:${g.contattiInps.fisso.replace(/\s/g, '')}`}>{g.contattiInps.fisso}</a> da telefono fisso · <a href={`tel:${g.contattiInps.cellulare.replace(/\s/g, '')}`}>{g.contattiInps.cellulare}</a> da cellulare</span></p>
    <p className="guide-lead">{g.baseNormativa}. Aggiornate al {g.aggiornataAl}.</p>
    <ul className="guide-sources">{g.fonti.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer">{f.titolo} <ExternalLink size={12}/></a></li>)}</ul>
    <p className="privacy-footnote"><ShieldAlert size={16}/> Guida informativa: non sostituisce INPS, patronato o medico. Le regole cambiano: verifica sempre sui siti ufficiali.</p>
  </section>;
}
