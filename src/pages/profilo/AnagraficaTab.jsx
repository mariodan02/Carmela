import { useState } from 'react';
import { ArrowRight, BookOpen, Pencil, ShieldAlert } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import { useCareData } from '../../context/CareDataContext.jsx';
import { useProfileData } from '../../context/ProfileDataContext.jsx';
import { REGIONI } from '../../../shared/regioni.js';
import { CAPACITA, CONVIVENZA, LEGGE_104, normalizzaProfilo } from '../../lib/profilo.js';
import { SESSI_ASSISTITO } from '../../lib/avatar.js';

const label = (elenco, id) => elenco.find((e) => e.id === id)?.label;
const euro = (v) => v == null ? null : Number(v).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

// RF-03: anagrafica con codice fiscale, età, regione e città, rapporto, medico di base,
// ISEE e riconoscimenti già ottenuti. RF-05/RF-38: capacità di dare il consenso.
// Nel percorso guidato (inline) il modulo è già aperto e si scrive subito;
// nella scheda dell'assistito si legge e si apre con "Modifica".
export default function AnagraficaTab({ recipient, navigate, inline = false }) {
  const { updateRecipient, puoSu, relazioneDi } = useCareData();
  // Per il paziente il profilo è il suo: niente "rapporto con te".
  const perSe = relazioneDi(recipient.id) === 'se stesso';
  const { profiloDi, salvaProfilo } = useProfileData();
  const modificabile = puoSu(recipient.id, 'completo');
  const profilo = profiloDi(recipient.id);
  const [open, setOpen] = useState(false);
  const [salvato, setSalvato] = useState(false);
  const salva = async (base, extra) => { normalizzaProfilo(extra); await updateRecipient(recipient.id, base); await salvaProfilo(recipient.id, extra); };

  const riconoscimenti = [
    profilo.legge104 !== 'no' && `Legge 104: ${label(LEGGE_104, profilo.legge104).toLowerCase()}`,
    profilo.invalidita_percentuale != null && `Invalidità civile ${profilo.invalidita_percentuale}%`,
    profilo.accompagnamento && 'Indennità di accompagnamento',
  ].filter(Boolean);

  const fatti = [
    ['Nome o soprannome', recipient.nickname],
    !perSe && ['Rapporto con te', recipient.relationship],
    ['Sesso', SESSI_ASSISTITO.find((s) => s.id === recipient.sesso)?.label || null],
    ['Età', recipient.anno_nascita ? `${new Date().getFullYear() - recipient.anno_nascita} anni circa (nato/a nel ${recipient.anno_nascita})` : null],
    ['Dove vive', [profilo.comune, recipient.regione].filter(Boolean).join(', ') || null],
    ['Con chi vive', profilo.convivenza ? label(CONVIVENZA, profilo.convivenza) : null],
    ['Codice fiscale', profilo.codice_fiscale ? `${profilo.codice_fiscale.slice(0, 6)}••••••••••` : null],
    ['Medico di base', [profilo.medico_base, profilo.medico_telefono && `tel. ${profilo.medico_telefono}`, profilo.medico_email].filter(Boolean).join(' · ') || null],
    ['ISEE', profilo.isee_valore != null ? `${euro(profilo.isee_valore)}${profilo.isee_anno ? ` (${profilo.isee_anno})` : ''}` : null],
    ['Decide da sola/o?', profilo.capacita ? label(CAPACITA, profilo.capacita) : null],
    ['Riconoscimenti', riconoscimenti.length ? riconoscimenti.join(' · ') : 'Nessuno indicato'],
  ];

  if (inline && modificabile) return <div className="panel profile-tab">
    <div className="panel-heading">
      <div><span className="eyebrow">ANAGRAFICA</span><h2>Chi è {recipient.nickname}</h2><p className="quiet">Compila quello che sai: puoi completare dopo.</p></div>
    </div>
    <AnagraficaForm recipient={recipient} profilo={profilo} perSe={perSe} submitLabel="Salva"
      onChange={() => setSalvato(false)} onSave={async (base, extra) => { await salva(base, extra); setSalvato(true); }} />
    {salvato && <div className="form-success" role="status">Dati salvati. Puoi andare avanti.</div>}
  </div>;

  return <div className="panel profile-tab">
    <div className="panel-heading">
      <div><span className="eyebrow">ANAGRAFICA</span><h2>Chi è {recipient.nickname}</h2></div>
      {modificabile && <button className="btn btn-outline btn-sm" type="button" onClick={() => setOpen(true)}><Pencil size={15}/> Modifica</button>}
    </div>
    <dl className="facts-grid">
      {fatti.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={v ? '' : 'is-empty'}>{v || 'Da compilare'}</dd></div>)}
    </dl>
    {navigate && ['no', 'in_corso'].includes(profilo.legge104) && <div className="inline-banner guide-link-banner"><BookOpen size={18}/>
      <span>{profilo.legge104 === 'in_corso' ? 'Domanda della Legge 104 in corso: controlla i prossimi passi.' : 'La Legge 104 non è ancora riconosciuta: ecco come si chiede, passo per passo.'}</span>
      <button type="button" className="btn btn-subtle btn-sm" onClick={() => navigate('guide-104')}>Tutorial Legge 104 <ArrowRight size={15}/></button></div>}
    {profilo.capacita === 'non_autonomo' && <div className="inline-banner warn-banner"><ShieldAlert size={18}/><span>Rappresenti {recipient.nickname}: carica la nomina o la delega nella scheda <strong>Documenti</strong>.</span></div>}
    {open && <AnagraficaModal recipient={recipient} profilo={profilo} perSe={perSe} onClose={() => setOpen(false)}
      onSave={async (base, extra) => { await salva(base, extra); setOpen(false); }} />}
  </div>;
}

