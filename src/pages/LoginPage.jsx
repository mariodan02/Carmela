import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Copy,
  HelpCircle,
  LockKeyhole,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Brand from '../components/ui/Brand.jsx';
import Modal from '../components/Modal.jsx';
import PrivacyPolicyContent from '../components/PrivacyPolicyContent.jsx';
import { REGIONI } from '../../shared/regioni.js';
import {
  DEFAULT_PRO_PROFILE,
  ORDINI_PROFESSIONALI,
  PRO_CATEGORIES,
  loadProPreviewProfile,
  saveProPreviewProfile,
  validateProRegistration,
} from '../lib/professionalProfile.js';
import { accountDemo } from '../lib/demoAccounts.js';

// TEAM 1 visual only. TEAM 2 owns AuthContext (JWT, session and Supabase).
export default function LoginPage({ onBack, initialAudience = 'family' }) {
  const { signIn, signUp, demoSignIn, isLiveMode } = useAuth();
  const [audience, setAudience] = useState(initialAudience);
  const [mode, setMode] = useState('login');
  const [values, setValues] = useState({ name: '', phone: '', email: '', password: '', accountType: '' });
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [contactConsent, setContactConsent] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [proValues, setProValues] = useState({
    name: '',
    categoria: PRO_CATEGORIES[0],
    specializzazione: '',
    ordine: ORDINI_PROFESSIONALI[0],
    provinciaOrdine: '',
    numeroIscrizione: '',
    annoIscrizione: '',
    regione: 'Campania',
    citta: '',
    studioTelefono: '',
    email: '',
    password: '',
    acceptedVerification: false,
  });
  const [showPasswordHelp, setShowPasswordHelp] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [proSubmitted, setProSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isProView = audience === 'professional';
  const showForm = isLiveMode || (isProView && mode === 'register');
  // Account di prova pronti per la demo: compaiono solo se è impostata VITE_DEMO_PASSWORD.
  const accountPronti = isLiveMode && mode === 'login'
    ? accountDemo(import.meta.env.VITE_DEMO_PASSWORD, isProView ? 'professional' : 'family')
    : [];

  async function entraConDemo(account) {
    resetFeedback();
    setValues((v) => ({ ...v, email: account.email, password: account.password }));
    setBusy(true);
    try {
      await signIn(account.email, account.password);
    } catch (err) {
      setError(err.message || 'Accesso demo non riuscito.');
    } finally {
      setBusy(false);
    }
  }

  function copia(testo) {
    navigator.clipboard?.writeText(testo).catch(() => {});
  }

  function resetFeedback() {
    setError('');
    setMessage('');
    setProSubmitted(false);
    setShowPasswordHelp(false);
    setPasswordVisible(false);
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setProSubmitted(false);

    if (isProView && mode === 'register') {
      const validationError = validateProRegistration(proValues);
      if (validationError) {
        setError(validationError);
        return;
      }
      if (!privacyAccepted) {
        setError('Per inviare la richiesta leggi e accetta l’Informativa sulla Privacy.');
        return;
      }

      const nextPreview = {
        ...loadProPreviewProfile(),
        ...DEFAULT_PRO_PROFILE,
        displayName: proValues.name.trim(),
        categoria: proValues.categoria,
        professione: proValues.specializzazione.trim(),
        ordine: proValues.ordine,
        provinciaOrdine: proValues.provinciaOrdine.trim(),
        numeroIscrizione: proValues.numeroIscrizione.trim().toUpperCase(),
        annoIscrizione: proValues.annoIscrizione.trim(),
        regione: proValues.regione,
        provincia: proValues.citta.trim() || proValues.provinciaOrdine.trim(),
        studioTelefono: proValues.studioTelefono.trim(),
      };
      saveProPreviewProfile(nextPreview);

      if (!isLiveMode) {
        setProSubmitted(true);
        setMessage(
          `Richiesta ricevuta per ${nextPreview.displayName} (${nextPreview.ordine} · N° ${nextPreview.numeroIscrizione}). Verifica dell’Albo completata in 24h nella versione live.`
        );
        return;
      }

      setBusy(true);
      try {
        const result = await signUp({
          name: proValues.name.trim(),
          email: proValues.email.trim(),
          password: proValues.password,
          phone: proValues.studioTelefono.trim(),
          accountType: 'caregiver',
          privacyAcceptedAt: new Date().toISOString(),
          contactConsent,
        });
        setProSubmitted(true);
        setMessage(
          result.confirmationRequired
            ? 'Controlla la tua email per confermare l’account. La verifica del numero di iscrizione all’Ordine verrà completata dal team.'
            : 'Account creato. La verifica del numero di iscrizione all’Ordine verrà completata prima dell’attivazione pubblica.'
        );
      } catch (err) {
        setError(err.message || 'Registrazione non riuscita.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'register' && !privacyAccepted) {
      setError('Per creare l’account leggi e accetta l’Informativa sulla Privacy.');
      return;
    }
    if (!isLiveMode) {
      setError('Per accedere con un account reale configura Supabase. Qui sotto puoi provare subito la demo.');
      return;
    }
    if (mode === 'register' && values.password.length < 8) {
      setError('La password deve avere almeno 8 caratteri.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(values.email, values.password);
      } else {
        const result = await signUp({
          ...values,
          privacyAcceptedAt: new Date().toISOString(),
          contactConsent,
        });
        if (result.confirmationRequired) {
          setMessage('Controlla la tua email per confermare la registrazione.');
        }
      }
    } catch (err) {
      setError(err.message || 'Operazione non riuscita.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-entry">
      <header className="public-header">
        <Brand />
        <button type="button" className="btn btn-outline" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" /> Indietro
        </button>
      </header>

      <main className={`panel auth-entry-card ${isProView && mode === 'register' ? 'auth-entry-wide' : ''}`}>
          <h1>{isProView
            ? (mode === 'login' ? 'Accedi come professionista' : 'Registrati come professionista')
            : (mode === 'login' ? 'Accedi a Carmela' : 'Crea il tuo account')}</h1>

          {(isLiveMode || isProView) && (
          <div className="auth-switch" role="group" aria-label="Tipo di accesso">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              aria-pressed={mode === 'login'}
              onClick={() => {
                setMode('login');
                resetFeedback();
              }}
            >
              Accedi
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              aria-pressed={mode === 'register'}
              onClick={() => {
                setMode('register');
                resetFeedback();
              }}
            >
              Registrati
            </button>
          </div>
          )}

          {isProView && mode === 'register' && (
            <div className="pro-login-callout">
              <strong>
                <Award size={15} /> Verifica iscrizione all’Ordine professionale
              </strong>
              <p>Inserisci i dati di iscrizione per richiedere la verifica del tuo profilo.</p>
            </div>
          )}

          {showForm && <form className="simple-form auth-fields" onSubmit={submit}>
            {!isProView && mode === 'register' && (
              <>
                <label>
                  Come userai Carmela?
                  <select
                    required
                    value={values.accountType}
                    onChange={(e) => setValues({ ...values, accountType: e.target.value })}
                  >
                    <option value="" disabled>
                      Scegli un’opzione
                    </option>
                    <option value="patient">Per prendermi cura di me</option>
                    <option value="caregiver">Per aiutare un’altra persona</option>
                  </select>
                </label>
                {values.accountType && (
                  <small>
                    {values.accountType === 'patient'
                      ? 'Scegli tu chi può aiutarti a gestire il tuo profilo.'
                      : 'Puoi aggiungere le persone che aiuti.'}
                  </small>
                )}
                <label>
                  Come ti chiami?
                  <input
                    required
                    maxLength={70}
                    value={values.name}
                    onChange={(e) => setValues({ ...values, name: e.target.value })}
                    placeholder="Il tuo nome"
                    autoComplete="name"
                  />
                </label>
                <label>
                  Numero di telefono <small>(facoltativo)</small>
                  <input
                    type="tel"
                    maxLength={40}
                    value={values.phone}
                    onChange={(e) => setValues({ ...values, phone: e.target.value })}
                    placeholder="+39 333 000 0000"
                    autoComplete="tel"
                  />
                </label>
              </>
            )}

            {isProView && mode === 'register' ? (
              <>
                <div className="two-col-fields">
                  <label>
                    Titolo, nome e cognome
                    <input
                      required
                      maxLength={80}
                      value={proValues.name}
                      onChange={(e) => setProValues({ ...proValues, name: e.target.value })}
                      placeholder="Es. Dott. Marco Rossi"
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    Professione sanitaria / sociale
                    <select
                      required
                      value={proValues.categoria}
                      onChange={(e) => setProValues({ ...proValues, categoria: e.target.value })}
                    >
                      {PRO_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="two-col-fields">
                  <label>
                    Specializzazione principale
                    <input
                      required
                      maxLength={80}
                      value={proValues.specializzazione}
                      onChange={(e) => setProValues({ ...proValues, specializzazione: e.target.value })}
                      placeholder="Es. Geriatria, Neurologia..."
                    />
                  </label>
                  <label>
                    Telefono studio (opzionale)
                    <input
                      type="tel"
                      maxLength={30}
                      value={proValues.studioTelefono}
                      onChange={(e) => setProValues({ ...proValues, studioTelefono: e.target.value })}
                      placeholder="Es. 0823 000000"
                    />
                  </label>
                </div>

                <div className="pro-albo-box">
                  <span className="pro-albo-title">
                    <ShieldCheck size={16} /> Dati iscrizione all’Ordine / Albo
                  </span>
                  <label>
                    Ordine o Albo di appartenenza
                    <select
                      required
                      value={proValues.ordine}
                      onChange={(e) => setProValues({ ...proValues, ordine: e.target.value })}
                    >
                      {ORDINI_PROFESSIONALI.map((ord) => (
                        <option key={ord} value={ord}>
                          {ord}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="pro-albo-row">
                    <label>
                      Provincia Ordine
                      <input
                        required
                        maxLength={40}
                        value={proValues.provinciaOrdine}
                        onChange={(e) => setProValues({ ...proValues, provinciaOrdine: e.target.value })}
                        placeholder="Es. Caserta"
                      />
                    </label>
                    <label>
                      N° iscrizione Albo
                      <input
                        required
                        maxLength={30}
                        value={proValues.numeroIscrizione}
                        onChange={(e) => setProValues({ ...proValues, numeroIscrizione: e.target.value })}
                        placeholder="Es. CE-04821"
                      />
                    </label>
                    <label>
                      Anno iscrizione
                      <input
                        type="number"
                        min="1950"
                        max="2030"
                        value={proValues.annoIscrizione}
                        onChange={(e) => setProValues({ ...proValues, annoIscrizione: e.target.value })}
                        placeholder="Es. 2014"
                      />
                    </label>
                  </div>
                </div>

                <div className="two-col-fields">
                  <label>
                    Regione dello studio
                    <select
                      value={proValues.regione}
                      onChange={(e) => setProValues({ ...proValues, regione: e.target.value })}
                    >
                      {REGIONI.map((regione) => (
                        <option key={regione} value={regione}>
                          {regione}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Città / Comune studio
                    <input
                      maxLength={60}
                      value={proValues.citta}
                      onChange={(e) => setProValues({ ...proValues, citta: e.target.value })}
                      placeholder="Es. Caserta"
                    />
                  </label>
                </div>

                <div className="two-col-fields">
                  <label>
                    Email professionale
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={proValues.email}
                      onChange={(e) => setProValues({ ...proValues, email: e.target.value })}
                      placeholder="dott.nome@studio.it"
                    />
                  </label>
                  <label>
                    Password (min. 8 caratteri)
                    <input
                      required
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={proValues.password}
                      onChange={(e) => setProValues({ ...proValues, password: e.target.value })}
                      placeholder="Crea una password"
                    />
                  </label>
                </div>

                <label className="calendar-toggle-label">
                  <input
                    type="checkbox"
                    checked={proValues.acceptedVerification}
                    onChange={(e) => setProValues({ ...proValues, acceptedVerification: e.target.checked })}
                  />
                  <span>
                    Confermo la veridicità dell’iscrizione all’Ordine e autorizzo la verifica sull’Albo professionale
                    prima della pubblicazione.
                  </span>
                </label>
              </>
            ) : (
              <>
                <label>
                  {isProView ? 'Email professionale o associata all’Ordine' : 'Indirizzo email'}
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(e) => setValues({ ...values, email: e.target.value })}
                    placeholder={isProView ? 'dott.nome@studio.it' : 'nome@email.it'}
                  />
                </label>
                <label>
                  Password
                  <input
                    required
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    minLength={mode === 'register' ? 8 : undefined}
                    value={values.password}
                    onChange={(e) => setValues({ ...values, password: e.target.value })}
                  />
                </label>
                <button type="button" className="text-link auth-password-toggle" onClick={() => setPasswordVisible((visible) => !visible)}>
                  {passwordVisible ? 'Nascondi password' : 'Mostra password'}
                </button>
                {isProView && mode === 'login' && (
                  <div className="pro-password-row">
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => setShowPasswordHelp((v) => !v)}
                    >
                      <HelpCircle size={14} /> Hai dimenticato la password?
                    </button>
                  </div>
                )}
                {isProView && showPasswordHelp && (
                  <div className="pro-help-note" role="status">
                    In modalità produzione ricevi il link di ripristino sull’email verificata associata al tuo profilo
                    Ordine. Qui puoi accedere subito tramite la demo professionista qui sotto.
                  </div>
                )}
              </>
            )}

            {mode === 'register' && (
              <div className="auth-privacy-consent">
                <label className="calendar-toggle-label">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  />
                  <span>
                    Ho letto e accetto l’{' '}
                    <button
                      type="button"
                      className="inline-privacy-trigger"
                      onClick={() => setShowPrivacyModal(true)}
                    >
                      Informativa sulla Privacy
                    </button>{' '}
                    sul trattamento di email, telefono e dati dell’account.
                  </span>
                </label>
                <label className="calendar-toggle-label is-optional">
                  <input
                    type="checkbox"
                    checked={contactConsent}
                    onChange={(e) => setContactConsent(e.target.checked)}
                  />
                  <span>
                    Acconsento a ricevere aggiornamenti e contatti sul progetto via email o telefono{' '}
                    <small>(facoltativo)</small>.
                  </span>
                </label>
              </div>
            )}

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            {message && (
              <div className="form-success" role="status">
                <p style={{ margin: 0 }}>{message}</p>
                {proSubmitted && !isLiveMode && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ marginTop: 10 }}
                    onClick={() => demoSignIn('professional')}
                  >
                    <Stethoscope size={15} /> Apri anteprima Area professionista <ArrowRight size={15} />
                  </button>
                )}
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
              {busy
                ? 'Un momento…'
                : isProView
                  ? mode === 'login'
                    ? 'Accedi al portale medici'
                    : 'Invia richiesta e verifica Ordine'
                  : mode === 'login'
                    ? 'Accedi'
                    : 'Crea account'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>}

          {accountPronti.length > 0 && (
            <section className="demo-accounts care-section" aria-labelledby="demo-accounts-title">
              <h3 className="care-section-title" id="demo-accounts-title">Accedi con un account di prova</h3>
              {accountPronti.map((account) => (
                <div className="demo-account" key={account.email}>
                  <div className="demo-account-info">
                    <strong>{account.etichetta}</strong>
                    <small>{account.descrizione}</small>
                    <dl>
                      <dt>Email</dt>
                      <dd>
                        <code>{account.email}</code>
                        <button type="button" className="demo-copy" onClick={() => copia(account.email)} aria-label={`Copia email ${account.etichetta}`}>
                          <Copy size={13} />
                        </button>
                      </dd>
                      <dt>Password</dt>
                      <dd>
                        <code>{account.password}</code>
                        <button type="button" className="demo-copy" onClick={() => copia(account.password)} aria-label={`Copia password ${account.etichetta}`}>
                          <Copy size={13} />
                        </button>
                      </dd>
                    </dl>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => entraConDemo(account)}>
                    Entra <ArrowRight size={15} />
                  </button>
                </div>
              ))}
              <small>Solo dati inventati. Account condivisi: non inserire dati personali.</small>
            </section>
          )}

          {!isLiveMode && (
            <div className="auth-demo-entry">
              <p>Puoi provare Carmela con dati di esempio, senza registrarti.</p>
              <button type="button" className={`btn ${showForm ? 'btn-outline' : 'btn-primary'} btn-block`}
                onClick={() => demoSignIn(isProView ? 'professional' : 'caregiver')}>
                {isProView ? 'Prova come professionista' : 'Prova Carmela'} <ArrowRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}

          <button type="button" className="text-link auth-audience-link"
            onClick={() => { setAudience(isProView ? 'family' : 'professional'); setMode('login'); resetFeedback(); }}>
            {isProView ? 'Accesso per te e la tua famiglia' : 'Accesso professionisti'}
          </button>
          <p className="auth-safe-note">
            <LockKeyhole size={18} aria-hidden="true" />{' '}
            <span>
              In questa anteprima usa solo dati inventati.{' '}
              <button type="button" className="inline-privacy-trigger" onClick={() => setShowPrivacyModal(true)}>
                Informativa sulla Privacy
              </button>
            </span>
          </p>
      </main>

      {showPrivacyModal && (
        <Modal
          className="modal-panel-wide"
          title="Informativa sulla Privacy"
          subtitle="Art. 13 Regolamento (UE) 2016/679 (GDPR)"
          onClose={() => setShowPrivacyModal(false)}
        >
          <PrivacyPolicyContent compact />
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowPrivacyModal(false)}>
              Chiudi
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
