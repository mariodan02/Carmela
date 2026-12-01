import { useState } from 'react';
import { ArrowRight, Send, ShieldAlert, Trash2, UserPlus, UsersRound } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useProfileData } from '../../context/ProfileDataContext.jsx';
import { PERMESSI, RAPPORTI } from '../../lib/profilo.js';

const STATI = { invitato: 'In attesa che accetti', attivo: 'Nella cerchia', rifiutato: 'Invito rifiutato', revocato: 'Accesso chiuso' };
const VUOTO = { nome: '', contatto: '', rapporto: '', permesso: 'lettura' };

// RF-04 / UC-06: più account seguono lo stesso assistito con permessi diversi.
// Solo il caregiver principale vede questa scheda (RecipientsPage). L'invito va
// all'account con quell'email; il permesso vale da quando il familiare accetta.
// inline (percorso guidato): il modulo d'invito è già aperto sotto l'elenco.
export default function CerchioTab({ recipient, inline = false }) {
  const { user } = useAuth();
  const { cerchio, invitaFamiliare, cambiaPermesso, rimuoviFamiliare } = useProfileData();
  const membri = cerchio.filter((m) => m.recipient_id === recipient.id && m.stato !== 'revocato');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [inviati, setInviati] = useState(0); // cambia a ogni invito: svuota il modulo aperto

  return <div className="panel profile-tab">
    <div className="panel-heading">
      <div><span className="eyebrow">CERCHIA FAMILIARE</span><h2>Chi si prende cura di {recipient.nickname}</h2></div>
      {!inline && <button className="btn btn-primary btn-sm" type="button" onClick={() => setOpen(true)}><UserPlus size={15}/> Invita un familiare</button>}
    </div>
    <ul className="item-list">
      <li className="item-row">
        <span className="letter-avatar avatar-shade-0">{(user.name || 'T').charAt(0).toUpperCase()}</span>
        <span className="item-main"><strong>{user.name} (tu)</strong><small>{user.role === 'patient' ? 'Il profilo è tuo · gestisci tu chi ti aiuta' : 'Caregiver principale · permesso completo'}</small></span>
      </li>
      {membri.map((m, i) => <li key={m.id} className="item-row">
        <span className={`letter-avatar avatar-shade-${(i + 1) % 4}`}>{m.nome.charAt(0).toUpperCase()}</span>
        <span className="item-main"><strong>{m.nome}{m.rapporto ? ` · ${m.rapporto}` : ''}</strong><small>{STATI[m.stato] || m.stato} · {m.contatto}</small></span>
        <span className="row-actions">
          <label className="visually-hidden" htmlFor={`perm-${m.id}`}>Permesso di {m.nome}</label>
          <select id={`perm-${m.id}`} className="compact-select" value={m.permesso} onChange={(e) => cambiaPermesso(m.id, e.target.value).catch((err) => setError(err.message))}>
            {PERMESSI.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <button className="icon-btn" type="button" aria-label={`Rimuovi ${m.nome} dalla cerchia`} onClick={() => rimuoviFamiliare(m.id).catch((err) => setError(err.message))}><Trash2 size={16}/></button>
        </span>
      </li>)}
    </ul>
    {inline && <section className="inline-form-box" aria-labelledby="nuovo-invito">
      <h3 id="nuovo-invito"><UserPlus size={16}/> {membri.length ? 'Invita un’altra persona' : 'Invita un familiare'}</h3>
      <p className="quiet">Serve il suo account Carmela da caregiver: troverà l’invito nella sua area e potrà accettarlo per seguire {recipient.nickname}.</p>
      <InvitoForm key={inviati} recipient={recipient} onSave={async (dati) => { await invitaFamiliare(recipient.id, dati); setInviati((n) => n + 1); }} />
      {inviati > 0 && <div className="form-success" role="status">Invito inviato.</div>}
    </section>}
    {!inline && !membri.length && <EmptyState icon={UsersRound} title="Non sei solo/a" description="Invita figli, nipoti o fratelli, ma anche l’infermiere che vi segue: ognuno con il proprio account e il permesso che scegli tu."
      action={<button className="btn btn-primary" type="button" onClick={() => setOpen(true)}><UserPlus size={16}/> Invita un familiare</button>} />}
    {error && <div role="alert" className="form-error">{error}</div>}
    {!inline && <dl className="permission-legend">{PERMESSI.map((p) => <div key={p.id}><dt>{p.label}</dt><dd>{p.hint}</dd></div>)}</dl>}
    {open && <InvitoModal recipient={recipient} onClose={() => setOpen(false)} onSave={async (dati) => { await invitaFamiliare(recipient.id, dati); setOpen(false); }} />}
  </div>;
}

function InvitoModal({ recipient, onClose, onSave }) {
  return <Modal title="Invita un familiare" subtitle={`Serve il suo account Carmela da caregiver: troverà l’invito nella sua area e potrà accettarlo per seguire ${recipient.nickname}.`} onClose={onClose}>
    <InvitoForm autoFocus recipient={recipient} onCancel={onClose} onSave={onSave} />
  </Modal>;
}

function InvitoForm({ recipient, onCancel, onSave, autoFocus = false }) {
  const [form, setForm] = useState(VUOTO);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await onSave(form); } catch (err) { setError(err.message || 'Invito non riuscito.'); } finally { setBusy(false); }
  }
  return <form className="simple-form" onSubmit={submit}>
      <label>Nome<input autoFocus={autoFocus} required maxLength={70} value={form.nome} onChange={set('nome')} placeholder="Per esempio: Luca" /></label>
      <label>Email del suo account Carmela<input required type="email" maxLength={120} value={form.contatto} onChange={set('contatto')} autoComplete="off" spellCheck={false} /></label>
      <label>Chi è per {recipient.nickname}<select value={form.rapporto} onChange={set('rapporto')}><option value="">Scegli…</option>{RAPPORTI.map((r) => <option key={r}>{r}</option>)}</select></label>
      <fieldset className="form-group"><legend>Cosa potrà fare</legend>
        {PERMESSI.map((p) => <label key={p.id} className="radio-card"><input type="radio" name="permesso" value={p.id} checked={form.permesso === p.id} onChange={set('permesso')} /><span><strong>{p.label}</strong><small>{p.hint}</small></span></label>)}
      </fieldset>
      <p className="privacy-footnote"><ShieldAlert size={16}/> Al primo accesso il familiare accetta termini, informativa e consenso ai dati sanitari.</p>
      {error && <div role="alert" className="form-error">{error}</div>}
      <div className="modal-actions">{onCancel && <button className="btn btn-outline" type="button" onClick={onCancel}>Annulla</button>}<button className="btn btn-primary" type="submit" disabled={busy}><Send size={15}/> {busy ? 'Invio…' : 'Invia invito'} <ArrowRight size={16}/></button></div>
    </form>;
}
