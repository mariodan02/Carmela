export const REGISTER_CATEGORIES = [
  { id: 'terapia', label: 'Farmaci e terapie', shortLabel: 'Farmaco', emoji: '💊' },
  { id: 'alimentazione', label: 'Alimentazione', shortLabel: 'Pasto', emoji: '🍽️' },
  { id: 'igiene', label: 'Igiene e cura', shortLabel: 'Igiene', emoji: '🧼' },
  { id: 'visita', label: 'Visite e controlli', shortLabel: 'Visita', emoji: '🩺' },
  { id: 'task', label: 'Altra attività', shortLabel: 'Attività', emoji: '📌' },
];

export const PRIORITY_LEVELS = [
  { id: 'normal', label: 'Normale', emoji: '🟢' },
  { id: 'important', label: 'Importante', emoji: '🟠' },
  { id: 'urgent', label: 'Urgente', emoji: '🚨' },
];

export const LOG_STATUSES = {
  pending: 'Da fare',
  done: 'Svolta',
  missed: 'Non svolta',
};

/**
 * Chi ha svolto una voce del registro, come testo da mostrare.
 * completed_by_name è l'account che l'ha registrata (lo scrive il database);
 * performed_by_name è chi l'ha svolta davvero, se l'ha indicato chi registra.
 * Quando sono persone diverse si mostrano entrambi.
 */
export function descriviFirma(log) {
  if (!log || log.status === 'pending') return '';
  const svolta = (log.performed_by_name || '').trim();
  const account = (log.completed_by_name || '').trim();
  if (svolta && account && svolta !== account) return `${svolta} (registrata da ${account})`;
  return svolta || account || '—';
}

export function categoryMeta(categoryId) {
  return REGISTER_CATEGORIES.find((item) => item.id === categoryId) || REGISTER_CATEGORIES[4];
}

export function categoryLabel(categoryId) {
  return categoryMeta(categoryId).label;
}

export function categoryEmoji(categoryId) {
  return categoryMeta(categoryId).emoji;
}

export function priorityMeta(priorityId) {
  return PRIORITY_LEVELS.find((item) => item.id === priorityId) || PRIORITY_LEVELS[0];
}

export function todayIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftIsoDate(isoDate, deltaDays) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + deltaDays);
  return todayIsoDate(d);
}

