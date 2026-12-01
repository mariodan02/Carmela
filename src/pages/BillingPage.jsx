import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, CreditCard, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../lib/supabase.js';
import PageHeader from '../components/ui/PageHeader.jsx';

// Cosa include l'abbonamento (SRS: le famiglie usano Carmela gratis, i professionisti
// pagano per essere presenti; solo i profili verificati sono visibili).
const INCLUSI = [
  ['Scheda pubblica', 'Foto, specializzazione, contatti, sito e social.'],
  ['Verifica dell’Ordine', 'Il bollino “verificato” che dà fiducia alle famiglie.'],
  ['Visibilità sul territorio', 'Compari nella ricerca per regione, provincia e professione.'],
  ['Richieste di contatto', 'Le famiglie ti scrivono direttamente dalla tua scheda.'],
];

// TEAM 4: test-only server checkout. Never mark subscription paid from the return URL.
export default function BillingPage() {
  const {user,isLiveMode} = useAuth();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function checkout() {
    setMessage('');setBusy(true);
    try {
      if(!isLiveMode)throw new Error('Il checkout non è disponibile nella demo.');
      if(user.role!=='professional')throw new Error('Funzione riservata ai professionisti autorizzati.');
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error('Effettua il login.');
      const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({plan:'pro_monthly'})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||'Checkout non disponibile');
      window.location.assign(data.url);
    } catch(e) {setMessage(e.message);} finally {setBusy(false);}
  }
  return <div className="screen-enter"><PageHeader eyebrow="PER I PROFESSIONISTI" title="Abbonamento Carmela Pro" description="Per le famiglie Carmela è gratuita. Il professionista paga un abbonamento per essere presente sulla piattaforma e farsi trovare da chi ha bisogno."/>
    <div className="inline-banner"><ShieldAlert size={18}/><span>Fase di anteprima: il pagamento è <strong>solo di prova</strong> e non attiva ancora l’abbonamento. Per ora tutte le funzioni sono aperte.</span></div>
    <div className="billing-layout">
      <div className="billing-story">
        <span className="benefit-icon benefit-sage"><CreditCard size={26}/></span>
        <h2>Cosa ottieni con l’abbonamento</h2>
        <p>Non è un “livello in più”: l’abbonamento è ciò che rende la tua scheda pubblica e ti mette in contatto con le famiglie della tua zona.</p>
        <ol className="billing-steps">
          <li><strong>Scegli il piano</strong> e compila la tua scheda nell’Area professionista.</li>
          <li><strong>Il team Carmela verifica</strong> la tua iscrizione all’Ordine o all’Albo.</li>
          <li><strong>La scheda diventa visibile</strong> alle famiglie nella ricerca Professionisti.</li>
        </ol>
      </div>
      <div className="panel plan-card">
        <span className="eyebrow">PIANO MENSILE</span>
        <h2>Carmela Pro</h2>
        <p className="plan-price">Prezzo <em>da definire</em></p>
        <p>Il prezzo verrà fissato dopo i colloqui con i primi professionisti e partner.</p>
        <div className="plan-benefits">
          {INCLUSI.map(([titolo, testo]) => <span key={titolo}><CheckCircle2 size={18}/><span><strong>{titolo}</strong><small>{testo}</small></span></span>)}
          <span className="is-later"><Clock3 size={18}/><span><strong>In arrivo: community</strong><small>Rispondere alle domande dei caregiver.</small></span></span>
        </div>
        <button className="btn btn-primary btn-block" type="button" onClick={checkout} disabled={busy}>{busy?'Apertura…':'Prova il pagamento (test)'} <ArrowRight size={17}/></button>
        {message && <div className="form-error" role="status">{message}</div>}
        <small>Nessun addebito reale in questa fase.</small>
      </div>
    </div>
  </div>;
}
