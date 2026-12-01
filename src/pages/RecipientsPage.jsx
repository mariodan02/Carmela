import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { CollegamentiSezione } from './ConnectionsPage.jsx';
import { ArrowRight, CalendarRange, FileDown, FileText, Heart, IdCard, Link2, LockKeyhole, Mail, Phone, Pill, Plus, ShieldAlert, Stethoscope, UsersRound } from 'lucide-react';
import { useCareData } from '../context/CareDataContext.jsx';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import RecipientPicker from '../components/ui/RecipientPicker.jsx';
import Modal from '../components/Modal.jsx';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import { avatarAssistito, SESSI_ASSISTITO } from '../lib/avatar.js';
import { REGIONI } from '../../shared/regioni.js';
import { checklistDocumenti, completezzaAnagrafica } from '../lib/profilo.js';
import { ETICHETTE_ACCESSO } from '../lib/accesso.js';
import { esportaPerMedico } from '../lib/esporta.js';
import AnagraficaTab from './profilo/AnagraficaTab.jsx';
import PatologieTab from './profilo/PatologieTab.jsx';
import TerapieTab from './profilo/TerapieTab.jsx';
import DocumentiTab from './profilo/DocumentiTab.jsx';
import CerchioTab from './profilo/CerchioTab.jsx';
import RegistroSettimanale from '../components/RegistroSettimanale.jsx';
import './profilo/profilo.css';

const FORM_VUOTO = { nickname: '', relationship: '', regione: '', anno_nascita: '', sesso: '' };

// Scheda "Registro": la settimana dell'assistito (chi ha fatto cosa e quando), come
// nello schizzo di Mario. Le azioni portano alle Attività del giorno o allo storico.
function RegistroTab({ recipient, navigate, onScheda }) {
  const { puoSu } = useCareData();
  return <RegistroSettimanale recipient={recipient} puoRegistrare={puoSu(recipient.id, 'terapie')}
    onNuovaVoce={() => navigate('tasks', recipient.id)} onApriGiorno={() => navigate('tasks', recipient.id)}
    onVediStorico={() => navigate('history', recipient.id)} onInvita={() => onScheda('cerchio')} navigate={navigate} />;
}

export const SCHEDE = [
  { id: 'anagrafica', label: 'Dati personali', icon: IdCard, Component: AnagraficaTab },
  { id: 'registro', label: 'Registro', icon: CalendarRange, Component: RegistroTab },
  { id: 'patologie', label: 'Condizioni di salute', icon: Stethoscope, Component: PatologieTab },
  { id: 'terapie', label: 'Farmaci', icon: Pill, Component: TerapieTab },
  { id: 'documenti', label: 'Documenti', icon: FileText, Component: DocumentiTab },
  { id: 'cerchio', label: 'Familiari e aiuti', icon: UsersRound, Component: CerchioTab },
];

/** RNF-32: un solo "prossimo passo", nell'ordine del percorso guidato (RF-08). */
function prossimoPasso({ recipient, profilo, patologie, terapie, documenti, cerchio }) {
  const { compilati, totale } = completezzaAnagrafica(recipient, profilo);
  const mancanti = checklistDocumenti(profilo, documenti).filter((c) => !c.presente);
  if (compilati < 3) return { scheda: 'anagrafica', testo: `Completa l’anagrafica di ${recipient.nickname}`, dettaglio: `${compilati} informazioni su ${totale}: dove vive, età, medico di base, ISEE.` };
  if (!patologie.length) return { scheda: 'patologie', testo: 'Aggiungi almeno una patologia', dettaglio: 'È obbligatoria: serve a Carmelina per capire a quali aiuti avete diritto.' };
  if (!terapie.length) return { scheda: 'terapie', testo: 'Aggiungi i farmaci', dettaglio: 'Li ritroverai ogni giorno nei promemoria.' };
  if (mancanti.length) return { scheda: 'documenti', testo: `Carica: ${mancanti[0].label}`, dettaglio: mancanti[0].motivo };
  if (!cerchio.length) return { scheda: 'cerchio', testo: 'Invita un familiare', dettaglio: 'Dividere i compiti aiuta: non sei solo/a.' };
  if (compilati < totale) return { scheda: 'anagrafica', testo: 'Completa le ultime informazioni', dettaglio: `${compilati} su ${totale} compilate.` };
  return null;
}

