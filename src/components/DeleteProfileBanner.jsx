import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * RF-06 / UC-19: opzione e conferma inline per la cancellazione autonoma del profilo e dei dati collegati.
 * Usato nella schermata profilo (`compact`) oppure come banner autonomo.
 */
export default function DeleteProfileBanner({ compact = false }) {
  const { user, deleteAccount } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;

  async function handleConfirmDelete(event) {
    event.preventDefault();
    if (!checked) {
      setError('Spunta la casella di conferma per procedere.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await deleteAccount();
    } catch (err) {
      setError(err.message || 'Impossibile eliminare il profilo.');
      setBusy(false);
    }
  }

  const openConfirm = () => {
    setError('');
    setChecked(false);
    setConfirmOpen(true);
  };

  if (compact) {
    return (
      <div className="account-delete-zone" id="elimina-profilo">
        {!confirmOpen ? (
          <button type="button" className="account-menu-item is-danger" onClick={openConfirm}>
            <Trash2 size={15} />
            <span>Elimina profilo e dati</span>
          </button>
        ) : (
          <form className="delete-confirm-box is-compact" onSubmit={handleConfirmDelete}>
            <div className="delete-confirm-head">
              <strong>Elimina definitivamente?</strong>
              <button
                type="button"
                className="icon-btn"
                aria-label="Chiudi conferma"
                onClick={() => setConfirmOpen(false)}
              >
                <X size={15} />
              </button>
            </div>
            <label className="calendar-toggle-label">
              <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              <span>
                {user.isDemo
                  ? 'Azzera questa sessione demo.'
                  : 'Confermo di eliminare account e dati.'}
              </span>
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <div className="inline-check-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmOpen(false)}>
                Annulla
              </button>
              <button type="submit" className="btn btn-danger btn-sm" disabled={busy || !checked}>
                {busy ? 'Elimino…' : 'Conferma'}
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  return (
    <section className="panel delete-profile-banner" id="elimina-profilo" aria-label="Eliminazione del profilo">
      <div className="delete-profile-row">
        <div className="delete-profile-copy">
          <span className="eyebrow">PRIVACY E CONTROLLO · RF-06</span>
          <h3>Cancellazione profilo e dati</h3>
          <p>
            Puoi eliminare in qualsiasi momento il tuo profilo e tutti i dati collegati (assistiti, registro, calendario
            e documenti) senza dover contattare nessuno.
          </p>
        </div>
        {!confirmOpen && (
          <button type="button" className="btn btn-danger" onClick={openConfirm}>
            <Trash2 size={16} /> Elimina profilo e dati
          </button>
        )}
      </div>

      {confirmOpen && (
        <form className="delete-confirm-box" onSubmit={handleConfirmDelete}>
          <div className="delete-confirm-head">
            <strong>Confermi l’eliminazione definitiva?</strong>
            <button type="button" className="icon-btn" aria-label="Chiudi conferma" onClick={() => setConfirmOpen(false)}>
              <X size={17} />
            </button>
          </div>
          <label className="calendar-toggle-label">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <span>
              {user.isDemo
                ? 'Confermo di voler chiudere ed azzerare questa sessione demo.'
                : 'Confermo di voler eliminare definitivamente il mio account e tutti i dati collegati.'}
            </span>
          </label>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="inline-check-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmOpen(false)}>
              Annulla
            </button>
            <button type="submit" className="btn btn-danger btn-sm" disabled={busy || !checked}>
              {busy ? 'Eliminazione…' : 'Conferma eliminazione'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
