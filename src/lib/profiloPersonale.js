// Profilo personale dell'utente (nome visualizzato, telefono, zona, sesso e anno
// di nascita per il ritratto). Dati non sanitari salvati nel browser (anteprima);
// usati dalla barra laterale e dalla pagina "Il tuo profilo". Chi salva avvisa
// gli altri con un evento.

export const EVENTO_PROFILO = 'carmela:profilo-personale';

// Ritratti già pronti per gli account dimostrativi (vedi demoAccounts.js).
const RITRATTI_DEMO = {
  'demo@carmela.example': { sesso: 'f', annoNascita: 1974 },
  'caregiver@carmela.test': { sesso: 'f', annoNascita: 1974 },
  'paziente@carmela.test': { sesso: 'm', annoNascita: 1948 },
  'familiare@carmela.test': { sesso: 'm', annoNascita: 1990 },
  'medico@carmela.example': { sesso: 'm', annoNascita: 1978 },
  'medico@carmela.test': { sesso: 'm', annoNascita: 1978 },
};

export function profiloPredefinito(user) {
  const ritratto = RITRATTI_DEMO[String(user?.email || '').toLowerCase()];
  return {
    displayName: user?.name || 'Caregiver',
    phone: user?.phone || (user?.isDemo ? '+39 333 000 0000 (esempio)' : ''),
    city: user?.isDemo ? 'Caserta, Campania' : '',
    sesso: ritratto?.sesso || '',
    annoNascita: ritratto?.annoNascita || '',
  };
}

export function loadPersonalProfile(user) {
  const defaults = profiloPredefinito(user);
  if (typeof window === 'undefined' || !window.localStorage || !user?.id) return defaults;
  try {
    const raw = window.localStorage.getItem(`carmela.personalProfile.${user.id}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return { ...defaults, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch {
    return defaults;
  }
}

/** Pulisce i campi; il nome vuoto torna a quello dell'account. Sesso e anno non validi diventano vuoti. */
export function pulisciProfilo(draft, user, oggi = new Date()) {
  const anno = Number(String(draft.annoNascita ?? '').trim());
  const annoValido = Number.isInteger(anno) && anno >= 1900 && anno <= oggi.getFullYear();
  return {
    displayName: String(draft.displayName ?? '').trim().slice(0, 60) || user?.name || 'Caregiver',
    phone: String(draft.phone ?? '').trim().slice(0, 40),
    city: String(draft.city ?? '').trim().slice(0, 60),
    sesso: draft.sesso === 'f' || draft.sesso === 'm' ? draft.sesso : '',
    annoNascita: annoValido ? anno : '',
  };
}

export function savePersonalProfile(userId, profile) {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage?.setItem(`carmela.personalProfile.${userId}`, JSON.stringify(profile));
  } catch {
    // Spazio pieno o navigazione privata: il profilo resta valido per questa sessione.
  }
  window.dispatchEvent(new CustomEvent(EVENTO_PROFILO, { detail: profile }));
}
