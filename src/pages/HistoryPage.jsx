import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  FileText,
  LockKeyhole,
  Printer,
} from 'lucide-react';
import { useCareData } from '../context/CareDataContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import IosEmoji from '../components/ui/IosEmoji.jsx';
import {
  LOG_STATUSES,
  REGISTER_CATEGORIES,
  buildMedicalSummary,
  buildPrintableReportHtml,
  categoryEmoji,
  categoryLabel,
  descriviFirma,
  exportMedicalCsv,
  exportMedicalJson,
  filterHistoryLogs,
  formatItalianDate,
  formatTimeFromIso,
  priorityMeta,
  shiftIsoDate,
  todayIsoDate,
} from '../lib/dailyRegister.js';

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printHtmlReport(html) {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.setAttribute('aria-hidden', 'true');
  document.body.appendChild(frame);

  const cleanup = () => {
    setTimeout(() => frame.remove(), 1500);
  };

  frame.onload = () => {
    try {
      const win = frame.contentWindow;
      if (!win) throw new Error('Anteprima di stampa non disponibile');
      win.focus();
      win.addEventListener('afterprint', cleanup, { once: true });
      win.print();
      setTimeout(cleanup, 60000);
    } catch {
      cleanup();
    }
  };
  frame.srcdoc = html;
}

