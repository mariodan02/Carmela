import { useState } from 'react';
import { ArrowRight, Clock3, FileDown, Pencil, Pill, Plus, ScanBarcode, Search, ShieldAlert, Trash2 } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useCareData } from '../../context/CareDataContext.jsx';
import { useProfileData } from '../../context/ProfileDataContext.jsx';
import { cercaFarmaci, estraiAic, trovaPerAic } from '../../lib/farmaci.js';
import BarcodeScanner from './BarcodeScanner.jsx';

const VUOTO = { farmaco: '', principio_attivo: '', aic: '', dose: '', orari: '', indicazione: '', note: '' };

// RF-13: farmaci con ricerca nel database, inserimento manuale, dose e orari.
// RF-19: scansione del codice a barre. RF-17: esportazione per il medico.
// inline (percorso guidato): il modulo per aggiungere un farmaco è già aperto sotto l'elenco.
export default function TerapieTab({ recipient, onExport, inline = false }) {
  const { terapie, aggiungiTerapia, modificaTerapia, rimuoviTerapia } = useProfileData();
  const modificabile = useCareData().puoSu(recipient.id, 'terapie');
  const elenco = terapie.filter((t) => t.recipient_id === recipient.id);
  const [modal, setModal] = useState(null); // null | { terapia?: object }
  const [error, setError] = useState('');
  const [nuovo, setNuovo] = useState(0); // cambia a ogni farmaco salvato: svuota il modulo aperto
  const aperto = inline && modificabile;

  return <div className="panel profile-tab">
    <div className="panel-heading">
      <div><span className="eyebrow">TERAPIE E FARMACI</span><h2>Cosa prende {recipient.nickname}</h2></div>
      <div className="heading-actions">
        <button className="btn btn-outline btn-sm" type="button" onClick={onExport} disabled={!elenco.length}><FileDown size={15}/> Esporta per il medico</button>
        {modificabile && !aperto && <button className="btn btn-primary btn-sm" type="button" onClick={() => setModal({})}><Plus size={15}/> Aggiungi farmaco</button>}
      </div>
    </div>
    {elenco.length ? <ul className="item-list">
      {elenco.map((t) => <li key={t.id} className="item-row">
        <span className="list-icon"><Pill size={18}/></span>
        <span className="item-main">
          <strong>{t.farmaco}</strong>
          <small>{[t.dose, t.principio_attivo, t.indicazione].filter(Boolean).join(' · ')}</small>
          <span className="time-chips">{t.orari.map((o) => <span key={o} className="time-chip"><Clock3 size={12}/>{o}</span>)}</span>
          {t.note && <small>{t.note}</small>}
        </span>
        {modificabile && <span className="row-actions">
          <button className="icon-btn" type="button" aria-label={`Modifica ${t.farmaco}`} onClick={() => setModal({ terapia: t })}><Pencil size={16}/></button>
          <button className="icon-btn" type="button" aria-label={`Elimina ${t.farmaco}`} onClick={() => rimuoviTerapia(t.id).catch((e) => setError(e.message))}><Trash2 size={16}/></button>
        </span>}
      </li>)}
    </ul> : !aperto && <EmptyState icon={Pill} title="Nessun farmaco" description="Aggiungi i farmaci: li ritrovi ogni giorno nei promemoria e puoi stampare l’elenco per il medico." />}
    {aperto && <section className="inline-form-box" aria-labelledby="nuovo-farmaco">
      <h3 id="nuovo-farmaco"><Plus size={16}/> {elenco.length ? 'Aggiungi un altro farmaco' : 'Aggiungi un farmaco'} <small>(facoltativo)</small></h3>
      <p className="quiet">Cerca il nome, inquadra la confezione o scrivilo tu.</p>
      <TerapiaForm key={nuovo} onSave={async (dati) => { await aggiungiTerapia(recipient.id, dati); setNuovo((n) => n + 1); }} />
      {nuovo > 0 && <div className="form-success" role="status">Farmaco aggiunto all’elenco.</div>}
    </section>}
    {error && <div role="alert" className="form-error">{error}</div>}
    <p className="privacy-footnote"><ShieldAlert size={16}/> Carmela non suggerisce dosi né sostituzioni: segui sempre le indicazioni del medico.</p>
    {modal && <TerapiaModal terapia={modal.terapia} onClose={() => setModal(null)} onSave={async (dati) => {
      if (modal.terapia) await modificaTerapia(modal.terapia.id, dati); else await aggiungiTerapia(recipient.id, dati);
      setModal(null);
    }} />}
  </div>;
}

