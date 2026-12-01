import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../components/ui/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import { erroreDb } from '../lib/accesso.js';
import { supabase } from '../lib/supabase.js';

const statuses = {
  pending: 'In attesa di approvazione',
  approved: 'Collegamento attivo',
  declined: 'Richiesta rifiutata',
  revoked: 'Collegamento revocato',
  cancelled: 'Richiesta annullata',
};

// Collegamenti caregiver ↔ paziente. Il profilo di cura è del paziente: il
// caregiver chiede di collegarsi per email e, se gli aveva già creato un profilo,
// glielo affida; approvando, il caregiver lo segue con permesso completo
// (supabase/schema.sql, update_care_connection). Il caregiver vede la stessa
// sezione dentro Assistiti.
export default function ConnectionsPage() {
  const { user } = useAuth();
  const patient = user.role === 'patient';
  return <div className="screen-enter">
    <PageHeader title={patient ? 'Chi mi aiuta' : 'Collegamenti con i pazienti'}
      description={patient
        ? 'Qui arrivano le richieste dei caregiver che vogliono aiutarti a gestire il tuo profilo. Approvando, lo vedono e lo aggiornano con te; puoi revocare quando vuoi.'
        : 'Collegati al profilo di chi assisti, se ha un suo account Carmela: il collegamento si attiva quando approva la richiesta.'} />
    <CollegamentiSezione />
  </div>;
}

/** Per la Home del paziente: solo le richieste da decidere; se non ce ne sono non compare. */
export function RichiesteInAttesa() {
  return <CollegamentiSezione soloInAttesa />;
}