function AnagraficaModal({ recipient, profilo, perSe, onClose, onSave }) {
  return <Modal title="Anagrafica" subtitle="Compila quello che sai: puoi completare dopo." onClose={onClose}>
    <AnagraficaForm autoFocus recipient={recipient} profilo={profilo} perSe={perSe} onCancel={onClose} onSave={onSave} />
  </Modal>;
}

function AnagraficaForm({ recipient, profilo, perSe, onSave, onCancel, onChange, autoFocus = false, submitLabel = 'Salva' }) {
  const [base, setBase] = useState({
    nickname: recipient.nickname || '', relationship: recipient.relationship || '',
    regione: recipient.regione || '', anno_nascita: recipient.anno_nascita ?? '', sesso: recipient.sesso || '',
  });
  const [extra, setExtra] = useState({
    ...profilo, isee_valore: profilo.isee_valore ?? '', isee_anno: profilo.isee_anno ?? '',
    invalidita_percentuale: profilo.invalidita_percentuale ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const b = (k) => (e) => { onChange?.(); setBase({ ...base, [k]: e.target.value }); };
  const x = (k) => (e) => { onChange?.(); setExtra({ ...extra, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); };

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await onSave(base, extra); } catch (err) { setError(err.message || 'Salvataggio non riuscito.'); } finally { setBusy(false); }
  }

  return <form className="simple-form" onSubmit={submit}>
      <fieldset className="form-group"><legend>Chi è</legend>
        <label>Nome o soprannome<input autoFocus={autoFocus} required maxLength={70} value={base.nickname} onChange={b('nickname')} /></label>
        {!perSe && <label>Rapporto con te<input maxLength={70} value={base.relationship} onChange={b('relationship')} placeholder="Per esempio: Padre" /></label>}
        <div className="form-row">
          <label>Anno di nascita<input type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} value={base.anno_nascita} onChange={b('anno_nascita')} /></label>
          <label>Sesso <small>(per il ritratto)</small><select value={base.sesso} onChange={b('sesso')}><option value="">Non indicato</option>{SESSI_ASSISTITO.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        </div>
        <label>Codice fiscale <small>(serve per le pratiche; resta nel profilo)</small><input maxLength={16} value={extra.codice_fiscale} onChange={(e) => { onChange?.(); setExtra({ ...extra, codice_fiscale: e.target.value.toUpperCase() }); }} autoComplete="off" spellCheck={false} /></label>
      </fieldset>
      <fieldset className="form-group"><legend>Dove vive</legend>
        <label>Regione<select value={base.regione} onChange={b('regione')}><option value="">Non indicata</option>{REGIONI.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Comune<input maxLength={80} value={extra.comune} onChange={x('comune')} placeholder="Per esempio: Caserta" /></label>
        <label>Con chi vive<select value={extra.convivenza} onChange={x('convivenza')}>{CONVIVENZA.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      </fieldset>
      <fieldset className="form-group"><legend>Salute e pratiche</legend>
        <label>Medico di base<input maxLength={90} value={extra.medico_base} onChange={x('medico_base')} placeholder="Per esempio: Dott. Rossi" /></label>
        <div className="form-row">
          <label>Telefono del medico<input type="tel" inputMode="tel" maxLength={20} value={extra.medico_telefono} onChange={x('medico_telefono')} placeholder="0823 123456" /></label>
          <label>Email del medico <small>(facoltativa)</small><input type="email" maxLength={120} value={extra.medico_email} onChange={x('medico_email')} placeholder="studio@esempio.it" /></label>
        </div>
        <div className="form-row">
          <label>ISEE (€)<input inputMode="decimal" value={extra.isee_valore} onChange={x('isee_valore')} placeholder="14200" /></label>
          <label>Anno ISEE<input type="number" inputMode="numeric" value={extra.isee_anno} onChange={x('isee_anno')} placeholder={String(new Date().getFullYear())} /></label>
        </div>
        <label>Legge 104<select value={extra.legge104} onChange={x('legge104')}>{LEGGE_104.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
        <label>Invalidità civile riconosciuta (%) <small>(lascia vuoto se non c’è)</small><input type="number" min={0} max={100} value={extra.invalidita_percentuale} onChange={x('invalidita_percentuale')} /></label>
        <label className="check-label"><input type="checkbox" checked={extra.accompagnamento} onChange={x('accompagnamento')} /> Riceve l’indennità di accompagnamento</label>
      </fieldset>
      <fieldset className="form-group"><legend>La persona può capire e decidere da sola?</legend>
        {CAPACITA.map((c) => <label key={c.id} className="radio-card"><input type="radio" name="capacita" value={c.id} checked={extra.capacita === c.id} onChange={x('capacita')} /><span><strong>{c.label}</strong><small>{c.hint}</small></span></label>)}
      </fieldset>
      <p className="privacy-footnote"><ShieldAlert size={16}/> Prototipo: usa solo dati inventati.</p>
      {error && <div role="alert" className="form-error">{error}</div>}
      <div className="modal-actions">{onCancel && <button className="btn btn-outline" type="button" onClick={onCancel}>Annulla</button>}<button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Salvataggio…' : submitLabel} <ArrowRight size={16}/></button></div>
    </form>;
}
