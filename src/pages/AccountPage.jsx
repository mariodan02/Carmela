import { useEffect, useState } from 'react';
import { ArrowRight, Check, LockKeyhole, LogOut, Mail, MapPin, Pencil, Phone, ShieldCheck, Stethoscope, UserRound, UsersRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import DeleteProfileBanner from '../components/DeleteProfileBanner.jsx';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import { avatarAssistito, SESSI } from '../lib/avatar.js';
import { loadProPreviewProfile } from '../lib/professionalProfile.js';
import { EVENTO_PROFILO, loadPersonalProfile, pulisciProfilo, savePersonalProfile } from '../lib/profiloPersonale.js';
import './account.css';

const RUOLI = { patient: 'Paziente', professional: 'Dottore / Professionista', caregiver: 'Caregiver familiare' };

export default function AccountPage({ navigate }) {
  const { user, signOut } = useAuth();
  const { recipients } = useCareData();
  const [profilo, setProfilo] = useState(() => loadPersonalProfile(user));
  const [bozza, setBozza] = useState(profilo);
  const [modifica, setModifica] = useState(false);
  const [salvato, setSalvato] = useState(false);

  useEffect(() => {
    const aggiorna = (e) => setProfilo(e.detail);
    window.addEventListener(EVENTO_PROFILO, aggiorna);
    return () => window.removeEventListener(EVENTO_PROFILO, aggiorna);
  }, []);

  const caregiver = user.role !== 'patient' && user.role !== 'professional';
  const ruolo = RUOLI[user.role] || RUOLI.caregiver;
  const nome = profilo.displayName || user.name || 'Caregiver';
  const email = user.email || 'demo@carmela.example';
  const pro = user.role === 'professional' ? loadProPreviewProfile(nome) : null;

  function salva(e) {
    e.preventDefault();
    const pulito = pulisciProfilo(bozza, user);
    savePersonalProfile(user.id, pulito);
    setProfilo(pulito);
    setModifica(false);
    setSalvato(true);
  }

  return <div className="screen-enter account-screen">
    <section className="panel account-hero" aria-label="Il tuo profilo">
      <UserAvatar className="account-hero-avatar" profilo={profilo} nome={nome} />
      <div className="account-hero-text">
        <span className="eyebrow">IL TUO PROFILO</span>
        <h1>{nome}</h1>
        <p><Mail size={15}/> {email}</p>
        <div className="account-hero-pills">
          <span className="account-pill">{ruolo}</span>
          <span className="account-pill is-soft">{user.isDemo ? 'Accesso dimostrativo' : 'Account attivo'}</span>
        </div>
      </div>
      {!modifica && <button type="button" className="btn btn-primary" onClick={() => { setBozza(profilo); setModifica(true); setSalvato(false); }}>
        <Pencil size={16}/> Modifica profilo
      </button>}
    </section>

    {salvato && <div className="form-success" role="status">Profilo aggiornato.</div>}

    <section className="panel account-section" aria-labelledby="account-dati">
      <h2 id="account-dati"><UserRound size={19}/> Dati personali</h2>
      {modifica ? <form className="simple-form account-form" onSubmit={salva}>
        <label>Nome visualizzato<input autoFocus required maxLength={60} value={bozza.displayName} onChange={(e) => setBozza({ ...bozza, displayName: e.target.value })} /></label>
        <label>Telefono<input type="tel" maxLength={40} value={bozza.phone} onChange={(e) => setBozza({ ...bozza, phone: e.target.value })} placeholder="+39 333 000 0000" /></label>
        <label>Città o zona<input maxLength={60} value={bozza.city} onChange={(e) => setBozza({ ...bozza, city: e.target.value })} placeholder="Per esempio: Caserta, Campania" /></label>
        <label>Sesso <small>(facoltativo: sceglie il ritratto del profilo)</small><select value={bozza.sesso || ''} onChange={(e) => setBozza({ ...bozza, sesso: e.target.value })}><option value="">Preferisco non indicarlo</option>{SESSI.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label>Anno di nascita <small>(facoltativo: adatta il ritratto all’età)</small><input type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} value={bozza.annoNascita ?? ''} onChange={(e) => setBozza({ ...bozza, annoNascita: e.target.value })} placeholder="Per esempio: 1974" /></label>
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={() => setModifica(false)}>Annulla</button>
          <button type="submit" className="btn btn-primary"><Check size={16}/> Salva</button>
        </div>
      </form> : <dl className="account-list">
        <div><dt>Nome visualizzato</dt><dd>{nome}</dd></div>
        <div><dt><Phone size={14}/> Telefono</dt><dd className={profilo.phone ? '' : 'is-empty'}>{profilo.phone || 'Non indicato'}</dd></div>
        <div><dt><MapPin size={14}/> Città o zona</dt><dd className={profilo.city ? '' : 'is-empty'}>{profilo.city || 'Non indicata'}</dd></div>
        <div><dt>Sesso</dt><dd className={profilo.sesso ? '' : 'is-empty'}>{SESSI.find((s) => s.id === profilo.sesso)?.label || 'Non indicato'}</dd></div>
        <div><dt>Anno di nascita</dt><dd className={profilo.annoNascita ? '' : 'is-empty'}>{profilo.annoNascita || 'Non indicato'}</dd></div>
      </dl>}
    </section>

    <section className="panel account-section" aria-labelledby="account-account">
      <h2 id="account-account"><ShieldCheck size={19}/> Account</h2>
      <dl className="account-list">
        <div><dt><Mail size={14}/> Email di accesso</dt><dd>{email}</dd></div>
        <div><dt>Tipo di account</dt><dd>{ruolo}</dd></div>
        <div><dt><LockKeyhole size={14}/> Protezione</dt><dd>{user.isDemo ? 'Sessione demo: i dati restano nel browser e spariscono all’uscita' : 'Account protetto · dati privati'}</dd></div>
        {pro && <div><dt><Stethoscope size={14}/> Iscrizione all’Albo</dt><dd>{pro.numeroIscrizione || 'Da verificare'} · {pro.provinciaOrdine || pro.provincia}</dd></div>}
      </dl>
      <button type="button" className="text-link account-privacy-link" onClick={() => navigate('privacy')}>
        Consulta l’Informativa sulla Privacy <ArrowRight size={15}/>
      </button>
    </section>

    {caregiver && <section className="panel account-section" aria-labelledby="account-assistiti">
      <h2 id="account-assistiti"><UsersRound size={19}/> Le persone che assisti</h2>
      {recipients.length ? <ul className="account-people">
        {recipients.map((r, i) => <li key={r.id}><UserAvatar className={`letter-avatar avatar-shade-${i % 4}`} src={avatarAssistito(r)} nome={r.nickname} /><span><strong>{r.nickname}</strong><small>{r.relationship || 'Assistito'}</small></span></li>)}
      </ul> : <p className="quiet">Non hai ancora aggiunto nessuno.</p>}
      <button type="button" className="text-link" onClick={() => navigate('recipients')}>Gestisci le persone che segui <ArrowRight size={15}/></button>
    </section>}

    <section className="panel account-section" aria-labelledby="account-esci">
      <h2 id="account-esci"><LogOut size={19}/> Esci o elimina l’account</h2>
      <p className="quiet">Puoi uscire in qualsiasi momento. L’eliminazione cancella il profilo e tutti i dati collegati.</p>
      <div className="account-danger">
        <button type="button" className="btn btn-outline" onClick={signOut}><LogOut size={16}/> Esci dall’account</button>
        <DeleteProfileBanner compact />
      </div>
    </section>
  </div>;
}
