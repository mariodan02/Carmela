import { useRef, useState } from 'react';
import { CheckCircle2, Circle, Eye, FileText, LockKeyhole, Trash2, Upload } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useProfileData } from '../../context/ProfileDataContext.jsx';
import { checklistDocumenti, etichettaTipo, formatoBytes, MAX_BYTES, TIPI_DOCUMENTO } from '../../lib/profilo.js';

// RF-14: archivio cifrato diviso per tipo. RF-21: checklist di cosa manca. RF-38: delega.
export default function DocumentiTab({ recipient, navigate }) {
  const { documenti, caricaDocumento, apriDocumento, eliminaDocumento, profiloDi, archivioDisponibile } = useProfileData();
  const elenco = documenti.filter((d) => d.recipient_id === recipient.id);
  const checklist = checklistDocumenti(profiloDi(recipient.id), elenco);
  const [tipo, setTipo] = useState('');
  const [data, setData] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const fileRef = useRef(null);
  const formRef = useRef(null);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(''); setOk('');
    try {
      const doc = await caricaDocumento(recipient.id, { file, tipo, data_documento: data });
      setOk(`Documento cifrato e salvato: ${etichettaTipo(doc.tipo)}.`);
      setTipo(''); setData(''); setFile(null); if (fileRef.current) fileRef.current.value = '';
    } catch (err) { setError(err.message || 'Caricamento non riuscito.'); } finally { setBusy(false); }
  }

  async function apri(id) {
    setError('');
    try {
      const url = URL.createObjectURL(await apriDocumento(id));
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) { setError(err.message); }
  }

  function preparaCaricamento(t) {
    setTipo(t);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    fileRef.current?.focus();
  }

  return <div className="profile-stack">
    <div className="panel profile-tab">
      <div className="panel-heading"><div><span className="eyebrow">DOCUMENTI UTILI</span><h2>Cosa c’è e cosa manca</h2></div><span className="count-pill">{checklist.filter((c) => c.presente).length}/{checklist.length}</span></div>
      <p className="profile-description compact">Con i documenti Carmelina capisce a quali aiuti avete diritto.</p>
      <ul className="checklist">
        {checklist.map((c) => <li key={c.tipo} className={c.presente ? 'is-present' : ''}>
          {c.presente ? <CheckCircle2 size={19}/> : <Circle size={19}/>}
          <span><strong>{c.label}{c.obbligatoria && !c.presente ? ' · obbligatorio' : ''}</strong><small>{c.motivo}</small></span>
          {!c.presente && c.tipo === 'verbale_104' && navigate && <button type="button" className="text-link" onClick={() => navigate('guide-104')}>Come ottenerlo</button>}
          {!c.presente && archivioDisponibile && <button type="button" className="text-link" onClick={() => preparaCaricamento(c.tipo)}>Carica</button>}
        </li>)}
      </ul>
    </div>

    <div className="panel profile-tab">
      <div className="panel-heading"><div><span className="eyebrow">ARCHIVIO CIFRATO</span><h2>Documenti di {recipient.nickname}</h2></div><span className="subtle-pill"><LockKeyhole size={12}/> AES-256</span></div>
      {!archivioDisponibile ? <div className="inline-banner"><LockKeyhole size={18}/><span>Con un account reale l’archivio si attiva quando sarà pronta la cifratura sul server. Intanto puoi provarlo nella demo.</span></div> : <>
        <form ref={formRef} className="simple-form inline-form upload-form" onSubmit={submit}>
          <label>Tipo di documento<select required value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Scegli…</option>{TIPI_DOCUMENTO.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
          <label>Data del documento <small>(facoltativa)</small><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></label>
          <label className="span-2">File <small>(PDF, JPG o PNG fino a {formatoBytes(MAX_BYTES)})</small><input ref={fileRef} required type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
          {tipo && <p className="quiet small-note span-2">{TIPI_DOCUMENTO.find((t) => t.id === tipo)?.hint}</p>}
          <div className="span-2"><button className="btn btn-primary" type="submit" disabled={busy || !file || !tipo}><Upload size={16}/> {busy ? 'Cifratura…' : 'Cifra e carica'}</button></div>
        </form>
        {ok && <div className="form-success" role="status">{ok}</div>}
      </>}
      {error && <div role="alert" className="form-error">{error}</div>}
      {elenco.length ? <ul className="item-list">
        {elenco.map((d) => <li key={d.id} className="item-row">
          <span className="list-icon"><FileText size={18}/></span>
          <span className="item-main"><strong>{etichettaTipo(d.tipo)}</strong><small>{d.nome_file} · {formatoBytes(d.dimensione)}{d.data_documento ? ` · del ${new Date(d.data_documento).toLocaleDateString('it-IT')}` : ''} · caricato da {d.caricato_da}</small></span>
          <span className="row-actions">
            <button className="icon-btn" type="button" aria-label={`Apri ${d.nome_file}`} onClick={() => apri(d.id)}><Eye size={16}/></button>
            <button className="icon-btn" type="button" aria-label={`Elimina ${d.nome_file}`} onClick={() => eliminaDocumento(d.id)}><Trash2 size={16}/></button>
          </span>
        </li>)}
      </ul> : archivioDisponibile && <EmptyState icon={FileText} title="Archivio vuoto" description="Inizia dall’ISEE o dal verbale: sono i documenti che servono più spesso." />}
      <p className="privacy-footnote"><LockKeyhole size={16}/> Demo: i file sono cifrati nel browser e spariscono quando esci o ricarichi la pagina. Non caricare documenti reali.</p>
    </div>
  </div>;
}
