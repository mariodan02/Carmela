import { useCallback, useEffect, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { useCareData } from '../context/CareDataContext.jsx';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import { erroreDb } from '../lib/accesso.js';
import { etichettaPermesso } from '../lib/profilo.js';
import { supabase } from '../lib/supabase.js';

/**
 * Per il familiare: inviti ricevuti nel cerchio di un assistito (accetta o rifiuta)
 * e cerchi di cui fa già parte (può lasciarli). Solo con account reale; se non c'è
 * nulla da mostrare non compare.
 */
export default function InvitiCerchio() {
  const care = useCareData();
  const profile = useProfileData();
  const [inviti, setInviti] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const carica = useCallback(async () => {
    const { data, error: e } = await supabase.rpc('list_circle_invites_for_me');
    if (e) throw erroreDb(e, 'Impossibile caricare gli inviti.');
    setInviti(data || []);
  }, []);

  useEffect(() => {
    let active = true;
    carica().catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [carica]);

  async function rispondi(id, action) {
    // Uscire per sbaglio toglie l'accesso (e, per il caregiver collegato, il collegamento).
    if (action === 'leave' && !window.confirm('Vuoi davvero lasciare la cerchia? Non vedrai più questo profilo finché non ti invitano di nuovo.')) return;
    setBusy(true);
    setError('');
    try {
      const { error: e } = await supabase.rpc('update_circle_invite', { invite_id: id, action });
      if (e) throw erroreDb(e);
      await carica();
      // Accettare o lasciare cambia gli assistiti visibili.
      if (action !== 'decline') { care.reload(); profile.reload(); }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!inviti.length && !error) return null;
  // Quando il profilo è del paziente stesso, proprietario e profilo hanno lo stesso nome.
  const suo = (i) => i.owner_name && i.owner_name === i.recipient_name;
  const aperti = inviti.filter((i) => i.stato === 'invitato');
  const attivi = inviti.filter((i) => i.stato === 'attivo');

  return <section className="panel task-panel connection-panel" aria-label="Cerchi familiari">
    <div className="panel-heading"><div><span className="eyebrow">CERCHIA FAMILIARE</span><h2><UsersRound size={18}/> {aperti.length ? 'Ti hanno invitato' : 'Assistiti che segui con altri'}</h2></div></div>
    {error && <div className="form-error" role="alert">{error}</div>}
    <div className="clean-list">
      {aperti.map((i) => <article className="connection-row" key={i.id}>
        <div>
          <strong>{suo(i) ? `${i.owner_name} ti invita a seguire il suo profilo` : `${i.owner_name || 'Un caregiver'} ti invita a seguire ${i.recipient_name}`}</strong>
          <p>Permesso: {etichettaPermesso(i.permesso)}. Accettando vedrai i suoi dati di cura; potrai uscire quando vuoi.</p>
        </div>
        <div className="connection-actions">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => rispondi(i.id, 'accept')}>Accetta</button>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => rispondi(i.id, 'decline')}>Rifiuta</button>
        </div>
      </article>)}
      {attivi.map((i) => <article className="connection-row" key={i.id}>
        <div>
          <strong>{suo(i) ? `${i.recipient_name} · il suo profilo` : `${i.recipient_name} · con ${i.owner_name || 'il caregiver principale'}`}</strong>
          <p>Permesso: {etichettaPermesso(i.permesso)}</p>
        </div>
        <div><button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => rispondi(i.id, 'leave')}>Lascia la cerchia</button></div>
      </article>)}
    </div>
  </section>;
}
