// Regole e testi del profilo dell'assistito (SRS RF-03, RF-04, RF-13, RF-14, RF-17, RF-21, RF-38).
// Solo funzioni pure: le usano l'interfaccia, il contesto dati e i test.

// ── Anagrafica ────────────────────────────────────────────────────────────────

export const LEGGE_104 = [
  { id: 'no', label: 'Non riconosciuta' },
  { id: 'in_corso', label: 'Domanda in corso' },
  { id: 'art3c1', label: 'Riconosciuta (art. 3 comma 1)' },
  { id: 'art3c3', label: 'Riconosciuta con gravità (art. 3 comma 3)' },
];

export const CONVIVENZA = [
  { id: '', label: 'Non indicata' },
  { id: 'solo', label: 'Vive da solo/a' },
  { id: 'caregiver', label: 'Vive con il caregiver' },
  { id: 'famiglia', label: 'Vive con altri familiari' },
  { id: 'struttura', label: 'Vive in una struttura' },
];

export const CAPACITA = [
  { id: 'capace', label: 'Sì, decide da sola/o', hint: 'Riceverà un link per dare il consenso (RF-05).' },
  { id: 'non_autonomo', label: 'No, la rappresento io', hint: 'Serve la nomina o la delega (RF-38); il codice fiscale va nell’anagrafica.' },
];

export const PROFILO_VUOTO = {
  codice_fiscale: '',
  comune: '',
  medico_base: '',
  medico_telefono: '',
  medico_email: '',
  convivenza: '',
  capacita: '',
  isee_valore: '',
  isee_anno: '',
  legge104: 'no',
  invalidita_percentuale: '',
  accompagnamento: false,
};

const CF_REGEX = /^[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]$/;

/** Controllo di FORMATO del codice fiscale (non dell'esistenza). Vuoto è ammesso. */
export function codiceFiscaleValido(cf) {
  const v = String(cf ?? '').trim().toUpperCase();
  return v === '' || CF_REGEX.test(v);
}

/** Valida e normalizza i dati anagrafici aggiuntivi. Lancia Error con un messaggio semplice. */
export function normalizzaProfilo(input, { annoCorrente = new Date().getFullYear() } = {}) {
  const p = { ...PROFILO_VUOTO, ...input };
  const cf = String(p.codice_fiscale ?? '').trim().toUpperCase();
  if (!codiceFiscaleValido(cf)) throw new Error('Il codice fiscale non ha il formato giusto (16 caratteri).');
  const testo = (v, max) => String(v ?? '').trim().slice(0, max);

  const iseeTesto = String(p.isee_valore ?? '').trim().replace(',', '.');
  const isee = iseeTesto === '' ? null : Number(iseeTesto);
  if (isee !== null && (!Number.isFinite(isee) || isee < 0 || isee > 1_000_000)) throw new Error('Il valore ISEE non è valido.');
  const annoTesto = String(p.isee_anno ?? '').trim();
  const anno = annoTesto === '' ? null : Number(annoTesto);
  if (anno !== null && (!Number.isInteger(anno) || anno < 2015 || anno > annoCorrente + 1)) throw new Error("L'anno dell'ISEE non è valido.");

  const invTesto = String(p.invalidita_percentuale ?? '').trim();
  const inv = invTesto === '' ? null : Number(invTesto);
  if (inv !== null && (!Number.isInteger(inv) || inv < 0 || inv > 100)) throw new Error("La percentuale di invalidità va da 0 a 100.");

  if (!LEGGE_104.some((l) => l.id === p.legge104)) throw new Error('Stato Legge 104 non valido.');
  if (!CONVIVENZA.some((c) => c.id === p.convivenza)) throw new Error('Convivenza non valida.');
  if (p.capacita && !CAPACITA.some((c) => c.id === p.capacita)) throw new Error('Scelta sul consenso non valida.');

  const telefono = String(p.medico_telefono ?? '').trim();
  if (telefono && !/^\+?[0-9 ]{6,20}$/.test(telefono)) throw new Error('Il numero del medico non è valido: usa solo cifre e spazi.');
  const email = String(p.medico_email ?? '').trim();
  if (email && !EMAIL.test(email)) throw new Error("L'email del medico non è valida.");

  return {
    codice_fiscale: cf,
    comune: testo(p.comune, 80),
    medico_base: testo(p.medico_base, 90),
    medico_telefono: telefono,
    medico_email: email.slice(0, 120),
    convivenza: p.convivenza,
    capacita: p.capacita || '',
    isee_valore: isee,
    isee_anno: anno,
    legge104: p.legge104,
    invalidita_percentuale: inv,
    accompagnamento: Boolean(p.accompagnamento),
  };
}

