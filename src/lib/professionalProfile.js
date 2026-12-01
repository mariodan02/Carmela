export const PRO_PROFILE_STORAGE_KEY = 'carmela.proProfilePreview';

export const ORDINI_PROFESSIONALI = [
  'Ordine dei Medici Chirurghi e degli Odontoiatri (FNOMCeO)',
  'Ordine delle Professioni Infermieristiche (OPI)',
  'Ordine degli Psicologi (CNOP)',
  'Ordine TSRM e PSTRP (Fisioterapisti e Riabilitazione)',
  'Ordine degli Assistenti Sociali (CNOAS)',
  'Altro albo o elenco professionale',
];

export const PRO_CATEGORIES = [
  'Medico chirurgo',
  'Odontoiatra',
  'Psicologo / Psicoterapeuta',
  'Infermiere',
  'Fisioterapista',
  'Assistente sociale',
  'Esperto welfare',
  'Altro professionista',
];

export const SOCIAL_PLATFORMS = [
  'Instagram',
  'Facebook',
  'YouTube',
  'MioDottore',
  'X / Twitter',
  'ResearchGate / Altro',
];

export const DEFAULT_PRO_AVATARS = [
  { id: 'male', label: 'Avatar dottore', src: '/avatars/doctor-male.svg' },
  { id: 'female', label: 'Avatar dottoressa', src: '/avatars/doctor-female.svg' },
  { id: 'initials', label: 'Solo iniziali', src: '' },
];

export const DEFAULT_PRO_PROFILE = {
  displayName: 'Dott. Marco D.',
  categoria: 'Medico chirurgo',
  professione: 'Geriatria',
  ordine: ORDINI_PROFESSIONALI[0],
  provinciaOrdine: 'Caserta',
  numeroIscrizione: 'CE-04821',
  annoIscrizione: '2014',
  regione: 'Campania',
  provincia: 'Caserta',
  studioTelefono: '0823 000000',
  servizi: 'Visite geriatriche domiciliari, valutazione piani terapeutici e orientamento caregiver.',
  volontario: false,
  avatarUrl: '/avatars/doctor-male.svg',
  linkedinUrl: 'https://www.linkedin.com/in/dott-marco-d-geriatria',
  websiteUrl: 'https://www.studiogeriatricomarcod.example',
  socialPlatform: 'Instagram',
  socialUrl: 'https://www.instagram.com/dott.marcod.geriatria',
};

/**
 * Normalizza e valida un link esterno professionale accettando solo URL http/https sicuri.
 * Restituisce '' se il valore è vuoto o usa schemi non sicuri (es. javascript:, data:).
 */
export function sanitizeExternalUrl(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return '';
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol)) return '';
    if (!parsed.hostname || !parsed.hostname.includes('.')) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Valida la sorgente immagine profilo: asset locale (/avatars/...), URL http(s) o Data URL immagine.
 */
export function sanitizeAvatarSrc(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/avatars/') && /^\/avatars\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed);
}

/**
 * Restituisce le iniziali per l'avatar di fallback.
 */
export function proInitials(name = '') {
  const cleaned = String(name)
    .replace(/^(dott\.ssa|dott\.|dr\.ssa|dr\.|prof\.)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (!parts.length) return 'MD';
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

/**
 * Validazione della richiesta di registrazione medico/professionista (stile MioDottore PRO).
 */
export function validateProRegistration(fields = {}) {
  const nome = String(fields.name ?? '').trim();
  const categoria = String(fields.categoria ?? '').trim();
  const specializzazione = String(fields.specializzazione ?? '').trim();
  const ordine = String(fields.ordine ?? '').trim();
  const provinciaOrdine = String(fields.provinciaOrdine ?? '').trim();
  const numeroIscrizione = String(fields.numeroIscrizione ?? '').trim();
  const email = String(fields.email ?? '').trim();
  const password = String(fields.password ?? '');
  const anno = String(fields.annoIscrizione ?? '').trim();

  if (nome.length < 3) return 'Inserisci nome e titolo completo (es. Dott. Marco Rossi).';
  if (!categoria) return 'Seleziona la professione.';
  if (specializzazione.length < 2) return 'Indica la specializzazione o ambito principale.';
  if (!ordine) return 'Seleziona l’Ordine o Albo professionale di appartenenza.';
  if (provinciaOrdine.length < 2) return 'Indica la provincia dell’Ordine di iscrizione.';
  if (numeroIscrizione.length < 2) return 'Inserisci il numero di iscrizione all’Ordine / Albo.';
  if (anno && (!/^\d{4}$/.test(anno) || Number(anno) < 1950 || Number(anno) > 2030)) {
    return 'Inserisci un anno di iscrizione valido (4 cifre).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Inserisci un indirizzo email professionale valido.';
  if (password.length < 8) return 'La password deve avere almeno 8 caratteri.';
  if (!fields.acceptedVerification) {
    return 'Conferma la dichiarazione di veridicità per la verifica sull’Albo professionale.';
  }
  return '';
}

// Etichette salvate prima del passaggio al sentence case: tornano alla voce attuale dell'elenco.
const VECCHIE_ETICHETTE = {
  'Medico Chirurgo': 'Medico chirurgo',
  'Altro Albo o Elenco professionale': 'Altro albo o elenco professionale',
  // Avvocati e OSS non fanno più parte della piattaforma.
  'OSS / Esperto welfare': 'Esperto welfare',
  Avvocato: 'Altro professionista',
  'Ordine degli Avvocati (CNF)': 'Altro albo o elenco professionale',
};

export function loadProPreviewProfile(fallbackName) {
  const base = {
    ...DEFAULT_PRO_PROFILE,
    ...(fallbackName ? { displayName: fallbackName } : {}),
  };
  if (typeof window === 'undefined' || !window.localStorage) return base;
  try {
    const raw = window.localStorage.getItem(PRO_PROFILE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      ...(VECCHIE_ETICHETTE[parsed.categoria] ? { categoria: VECCHIE_ETICHETTE[parsed.categoria] } : {}),
      ...(VECCHIE_ETICHETTE[parsed.ordine] ? { ordine: VECCHIE_ETICHETTE[parsed.ordine] } : {}),
      avatarUrl: parsed.avatarUrl === '' ? '' : sanitizeAvatarSrc(parsed.avatarUrl) || base.avatarUrl,
    };
  } catch {
    return base;
  }
}

export function saveProPreviewProfile(profile) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PRO_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in preview mode.
  }
}