function TerapiaModal({ terapia, onClose, onSave }) {
  return <Modal title={terapia ? 'Modifica farmaco' : 'Aggiungi un farmaco'} subtitle="Cerca il nome, inquadra la confezione o scrivilo tu." onClose={onClose}>
    <TerapiaForm terapia={terapia} onCancel={onClose} onSave={onSave} autoFocus />
  </Modal>;
}

function TerapiaForm({ terapia, onCancel, onSave, autoFocus = false }) {
  const [form, setForm] = useState(terapia ? { ...terapia, aic: terapia.aic || '', orari: terapia.orari.join(', ') } : VUOTO);
  const [modo, setModo] = useState(terapia ? 'manuale' : 'cerca'); // cerca | scansiona | manuale
  const [query, setQuery] = useState('');
  const [avviso, setAvviso] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const risultati = cercaFarmaci(query);
  const scelto = Boolean(form.farmaco);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function scegli(f) {
    setForm({ ...form, farmaco: f.nome, principio_attivo: f.principio_attivo, aic: f.aic });
    setAvviso(''); setModo('manuale');
  }
  function daCodice(raw) {
    const aic = estraiAic(raw);
    if (!aic) { setAvviso('Non riconosco questo codice. Prova a cercare il farmaco per nome.'); setModo('cerca'); return; }
    const f = trovaPerAic(aic);
    if (f) { scegli(f); return; }
    setForm({ ...form, aic }); setModo('manuale');
    setAvviso(`Codice ${aic} letto, ma il farmaco non è nell’elenco della demo: scrivi il nome a mano.`);
  }
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await onSave(form); } catch (err) { setError(err.message || 'Salvataggio non riuscito.'); } finally { setBusy(false); }
  }

  return <>
    {!terapia && <div className="segmented segmented-block" role="group" aria-label="Come vuoi inserire il farmaco">
      <button type="button" className={modo === 'cerca' ? 'selected' : ''} aria-pressed={modo === 'cerca'} onClick={() => setModo('cerca')}><Search size={14}/> Cerca</button>
      <button type="button" className={modo === 'scansiona' ? 'selected' : ''} aria-pressed={modo === 'scansiona'} onClick={() => setModo('scansiona')}><ScanBarcode size={14}/> Scansiona</button>
      <button type="button" className={modo === 'manuale' ? 'selected' : ''} aria-pressed={modo === 'manuale'} onClick={() => setModo('manuale')}><Pencil size={14}/> A mano</button>
    </div>}
    {avviso && <div className="inline-banner" role="status"><ScanBarcode size={18}/><span>{avviso}</span></div>}

    {modo === 'cerca' && <div className="simple-form">
      <label>Nome o principio attivo<input autoFocus={autoFocus} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Per esempio: metformina" /></label>
      {query.trim().length >= 2 && (risultati.length ? <ul className="search-results">
        {risultati.map((f) => <li key={f.aic}><button type="button" onClick={() => scegli(f)}><strong>{f.nome}</strong><small>{f.principio_attivo}</small></button></li>)}
      </ul> : <p className="quiet">Nessun risultato nell’elenco della demo. <button type="button" className="text-link" onClick={() => { setForm({ ...form, farmaco: query.trim() }); setModo('manuale'); }}>Inseriscilo a mano</button></p>)}
      <p className="quiet small-note">Elenco ridotto di esempio: in produzione si usa il database AIFA.</p>
    </div>}

    {modo === 'scansiona' && <BarcodeScanner onCode={daCodice} />}

    {modo === 'manuale' && <form className="simple-form" onSubmit={submit}>
      <label>Farmaco<input autoFocus={Boolean(terapia)} required maxLength={120} value={form.farmaco} onChange={set('farmaco')} placeholder="Nome sulla confezione" /></label>
      {scelto && (form.principio_attivo || form.aic) && <p className="quiet small-note">{[form.principio_attivo, form.aic && `AIC ${form.aic}`].filter(Boolean).join(' · ')}</p>}
      <div className="form-row">
        <label>Dose<input required maxLength={60} value={form.dose} onChange={set('dose')} placeholder="1 compressa" /></label>
        <label>Orari<input required value={form.orari} onChange={set('orari')} placeholder="08:00, 20:00" /></label>
      </div>
      <label>A cosa serve <small>(facoltativo)</small><input maxLength={120} value={form.indicazione} onChange={set('indicazione')} placeholder="Per esempio: pressione" /></label>
      <label>Note <small>(facoltative)</small><input maxLength={300} value={form.note} onChange={set('note')} placeholder="Per esempio: dopo i pasti" /></label>
      {error && <div role="alert" className="form-error">{error}</div>}
      <div className="modal-actions">{onCancel && <button className="btn btn-outline" type="button" onClick={onCancel}>Annulla</button>}<button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Salvataggio…' : 'Salva farmaco'} <ArrowRight size={16}/></button></div>
    </form>}
  </>;
}
