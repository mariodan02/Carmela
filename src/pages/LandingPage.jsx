import { useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardCheck, Handshake, Heart, MessageCircle, Stethoscope, UsersRound } from 'lucide-react';
import Brand from '../components/ui/Brand.jsx';
import { isLiveMode, supabase } from '../lib/supabase.js';

const features = [
  { title: 'Attività di ogni giorno', text: 'Tieni a portata di mano farmaci e cose da fare.', icon: ClipboardCheck },
  { title: 'Appuntamenti', text: 'Ritrova in un solo calendario visite e scadenze.', icon: CalendarDays },
  { title: 'Informazioni e aiuto', text: 'Chiedi a Carmelina dove trovare servizi e agevolazioni.', icon: MessageCircle },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VUOTO = { nome: '', email: '', ruolo: '', organizzazione: '', messaggio: '' };

// Come nella landing del ramo main ("Entra nel progetto"). Avvocati e OSS non fanno
// più parte della piattaforma, quindi non compaiono.
const CHI_CERCHIAMO = [
  { icon: UsersRound, titolo: 'Associazioni', testo: 'Porta Carmela ai tuoi iscritti e co-progettiamo insieme i servizi per i vostri caregiver.' },
  { icon: Heart, titolo: 'Volontari', testo: 'Offri una o due ore al mese: per chi è esausto il tuo tempo vale moltissimo.' },
  { icon: Stethoscope, titolo: 'Medici & Specialisti', testo: 'Consulenze video e second opinion per chi assiste, anche fuori dall’ambulatorio.' },
  { icon: Handshake, titolo: 'Altri professionisti', testo: 'Psicologi, commercialisti, mediatori familiari ed esperti welfare che lavorano con caregiver e anziani.' },
];
const RUOLI = [
  ['associazione', 'Rappresento un’associazione'],
  ['volontario', 'Voglio fare volontariato'],
  ['medico', 'Medico / Geriatra / Specialista'],
  ['psicologo', 'Psicologo / Psicoterapeuta'],
  ['welfare', 'Esperto welfare / Patronato'],
  ['fiscale', 'Commercialista / Fiscalista'],
  ['altro', 'Altro professionista'],
];

// Telefono italiano: con o senza +39, spazi e trattini tolti; dopo il prefisso 9–11 cifre.
// Si salva sempre come +39 seguito dalle cifre.
function normalizzaTelefono(valore) {
  const pulito = valore.replace(/[\s-]/g, '');
  const cifre = pulito.startsWith('+39') ? pulito.slice(3) : pulito;
  return /^[0-9]{9,11}$/.test(cifre) ? `+39${cifre}` : null;
}

// Sezione 2: lista d'attesa per chi assiste un familiare (email + telefono + consenso).
// Con Supabase configurato salva in waiting_list (solo inserimento, vedi schema.sql);
// in demo non invia nulla. Email e telefono non finiscono mai in localStorage, log o URL.
function ListaAttesaSezione({ onPrivacy }) {
  const [form, setForm] = useState({ email: '', telefono: '', consenso: false });
  const [errore, setErrore] = useState('');
  const [invio, setInvio] = useState(false);
  const [iscritto, setIscritto] = useState(false);

  async function invia(e) {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    const telefono = normalizzaTelefono(form.telefono);
    if (!EMAIL.test(email)) return setErrore('Scrivi un’email valida.');
    if (!telefono) return setErrore('Scrivi un numero di telefono valido.');
    if (!form.consenso) return setErrore('Serve il tuo consenso per poterti contattare.');
    setErrore('');
    if (isLiveMode) {
      setInvio(true);
      const { error } = await supabase.from('waiting_list').insert({ email, telefono, consenso: true });
      setInvio(false);
      // 23505 = email già in lista: per chi si iscrive è comunque un successo.
      if (error && error.code !== '23505') return setErrore('Iscrizione non riuscita. Riprova tra poco.');
    }
    setIscritto(true);
  }

  return <section className="public-progetto" id="lista-attesa" aria-labelledby="attesa-titolo">
    <div className="landing-candidatura landing-attesa">
      <div className="landing-candidatura-testo">
        <span className="eyebrow">CANDIDATURA APERTA</span>
        <h2 id="attesa-titolo" className="landing-attesa-titolo">Entra nella lista d’attesa.</h2>
        <p>Assisti un familiare? Lasciaci email e numero di telefono: ti avvisiamo per primi quando Carmela sarà disponibile nella tua zona.</p>
      </div>
      {iscritto ? <div className="landing-candidatura-grazie" role="status">
        <CheckCircle2 size={28}/>
        <strong>Grazie, sei in lista!</strong>
        <p>Ti scriviamo appena Carmela è pronta. Non devi fare altro.</p>
        {!isLiveMode && <small>Anteprima: in questa versione l’iscrizione non viene salvata.</small>}
      </div> : <form className="landing-candidatura-form landing-attesa-form" onSubmit={invia} noValidate>
        <div className="landing-candidatura-riga">
          <label className="visually-hidden" htmlFor="attesa-email">Email</label>
          <input id="attesa-email" type="email" inputMode="email" autoComplete="email" required maxLength={120}
            placeholder="La tua email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <label className="visually-hidden" htmlFor="attesa-telefono">Numero di telefono</label>
          <input id="attesa-telefono" type="tel" inputMode="tel" autoComplete="tel" required maxLength={20}
            placeholder="Es. 333 123 4567" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
        </div>
        <label className="landing-attesa-consenso">
          <input type="checkbox" required checked={form.consenso} onChange={(e) => setForm({ ...form, consenso: e.target.checked })} />
          <span>
            Acconsento a essere contattato/a via email e telefono per il lancio di Carmela. Leggi l’
            <button type="button" className="inline-privacy-trigger" onClick={onPrivacy}>
              informativa privacy
            </button>
            .
          </span>
        </label>
        {errore && <div className="form-error" role="alert">{errore}</div>}
        <button type="submit" className="btn btn-primary btn-lg" disabled={invio}>{invio ? 'Invio…' : 'Mettimi in lista'} <ArrowRight size={17} aria-hidden="true"/></button>
      </form>}
    </div>
  </section>;
}

// Sezione 3: "Entra nel progetto" con la candidatura "Collabora con Carmela".
// Con Supabase configurato la candidatura si salva in public.candidature (solo
// inserimento, il team la legge dalla dashboard); in anteprima ringrazia e basta.
function CollaboraSezione({ onPrivacy }) {
  const [form, setForm] = useState(VUOTO);
  const [errore, setErrore] = useState('');
  const [inviato, setInviato] = useState(false);
  const [invio, setInvio] = useState(false);
  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function invia(e) {
    e.preventDefault();
    const nome = form.nome.trim();
    const email = form.email.trim().toLowerCase();
    if (nome.length < 2) return setErrore('Scrivi nome e cognome.');
    if (!EMAIL.test(email)) return setErrore('Scrivi un’email valida.');
    if (!form.ruolo) return setErrore('Scegli il tuo ruolo.');
    if (!form.messaggio.trim()) return setErrore('Raccontaci in poche righe cosa vorresti portare.');
    setErrore('');
    if (isLiveMode) {
      setInvio(true);
      const { error } = await supabase.from('candidature').insert({
        nome, email, ruolo: form.ruolo,
        organizzazione: form.organizzazione.trim() || null,
        messaggio: form.messaggio.trim(),
      });
      setInvio(false);
      if (error) return setErrore('Invio non riuscito. Riprova tra poco.');
    }
    setInviato(true);
  }

  return <section className="public-progetto" id="collabora" aria-labelledby="collabora-titolo">
    <div className="public-progetto-intro">
      <span className="eyebrow">COSTRUIAMO INSIEME</span>
      <h2 id="collabora-titolo">Entra nel progetto.</h2>
      <p>Cerchiamo associazioni, volontari, medici e professionisti che vogliono fare la differenza per i caregiver italiani.</p>
    </div>
    <ul className="public-features public-progetto-chi" aria-label="Chi cerchiamo">
      {CHI_CERCHIAMO.map(({ icon: Icon, titolo, testo }) => <li key={titolo}>
        <Icon size={28} aria-hidden="true"/>
        <h3>{titolo}</h3>
        <p>{testo}</p>
      </li>)}
    </ul>
    <div className="landing-candidatura" id="form-candidatura">
      <div className="landing-candidatura-testo">
        <span className="eyebrow">CANDIDATURA APERTA</span>
        <h3>Collabora con <span>Carmela.</span></h3>
        <p>Dicci chi sei e cosa puoi portare. Ogni candidatura viene letta personalmente dal team. Ti rispondiamo entro 7 giorni.</p>
      </div>
      {inviato ? <div className="landing-candidatura-grazie" role="status">
        <CheckCircle2 size={28}/>
        <strong>Grazie. Ti leggiamo.</strong>
        <p>La tua candidatura è arrivata. Il team di Carmela la leggerà personalmente e ti risponderà entro 7 giorni all’indirizzo che hai indicato.</p>
        {!isLiveMode && <small>Anteprima: in questa versione la candidatura non viene salvata.</small>}
      </div> : <form className="landing-candidatura-form" onSubmit={invia} noValidate>
        <div className="landing-candidatura-riga">
          <label className="visually-hidden" htmlFor="collab-nome">Nome e cognome</label>
          <input id="collab-nome" required maxLength={100} autoComplete="name" placeholder="Nome e cognome" value={form.nome} onChange={set('nome')} />
          <label className="visually-hidden" htmlFor="collab-email">Email professionale</label>
          <input id="collab-email" type="email" required maxLength={120} autoComplete="email" placeholder="Email professionale" value={form.email} onChange={set('email')} />
        </div>
        <label className="visually-hidden" htmlFor="collab-ruolo">Chi sei?</label>
        <select id="collab-ruolo" required value={form.ruolo} onChange={set('ruolo')}>
          <option value="">Chi sei? (scegli il tuo ruolo)</option>
          {RUOLI.map(([id, etichetta]) => <option key={id} value={id}>{etichetta}</option>)}
        </select>
        <label className="visually-hidden" htmlFor="collab-org">Organizzazione o studio</label>
        <input id="collab-org" maxLength={120} placeholder="Organizzazione / Studio (opzionale)" value={form.organizzazione} onChange={set('organizzazione')} />
        <label className="visually-hidden" htmlFor="collab-messaggio">Messaggio</label>
        <textarea id="collab-messaggio" required maxLength={1500} rows={4} placeholder="Raccontaci brevemente cosa vorresti portare a Carmela e ai caregiver. Anche 3 righe bastano." value={form.messaggio} onChange={set('messaggio')} />
        <p className="landing-privacy-hint">
          I tuoi dati di contatto (inclusa l’email) sono trattati secondo l’{' '}
          <button type="button" className="inline-privacy-trigger" onClick={onPrivacy}>
            Informativa sulla Privacy
          </button>
          .
        </p>
        {errore && <div className="form-error" role="alert">{errore}</div>}
        <button type="submit" className="btn btn-primary btn-lg" disabled={invio}>{invio ? 'Invio…' : 'Invia candidatura'} <ArrowRight size={17} aria-hidden="true"/></button>
      </form>}
    </div>
  </section>;
}

export default function LandingPage({ onStart, onPrivacy }) {
  return (
    <div className="public-page">
      <header className="public-header">
        <Brand />
        <button type="button" className="btn btn-outline" onClick={() => onStart('professional')}>Accesso professionisti</button>
      </header>
      <main className="public-main">
        <section className="public-intro">
          <h1>Organizza la cura di ogni giorno</h1>
          <p>Per chi si prende cura di sé e per chi aiuta un familiare.</p>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart('family')}>
            Entra in Carmela <ArrowRight size={22} aria-hidden="true" />
          </button>
        </section>
        <ul className="public-features" aria-label="Cosa puoi fare con Carmela">
          {features.map(({ title, text, icon: Icon }) => (
            <li key={title}>
              <Icon size={28} aria-hidden="true" />
              <h2>{title}</h2>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <ListaAttesaSezione onPrivacy={onPrivacy} />
        <CollaboraSezione onPrivacy={onPrivacy} />
      </main>
      <footer className="public-footer">
        <span>Carmela · per chi assiste un familiare</span>
        {onPrivacy && (
          <button type="button" className="footer-privacy-link" onClick={onPrivacy}>
            Informativa sulla Privacy
          </button>
        )}
      </footer>
    </div>
  );
}
