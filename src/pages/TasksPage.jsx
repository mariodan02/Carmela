import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileDown,
  FileText,
  Heart,
  IdCard,
  Mail,
  Phone,
  Pill,
  Stethoscope,
  UsersRound,
  Clock3,
  LockKeyhole,
  Plus,
  Repeat,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import { isoDateFromTimestamp } from '../lib/calendar.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import RecipientPicker from '../components/ui/RecipientPicker.jsx';
import IosEmoji from '../components/ui/IosEmoji.jsx';
import HistoryPage from './HistoryPage.jsx';
import RegistroSettimanale from '../components/RegistroSettimanale.jsx';
import './profilo/profilo.css';
import AnagraficaTab from './profilo/AnagraficaTab.jsx';
import PatologieTab from './profilo/PatologieTab.jsx';
import TerapieTab from './profilo/TerapieTab.jsx';
import DocumentiTab from './profilo/DocumentiTab.jsx';
import CerchioTab from './profilo/CerchioTab.jsx';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import { avatarAssistito } from '../lib/avatar.js';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import { esportaPerMedico } from '../lib/esporta.js';
import {
  LOG_STATUSES,
  PRIORITY_LEVELS,
  REGISTER_CATEGORIES,
  buildDayEntries,
  categoryEmoji,
  descriviFirma,
  formatTimeFromIso,
  priorityMeta,
  shiftIsoDate,
  todayIsoDate,
} from '../lib/dailyRegister.js';

