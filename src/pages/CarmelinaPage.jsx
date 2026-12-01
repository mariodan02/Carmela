import { useEffect, useRef, useState } from 'react';
import { BookOpen, Heart, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { demoAiResponse } from '../lib/demoData.js';
import { supabase } from '../lib/supabase.js';
import { useCareData } from '../context/CareDataContext.jsx';
import './CarmelinaPage.css';
import { blocchiRisposta } from '../lib/formattaRisposta.js';

// TEAM 3 — Testo della risposta reso come elementi React (mai come HTML): grassetti,
// elenchi, titoli e citazioni [n], che diventano badge collegati alla fonte n.
function Segmenti({ segmenti, fonti }) {
  return segmenti.map((s, i) => {
    if (s.tipo === 'grassetto') return <strong key={i}>{s.testo}</strong>;
    if (s.tipo === 'corsivo') return <em key={i}>{s.testo}</em>;
    if (s.tipo !== 'citazione') return <span key={i}>{s.testo}</span>;
    const fonte = fonti?.find((f) => f.n === s.n);
    if (!fonte) return null; // citazione di una fonte non mostrata: meglio niente che un link rotto
    return fonte.url
      ? <a key={i} className="cita-fonte" href={fonte.url} target="_blank" rel="noopener noreferrer" title={fonte.title}>{s.n}</a>
      : <span key={i} className="cita-fonte" title={fonte.title}>{s.n}</span>;
  });
}
function TestoRisposta({ testo, fonti }) {
  return <div className="message-text risposta-formattata">{blocchiRisposta(testo).map((b, i) => {
    if (b.tipo === 'titolo') return <p key={i} className="risposta-titolo"><Segmenti segmenti={b.segmenti} fonti={fonti}/></p>;
    if (b.tipo === 'elenco') return <ul key={i}>{b.voci.map((v, j) => <li key={j}><Segmenti segmenti={v} fonti={fonti}/></li>)}</ul>;
    return <p key={i}><Segmenti segmenti={b.segmenti} fonti={fonti}/></p>;
  })}</div>;
}
function ElencoFonti({ fonti }) {
  return <div className="fonti-risposta"><p className="fonti-titolo"><BookOpen size={14}/> Fonti</p><ol>{fonti.map((f, i) =>
    <li key={f.id ?? i} value={f.n ?? i + 1}>{f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer">{f.title}</a> : <span>{f.title}</span>}</li>)}</ol></div>;
}

// TEAM 3 owns /api/chat and retrieval. TEAM 1 owns only the view.
// Local demo replies must NEVER be presented as live AI or real RAG.
const suggested = [
  'Dove trovo informazioni sulla Legge 104?',
  'Come posso organizzare gli impegni?',
  'Dove cercare servizi di assistenza?',
];

// inPanel: Carmelina dentro il riquadro in basso a destra, disponibile da ogni pagina (RF-09).
export default function CarmelinaPage({ onClose }) {
  const { user, isLiveMode } = useAuth();
  const [messages,setMessages] = useState([]);
  const [draft,setDraft] = useState('');
  const [busy,setBusy] = useState(false);
  // TEAM 3 — Per chi è la domanda: null = per me, altrimenti l'id di un assistito. Al server va
  // solo l'id: il profilo lo legge lui da Supabase (RLS), mai dal browser.
  const { recipients } = useCareData();
  const [perChi,setPerChi] = useState(null);
  useEffect(() => { if(perChi && !recipients.some(r=>r.id===perChi)) setPerChi(null); },[recipients,perChi]);
  const endRef = useRef(null);
  useEffect(() => { if(messages.length>1) endRef.current?.scrollIntoView({ block:'end' }); },[messages,busy]);
  async function send(text=draft) {
    const question=text.trim();
    if(!question || busy)return;
    if(question.length>1200) return;
    setDraft('');
    const assistito=recipients.find(r=>r.id===perChi);
    setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'user',text:question,sources:[],perNome:assistito?.nickname}]);
    setBusy(true);
    try {
      if(!isLiveMode) {
        // Explicit demo stub: never infer a medical answer from personal information.
        setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'assistant',text:demoAiResponse.reply,sources:demoAiResponse.sources,demo:true}]);
      } else {
        const {data:{session}}=await supabase.auth.getSession();
        if(!session?.access_token) throw new Error('Sessione non disponibile. Accedi nuovamente.');
        const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify(assistito?{question,recipient_id:assistito.id}:{question})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||'Carmelina non è disponibile.');
        setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'assistant',text:data.reply,sources:data.sources||[]}]);
      }
    } catch (e) {
      setMessages(prev=>[...prev,{id:crypto.randomUUID(),role:'assistant',text:`Non riesco a risponderti ora: ${e.message}`,sources:[]}]);
    } finally {setBusy(false);}
  }
  return (
    <div className="assistant-shell">
      <header className="assistant-topline">
        <div><h2>Carmelina</h2><p>{user.isDemo ? 'Risposte di esempio' : 'Assistente virtuale'}</p></div>
        <button type="button" className="btn btn-outline" onClick={onClose}><X size={18} aria-hidden="true" /> Chiudi</button>
      </header>
      <div className="assistant-history" role="log" aria-label="Conversazione con Carmelina">
        {messages.length === 0 && (
          <div className="assistant-intro">
            <h3>Come posso aiutarti?</h3>
            <p>Chiedimi informazioni su servizi e agevolazioni.</p>
            <div className="care-section">
              <h4 className="care-section-title">Puoi chiedere per esempio</h4>
              <div className="suggestion-row care-disclosure-content">
                {suggested.map((question) => (
                  <button type="button" className="btn btn-outline" key={question}
                    onClick={() => send(question)} disabled={busy}>{question}</button>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="assistant-messages">
          {messages.map((message) => (
            <div key={message.id} className={`assistant-message ${message.role === 'user' ? 'message-user' : 'message-ai'}`}>
              {message.role === 'assistant' && <span className="message-icon"><Heart size={16} aria-hidden="true" /></span>}
              <div className="message-stack">
                {message.role === 'assistant'
                  ? <TestoRisposta testo={message.text} fonti={message.sources} />
                  : <div className="message-text">{message.text}</div>}
                {message.perNome && <small className="message-for">Per {message.perNome}</small>}
                {message.sources?.length > 0 && <ElencoFonti fonti={message.sources} />}
                {message.demo && <span className="simulated-label">Risposta di esempio</span>}
              </div>
            </div>
          ))}
          {busy && <p className="message-text">Sto cercando le informazioni…</p>}
          <div ref={endRef} />
        </div>
      </div>
      <div className="assistant-compose-area">
        {recipients.length > 0 && (
          <label className="care-picker assistant-picker">
            <span>Per chi è la domanda?</span>
            <select value={perChi || ''} onChange={(event) => setPerChi(event.target.value || null)} disabled={busy}>
              <option value="">Per me</option>
              {recipients.map((person) => <option value={person.id} key={person.id}>Per {person.nickname}</option>)}
            </select>
          </label>
        )}
        <form className="assistant-compose" onSubmit={(event) => { event.preventDefault(); send(); }}>
          <input aria-label="Scrivi una domanda" placeholder="Scrivi una domanda…" maxLength={1200}
            value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={busy || !draft.trim()}>Invia</button>
        </form>
        <p className="assistant-warning">
          <ShieldAlert size={17} aria-hidden="true" /> Non inserire dati personali. Per diagnosi e terapie rivolgiti al medico.
        </p>
      </div>
    </div>
  );
}
