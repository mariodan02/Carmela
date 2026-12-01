import { shiftIsoDate, todayIsoDate } from './dailyRegister.js';

// ONLY fictional, synthetic data. Never copy real patients into demo mode.
export const demoRecipients = [
  { id: 'demo-recipient-1', nickname: 'Antonio', relationship: 'Papà', regione: 'Campania', anno_nascita: 1948, sesso: 'm', created_at: '2026-11-28T08:00:00Z' },
  { id: 'demo-recipient-2', nickname: 'Lucia', relationship: 'Zia', regione: 'Lazio', anno_nascita: null, sesso: 'f', created_at: '2026-11-28T08:00:00Z' },
];

export const demoFamilyCircle = ['Maria (Caregiver)', 'Marco (Figlio)', 'Elena (Nipote)'];

export const demoDailyRoutines = [
  {
    id: 'demo-routine-1',
    recipient_id: 'demo-recipient-1',
    category: 'terapia',
    title: 'Farmaco A (esempio) — 1 compressa',
    dosage_or_details: 'Prima di colazione con un bicchiere d’acqua',
    scheduled_time: '08:00',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Marco (Figlio)',
    priority: 'urgent',
    is_active: true,
  },
  {
    id: 'demo-routine-2',
    recipient_id: 'demo-recipient-1',
    category: 'alimentazione',
    title: 'Colazione e idratazione',
    dosage_or_details: 'Annotare cosa mangia e liquidi assunti',
    scheduled_time: '08:30',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Marco (Figlio)',
    priority: 'normal',
    is_active: true,
  },
  {
    id: 'demo-routine-3',
    recipient_id: 'demo-recipient-1',
    category: 'alimentazione',
    title: 'Pranzo',
    dosage_or_details: 'Pasto principale + acqua',
    scheduled_time: '12:30',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Maria (Caregiver)',
    priority: 'normal',
    is_active: true,
  },
  {
    id: 'demo-routine-4',
    recipient_id: 'demo-recipient-1',
    category: 'terapia',
    title: 'Farmaco B (esempio) — 1 compressa',
    dosage_or_details: 'Dopo cena',
    scheduled_time: '20:00',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Elena (Nipote)',
    priority: 'important',
    is_active: true,
  },
  {
    id: 'demo-routine-5',
    recipient_id: 'demo-recipient-2',
    category: 'igiene',
    title: 'Igiene mattutina e cambio',
    dosage_or_details: 'Controllo cute e idratazione',
    scheduled_time: '09:00',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Elena (Nipote)',
    is_active: true,
  },
];

const today = todayIsoDate();
const yesterday = shiftIsoDate(today, -1);
const inTwoDays = shiftIsoDate(today, 2);
const inFiveDays = shiftIsoDate(today, 5);

export const demoCalendarEvents = [
  {
    id: 'demo-cal-1',
    recipient_id: 'demo-recipient-1',
    event_type: 'visita',
    title: 'Visita geriatrica di controllo',
    event_date: inTwoDays,
    event_time: '10:30',
    location: 'Distretto Sanitario (esempio)',
    responsible_name: 'Maria (Caregiver)',
    priority: 'important',
    notes: 'Portare il PDF esportato del registro farmaci e alimentazione.',
    done: false,
  },
  {
    id: 'demo-cal-2',
    recipient_id: 'demo-recipient-1',
    event_type: 'scadenza',
    title: 'Scadenza rinnovo piano terapeutico / pratica 104',
    event_date: inFiveDays,
    event_time: '09:00',
    location: 'Patronato / Portale INPS',
    responsible_name: 'Marco (Figlio)',
    priority: 'urgent',
    notes: 'Verificare documenti nell’archivio prima della scadenza.',
    done: false,
  },
  {
    id: 'demo-cal-3',
    recipient_id: 'demo-recipient-2',
    event_type: 'visita',
    title: 'Prelievo ematico di controllo',
    event_date: today,
    event_time: '08:15',
    location: 'Laboratorio analisi',
    responsible_name: 'Elena (Nipote)',
    notes: 'A digiuno prima della colazione.',
    done: true,
  },
];