/** Quanti campi chiave dell'anagrafica sono compilati: alimenta il "prossimo passo". */
export function completezzaAnagrafica(recipient, profilo) {
  const campi = [
    Boolean(recipient?.regione),
    Boolean(recipient?.anno_nascita),
    Boolean(profilo?.comune),
    Boolean(profilo?.codice_fiscale),
    Boolean(profilo?.medico_base),
    profilo?.isee_valore != null,
    Boolean(profilo?.capacita),
  ];
  return { compilati: campi.filter(Boolean).length, totale: campi.length };
}

// ── Terapie ───────────────────────────────────────────────────────────────────

const ORARIO = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "8:00, 20:00" → ["08:00","20:00"], ordinati e senza doppioni. */
export function parseOrari(testo) {
  const orari = String(testo ?? '').split(/[,;\s]+/).filter(Boolean).map((o) => {
    const [h, m = '00'] = o.replace('.', ':').split(':');
    return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
  });
  const errato = orari.find((o) => !ORARIO.test(o));
  if (errato) throw new Error(`Orario non valido: ${errato}. Usa il formato 08:00.`);
  return [...new Set(orari)].sort();
}

export function normalizzaTerapia(input) {
  const farmaco = String(input.farmaco ?? '').trim();
  if (!farmaco) throw new Error('Indica il nome del farmaco.');
  const dose = String(input.dose ?? '').trim();
  if (!dose) throw new Error('Indica la dose (per esempio: 1 compressa).');
  const orari = Array.isArray(input.orari) ? input.orari : parseOrari(input.orari);
  if (!orari.length) throw new Error('Indica almeno un orario.');
  const aic = String(input.aic ?? '').trim();
  if (aic && !/^\d{9}$/.test(aic)) throw new Error('Il codice AIC ha 9 cifre.');
  return {
    farmaco: farmaco.slice(0, 120),
    principio_attivo: String(input.principio_attivo ?? '').trim().slice(0, 120),
    aic: aic || null,
    dose: dose.slice(0, 60),
    orari,
    indicazione: String(input.indicazione ?? '').trim().slice(0, 120),
    note: String(input.note ?? '').trim().slice(0, 300),
  };
}

// ── Documenti ─────────────────────────────────────────────────────────────────

export const TIPI_DOCUMENTO = [
  { id: 'verbale_104', label: 'Verbale Legge 104', hint: 'Rilasciato da INPS dopo la visita della commissione.' },
  { id: 'verbale_invalidita', label: 'Verbale di invalidità civile', hint: 'Indica la percentuale riconosciuta.' },
  { id: 'isee', label: 'Attestazione ISEE', hint: 'Si chiede gratis al CAF o sul portale INPS.' },
  { id: 'referto', label: 'Referto o certificato medico', hint: 'Referti di visite, esami, certificati del medico.' },
  { id: 'delega', label: 'Nomina o delega', hint: 'Decreto di amministratore di sostegno, tutore o delega firmata.' },
  { id: 'altro', label: 'Altro documento', hint: '' },
];

export const MIME_AMMESSI = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_BYTES = 10 * 1024 * 1024; // RNF-05

export function etichettaTipo(id) {
  return TIPI_DOCUMENTO.find((t) => t.id === id)?.label || 'Documento';
}

/** Messaggio semplice se il file non va bene (UC-04 flusso 3a), altrimenti null. */
export function erroreFile({ size, type }) {
  if (!MIME_AMMESSI.includes(type)) return 'Puoi caricare solo PDF o foto (JPG, PNG).';
  if (size > MAX_BYTES) return 'Il file supera 10 MB: prova a fotografare una pagina alla volta.';
  if (size === 0) return 'Il file è vuoto.';
  return null;
}

/**
 * Checklist dei documenti utili (RF-21): cosa c'è già e cosa manca.
 * La delega serve solo se l'assistito non è autonomo (RF-38); i verbali solo se la
 * pratica è avviata o riconosciuta, altrimenti sono suggeriti come "da chiedere".
 */
export function checklistDocumenti(profilo, documenti) {
  const presenti = new Set(documenti.map((d) => d.tipo));
  const voci = [
    { tipo: 'isee', motivo: 'Serve per quasi tutti i bonus.' },
    { tipo: 'verbale_104', motivo: profilo?.legge104 && profilo.legge104 !== 'no' ? 'Dà diritto a permessi e agevolazioni.' : 'Se non c’è ancora, Carmelina ti spiega come chiederlo.' },
    { tipo: 'verbale_invalidita', motivo: 'Serve per indennità e accompagnamento.' },
    { tipo: 'referto', motivo: 'Aiuta a valutare i diritti.' },
  ];
  if (profilo?.capacita === 'non_autonomo') voci.unshift({ tipo: 'delega', motivo: 'Obbligatoria se rappresenti la persona (RF-38).', obbligatoria: true });
  return voci.map((v) => ({ ...v, label: etichettaTipo(v.tipo), presente: presenti.has(v.tipo) }));
}