export default function HistoryPage({ navigate, embedded = false, selectedRecipientIdOverride = '' }) {
  const { recipients, routines, dailyLogs } = useCareData();
  const today = todayIsoDate();

  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [category, setCategory] = useState('all');
  const [periodPreset, setPeriodPreset] = useState('30');
  const [fromDate, setFromDate] = useState(shiftIsoDate(today, -30));
  const [toDate, setToDate] = useState(today);
  const [feedback, setFeedback] = useState('');

  const effectiveRecipientId = embedded && selectedRecipientIdOverride ? selectedRecipientIdOverride : selectedRecipientId;
  const activeRecipient = useMemo(
    () => recipients.find((r) => r.id === effectiveRecipientId) || recipients[0] || null,
    [recipients, effectiveRecipientId]
  );

  const historyLogs = useMemo(
    () =>
      filterHistoryLogs({
        logs: dailyLogs,
        recipientId: activeRecipient?.id,
        category,
        fromDate,
        toDate,
      }),
    [dailyLogs, activeRecipient?.id, category, fromDate, toDate]
  );

  const medicalSummary = useMemo(
    () =>
      buildMedicalSummary({
        recipient: activeRecipient,
        routines,
        logs: dailyLogs,
        fromDate,
        toDate,
      }),
    [activeRecipient, routines, dailyLogs, fromDate, toDate]
  );

  function selectPreset(days) {
    setPeriodPreset(days);
    if (days !== 'custom') {
      setFromDate(shiftIsoDate(today, -Number(days)));
      setToDate(today);
    }
  }

  function handleExportPdf() {
    const html = buildPrintableReportHtml(medicalSummary);
    printHtmlReport(html);
    setFeedback('Anteprima di stampa aperta: scegli "Salva come PDF" per consegnare i dati al medico.');
  }

  function handleExportCsv() {
    const slug = (activeRecipient?.nickname || 'assistito').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    const csv = exportMedicalCsv(medicalSummary);
    downloadTextFile(`carmela-storico-${slug}-${fromDate}_${toDate}.csv`, csv, 'text/csv;charset=utf-8;');
    setFeedback('File CSV (Excel) scaricato.');
  }

  function handleExportJson() {
    const slug = (activeRecipient?.nickname || 'assistito').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    const json = exportMedicalJson(medicalSummary);
    downloadTextFile(`carmela-storico-${slug}-${fromDate}_${toDate}.json`, json, 'application/json;charset=utf-8;');
    setFeedback('File JSON scaricato.');
  }

  return (
    <div className={embedded ? 'history-embedded' : 'screen-enter'}>
      {!embedded && (
        <PageHeader
          eyebrow="STORICO & REPORT · RF-17"
          title="Storico completo. Pronto per il medico."
          description="Tutto ciò che è stato registrato: farmaci assunti o saltati, alimentazione, visite e attività. Puoi solo esportarlo tu per il medico."
        />
      )}

      {!recipients.length ? (
        <div className="panel">
          <EmptyState
            icon={FileText}
            title="Nessun assistito presente"
            description="Aggiungi prima un assistito per consultare ed esportare il suo storico."
            action={
              <button type="button" className="btn btn-primary" onClick={() => navigate('dashboard')}>
                Vai alla Home <ArrowRight size={16} />
              </button>
            }
          />
        </div>
      ) : (
        <>
          {!embedded && recipients.length > 1 && (
            <section className="panel register-toolbar" aria-label="Seleziona assistito">
              <div className="register-recipient-pills" role="group" aria-label="Seleziona assistito">
                {recipients.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    className={`recipient-pill ${activeRecipient?.id === person.id ? 'active' : ''}`}
                    onClick={() => setSelectedRecipientId(person.id)}
                  >
                    <strong>{person.nickname}</strong>
                    {person.relationship && <span>{person.relationship}</span>}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('tasks')}>
                Torna al Registro di oggi <ArrowRight size={15} />
              </button>
            </section>
          )}

          {feedback && <div className="form-success" role="status">{feedback}</div>}

          <section className="panel task-panel register-panel history-compact-panel">
            <div className="history-v5-toolbar">
              <div className="category-filter-row" role="group" aria-label="Filtra storico per tipo">
                <button
                  type="button"
                  className={`filter-chip ${category === 'all' ? 'active' : ''}`}
                  onClick={() => setCategory('all')}
                >
                  Tutti
                </button>
                {REGISTER_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`filter-chip ${category === cat.id ? 'active' : ''}`}
                    onClick={() => setCategory(cat.id)}
                  >
                    <IosEmoji symbol={cat.emoji} /> {cat.shortLabel}
                  </button>
                ))}
              </div>

              <label className="period-select-label">
                <span>Periodo</span>
                <select value={periodPreset} onChange={(e) => selectPreset(e.target.value)}>
                  <option value="7">Ultimi 7 giorni</option>
                  <option value="30">Ultimi 30 giorni</option>
                  <option value="90">Ultimi 3 mesi</option>
                  <option value="365">Ultimo anno</option>
                  <option value="custom">Date personalizzate</option>
                </select>
              </label>
            </div>

            {periodPreset === 'custom' && (
              <div className="history-filters">
                <label>
                  Dal
                  <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                </label>
                <label>
                  Al
                  <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                </label>
              </div>
            )}

            {historyLogs.length ? (
              <div className="history-timeline">
                {historyLogs.map((log) => {
                  const pInfo = log.priority && log.priority !== 'normal' ? priorityMeta(log.priority) : null;
                  return (
                    <article key={log.id} className={`history-entry priority-row-${log.priority || 'normal'}`}>
                      <div className="history-entry-icon"><IosEmoji symbol={categoryEmoji(log.category)} /></div>
                      <div className="history-entry-body">
                        <div className="register-title-line">
                          <strong>{log.title}</strong>
                          {pInfo && (
                            <span className={`priority-badge priority-${log.priority}`}>
                              <IosEmoji symbol={pInfo.emoji} /> {pInfo.label}
                            </span>
                          )}
                          <span className={`status-chip status-${log.status}`}>{LOG_STATUSES[log.status]}</span>
                        </div>
                        {log.notes && <p className="register-details">{log.notes}</p>}
                        <div className="register-people-meta">
                          <span>{formatItalianDate(log.log_date)}{log.scheduled_time ? `, ${log.scheduled_time}` : ''}</span>
                          <span>{categoryLabel(log.category)}</span>
                          <span>
                            {log.status === 'missed' ? 'Segnalata da' : 'Svolta da'}{' '}
                            <strong>{descriviFirma(log) || '—'}</strong>
                            {log.completed_at ? ` (${formatTimeFromIso(log.completed_at)})` : ''}
                          </span>
                          {log.responsible_name && <span>Resp: {log.responsible_name}</span>}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="Nessun evento trovato"
                description="Prova a cambiare filtro o periodo, oppure registra le attività nella sezione Registro."
              />
            )}
          </section>

          <section className="panel export-doctor-card is-compact-bottom" aria-label="Esportazione dati per il medico">
            <div className="export-doctor-copy">
              <span className="eyebrow">REPORT PER IL MEDICO · SOLO ESPORTAZIONE</span>
              <h2>Esporta storico e report</h2>
              <p>
                Carmela non condivide mai questi dati automaticamente: scarica il riepilogo e consegnalo in visita, al
                patronato o al CAF.
              </p>
              <div className="export-summary-pills">
                <span>
                  Farmaci svolti: <strong>{medicalSummary.adherence.done}/{medicalSummary.adherence.total}</strong>
                </span>
                <span>
                  Non svolti: <strong>{medicalSummary.adherence.missed}</strong>
                </span>
                <span>
                  Pasti registrati: <strong>{medicalSummary.nutritionLogs.length}</strong>
                </span>
              </div>
            </div>
            <div className="export-doctor-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPdf}>
                <Printer size={15} /> Esporta PDF
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
                <FileSpreadsheet size={15} /> Excel (CSV)
              </button>
              <button type="button" className="btn btn-subtle btn-sm" onClick={handleExportJson}>
                <Download size={15} /> JSON
              </button>
            </div>
          </section>

          <div className="privacy-line">
            <LockKeyhole size={17} />
            <span>L’esportazione per il medico avviene solo su tua richiesta e sul tuo dispositivo.</span>
          </div>
        </>
      )}
    </div>
  );
}