/** Inviti e collegamenti caregiver ↔ paziente (funzioni del database, solo con account reale). */
export function CollegamentiSezione({ soloInAttesa = false }) {
  const { user } = useAuth();
  const care = useCareData();
  const profile = useProfileData();
  const patient = user.role === 'patient';
  // Si può affidare al paziente solo un profilo creato dal caregiver stesso.
  const affidabili = patient ? [] : care.recipients.filter((r) => care.accessoDi(r.id) === 'proprietario');
  const [connections, setConnections] = useState([]);
  const [profilo, setProfilo] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const profiloScelto = affidabili.some((r) => r.id === profilo) ? profilo : '';

  const carica = useCallback(async () => {
    const { data, error: loadError } = await supabase.rpc('list_care_connections');
    if (loadError) throw erroreDb(loadError, 'Impossibile caricare i collegamenti.');
    setConnections(data || []);
  }, []);

  useEffect(() => {
    let active = true;
    carica().catch((e) => active && setError(e.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [carica]);

  async function run(operation, params, onSuccess) {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const { data, error: operationError } = await supabase.rpc(operation, params);
      if (operationError) throw erroreDb(operationError);
      onSuccess?.(data);
      await carica().catch(() => { throw new Error('Operazione completata. Riapri questa pagina per aggiornare i collegamenti.'); });
      // Approvare o revocare cambia i profili visibili: si ricaricano i dati.
      if (['approve', 'revoke'].includes(params?.action)) { care.reload(); profile.reload(); }
    } catch (failure) {
      setError(failure.message || 'Operazione non riuscita.');
    } finally {
      setBusy(false);
    }
  }

  function richiedi(event) {
    event.preventDefault();
    const indirizzo = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(indirizzo)) {
      setError('Inserisci l’email con cui la persona usa Carmela.');
      return;
    }
    const params = { patient_email: indirizzo, ...(profiloScelto ? { target_recipient: profiloScelto } : {}) };
    run('request_patient_link', params, (id) => {
      if (!id) throw new Error('Nessun account paziente con email confermata a questo indirizzo. Chiedi alla persona di registrarsi su Carmela come paziente, poi riprova.');
      setEmail('');
      setProfilo('');
      setFeedback('Richiesta inviata: comparirà nella sua area Carmela, dove potrà approvarla.');
    });
  }

  function change(id, action) {
    run('update_care_connection', { connection_id: id, action });
  }

  const visibili = soloInAttesa ? connections.filter((c) => c.status === 'pending') : connections;
  if (soloInAttesa && !visibili.length && !error) return null;
  const nomeProfilo = affidabili.find((r) => r.id === profiloScelto)?.nickname;

  return <>
    {!patient && <section className="panel task-panel connection-panel" aria-label="Collegati a un paziente">
      <form className="simple-form" onSubmit={richiedi}>
        <label>Email del suo account paziente
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)}
            autoComplete="off" spellCheck={false} maxLength={120} placeholder="nome@esempio.it" />
        </label>
        {affidabili.length > 0 && <label>Gli avevi già creato un profilo?
          <select value={profiloScelto} onChange={(event) => setProfilo(event.target.value)}>
            <option value="">No: mi collego al suo profilo</option>
            {affidabili.map((r) => <option key={r.id} value={r.id}>Sì: {r.nickname}</option>)}
          </select>
        </label>}
        <p className="quiet small-note">{nomeProfilo
          ? `Approvando, il profilo «${nomeProfilo}» con tutti i dati passerà a lui: diventerà il proprietario e tu continuerai a seguirlo con permesso completo.`
          : 'Approvando, vedrai il suo profilo e potrai aggiornarlo con permesso completo.'}</p>
        <div><button type="submit" className="btn btn-primary" disabled={busy || loading}>Invia richiesta</button></div>
      </form>
      {error && <div className="form-error" role="alert">{error}</div>}
      {feedback && <div className="form-success" role="status">{feedback}</div>}
    </section>}

    <section className="panel task-panel connection-panel" aria-labelledby={soloInAttesa ? undefined : 'connection-list-title'} aria-label={soloInAttesa ? 'Richieste di collegamento' : undefined}>
      <div className="panel-heading"><h2 id={soloInAttesa ? undefined : 'connection-list-title'}>{soloInAttesa ? 'Richieste di collegamento' : 'Richieste e collegamenti'}</h2></div>
      {patient && error && <div className="form-error" role="alert">{error}</div>}
      {loading && <p role="status">Caricamento…</p>}
      {!loading && !visibili.length && !error && <p>{patient
        ? 'Quando un caregiver ti manda una richiesta, la trovi qui.'
        : 'Qui vedrai le richieste e il loro stato.'}</p>}
      <div className="clean-list">
        {visibili.map((connection) => <article className="connection-row" key={connection.id}>
          <div>
            <strong>{patient
              ? connection.other_name || 'Un caregiver'
              : [connection.recipient_name, connection.other_name]
                .filter((nome, i, nomi) => nome && nomi.indexOf(nome) === i).join(' · ') || 'Richiesta a un paziente'}</strong>
            <p>{statuses[connection.status] || connection.status}</p>
            <small>{new Date(connection.created_at).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' })}</small>
          </div>
          {patient && connection.status === 'pending' && <>
            <p>{connection.porta_profilo
              ? `Ti ha già preparato un profilo («${connection.recipient_name}»). Approvando, quel profilo con tutti i dati diventa tuo e sostituisce il tuo profilo vuoto; ${connection.other_name || 'il caregiver'} continuerà a seguirlo con permesso completo.`
              : `Approvando, ${connection.other_name || 'il caregiver'} vedrà il tuo profilo e potrà aggiornarlo con permesso completo.`}
              {' '}Potrai revocare il collegamento in qualsiasi momento.</p>
            <div className="connection-actions">
              <button type="button" className="btn btn-primary" disabled={busy}
                onClick={() => change(connection.id, 'approve')}>Approva collegamento</button>
              <button type="button" className="btn btn-outline" disabled={busy}
                onClick={() => change(connection.id, 'decline')}>Rifiuta</button>
            </div>
          </>}
          {!soloInAttesa && connection.status === 'approved' && <div>
            <button type="button" className="btn btn-outline" disabled={busy}
              onClick={() => change(connection.id, 'revoke')}>Revoca collegamento</button>
          </div>}
          {!patient && connection.status === 'pending' && <div>
            <button type="button" className="btn btn-outline" disabled={busy}
              onClick={() => change(connection.id, 'cancel')}>Annulla richiesta</button>
          </div>}
        </article>)}
      </div>
    </section>
  </>;
}