export const demoDailyLogs = [
  {
    id: 'demo-log-1',
    routine_id: 'demo-routine-1',
    recipient_id: 'demo-recipient-1',
    log_date: today,
    category: 'terapia',
    title: 'Farmaco A (esempio) — 1 compressa',
    dosage_or_details: 'Prima di colazione con un bicchiere d’acqua',
    scheduled_time: '08:00',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Marco (Figlio)',
    status: 'done',
    completed_by_name: 'Marco (Figlio)',
    completed_at: `${today}T08:07:00`,
    notes: 'Assunta puntualmente prima della colazione.',
  },
  {
    id: 'demo-log-2',
    routine_id: 'demo-routine-2',
    recipient_id: 'demo-recipient-1',
    log_date: today,
    category: 'alimentazione',
    title: 'Colazione e idratazione',
    dosage_or_details: 'Annotare cosa mangia e liquidi assunti',
    scheduled_time: '08:30',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Marco (Figlio)',
    status: 'done',
    completed_by_name: 'Marco (Figlio)',
    completed_at: `${today}T08:45:00`,
    notes: 'Tè leggero, 3 fette biscottate e 1 yogurt.',
  },
  {
    id: 'demo-log-3',
    routine_id: 'demo-routine-1',
    recipient_id: 'demo-recipient-1',
    log_date: yesterday,
    category: 'terapia',
    title: 'Farmaco A (esempio) — 1 compressa',
    dosage_or_details: 'Prima di colazione con un bicchiere d’acqua',
    scheduled_time: '08:00',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Marco (Figlio)',
    status: 'done',
    completed_by_name: 'Maria (Caregiver)',
    completed_at: `${yesterday}T08:15:00`,
    notes: 'Marco era fuori sede, somministrata da Maria.',
  },
  {
    id: 'demo-log-4',
    routine_id: 'demo-routine-3',
    recipient_id: 'demo-recipient-1',
    log_date: yesterday,
    category: 'alimentazione',
    title: 'Pranzo',
    dosage_or_details: 'Pasto principale + acqua',
    scheduled_time: '12:30',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Maria (Caregiver)',
    status: 'done',
    completed_by_name: 'Maria (Caregiver)',
    completed_at: `${yesterday}T13:10:00`,
    notes: 'Pastina in brodo, zucchine lesse e mela cotta. Bevuto 2 bicchieri d’acqua.',
  },
  {
    id: 'demo-log-5',
    routine_id: 'demo-routine-4',
    recipient_id: 'demo-recipient-1',
    log_date: yesterday,
    category: 'terapia',
    title: 'Farmaco B (esempio) — 1 compressa',
    dosage_or_details: 'Dopo cena',
    scheduled_time: '20:00',
    responsible_name: 'Maria (Caregiver)',
    assigned_to_name: 'Elena (Nipote)',
    status: 'missed',
    completed_by_name: 'Elena (Nipote)',
    completed_at: `${yesterday}T20:30:00`,
    notes: 'Assistito già addormentato con lieve nausea, dose saltata da segnalare al medico.',
  },
];

export const demoTasks = [
  { id: 'demo-task-1', recipient_id: 'demo-recipient-1', title: 'Ritirare i documenti', due_at: '2026-11-28T15:00:00', done: false },
  { id: 'demo-task-2', recipient_id: 'demo-recipient-1', title: 'Telefonare allo sportello informazioni', due_at: '2026-11-29T10:30:00', done: false },
  { id: 'demo-task-3', recipient_id: 'demo-recipient-2', title: 'Organizzare il trasporto', due_at: '2026-11-30T09:00:00', done: true },
];

// Profilo esteso (anagrafica, patologie, terapie, cerchio): tutto INVENTATO.
export const demoProfili = {
  'demo-recipient-1': {
    recipient_id: 'demo-recipient-1', codice_fiscale: '', comune: 'Caserta', medico_base: 'Dott.ssa Esempio', medico_telefono: '0823 000000', medico_email: 'studio@esempio.example',
    convivenza: 'caregiver', capacita: 'capace', isee_valore: 14200, isee_anno: 2026,
    legge104: 'in_corso', invalidita_percentuale: null, accompagnamento: false,
  },
};

export const demoPatologie = [
  { id: 'demo-pat-1', recipient_id: 'demo-recipient-1', nome: 'Ipertensione', data_diagnosi: '2015-03-01', note: '', created_at: '2026-11-28T08:00:00Z' },
  { id: 'demo-pat-2', recipient_id: 'demo-recipient-1', nome: 'Diabete di tipo 2', data_diagnosi: '2019-06-01', note: 'Controllo glicemia al mattino', created_at: '2026-11-28T08:00:00Z' },
];

