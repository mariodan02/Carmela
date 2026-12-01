import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { useCareData } from './CareDataContext.jsx';
import { useProfileData } from './ProfileDataContext.jsx';
import { indiceValido, leggiPercorso, PERCORSO_INIZIALE, passiCompletati, statoPercorso } from '../lib/percorso.js';

// Avanzamento del percorso guidato (RF-08). Contiene solo l'avanzamento, mai dati
// sull'assistito: per questo con un account reale si può salvare nel browser
// (localStorage) e si riprende da dove ci si era fermati. In demo resta in memoria,
// così ogni presentazione riparte dal benvenuto.
// TODO: spostarlo nella tabella profiles per ritrovarlo su un altro dispositivo.

const PercorsoContext = createContext(null);
const chiave = (userId) => `carmela:percorso:${userId}`;

export function PercorsoProvider({ children }) {
  const { user } = useAuth();
  const { recipients, accessoDi } = useCareData();
  const { profiloDi, patologie, documenti, cerchio } = useProfileData();
  const [percorso, setPercorso] = useState(PERCORSO_INIZIALE);
  const persistente = Boolean(user && !user.isDemo);

  useEffect(() => {
    if (!user) { setPercorso(PERCORSO_INIZIALE); return; }
    setPercorso(persistente ? leggiPercorso(localStorage.getItem(chiave(user.id))) : PERCORSO_INIZIALE);
  }, [user?.id, persistente]);

  function aggiorna(modifica) {
    setPercorso((attuale) => {
      const nuovo = { ...attuale, ...modifica(attuale) };
      if (persistente) {
        try { localStorage.setItem(chiave(user.id), JSON.stringify(nuovo)); } catch { /* spazio pieno o privato: resta in memoria */ }
      }
      return nuovo;
    });
  }

  // Il percorso segue la prima persona aggiunta (quella del passo 1): la più vecchia
  // per data di creazione; a parità di data, la prima dell'elenco. Contano solo gli
  // assistiti propri: quelli condivisi da un cerchio familiare li completa il
  // caregiver principale, e chi segue soltanto assistiti altrui non ha il percorso.
  const propri = recipients.filter((r) => accessoDi(r.id) === 'proprietario');
  const soloCondivisi = recipients.length > 0 && propri.length === 0;
  const recipient = propri.reduce((primo, r) => (!primo || r.created_at < primo.created_at ? r : primo), null);
  const stato = useMemo(() => statoPercorso(passiCompletati({
    recipient, profilo: recipient ? profiloDi(recipient.id) : null,
    patologie, documenti, cerchio, bonusVisto: percorso.bonusVisto,
  }), percorso.saltati), [recipient, profiloDi, patologie, documenti, cerchio, percorso.bonusVisto, percorso.saltati]);

  const value = {
    percorso, stato, recipient,
    // Il percorso guidato riguarda chi gestisce un assistito: pazienti e professionisti hanno un'area propria.
    attivo: user?.role === 'caregiver' && !soloCondivisi,
    segnaBenvenuto: () => aggiorna(() => ({ benvenutoVisto: true })),
    vaiAlPasso: (i) => aggiorna(() => ({ passoCorrente: indiceValido(i) })),
    salta: (id) => aggiorna((a) => ({ saltati: a.saltati.includes(id) ? a.saltati : [...a.saltati, id] })),
    segnaBonus: () => aggiorna(() => ({ bonusVisto: true })),
  };
  return <PercorsoContext.Provider value={value}>{children}</PercorsoContext.Provider>;
}

export function usePercorso() {
  const context = useContext(PercorsoContext);
  if (!context) throw new Error('usePercorso must be used within PercorsoProvider');
  return context;
}
