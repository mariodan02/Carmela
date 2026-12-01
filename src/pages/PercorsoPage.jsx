import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CircleAlert, Heart, MessageCircle, Plus, ShieldAlert } from 'lucide-react';
import { useCareData } from '../context/CareDataContext.jsx';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import { usePercorso } from '../context/PercorsoContext.jsx';
import { cosaManca, PASSI } from '../lib/percorso.js';
import { esportaPerMedico } from '../lib/esporta.js';
import { REGIONI } from '../../shared/regioni.js';
import { SESSI_ASSISTITO } from '../lib/avatar.js';
import AnagraficaTab from './profilo/AnagraficaTab.jsx';
import PatologieTab from './profilo/PatologieTab.jsx';
import TerapieTab from './profilo/TerapieTab.jsx';
import DocumentiTab from './profilo/DocumentiTab.jsx';
import CerchioTab from './profilo/CerchioTab.jsx';
import './profilo/profilo.css';
import './percorso.css';

// RF-08 / UC-02: percorso a passi (profilo → patologie e farmaci → documenti →
// familiari → bonus) con barra di avanzamento. Ogni passo riusa le schede del
// profilo assistito, così quello che si inserisce qui si ritrova in Assistiti.
export default function PercorsoPage({ navigate }) {
  const { percorso, stato, recipient, vaiAlPasso, salta, segnaBonus } = usePercorso();
  const profileData = useProfileData();
  const indice = percorso.passoCorrente;
  const passo = stato.passi[indice];
  const ultimo = indice === PASSI.length - 1;
  const [exportError, setExportError] = useState('');
  const manca = cosaManca(passo.id, { recipient, profilo: recipient ? profileData.profiloDi(recipient.id) : null });

  function avanti() { if (ultimo) navigate('dashboard'); else vaiAlPasso(indice + 1); window.scrollTo({ top: 0 }); }
  function indietro() { vaiAlPasso(indice - 1); window.scrollTo({ top: 0 }); }
  function saltaPasso() { salta(passo.id); avanti(); }
  function esporta() {
    setExportError('');
    const di = (items) => items.filter((i) => i.recipient_id === recipient.id);
    try { esportaPerMedico({ recipient, profilo: profileData.profiloDi(recipient.id), patologie: di(profileData.patologie), terapie: di(profileData.terapie) }); }
    catch (err) { setExportError(err.message); }
  }

  return <div className="screen-enter guided-screen">
    <header className="guided-header">
      <div className="guided-title">
        <span className="eyebrow">PASSO {indice + 1} DI {PASSI.length}</span>
        <h1>{passo.domanda}</h1>
        <p>{passo.spiegazione}</p>
      </div>
      <button type="button" className="btn btn-link" onClick={() => navigate('dashboard')}>Esci, riprendo dopo</button>
    </header>

    <nav className="guided-progress" aria-label="Avanzamento del percorso">
      <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={stato.totale} aria-valuenow={stato.fatti} aria-label={`${stato.fatti} passi completati su ${stato.totale}`}>
        <span style={{ width: `${(stato.fatti / stato.totale) * 100}%` }} />
      </div>
      <ol>
        {stato.passi.map((p, i) => <li key={p.id}>
          <button type="button" className={`progress-step ${i === indice ? 'current' : ''} ${p.fatto ? 'done' : ''} ${p.saltato ? 'skipped' : ''}`}
            aria-current={i === indice ? 'step' : undefined} onClick={() => vaiAlPasso(i)}>
            <span className="step-dot">{p.fatto ? <Check size={14}/> : i + 1}</span>
            <span className="step-label">{p.titolo}{p.saltato && <small>Saltato</small>}</span>
          </button>
        </li>)}
      </ol>
    </nav>

    <section className="guided-body" aria-live="polite">
      {passo.id === 'profilo' && (recipient ? <AnagraficaTab inline recipient={recipient} navigate={navigate} /> : <NuovoAssistito />)}
      {passo.id !== 'profilo' && passo.id !== 'bonus' && !recipient && <div className="inline-banner"><Heart size={18}/><span>Prima di questo passo aggiungi la persona che assisti.</span><button type="button" className="text-link" onClick={() => vaiAlPasso(0)}>Vai al passo 1</button></div>}
      {passo.id === 'salute' && recipient && <div className="profile-stack"><PatologieTab recipient={recipient} /><TerapieTab inline recipient={recipient} onExport={esporta} /></div>}
      {passo.id === 'documenti' && recipient && <DocumentiTab recipient={recipient} navigate={navigate} />}
      {passo.id === 'famiglia' && recipient && <CerchioTab inline recipient={recipient} />}
      {passo.id === 'bonus' && <PassoBonus stato={stato} recipient={recipient} onCarmelina={() => { segnaBonus(); navigate('ai'); }} onHome={() => { segnaBonus(); navigate('dashboard'); }} onGuida={() => { segnaBonus(); navigate('guide-104'); }} />}
      {exportError && <div role="alert" className="form-error">{exportError}</div>}
    </section>

    {passo.id !== 'bonus' && <footer className="guided-footer">
      <p className={`guided-status ${passo.fatto ? 'is-done' : ''}`} role="status">
        {passo.fatto ? <><Check size={17}/> Passo completato: puoi andare avanti.</> : <><CircleAlert size={17}/> <span><strong>Per andare avanti:</strong> {manca}</span></>}
      </p>
      <div className="guided-footer-actions">
        {indice > 0 ? <button type="button" className="btn btn-outline guided-back" onClick={indietro}><ArrowLeft size={16}/> Indietro</button> : <span />}
        {!passo.fatto && <button type="button" className="btn btn-link guided-skip" onClick={saltaPasso}>Salta per ora</button>}
        <button type="button" className="btn btn-primary guided-next" onClick={avanti} disabled={!passo.fatto}>Avanti <ArrowRight size={16}/></button>
      </div>
    </footer>}
  </div>;
}