const formatTaskDate = (date) =>
  new Date(date).toLocaleString('it-IT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

function PriorityBadge({ priority }) {
  if (!priority || priority === 'normal') return null;
  const info = priorityMeta(priority);
  return (
    <span className={`priority-badge priority-${priority}`}>
      <IosEmoji symbol={info.emoji} /> {info.label}
    </span>
  );
}

function buildCalmSubtitle(entry) {
  const parts = [];
  if (entry.dosage_or_details) parts.push(entry.dosage_or_details);
  if (entry.status !== 'pending' && (entry.completed_by_name || entry.performed_by_name)) {
    const verb = entry.status === 'done' ? 'Svolta da' : 'Segnalata da';
    const when = entry.completed_at ? ` alle ${formatTimeFromIso(entry.completed_at)}` : '';
    parts.push(`${verb} ${descriviFirma(entry)}${when}`);
  } else {
    if (entry.assigned_to_name) parts.push(`Assegnata a ${entry.assigned_to_name}`);
    if (entry.responsible_name && entry.responsible_name !== entry.assigned_to_name) {
      parts.push(`Resp. ${entry.responsible_name}`);
    }
  }
  if (entry.notes) parts.push(entry.notes);
  return parts.join(' · ');
}

/**
 * Registro attività semplificato e diretto con Storico e PDF integrato.
 */
// Le sezioni del paziente, come nel mockup del profilo: la sua scheda e il suo registro
// in una sola fila di schede, con le stesse funzioni che ha il caregiver.
const SEZIONI_PAZIENTE = [
  { id: 'panoramica', label: 'Panoramica', icon: IdCard, Component: AnagraficaTab },
  { id: 'registro', label: 'Registro', icon: ClipboardCheck },
  { id: 'terapie', label: 'Terapie', icon: Pill, Component: TerapieTab },
  { id: 'patologie', label: 'Patologie', icon: Stethoscope, Component: PatologieTab },
  { id: 'documenti', label: 'Documenti', icon: FileText, Component: DocumentiTab },
  { id: 'cerchio', label: 'Cerchio', icon: UsersRound, Component: CerchioTab },
];

export default function TasksPage({ navigate, initialTab = 'today', recipientFocus = null }) {
  const { user, isLiveMode } = useAuth();
  const patient = user.role === 'patient';
  const {
    recipients,
    tasks,
    routines,
    dailyLogs,
    circlePeople,
    registerNotice,
    addTask,
    toggleTask,
    addRoutine,
    toggleRoutineActive,
    recordDailyEntry,
    addAdHocLog,
    puoSu,
  } = useCareData();

  const profileData = useProfileData();
  const today = todayIsoDate();
  const [activeTab, setActiveTab] = useState(initialTab === 'history' ? 'history' : 'today');
  const [sezione, setSezione] = useState(() => (SEZIONI_PAZIENTE.some((s) => s.id === initialTab) ? initialTab : 'registro'));
  // Aperto dalla scheda di un assistito, parte da quell'assistito.
  const [selectedRecipientId, setSelectedRecipientId] = useState(recipientFocus || '');
  const [selectedDate, setSelectedDate] = useState(today);
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Inline bright composer (no dark modal backdrop)
  const [composerOpen, setComposerOpen] = useState(false);
  const [repeatEveryDay, setRepeatEveryDay] = useState(false);
  const [newForm, setNewForm] = useState({
    category: 'task',
    priority: 'normal',
    title: '',
    dosage_or_details: '',
    scheduled_time: '08:00',
    due_at: '',
    responsible_name: user?.name || '',
    assigned_to_name: user?.name || '',
  });

  // Inline row completion confirmation
  const [activeCheckKey, setActiveCheckKey] = useState('');
  // Chi registra firma con il proprio account; "svolta da" serve solo se l'ha fatto un altro.
  const [checkForm, setCheckForm] = useState({ status: 'done', performed_by_name: '', notes: '' });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    setActiveTab(initialTab === 'history' ? 'history' : 'today');
  }, [initialTab]);

  const activeRecipient = useMemo(
    () => recipients.find((r) => r.id === selectedRecipientId) || recipients[0] || null,
    [recipients, selectedRecipientId]
  );
  // Cerchio familiare (src/lib/accesso.js): 'terapie' registra, 'completo' pianifica.
  const puoRegistrare = Boolean(activeRecipient) && puoSu(activeRecipient.id, 'terapie');
  const puoPianificare = Boolean(activeRecipient) && puoSu(activeRecipient.id, 'completo');

  const recipientRoutines = useMemo(
    () =>
      routines
        .filter((r) => r.recipient_id === activeRecipient?.id)
        .sort((a, b) => (a.scheduled_time || '').localeCompare(b.scheduled_time || '')),
    [routines, activeRecipient?.id]
  );

  const recipientOneOffTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.recipient_id === activeRecipient?.id)
        .sort((a, b) => new Date(a.due_at) - new Date(b.due_at)),
    [tasks, activeRecipient?.id]
  );

  const allDayEntries = buildDayEntries({ routines, logs: dailyLogs, recipientId: activeRecipient?.id, date: selectedDate });
  const dayEntries = [
    ...allDayEntries,
    ...recipientOneOffTasks
      .filter((task) => isoDateFromTimestamp(task.due_at) === selectedDate)
      .map((task) => ({
        key: `task-${task.id}`,
        entryType: 'task',
        category: 'task',
        title: task.title,
        scheduled_time: formatTimeFromIso(task.due_at),
        status: task.done ? 'done' : 'pending',
        task,
      })),
  ].sort((a, b) => (a.scheduled_time || '99:99').localeCompare(b.scheduled_time || '99:99'));
  const visibleEntries = categoryFilter === 'all' ? dayEntries : dayEntries.filter((entry) => entry.category === categoryFilter);
  const counts = { done: 0, pending: 0, missed: 0 };
  for (const entry of dayEntries) counts[entry.status] += 1;

  async function updateOneOffTask(task) {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await toggleTask(task);
      setFeedback(task.done ? 'Attività riportata tra quelle da fare.' : 'Attività segnata come fatta.');
    } catch (err) {
      setError(err.message || 'Impossibile aggiornare l’attività.');
    } finally {
      setBusy(false);
    }
  }

  function toggleComposer() {
    setError('');
    setFeedback('');
    setRepeatEveryDay(false);
    setNewForm({
      category: 'task',
      priority: 'normal',
      title: '',
      dosage_or_details: '',
      scheduled_time: '09:00',
      due_at: `${selectedDate}T09:00`,
      responsible_name: user?.name || '',
      assigned_to_name: user?.name || '',
    });
    setComposerOpen((open) => !open);
  }

  // Dalla vista settimanale: "Nuova voce" apre il composer nel registro del giorno,
  // un clic su una cella apre quel giorno.
  function apriComposer() {
    setActiveTab('today');
    if (!composerOpen) toggleComposer();
  }
  function apriGiorno(data) {
    setSelectedDate(data);
    setActiveTab('today');
  }

  function startInlineCheck(entry, initialStatus) {
    setError('');
    setFeedback('');
    const key = `${entry.key}-${entry.log_date}`;
    if (activeCheckKey === key && checkForm.status === initialStatus) {
      setActiveCheckKey('');
      return;
    }
    setActiveCheckKey(key);
    setCheckForm({
      status: initialStatus,
      performed_by_name: entry.performed_by_name || '',
      notes: entry.notes || '',
    });
  }

  async function submitInlineCheck(event, entry) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await recordDailyEntry({
        entry,
        status: checkForm.status,
        performed_by_name: checkForm.performed_by_name,
        notes: checkForm.notes,
      });
      setActiveCheckKey('');
      setFeedback('Registro aggiornato.');
    } catch (err) {
      setError(err.message || 'Impossibile aggiornare il registro.');
    } finally {
      setBusy(false);
    }
  }

  async function resetEntry(entry) {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await recordDailyEntry({
        entry,
        status: 'pending',
        performed_by_name: '',
        notes: entry.notes || '',
      });
      setActiveCheckKey('');
      setFeedback('Attività riportata su "Da fare".');
    } catch (err) {
      setError(err.message || 'Operazione non riuscita.');
    } finally {
      setBusy(false);
    }
  }

  async function submitNewActivity(event) {
    event.preventDefault();
    if (!activeRecipient) return;
    setBusy(true);
    setError('');
    try {
      if (repeatEveryDay) {
        await addRoutine({
          recipient_id: activeRecipient.id,
          category: newForm.category,
          priority: newForm.priority,
          title: newForm.title,
          dosage_or_details: newForm.dosage_or_details,
          scheduled_time: newForm.scheduled_time,
          responsible_name: newForm.responsible_name || user.name,
          assigned_to_name: newForm.assigned_to_name || user.name,
        });
        setFeedback('Attività aggiunta al piano di tutti i giorni!');
      } else if (newForm.due_at && newForm.due_at.slice(0, 10) !== selectedDate) {
        await addTask({
          title: newForm.title.trim(),
          recipient_id: activeRecipient.id,
          due_at: newForm.due_at,
        });
        setSelectedDate(newForm.due_at.slice(0, 10));
        setFeedback('Attività aggiunta.');
      } else {
        await addAdHocLog({
          recipient_id: activeRecipient.id,
          log_date: selectedDate,
          category: newForm.category,
          priority: newForm.priority,
          title: newForm.title,
          scheduled_time: newForm.scheduled_time,
          responsible_name: newForm.responsible_name || user.name,
          assigned_to_name: newForm.assigned_to_name || user.name,
          status: 'pending',
          notes: newForm.dosage_or_details,
        });
        setFeedback('Attività aggiunta.');
      }
      setComposerOpen(false);
      setCategoryFilter('all');
    } catch (err) {
      setError(err.message || 'Impossibile salvare.');
    } finally {
      setBusy(false);
    }
  }

  const schedaProfilo = patient && sezione !== 'registro' ? SEZIONI_PAZIENTE.find((s) => s.id === sezione) : null;
  const registroAttivo = !schedaProfilo && ['today', 'week'].includes(activeTab);
  const profiloPaziente = patient && activeRecipient ? profileData.profiloDi(activeRecipient.id) : null;
  const esportaProfilo = () => {
    setError('');
    const di = (items) => items.filter((item) => item.recipient_id === activeRecipient.id);
    try {
      esportaPerMedico({ recipient: activeRecipient, profilo: profileData.profiloDi(activeRecipient.id),
        patologie: di(profileData.patologie), terapie: di(profileData.terapie) });
    } catch (err) { setError(err.message); }
  };

  const pannelloRipetute = activeRecipient && (

      <section className="panel task-panel register-panel routines-drawer" aria-label="Abitudini quotidiane">
        <div className="task-panel-top">
          <div>
            <span className="eyebrow">PIANO QUOTIDIANO</span>
            <h2>Attività di tutti i giorni per {activeRecipient?.nickname}</h2>
          </div>
        </div>
        {recipientRoutines.length ? (
          <div className="register-list-simple">
            {recipientRoutines.map((routine) => (
              <div key={routine.id} className={`register-row-simple ${routine.is_active === false ? 'routine-paused' : ''}`}>
                <div className="register-simple-time">
                  <span className="register-simple-icon">
                    <IosEmoji symbol={categoryEmoji(routine.category)} />
                  </span>
                  <strong>{routine.scheduled_time}</strong>
                </div>
                <div className="register-simple-body">
                  <div className="register-title-line">
                    <strong>{routine.title}</strong>
                    <PriorityBadge priority={routine.priority} />
                  </div>
                  <p className="register-simple-sub">
                    Assegnata a {routine.assigned_to_name} · Resp. {routine.responsible_name}
                  </p>
                </div>
                <div className="register-simple-actions">
                  {puoPianificare && <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => toggleRoutineActive(routine)}
                  >
                    {routine.is_active === false ? 'Riattiva' : 'Metti in pausa'}
                  </button>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="quiet">Nessuna attività ricorrente impostata.</p>
        )}
      </section>
  );

  const pannelloCommissioni = activeRecipient && (

      <section className="panel task-panel" aria-label="Commissioni in programma">
        <div className="task-panel-top">
          <div>
            <span className="eyebrow">PROMEMORIA</span>
            <h2>Tutte le commissioni</h2>
          </div>
        </div>
        {recipientOneOffTasks.length ? <div className="register-list-simple">
          {recipientOneOffTasks.map((task) => (
            <article className={`register-row-simple ${task.done ? 'status-done' : ''}`} key={task.id}>
              <time className="register-simple-time" dateTime={task.due_at}>{formatTaskDate(task.due_at)}</time>
              <div className="register-title-line">
                <strong>{task.title}</strong>
                <span className={`status-chip status-${task.done ? 'done' : 'pending'}`}>{task.done ? 'Svolta' : 'Da fare'}</span>
              </div>
              {puoRegistrare && <button type="button" className={`btn ${task.done ? 'btn-outline' : 'btn-primary'}`}
                disabled={busy} onClick={() => updateOneOffTask(task)}>
                {task.done ? 'Segna da fare' : 'Segna come fatta'}
              </button>}
            </article>
          ))}
        </div> : <p className="quiet">Nessuna commissione in programma.</p>}
      </section>
  );

  return (
    <div className="screen-enter activities-screen">
      {!patient && <PageHeader
        title="Attività"
        action={
          puoRegistrare && registroAttivo && !composerOpen ? (
            <button type="button" className="btn btn-primary" disabled={!puoRegistrare} onClick={activeTab === 'week' ? apriComposer : toggleComposer}>
              <Plus size={20} aria-hidden="true" /> Aggiungi attività
            </button>
          ) : null
        }
      />}

      {patient && activeRecipient && <section className="panel recipient-profile patient-header" aria-label="Il mio profilo">
        <div className="recipient-profile-top">
          <UserAvatar className="profile-heart-avatar" src={avatarAssistito(activeRecipient)} nome={activeRecipient.nickname} fallback={<Heart size={32} strokeWidth={1.45}/>} />
          <div className="profile-heading"><h1>{user.name || activeRecipient.nickname}</h1><p>{[
            activeRecipient.anno_nascita && `${new Date().getFullYear() - activeRecipient.anno_nascita} anni`,
            activeRecipient.regione || profiloPaziente.comune,
            profiloPaziente.medico_base && `Medico di base: ${profiloPaziente.medico_base}`,
          ].filter(Boolean).join(' · ') || 'Il mio profilo di cura'}</p></div>
          <div className="profile-actions">
            {profiloPaziente.medico_telefono && <a className="icon-btn profile-action" href={`tel:${profiloPaziente.medico_telefono.replace(/\s/g, '')}`} aria-label="Chiama il medico" title="Chiama il medico"><Phone size={17}/></a>}
            {profiloPaziente.medico_email && <a className="icon-btn profile-action" href={`mailto:${profiloPaziente.medico_email}`} aria-label="Scrivi al medico" title="Scrivi al medico"><Mail size={17}/></a>}
            <button className="btn btn-outline btn-sm" type="button" onClick={esportaProfilo}><FileDown size={15}/> Esporta per il medico</button>
          </div>
        </div>
      </section>}

      {patient && activeRecipient && <nav className="profile-tabs patient-tabs" aria-label="Sezioni del mio profilo">
        {SEZIONI_PAZIENTE.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={sezione === id ? 'selected' : ''}
          aria-current={sezione === id ? 'page' : undefined} onClick={() => { setComposerOpen(false); setSezione(id); }}>
          <Icon size={16}/><span>{label}</span>
        </button>)}
      </nav>}

      {!recipients.length ? (
        <div className="panel">
          <EmptyState
            icon={CalendarDays}
            title={patient ? 'Il tuo profilo di cura non è disponibile' : 'Aggiungi la persona che aiuti'}
            description={patient ? 'Riprova tra poco.' : 'Potrai poi aggiungere le sue attività.'}
            action={patient ? undefined : (
              <button type="button" className="btn btn-primary" onClick={() => navigate('recipients')}>
                Vai a Persone che seguo <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
          />
        </div>
      ) : (
        <>
          {!schedaProfilo && <section className="register-toolbar" aria-label="Persona e periodo">
            <RecipientPicker recipients={recipients} selectedId={activeRecipient.id}
              onSelect={(id) => { setSelectedRecipientId(id); setActiveCheckKey(''); setComposerOpen(false); }} />
            <div className="tab-group">
            <div className="register-view-tabs" role="group" aria-label="Periodo">
              <button
                type="button"
                aria-pressed={activeTab === 'today'}
                className={activeTab === 'today' ? 'active' : ''}
                onClick={() => setActiveTab('today')}
              >
                <ClipboardCheck size={16} /> Giorno
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'week'}
                className={activeTab === 'week' ? 'active' : ''}
                onClick={() => {
                  setComposerOpen(false);
                  setActiveTab('week');
                }}
              >
                <CalendarRange size={16} /> Settimana
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'history'}
                className={activeTab === 'history' ? 'active' : ''}
                onClick={() => {
                  setComposerOpen(false);
                  setActiveTab('history');
                }}
              >
                <BarChart3 size={16} /> Storico e PDF
              </button>
              {/* Erano due pulsanti che aprivano e chiudevano pannelli: ora sono schede fisse. */}
              {[['routines', Repeat, 'Ogni giorno'], ['commissioni', Clock3, 'Commissioni']].map(([id, Icon, label]) => (
                <button key={id} type="button" aria-pressed={activeTab === id} className={activeTab === id ? 'active' : ''}
                  onClick={() => { setComposerOpen(false); setActiveTab(id); }}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
            </div>
            {patient && puoRegistrare && registroAttivo && !composerOpen && <button type="button" className="btn btn-primary register-add" onClick={activeTab === 'week' ? apriComposer : toggleComposer}>
              <Plus size={20} aria-hidden="true" /> Aggiungi attività
            </button>}
          </section>}

          {schedaProfilo ? (
            <>
              {error && <div className="form-error" role="alert">{error}</div>}
              <schedaProfilo.Component key={`${activeRecipient.id}-${sezione}`} recipient={activeRecipient} navigate={navigate} onExport={esportaProfilo} />
            </>
          ) : activeTab === 'routines' ? pannelloRipetute
            : activeTab === 'commissioni' ? pannelloCommissioni
            : activeTab === 'history' ? (
            <HistoryPage embedded selectedRecipientIdOverride={activeRecipient?.id} navigate={navigate} />
          ) : activeTab === 'week' && activeRecipient ? (
            <RegistroSettimanale
              key={activeRecipient.id}
              recipient={activeRecipient}
              puoRegistrare={puoRegistrare}
              onNuovaVoce={apriComposer}
              onApriGiorno={apriGiorno}
              onVediStorico={() => setActiveTab('history')}
              navigate={navigate}
            />
          ) : (
            <>
              {registerNotice && (
                <div className="inline-banner">
                  <ShieldAlert size={18} />
                  <span>{registerNotice}</span>
                </div>
              )}

              {error && <div className="form-error" role="alert">{error}</div>}
              {feedback && <div className="form-success" role="status">{feedback}</div>}

              {composerOpen && (
                <section className="panel inline-composer" aria-label="Aggiungi attività al registro">
                  <div className="inline-composer-head">
                    <div>
                      <h2>Aggiungi attività{!patient && ` per ${activeRecipient.nickname}`}</h2>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setComposerOpen(false)}>
                      <X size={16} /> Chiudi
                    </button>
                  </div>

                  <form className="simple-form" onSubmit={submitNewActivity}>
                    <label>
                      Tipo di attività
                      <select value={newForm.category} onChange={(event) => setNewForm({ ...newForm, category: event.target.value })}>
                        {REGISTER_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                      </select>
                    </label>

                    <div className="two-col-fields">
                      <label>
                        Nome dell’attività
                        <input
                          autoFocus
                          required
                          maxLength={140}
                          value={newForm.title}
                          onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                          placeholder={
                            newForm.category === 'terapia'
                              ? 'Es. Medicina X — 1 compressa'
                              : newForm.category === 'alimentazione'
                                ? 'Es. Pranzo: pastina in brodo e mela'
                                : 'Es. Bagno assistito / Ritiro referti'
                          }
                        />
                      </label>
                      {repeatEveryDay ? (
                        <label>
                          Orario
                          <input
                            type="time"
                            required
                            value={newForm.scheduled_time}
                            onChange={(e) => setNewForm({ ...newForm, scheduled_time: e.target.value })}
                          />
                        </label>
                      ) : (
                        <label>
                          Data e orario
                          <input
                            type="datetime-local"
                            required
                            value={newForm.due_at}
                            onChange={(e) => {
                              const v = e.target.value;
                              setNewForm({
                                ...newForm,
                                due_at: v,
                                scheduled_time: v.includes('T') ? v.split('T')[1].slice(0, 5) : newForm.scheduled_time,
                              });
                            }}
                          />
                        </label>
                      )}
                    </div>

                    <div className="choice-block">
                      <span className="choice-label">Si ripete?</span>
                      <div className="emoji-chip-grid" role="group" aria-label="Frequenza">
                        <button
                          type="button"
                          className={`emoji-choice-btn ${repeatEveryDay ? 'active' : ''}`}
                          disabled={!puoPianificare}
                          title={puoPianificare ? undefined : 'Solo con il permesso completo'}
                          aria-pressed={repeatEveryDay}
                          onClick={() => setRepeatEveryDay(true)}
                        >
                          Tutti i giorni
                        </button>
                        <button
                          type="button"
                          className={`emoji-choice-btn ${!repeatEveryDay ? 'active' : ''}`}
                          aria-pressed={!repeatEveryDay}
                          onClick={() => setRepeatEveryDay(false)}
                        >
                          Una volta sola
                        </button>
                      </div>
                    </div>
                    <div className="care-section">
                      <h3 className="care-section-title">Altri dettagli <small>(facoltativi)</small></h3>
                      <div className="care-disclosure-content">
                        <div className="choice-block">
                          <span className="choice-label">Urgenza</span>
                          <div className="emoji-chip-grid" role="group" aria-label="Urgenza">
                            {PRIORITY_LEVELS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                className={`emoji-choice-btn priority-opt-${p.id} ${newForm.priority === p.id ? 'active' : ''}`}
                                aria-pressed={newForm.priority === p.id}
                                onClick={() => setNewForm({ ...newForm, priority: p.id })}
                              >
                                <IosEmoji symbol={p.emoji} /> {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="three-col-fields">
                          <label>
                            Chi se ne occupa
                            <input
                              list="circle-people-list"
                              maxLength={80}
                              value={newForm.assigned_to_name}
                              onChange={(e) => setNewForm({ ...newForm, assigned_to_name: e.target.value })}
                              placeholder="Es. Marco"
                            />
                          </label>
                          <label>
                            Responsabile
                            <input
                              list="circle-people-list"
                              maxLength={80}
                              value={newForm.responsible_name}
                              onChange={(e) => setNewForm({ ...newForm, responsible_name: e.target.value })}
                              placeholder="Es. Maria"
                            />
                          </label>
                          <label>
                            Note / Dose <small>(facoltativo)</small>
                            <input
                              maxLength={240}
                              value={newForm.dosage_or_details}
                              onChange={(e) => setNewForm({ ...newForm, dosage_or_details: e.target.value })}
                              placeholder="Es. Con acqua dopo pranzo"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="modal-actions">
                      <button type="button" className="btn btn-outline" onClick={() => setComposerOpen(false)}>
                        Annulla
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={busy}>
                        {busy ? 'Salvataggio…' : 'Salva nel registro'} <ArrowRight size={16} />
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* Simple, spacious daily register */}
              <section className="panel task-panel register-panel">
                <div className="register-day-header">
                  <div className="date-navigator">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="Giorno precedente"
                      onClick={() => setSelectedDate(shiftIsoDate(selectedDate, -1))}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <label className="date-picker-label">
                      <CalendarDays size={16} />
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                        aria-label="Data del registro"
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="Giorno successivo"
                      onClick={() => setSelectedDate(shiftIsoDate(selectedDate, 1))}
                    >
                      <ChevronRight size={16} />
                    </button>
                    {selectedDate !== today && (
                      <button type="button" className="btn btn-subtle btn-sm" onClick={() => setSelectedDate(today)}>
                        Oggi
                      </button>
                    )}
                  </div>

                  <p className="register-summary-text" role="status">
                    <span>
                      <strong>{counts.done}</strong> svolte
                    </span>
                    <span>
                      <strong>{counts.pending}</strong> da fare
                    </span>
                    {counts.missed > 0 && (
                      <span>
                        <strong>{counts.missed}</strong> non svolte
                      </span>
                    )}
                  </p>
                </div>

                <div className="care-section register-filter">
                  <label className="care-picker">
                    <span>Mostra</span>
                    <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                      <option value="all">Tutte le attività</option>
                      {REGISTER_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                    </select>
                  </label>
                </div>

                {visibleEntries.length ? (
                  <div className="register-list-simple">
                    {visibleEntries.map((entry) => {
                      const subtitle = buildCalmSubtitle(entry);
                      const isEditingRow = activeCheckKey === `${entry.key}-${entry.log_date}`;

                      return (
                        <article
                          key={entry.key}
                          className={`register-row-simple status-${entry.status} priority-row-${entry.priority || 'normal'}`}
                        >
                          <div className="register-simple-time">
                            <span className="register-simple-icon">
                              <IosEmoji symbol={categoryEmoji(entry.category)} />
                            </span>
                            <strong>{entry.scheduled_time || '--:--'}</strong>
                          </div>

                          <div className="register-simple-body">
                            <div className="register-title-line">
                              <strong>{entry.title}</strong>
                              <PriorityBadge priority={entry.priority} />
                              <span className={`status-chip status-${entry.status}`}>{LOG_STATUSES[entry.status]}</span>
                            </div>
                            {subtitle && <p className="register-simple-sub">{subtitle}</p>}

                            {isEditingRow && (
                              <form className="inline-check-panel" onSubmit={(e) => submitInlineCheck(e, entry)}>
                                <div className="inline-check-grid">
                                  <label>
                                    Svolta da <small>(se non sei tu: resta firmata col tuo account)</small>
                                    <input
                                      list="circle-people-list"
                                      maxLength={80}
                                      value={checkForm.performed_by_name}
                                      onChange={(e) => setCheckForm({ ...checkForm, performed_by_name: e.target.value })}
                                    />
                                  </label>
                                  <label>
                                    Nota (facoltativo)
                                    <input
                                      maxLength={500}
                                      value={checkForm.notes}
                                      onChange={(e) => setCheckForm({ ...checkForm, notes: e.target.value })}
                                      placeholder={
                                        entry.category === 'alimentazione'
                                          ? 'Es. Pastina e zucchine, 2 bicchieri d’acqua'
                                          : 'Es. Assunta regolarmente'
                                      }
                                    />
                                  </label>
                                </div>
                                <div className="inline-check-actions">
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => setActiveCheckKey('')}
                                  >
                                    Annulla
                                  </button>
                                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                                    {busy ? 'Salvataggio…' : 'Conferma'}
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>

                          {entry.entryType === 'task' ? puoRegistrare && (
                            <div className="register-simple-actions">
                              <button type="button" className={`btn ${entry.task.done ? 'btn-outline' : 'btn-primary'}`}
                                disabled={busy} onClick={() => updateOneOffTask(entry.task)}>
                                {entry.task.done ? 'Segna da fare' : 'Segna come fatta'}
                              </button>
                            </div>
                          ) : puoRegistrare && <div className="register-simple-actions">
                            {entry.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => startInlineCheck(entry, 'done')}
                                >
                                  <Check size={17} /> Segna come fatta
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => startInlineCheck(entry, 'missed')}
                                >
                                  <X size={15} /> Saltata
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => startInlineCheck(entry, entry.status)}
                                >
                                  Modifica
                                </button>
                                {entry.entryType === 'routine' && (
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    title="Riporta su Da fare"
                                    aria-label={`Riporta ${entry.title} su Da fare`}
                                    disabled={busy}
                                    onClick={() => resetEntry(entry)}
                                  >
                                    <RotateCcw size={15} />
                                  </button>
                                )}
                              </>
                            )}
                          </div>}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={CalendarDays}
                    title={categoryFilter === 'all' ? 'Nessuna attività per questo giorno' : 'Nessuna attività per questo filtro'}
                    description={categoryFilter === 'all' ? undefined : 'Puoi scegliere un altro tipo di attività.'}
                  />
                )}
              </section>

            </>
          )}

          {!isLiveMode && <div className="privacy-line">
            <LockKeyhole size={17} />
            <span>In modalità demo i dati restano nella sessione corrente; in produzione sono salvati sul tuo profilo privato.</span>
          </div>}
        </>
      )}

      <datalist id="circle-people-list">
        {circlePeople.map((person) => (
          <option key={person} value={person} />
        ))}
      </datalist>
    </div>
  );
}