// Profilo dell'assistito: anagrafica, patologie, terapie, documenti e cerchio familiare
// (SRS RF-03, RF-04, RF-13, RF-14, RF-17, RF-19, RF-21, RF-38).
export default function RecipientsPage({
  navigate,
  embedded = false,
  showWorkspace = true,
  selectedIdOverride = null,
  onSelectRecipient,
  addModalOpen = false,
  onAddModalOpenChange,
}) {
  const { user } = useAuth();
  const paziente = user.role === 'patient';
  const { recipients, addRecipient, accessoDi, proprietarioDi } = useCareData();
  const profileData = useProfileData();
  const [selectedId, setSelectedId] = useState(() => {
    if (selectedIdOverride) return selectedIdOverride;
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    return window.sessionStorage.getItem('carmela.selectedRecipientId') || null;
  });
  // Come nello schizzo di Mario, la scheda si apre sul registro della settimana.
  const [scheda, setScheda] = useState('registro');
  const [internalOpen, setInternalOpen] = useState(false);
  const [form, setForm] = useState(FORM_VUOTO);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    if (selectedIdOverride) setSelectedId(selectedIdOverride);
  }, [selectedIdOverride]);

  const open = embedded && typeof onAddModalOpenChange === 'function' ? addModalOpen : internalOpen;
  const setOpen = embedded && typeof onAddModalOpenChange === 'function' ? onAddModalOpenChange : setInternalOpen;
  const effectiveId = selectedIdOverride || selectedId;
  const selected = recipients.find((r) => r.id === effectiveId) || recipients[0];

  function selectPerson(id) {
    setSelectedId(id);
    onSelectRecipient?.(id);
  }

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const person = await addRecipient(form);
      selectPerson(person.id);
      setScheda('anagrafica');
      setForm(FORM_VUOTO);
      setOpen(false);
    } catch (err) {
      setError(err.message || 'Salvataggio non riuscito.');
    } finally {
      setBusy(false);
    }
  }

  const di = (items) => (selected ? items.filter((i) => i.recipient_id === selected.id) : []);
  const datiSelezionato = selected && {
    recipient: selected,
    profilo: profileData.profiloDi(selected.id),
    patologie: di(profileData.patologie),
    terapie: di(profileData.terapie),
    documenti: di(profileData.documenti),
    cerchio: di(profileData.cerchio),
  };
  // Gli assistiti condivisi (cerchio familiare) non hanno "prossimo passo" né la
  // scheda del cerchio: li gestisce il caregiver principale.
  const accesso = selected ? accessoDi(selected.id) : null;
  const proprietario = accesso === 'proprietario';
  const schede = SCHEDE.filter((s) => proprietario || s.id !== 'cerchio');
  const passo = proprietario && datiSelezionato && prossimoPasso(datiSelezionato);
  const conteggi = datiSelezionato && { patologie: datiSelezionato.patologie.length, terapie: datiSelezionato.terapie.length, documenti: datiSelezionato.documenti.length, cerchio: datiSelezionato.cerchio.length };
  const Scheda = schede.find((s) => s.id === scheda)?.Component || AnagraficaTab;

  return <div className={embedded ? 'embedded-recipients' : 'screen-enter'}>
    {!embedded && (
      <PageHeader title={paziente ? 'La mia salute' : 'Persone che seguo'}
        action={paziente ? null : <button className="btn btn-primary" type="button" onClick={() => setOpen(true)}><Plus size={20} aria-hidden="true" /> Aggiungi una persona</button>}/>
    )}
    {profileData.error && <div className="form-error" role="alert">{profileData.error}</div>}
    {showWorkspace && (recipients.length === 0 ? (!embedded && <div className="panel">
      <EmptyState icon={Heart} title={paziente ? 'Il tuo profilo di cura non è disponibile' : 'Non hai ancora aggiunto nessuno'}
        description={paziente ? 'Riprova tra poco.' : 'Per iniziare basta il nome della persona che aiuti.'} />
    </div>) : <div className={`recipient-layout ${embedded ? '' : 'recipient-layout-solo'}`}>
      {embedded && <aside className="panel recipient-selector">
        <div className="panel-heading"><h2>Le tue persone</h2><span className="count-pill">{recipients.length}</span></div>
        <div className="recipient-selector-list">{recipients.map((p, i) => <button type="button" key={p.id} onClick={() => selectPerson(p.id)} className={`recipient-choice ${selected?.id === p.id ? 'chosen' : ''}`} aria-current={selected?.id === p.id ? 'true' : undefined}><UserAvatar className={`letter-avatar avatar-shade-${i % 4}`} src={avatarAssistito(p)} nome={p.nickname} /><span><strong>{p.nickname}</strong><small>{p.relationship || 'Assistito'}</small></span><ArrowRight size={16}/></button>)}</div>
        {!paziente && <button className="text-link" onClick={() => setOpen(true)}><Plus size={15}/> Aggiungi persona</button>}
        <button className="text-link" onClick={() => document.getElementById('collegamenti-titolo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Link2 size={15}/> {paziente ? 'I tuoi caregiver' : 'Collegati a un paziente'}</button>
      </aside>}

      <div className="recipient-content">
        {!embedded && <RecipientPicker recipients={recipients} selectedId={selected.id} label="Persona" onSelect={(id) => {
          selectPerson(id);
          setScheda('anagrafica');
        }} />}
        <div className="panel recipient-profile">
          <div className="recipient-profile-top">
            <UserAvatar className="profile-heart-avatar" src={avatarAssistito(selected)} nome={selected.nickname} fallback={<Heart size={32} strokeWidth={1.45}/>} />
            <div className="profile-heading"><h2>{selected.nickname}</h2><p>{[
              selected.relationship || 'Assistito',
              selected.anno_nascita && `${new Date().getFullYear() - selected.anno_nascita} anni`,
              selected.regione || datiSelezionato.profilo.comune,
              datiSelezionato.profilo.medico_base && `Medico di base: ${datiSelezionato.profilo.medico_base}`,
            ].filter(Boolean).join(' · ')}</p>{!proprietario && accesso && <span className="account-role-pill">Condiviso da {proprietarioDi(selected.id) || 'un caregiver'} · {ETICHETTE_ACCESSO[accesso]}</span>}</div>
            {/* Contatti del medico ed export a portata di mano. */}
            <div className="profile-actions">
              {datiSelezionato.profilo.medico_telefono && <a className="icon-btn profile-action" href={`tel:${datiSelezionato.profilo.medico_telefono.replace(/\s/g, '')}`} aria-label={`Chiama il medico di ${selected.nickname}`} title="Chiama il medico"><Phone size={17}/></a>}
              {datiSelezionato.profilo.medico_email && <a className="icon-btn profile-action" href={`mailto:${datiSelezionato.profilo.medico_email}`} aria-label={`Scrivi al medico di ${selected.nickname}`} title="Scrivi al medico"><Mail size={17}/></a>}
              <button className="btn btn-outline btn-sm" type="button" onClick={() => {
                setExportError('');
                try { esportaPerMedico(datiSelezionato); } catch (err) { setExportError(err.message); }
              }}><FileDown size={15}/> Esporta per il medico</button>
            </div>
          </div>
          <button className="text-link profile-open-tasks" type="button" onClick={() => navigate('tasks', selected.id)}>Apri le attività <ArrowRight size={15}/></button>
          {/* Il prossimo passo è sempre in vista: un solo pulsante grande, niente da aprire. */}
          {!paziente && passo && <button type="button" className="next-step" onClick={() => setScheda(passo.scheda)}>
            <span className="eyebrow">PROSSIMO PASSO</span><strong>{passo.testo}</strong><small>{passo.dettaglio}</small><ArrowRight size={18}/>
          </button>}
        </div>

        <nav className="profile-tabs" aria-label="Sezioni del profilo">
          {schede.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={scheda === id ? 'selected' : ''} aria-current={scheda === id ? 'page' : undefined} onClick={() => setScheda(id)}>
            <Icon size={16}/><span>{label}</span>{conteggi[id] > 0 && <span className="tab-count">{conteggi[id]}</span>}
          </button>)}
        </nav>

        <Scheda key={`${selected.id}-${scheda}`} recipient={selected} navigate={navigate} onScheda={setScheda} onExport={() => {
          setExportError('');
          try { esportaPerMedico(datiSelezionato); } catch (err) { setExportError(err.message); }
        }} />
        {exportError && <div role="alert" className="form-error">{exportError}</div>}
        <div className="privacy-line"><LockKeyhole size={17}/><span>Prototipo: inserisci solo dati inventati. Nessun dato viene condiviso con i professionisti.</span></div>
      </div>
    </div>)}
    {showWorkspace && (
      <section className="recipient-connections care-section" aria-labelledby="collegamenti-titolo">
        <h2 className="care-section-title" id="collegamenti-titolo"><Link2 size={19} aria-hidden="true"/> {paziente ? 'Chi mi aiuta' : 'Collegati alla persona che aiuti'}</h2>
        <div className="recipient-connections-intro care-disclosure-content">
          {paziente ? <>
            <p>Le persone che autorizzi possono vedere e aggiornare il tuo profilo. Puoi togliere l’accesso quando vuoi.</p>
          </> : <>
            <p>Se la persona che aiuti usa Carmela, puoi inviarle una richiesta usando la sua email.</p>
          </>}
        </div>
        {user.isDemo
          ? <div className="inline-banner"><Link2 size={18}/><span>Nella demo i collegamenti non sono attivi: servono due account reali, uno da caregiver e uno da paziente.</span></div>
          : <CollegamentiSezione />}
      </section>
    )}
    {open && (
      <Modal title="Aggiungi una persona" subtitle="Per iniziare basta il nome con cui la chiami." onClose={() => setOpen(false)}>
        <form className="simple-form" onSubmit={submit}>
          <label>
            Nome o soprannome
            <input autoFocus required maxLength={70} value={form.nickname}
              onChange={(event) => setForm({ ...form, nickname: event.target.value })} placeholder="Per esempio: Antonio" />
          </label>
          <label>
            Chi è per te? (facoltativo)
            <input maxLength={70} value={form.relationship}
              onChange={(event) => setForm({ ...form, relationship: event.target.value })} placeholder="Per esempio: Papà" />
          </label>
          <div className="care-section">
            <h3 className="care-section-title">Altri dettagli <small>(facoltativi)</small></h3>
            <div className="care-disclosure-content">
              <label>
                Regione di residenza
                <select value={form.regione} onChange={(event) => setForm({ ...form, regione: event.target.value })}>
                  <option value="">Non indicata</option>
                  {REGIONI.map((regione) => <option key={regione} value={regione}>{regione}</option>)}
                </select>
              </label>
              <label>
                Anno di nascita (facoltativo)
                <input type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} value={form.anno_nascita}
                  onChange={(event) => setForm({ ...form, anno_nascita: event.target.value })} placeholder="Per esempio: 1948" />
              </label>
              <label>
                Sesso (facoltativo, sceglie il ritratto)
                <select value={form.sesso} onChange={(event) => setForm({ ...form, sesso: event.target.value })}>
                  <option value="">Non indicato</option>
                  {SESSI_ASSISTITO.map((sesso) => <option key={sesso.id} value={sesso.id}>{sesso.label}</option>)}
                </select>
              </label>
            </div>
          </div>
          <p className="privacy-footnote"><ShieldAlert size={16} aria-hidden="true" /> In questa anteprima usa solo dati inventati.</p>
          {error && <div role="alert" className="form-error">{error}</div>}
          <div className="modal-actions">
            <button className="btn btn-outline" type="button" onClick={() => setOpen(false)}>Annulla</button>
            <button className="btn btn-primary" disabled={busy} type="submit">
              {busy ? 'Salvataggio…' : 'Salva persona'} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </form>
      </Modal>
    )}
  </div>;
}