// Passo 1 senza assistiti: un modulo breve, il resto si completa con l'anagrafica.
function NuovoAssistito() {
  const { addRecipient } = useCareData();
  const [form, setForm] = useState({ nickname: '', relationship: '', regione: '', anno_nascita: '', sesso: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await addRecipient(form); } catch (err) { setError(err.message || 'Salvataggio non riuscito.'); } finally { setBusy(false); }
  }
  return <form className="panel profile-tab simple-form" onSubmit={submit}>
    <div className="panel-heading"><div><span className="eyebrow">LA PERSONA CHE ASSISTI</span><h2>Iniziamo dal nome</h2></div></div>
    <div className="form-row">
      <label>Nome o soprannome<input autoFocus required maxLength={70} value={form.nickname} onChange={set('nickname')} placeholder="Per esempio: Papà" /></label>
      <label>Rapporto con te<input maxLength={70} value={form.relationship} onChange={set('relationship')} placeholder="Per esempio: Padre" /></label>
    </div>
    <div className="form-row">
      <label>Regione<select value={form.regione} onChange={set('regione')}><option value="">Non indicata</option>{REGIONI.map((r) => <option key={r}>{r}</option>)}</select></label>
      <label>Anno di nascita<input type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} value={form.anno_nascita} onChange={set('anno_nascita')} placeholder="1948" /></label>
      <label>Sesso <small>(per il ritratto)</small><select value={form.sesso} onChange={set('sesso')}><option value="">Non indicato</option>{SESSI_ASSISTITO.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
    </div>
    <p className="privacy-footnote"><ShieldAlert size={16}/> Prototipo: usa solo dati inventati.</p>
    {error && <div role="alert" className="form-error">{error}</div>}
    <div><button className="btn btn-primary" type="submit" disabled={busy}><Plus size={16}/> {busy ? 'Salvataggio…' : 'Aggiungi'}</button></div>
  </form>;
}

// Ultimo passo (UC-02 passo 4). La pagina "Bonus e diritti" (RF-11) non esiste ancora:
// per ora si passa la mano a Carmelina, che legge regione ed età dell'assistito.
function PassoBonus({ stato, recipient, onCarmelina, onHome, onGuida }) {
  const mancanti = stato.passi.filter((p) => p.id !== 'bonus' && !p.fatto);
  return <div className="panel profile-tab bonus-step">
    <span className="bonus-icon"><MessageCircle size={30} strokeWidth={1.5}/></span>
    <h2>{mancanti.length ? 'Ci sei quasi.' : 'Hai fatto tutto. Ottimo lavoro!'}</h2>
    <p>Chiedi a Carmelina quali aiuti possono spettare{recipient ? ` a ${recipient.nickname}` : ''}: per esempio <em>«Quali bonus spettano a un anziano non autosufficiente in {recipient?.regione || 'Campania'}?»</em></p>
    {mancanti.length > 0 && <p className="quiet">Più informazioni inserisci, più precise saranno le risposte. Mancano ancora: {mancanti.map((p) => p.titolo.toLowerCase()).join(', ')}.</p>}
    <div className="welcome-actions">
      <button type="button" className="btn btn-primary btn-lg" onClick={onCarmelina}>Chiedi a Carmelina <ArrowRight size={18}/></button>
      <button type="button" className="btn btn-outline" onClick={onGuida}>Tutorial Legge 104</button>
      <button type="button" className="btn btn-link" onClick={onHome}>Vai alla home</button>
    </div>
  </div>;
}