export function formatItalianDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTimeFromIso(isoTimestamp) {
  if (!isoTimestamp) return '';
  return new Date(isoTimestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Combines recurring daily routines for a recipient with recorded logs for a specific date,
 * plus any ad-hoc (non-recurring) logs recorded on that date.
 */
export function buildDayEntries({ routines = [], logs = [], recipientId, date }) {
  if (!recipientId || !date) return [];

  const dayLogs = logs.filter((log) => log.recipient_id === recipientId && log.log_date === date);
  const logByRoutine = new Map();
  const adHocLogs = [];

  for (const log of dayLogs) {
    if (log.routine_id) {
      logByRoutine.set(log.routine_id, log);
    } else {
      adHocLogs.push({
        ...log,
        entryType: 'adhoc',
        key: `log-${log.id}`,
      });
    }
  }

  const routineEntries = routines
    .filter((routine) => routine.recipient_id === recipientId && routine.is_active !== false)
    .map((routine) => {
      const existing = logByRoutine.get(routine.id);
      if (existing) {
        return {
          ...existing,
          dosage_or_details: existing.dosage_or_details ?? routine.dosage_or_details ?? '',
          entryType: 'routine',
          key: `routine-${routine.id}`,
        };
      }
      return {
        id: null,
        routine_id: routine.id,
        recipient_id: routine.recipient_id,
        log_date: date,
        category: routine.category,
        title: routine.title,
        dosage_or_details: routine.dosage_or_details || '',
        scheduled_time: routine.scheduled_time,
        responsible_name: routine.responsible_name,
        assigned_to_name: routine.assigned_to_name,
        priority: routine.priority || 'normal',
        status: 'pending',
        completed_by_name: '',
        performed_by_name: '',
        completed_at: null,
        notes: '',
        entryType: 'routine',
        key: `routine-${routine.id}`,
      };
    });

  return [...routineEntries, ...adHocLogs].sort((a, b) =>
    (a.scheduled_time || '99:99').localeCompare(b.scheduled_time || '99:99')
  );
}

/**
 * Filters historical activity logs for a recipient across a date range and optional category.
 */
export function filterHistoryLogs({ logs = [], recipientId, category = 'all', fromDate = '', toDate = '' }) {
  return logs
    .filter((log) => {
      if (recipientId && log.recipient_id !== recipientId) return false;
      if (category && category !== 'all' && log.category !== category) return false;
      if (fromDate && log.log_date < fromDate) return false;
      if (toDate && log.log_date > toDate) return false;
      return true;
    })
    .sort((a, b) => {
      const dateCmp = (b.log_date || '').localeCompare(a.log_date || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.scheduled_time || '').localeCompare(a.scheduled_time || '');
    });
}

/**
 * Builds a structured clinical/care summary meant ONLY for explicit caregiver export
 * (never shared directly inside the platform with external professionals).
 */
export function buildMedicalSummary({ recipient, routines = [], logs = [], fromDate, toDate }) {
  const recipientId = recipient?.id;
  const scopedLogs = filterHistoryLogs({ logs, recipientId, fromDate, toDate });
  const activeTherapies = routines
    .filter((r) => r.recipient_id === recipientId && r.is_active !== false && r.category === 'terapia')
    .sort((a, b) => (a.scheduled_time || '').localeCompare(b.scheduled_time || ''));

  const medicationLogs = scopedLogs.filter((l) => l.category === 'terapia');
  const nutritionLogs = scopedLogs.filter((l) => l.category === 'alimentazione');
  const otherLogs = scopedLogs.filter((l) => l.category !== 'terapia' && l.category !== 'alimentazione');

  const doneMeds = medicationLogs.filter((l) => l.status === 'done').length;
  const missedMeds = medicationLogs.filter((l) => l.status === 'missed').length;

  return {
    generatedAt: new Date().toISOString(),
    period: { fromDate: fromDate || '', toDate: toDate || '' },
    recipient: recipient
      ? {
          id: recipient.id,
          nickname: recipient.nickname,
          relationship: recipient.relationship || '',
          regione: recipient.regione || '',
          anno_nascita: recipient.anno_nascita ?? null,
        }
      : null,
    activeTherapies,
    adherence: {
      done: doneMeds,
      missed: missedMeds,
      total: medicationLogs.length,
    },
    medicationLogs,
    nutritionLogs,
    otherLogs,
    allLogs: scopedLogs,
  };
}

function escapeCsvCell(value) {
  const raw = String(value ?? '');
  // Neutralize spreadsheet formula triggers before quoting.
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportMedicalCsv(summary) {
  const header = [
    'Data',
    'Orario previsto',
    'Categoria',
    'Attività / Farmaco / Pasto',
    'Stato',
    'Responsabile',
    'Assegnato a',
    'Svolta da',
    'Registrata da (account)',
    'Ora registrazione',
    'Dettagli e note',
  ];

  const rows = (summary?.allLogs || []).map((log) => [
    log.log_date,
    log.scheduled_time || '',
    categoryLabel(log.category),
    log.title,
    LOG_STATUSES[log.status] || log.status,
    log.responsible_name || '',
    log.assigned_to_name || '',
    log.performed_by_name || log.completed_by_name || '',
    log.completed_by_name || '',
    formatTimeFromIso(log.completed_at),
    log.notes || '',
  ]);

  const csvBody = [header, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
  return `\uFEFF${csvBody}`;
}

export function exportMedicalJson(summary) {
  return JSON.stringify(
    {
      exportVersion: '1.0',
      note: 'Esportazione generata dal caregiver per consultazione medica o portabilità (Art. 20 GDPR).',
      ...summary,
    },
    null,
    2
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLogRows(logs) {
  if (!logs.length) {
    return '<tr><td colspan="6" class="empty">Nessuna voce registrata nel periodo selezionato.</td></tr>';
  }
  return logs
    .map(
      (log) => `
      <tr>
        <td>${escapeHtml(formatItalianDate(log.log_date))}</td>
        <td>${escapeHtml(log.scheduled_time || '—')}</td>
        <td><strong>${escapeHtml(log.title)}</strong>${log.notes ? `<div class="note">${escapeHtml(log.notes)}</div>` : ''}</td>
        <td><span class="badge status-${escapeHtml(log.status)}">${escapeHtml(LOG_STATUSES[log.status] || log.status)}</span></td>
        <td>${escapeHtml(descriviFirma(log) || '—')}${log.completed_at ? ` (${escapeHtml(formatTimeFromIso(log.completed_at))})` : ''}</td>
        <td>${escapeHtml(log.responsible_name || '—')}</td>
      </tr>`
    )
    .join('');
}

export function buildPrintableReportHtml(summary) {
  const recipientName = escapeHtml(summary?.recipient?.nickname || 'Assistito');
  const relationship = escapeHtml(summary?.recipient?.relationship || '');
  const periodLabel = `${escapeHtml(formatItalianDate(summary?.period?.fromDate) || 'Inizio')} – ${escapeHtml(formatItalianDate(summary?.period?.toDate) || 'Oggi')}`;
  const generatedLabel = escapeHtml(new Date(summary?.generatedAt || Date.now()).toLocaleString('it-IT'));

  const therapiesRows = (summary?.activeTherapies || []).length
    ? summary.activeTherapies
        .map(
          (t) => `
        <tr>
          <td>${escapeHtml(t.scheduled_time)}</td>
          <td><strong>${escapeHtml(t.title)}</strong></td>
          <td>${escapeHtml(t.dosage_or_details || '—')}</td>
          <td>${escapeHtml(t.responsible_name || '—')}</td>
          <td>${escapeHtml(t.assigned_to_name || '—')}</td>
        </tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="empty">Nessuna terapia ricorrente attiva.</td></tr>';

  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>Riepilogo per il medico — ${recipientName}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1f2a30; line-height: 1.45; font-size: 12px; margin: 0; padding: 20px; }
    .header { border-bottom: 2px solid #3f6572; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
    h1 { margin: 0 0 4px; font-size: 20px; color: #1b2b35; }
    .meta { color: #535f66; font-size: 11px; }
    .summary-boxes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
    .box { border: 1px solid #dce5df; border-radius: 8px; padding: 10px 12px; background: #f8faf8; }
    .box span { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #5b726a; }
    .box strong { font-size: 16px; color: #1b2b35; }
    h2 { font-size: 14px; color: #284e5d; margin: 18px 0 8px; border-bottom: 1px solid #e4ece7; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #e3e9e5; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #f2f6f3; font-size: 11px; color: #31484f; }
    .note { color: #535f66; font-size: 11px; margin-top: 3px; }
    .empty { color: #78838a; text-align: center; font-style: italic; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; }
    .status-done { background: #e6f4ea; color: #235d3a; }
    .status-missed { background: #fdecea; color: #9c2b23; }
    .status-pending { background: #f2f4f5; color: #535f66; }
    .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #e3e9e5; font-size: 10px; color: #6d787d; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Riepilogo quotidiano per il medico</h1>
      <div class="meta"><strong>Assistito:</strong> ${recipientName}${relationship ? ` (${relationship})` : ''} · <strong>Periodo:</strong> ${periodLabel}</div>
    </div>
    <div class="meta">Generato da Carmela il ${generatedLabel}</div>
  </div>

  <div class="summary-boxes">
    <div class="box"><span>Farmaci assunti</span><strong>${summary.adherence.done} / ${summary.adherence.total}</strong></div>
    <div class="box"><span>Farmaci non svolti</span><strong>${summary.adherence.missed}</strong></div>
    <div class="box"><span>Registrazioni pasti</span><strong>${summary.nutritionLogs.length}</strong></div>
  </div>

  <h2>Terapie ricorrenti attive</h2>
  <table>
    <thead>
      <tr><th>Orario</th><th>Farmaco / Terapia</th><th>Dose / Indicazioni</th><th>Responsabile</th><th>Assegnato a</th></tr>
    </thead>
    <tbody>${therapiesRows}</tbody>
  </table>

  <h2>Storico somministrazione farmaci</h2>
  <table>
    <thead>
      <tr><th>Data</th><th>Ora prev.</th><th>Farmaco e note</th><th>Esito</th><th>Svolta da</th><th>Responsabile</th></tr>
    </thead>
    <tbody>${renderLogRows(summary.medicationLogs)}</tbody>
  </table>

  <h2>Storico alimentazione e pasti</h2>
  <table>
    <thead>
      <tr><th>Data</th><th>Ora prev.</th><th>Pasto / Alimenti</th><th>Esito</th><th>Registrata da</th><th>Responsabile</th></tr>
    </thead>
    <tbody>${renderLogRows(summary.nutritionLogs)}</tbody>
  </table>

  <h2>Altre attività quotidiane</h2>
  <table>
    <thead>
      <tr><th>Data</th><th>Ora prev.</th><th>Attività e note</th><th>Esito</th><th>Svolta da</th><th>Responsabile</th></tr>
    </thead>
    <tbody>${renderLogRows(summary.otherLogs)}</tbody>
  </table>

  <div class="footer">
    Documento esportato direttamente dal caregiver a scopo informativo per il colloquio medico. Carmela non condivide automaticamente questi dati con soggetti terzi.
  </div>
</body>
</html>`;
}