export function formatoBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  const mb = n / 1024 / 1024;
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1).replace('.', ',')} MB`;
}

// ── Cerchio familiare ─────────────────────────────────────────────────────────

export const PERMESSI = [
  { id: 'completo', label: 'Completo', hint: 'Vede e modifica tutto, anche i documenti.' },
  { id: 'terapie', label: 'Aggiorna terapie', hint: 'Vede il profilo, aggiorna terapie e attività.' },
  { id: 'lettura', label: 'Solo visualizzazione', hint: 'Vede il profilo, non modifica nulla.' },
];

// Nel cerchio entrano anche le figure che assistono ogni giorno, non solo i familiari.
export const RAPPORTI = ['Figlio/a', 'Nipote', 'Fratello/Sorella', 'Coniuge', 'Genero/Nuora', 'Amico/a', 'Infermiere/a', 'Altro'];

export function etichettaPermesso(id) {
  return PERMESSI.find((p) => p.id === id)?.label || id;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// L'invito arriva nell'area Carmela del familiare: serve l'email del suo account.
export function normalizzaInvito(input) {
  const nome = String(input.nome ?? '').trim();
  if (!nome) throw new Error('Indica il nome del familiare.');
  const contatto = String(input.contatto ?? '').trim().toLowerCase();
  if (!EMAIL.test(contatto)) throw new Error('Inserisci l’email con cui il familiare usa Carmela.');
  if (!PERMESSI.some((p) => p.id === input.permesso)) throw new Error('Scegli un permesso.');
  return { nome: nome.slice(0, 70), contatto: contatto.slice(0, 120), rapporto: String(input.rapporto ?? '').trim().slice(0, 40), permesso: input.permesso };
}

// ── Esportazione per il medico (RF-17) ───────────────────────────────────────

const escape = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Pagina HTML stampabile (o salvabile in PDF dal browser) con patologie e terapie.
 * Contiene solo ciò che serve al medico: niente codice fiscale, niente documenti.
 */
export function htmlPerMedico({ recipient, profilo, patologie, terapie, oggi = new Date() }) {
  const eta = recipient?.anno_nascita ? `${oggi.getFullYear() - recipient.anno_nascita} anni circa` : 'non indicata';
  const data = oggi.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const righePatologie = patologie.length
    ? patologie.map((p) => `<li><strong>${escape(p.nome)}</strong>${p.data_diagnosi ? ` — dal ${escape(new Date(p.data_diagnosi).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }))}` : ''}${p.note ? `<br><small>${escape(p.note)}</small>` : ''}</li>`).join('')
    : '<li>Nessuna patologia inserita.</li>';
  const righeTerapie = terapie.length
    ? terapie.map((t) => `<tr><td><strong>${escape(t.farmaco)}</strong>${t.principio_attivo ? `<br><small>${escape(t.principio_attivo)}</small>` : ''}</td><td>${escape(t.dose)}</td><td>${escape(t.orari.join(', '))}</td><td>${escape(t.indicazione)}${t.note ? `<br><small>${escape(t.note)}</small>` : ''}</td></tr>`).join('')
    : '<tr><td colspan="4">Nessuna terapia inserita.</td></tr>';
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Terapie di ${escape(recipient?.nickname)} — ${escape(data)}</title>
<style>body{font-family:-apple-system,Segoe UI,Inter,sans-serif;color:#1f2a30;margin:32px;font-size:13px;line-height:1.5}h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:26px 0 8px;border-bottom:1px solid #ccd;padding-bottom:4px}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #e2e6e4}th{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#5b6a70}small{color:#5b6a70}.meta{color:#5b6a70}.nota{margin-top:30px;font-size:11px;color:#5b6a70}@media print{body{margin:12mm}}</style></head><body>
<h1>Riepilogo per il medico</h1>
<p class="meta">${escape(recipient?.nickname)} · età ${escape(eta)}${profilo?.medico_base ? ` · medico di base: ${escape(profilo.medico_base)}` : ''} · aggiornato al ${escape(data)}</p>
<h2>Patologie</h2><ul>${righePatologie}</ul>
<h2>Terapie in corso</h2><table><thead><tr><th>Farmaco</th><th>Dose</th><th>Orari</th><th>Indicazione e note</th></tr></thead><tbody>${righeTerapie}</tbody></table>
<p class="nota">Elenco compilato dalla famiglia con Carmela. Non è una prescrizione: verificare sempre con il medico.</p>
</body></html>`;
}