export const demoTerapie = [
  { id: 'demo-ter-1', recipient_id: 'demo-recipient-1', farmaco: 'Ramipril 5 mg compresse', principio_attivo: 'Ramipril', aic: '026089025', dose: '1 compressa', orari: ['08:00'], indicazione: 'Pressione', note: '', created_at: '2026-11-28T08:00:00Z' },
  { id: 'demo-ter-2', recipient_id: 'demo-recipient-1', farmaco: 'Metformina 500 mg compresse', principio_attivo: 'Metformina cloridrato', aic: '029112016', dose: '1 compressa', orari: ['08:00', '20:00'], indicazione: 'Diabete', note: 'Durante i pasti', created_at: '2026-11-28T08:00:00Z' },
];

export const demoCerchio = [
  { id: 'demo-cer-1', recipient_id: 'demo-recipient-1', nome: 'Luca', contatto: 'luca@esempio.example', rapporto: 'Figlio/a', permesso: 'terapie', stato: 'attivo', created_at: '2026-11-20T08:00:00Z' },
];

// Professionisti INVENTATI per la demo: nessuno è verificato o contattabile.
const pro = (id, name, professione, specializzazione, citta, provincia, regione, volontario, extra = {}) =>
  ({ id: `demo-pro-${id}`, name, professione, specializzazione, citta, provincia, regione, volontario,
    initials: name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase(),
    ...extra });

export const demoProfessionals = [
  pro(1, 'Giulia R.', 'Fisioterapista', 'Riabilitazione a domicilio', 'Caserta', 'Caserta', 'Campania', false, {
    avatarUrl: '/avatars/doctor-female.svg',
    ordine: 'Albo TSRM e PSTRP · CE-1182',
    linkedinUrl: 'https://www.linkedin.com/',
  }),
  pro(2, 'Andrea M.', 'Psicologo', 'Supporto ai caregiver', 'Napoli', 'Napoli', 'Campania', false, {
    avatarUrl: '/avatars/doctor-male.svg',
    ordine: 'Ordine Psicologi Campania · NA-6504',
  }),
  pro(4, 'Marco D.', 'Medico', 'Geriatria', 'Salerno', 'Salerno', 'Campania', false, {
    avatarUrl: '/avatars/doctor-male.svg',
    ordine: 'Ordine Medici FNOMCeO · CE-04821',
    linkedinUrl: 'https://www.linkedin.com/in/dott-marco-d-geriatria',
    websiteUrl: 'https://www.studiogeriatricomarcod.example',
    socialPlatform: 'Instagram',
    socialUrl: 'https://www.instagram.com/dott.marcod.geriatria',
  }),
  pro(5, 'Anna V.', 'Psicologo', 'Gruppi di auto-aiuto', 'Caserta', 'Caserta', 'Campania', true, {
    avatarUrl: '/avatars/doctor-female.svg',
    ordine: 'Ordine Psicologi Campania · CE-3920',
  }),
  pro(6, 'Paolo S.', 'Esperto welfare', 'Pratiche Legge 104 e invalidità', 'Benevento', 'Benevento', 'Campania', true),
  pro(7, 'Sara L.', 'Infermiere', 'Medicazioni e prelievi a domicilio', 'Avellino', 'Avellino', 'Campania', false, {
    avatarUrl: '/avatars/doctor-female.svg',
    ordine: 'OPI Avellino · AV-2190',
  }),
  pro(9, 'Chiara B.', 'Assistente sociale', 'Servizi del Comune e ASL', 'Latina', 'Latina', 'Lazio', true),
  pro(10, 'Davide C.', 'Medico', 'Medicina palliativa', 'Roma', 'Roma', 'Lazio', true, {
    avatarUrl: '/avatars/doctor-male.svg',
    ordine: 'Ordine Medici Roma · RM-58102',
  }),
  pro(11, 'Francesca T.', 'Psicologo', 'Demenze e Alzheimer', 'Milano', 'Milano', 'Lombardia', false),
  pro(12, 'Roberto N.', 'Infermiere', 'Assistenza notturna', 'Bari', 'Bari', 'Puglia', false),
];

// The demo assistant is a local script, NOT a generative model nor genuine RAG.
export const demoAiResponse = {
  reply: 'Posso aiutarti a orientarti tra gli strumenti disponibili per chi assiste un familiare. Per informazioni aggiornate su prestazioni e requisiti, consulta le schede ufficiali INPS. Questa è una risposta dimostrativa: il RAG reale è attivo solo dopo la configurazione delle API.',
  sources: [{ title: 'INPS — portale istituzionale', url: 'https://www.inps.it/' }],
  demo: true,
};
