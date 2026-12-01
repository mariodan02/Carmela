import { useState } from 'react';
import { Plus, Stethoscope, Trash2 } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useCareData } from '../../context/CareDataContext.jsx';
import { useProfileData } from '../../context/ProfileDataContext.jsx';

const VUOTO = { nome: '', data_diagnosi: '', note: '' };

// Entità "Patologia" (SRS 2.4): assistito, patologia, data diagnosi.
export default function PatologieTab({ recipient }) {
  const { patologie, aggiungiPatologia, rimuoviPatologia } = useProfileData();
  const modificabile = useCareData().puoSu(recipient.id, 'completo');
  const elenco = patologie.filter((p) => p.recipient_id === recipient.id);
  const [form, setForm] = useState(VUOTO);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await aggiungiPatologia(recipient.id, form); setForm(VUOTO); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return <div className="panel profile-tab">
    <div className="panel-heading"><div><span className="eyebrow">PATOLOGIE</span><h2>Di cosa soffre {recipient.nickname}</h2></div><span className="count-pill">{elenco.length}</span></div>
    {modificabile && !elenco.length && <div className="inline-banner warn-banner required-banner" role="note"><Stethoscope size={18}/><span><strong>Obbligatorio:</strong> inserisci almeno una patologia.</span></div>}
    {elenco.length ? <ul className="item-list">
      {elenco.map((p) => <li key={p.id} className="item-row">
        <span className="list-icon"><Stethoscope size={18}/></span>
        <span className="item-main"><strong>{p.nome}</strong><small>{p.data_diagnosi ? `Diagnosi: ${new Date(p.data_diagnosi).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}` : 'Data della diagnosi non indicata'}{p.note ? ` · ${p.note}` : ''}</small></span>
        {modificabile && <button className="icon-btn" type="button" aria-label={`Elimina ${p.nome}`} disabled={elenco.length === 1}
          title={elenco.length === 1 ? 'Serve almeno una patologia: aggiungine un’altra prima di eliminare questa.' : undefined}
          onClick={() => rimuoviPatologia(p.id).catch((err) => setError(err.message))}><Trash2 size={17}/></button>}
      </li>)}
    </ul> : <EmptyState icon={Stethoscope} title="Nessuna patologia" description="Con le patologie Carmelina capisce a quali aiuti avete diritto." />}
    {modificabile && <form className="simple-form inline-form" onSubmit={submit}>
      <label>Patologia <small>(almeno una è obbligatoria)</small><input required maxLength={120} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Per esempio: Diabete di tipo 2" /></label>
      <label>Da quando <small>(facoltativo)</small><input type="month" value={form.data_diagnosi.slice(0, 7)} onChange={(e) => setForm({ ...form, data_diagnosi: e.target.value ? `${e.target.value}-01` : '' })} /></label>
      <label className="span-2">Note <small>(facoltative)</small><input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      <div className="span-2"><button className="btn btn-subtle" type="submit" disabled={busy}><Plus size={16}/> Aggiungi patologia</button></div>
    </form>}
    {error && <div role="alert" className="form-error">{error}</div>}
  </div>;
}
