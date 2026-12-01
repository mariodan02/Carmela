import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import {
  CALENDAR_EVENT_TYPES,
  buildMonthGrid,
  collectCalendarItems,
  eventTypeEmoji,
  eventTypeLabel,
  monthTitle,
} from '../lib/calendar.js';
import { buildIcsContent } from '../lib/calendarSync.js';
import { PRIORITY_LEVELS, formatItalianDate, priorityMeta, shiftIsoDate, todayIsoDate } from '../lib/dailyRegister.js';
import IosEmoji from './ui/IosEmoji.jsx';
import RecipientPicker from './ui/RecipientPicker.jsx';

const dayFormatter = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

const SHORT_FILTER_LABELS = {
  visita: 'Visite',
  scadenza: 'Scadenze',
  task: 'Impegni',
};

function downloadIcsFile(filename, content) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CalendarSection({ activeRecipient, recipients = [], onSelectRecipient }) {
  const { user } = useAuth();
  const patient = user.role === 'patient';
  const {
    tasks,
    routines,
    calendarEvents,
    circlePeople,
    addCalendarEvent,
    toggleCalendarEventDone,
    updateCalendarEvent,
    deleteCalendarEvent,
    toggleTask,
    updateTask,
    deleteTask,
  } = useCareData();

  const today = todayIsoDate();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(today);

  // Filters: calm and minimal — visits, deadlines & commitments by default, optional therapies pill
  const [typeFilter, setTypeFilter] = useState('all');
  const [includeTherapies, setIncludeTherapies] = useState(false);

  // Inline creation / editing card (never darkens background)
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null | { source: 'calendar' | 'task', id: string }
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [form, setForm] = useState({
    event_type: 'visita',
    priority: 'normal',
    title: '',
    event_date: today,
    event_time: '10:00',
    location: '',
    responsible_name: user?.name || '',
    notes: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const gridCells = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);

  const itemsByDate = useMemo(
    () =>
      collectCalendarItems({
        year,
        monthIndex,
        recipientId: activeRecipient?.id,
        calendarEvents,
        tasks,
        routines,
        typeFilter,
        includeTherapies,
        includeAllRoutines: false,
      }),
    [year, monthIndex, activeRecipient?.id, calendarEvents, tasks, routines, typeFilter, includeTherapies]
  );

  const [selectedYear, selectedMonth] = selectedDay.split('-').map(Number);
  const selectedDayItems = selectedYear === year && selectedMonth === monthIndex + 1
    ? itemsByDate.get(selectedDay) || []
    : collectCalendarItems({
      year: selectedYear, monthIndex: selectedMonth - 1, recipientId: activeRecipient.id,
      calendarEvents, tasks, routines, typeFilter, includeTherapies,
    }).get(selectedDay) || [];

  const recipientEvents = useMemo(
    () => (activeRecipient ? calendarEvents.filter((ev) => ev.recipient_id === activeRecipient.id) : []),
    [calendarEvents, activeRecipient]
  );

  const recipientTherapies = useMemo(
    () =>
      activeRecipient
        ? routines.filter((r) => r.recipient_id === activeRecipient.id && r.category === 'terapia' && r.is_active !== false)
        : [],
    [routines, activeRecipient]
  );

  const upcomingAppointments = useMemo(() => {
    if (!activeRecipient) return [];
    return recipientEvents
      .filter((ev) => !ev.done && ev.event_date >= today)
      .sort((a, b) => `${a.event_date} ${a.event_time}`.localeCompare(`${b.event_date} ${b.event_time}`))
      .slice(0, 4);
  }, [recipientEvents, activeRecipient, today]);

  function stepMonth(delta) {
    const next = new Date(year, monthIndex + delta, 1);
    setYear(next.getFullYear());
    setMonthIndex(next.getMonth());
  }

  function jumpToToday() {
    const t = new Date();
    setYear(t.getFullYear());
    setMonthIndex(t.getMonth());
    setSelectedDay(todayIsoDate(t));
  }

  function focusDateInCalendar(isoDate) {
    if (!isoDate) return;
    const [y, m] = isoDate.split('-').map(Number);
    if (y && m) {
      setYear(y);
      setMonthIndex(m - 1);
    }
    setSelectedDay(isoDate);
  }

  function openNewEventComposer(dateOverride) {
    setError('');
    setFeedback('');
    setConfirmDeleteId('');
    const shouldClose = !dateOverride && composerOpen && !editingItem;
    setEditingItem(null);
    setForm({
      event_type: 'visita',
      priority: 'normal',
      title: '',
      event_date: dateOverride || selectedDay || today,
      event_time: '10:00',
      location: '',
      responsible_name: user?.name || '',
      notes: '',
    });
    setComposerOpen(!shouldClose);
  }

  function openEditComposer(item, dateOverride) {
    setError('');
    setFeedback('');
    setConfirmDeleteId('');
    const raw = item.raw || item;
    if (item.source === 'task') {
      const dueDate = raw.due_at ? String(raw.due_at).slice(0, 10) : dateOverride || selectedDay;
      const dueTime = raw.due_at && String(raw.due_at).includes('T')
        ? String(raw.due_at).split('T')[1].slice(0, 5)
        : item.time || '09:00';
      setEditingItem({ source: 'task', id: raw.id });
      setForm({
        event_type: 'task',
        priority: 'normal',
        title: raw.title || item.title || '',
        event_date: dueDate,
        event_time: dueTime,
        location: '',
        responsible_name: '',
        notes: '',
      });
    } else {
      setEditingItem({ source: 'calendar', id: raw.id });
      setForm({
        event_type: raw.event_type || 'visita',
        priority: raw.priority || 'normal',
        title: raw.title || '',
        event_date: raw.event_date || dateOverride || selectedDay,
        event_time: raw.event_time || '',
        location: raw.location || '',
        responsible_name: raw.responsible_name || '',
        notes: raw.notes || '',
      });
    }
    setComposerOpen(true);
    setTimeout(() => {
      document.getElementById('cal-composer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 30);
  }

  async function submitEvent(event) {
    event.preventDefault();
    if (!activeRecipient) return;
    setBusy(true);
    setError('');
    try {
      if (editingItem?.source === 'task') {
        const dueAt = `${form.event_date}T${form.event_time || '09:00'}:00`;
        await updateTask(editingItem.id, { title: form.title, due_at: dueAt });
        focusDateInCalendar(form.event_date);
        setFeedback('Impegno aggiornato in calendario.');
      } else if (editingItem?.source === 'calendar') {
        const updated = await updateCalendarEvent(editingItem.id, form);
        focusDateInCalendar(updated?.event_date || form.event_date);
        setFeedback('Appuntamento modificato.');
      } else {
        const created = await addCalendarEvent({
          ...form,
          recipient_id: activeRecipient.id,
        });
        focusDateInCalendar(created?.event_date || form.event_date);
        setFeedback('Appuntamento aggiunto al calendario.');
      }
      setEditingItem(null);
      setComposerOpen(false);
    } catch (err) {
      setError(err.message || 'Impossibile salvare l’evento.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteItem(item) {
    const targetId = item.raw?.id || item.id;
    setBusy(true);
    setError('');
    try {
      if (item.source === 'task') {
        await deleteTask(targetId);
      } else {
        await deleteCalendarEvent(targetId);
      }
      if (editingItem?.id === targetId) {
        setEditingItem(null);
        setComposerOpen(false);
      }
      setConfirmDeleteId('');
      setFeedback('Elemento rimosso dal calendario.');
    } catch (err) {
      setError(err.message || 'Impossibile eliminare l’evento.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleItemDone(item) {
    setError('');
    try {
      if (item.source === 'calendar') {
        await toggleCalendarEventDone(item.raw);
      } else if (item.source === 'task') {
        await toggleTask(item.raw);
      }
    } catch (err) {
      setError(err.message || 'Impossibile aggiornare lo stato.');
    }
  }

  function handleSyncPlatform(platform) {
    const slug = (activeRecipient?.nickname || 'assistito').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    const ics = buildIcsContent(recipientEvents, {
      calendarName: `Carmela — ${activeRecipient?.nickname || 'Assistito'}`,
      routines: includeTherapies ? recipientTherapies : [],
    });
    downloadIcsFile(`carmela-calendario-${slug}.ics`, ics);

    if (platform === 'apple') {
      setFeedback('File .ics scaricato: aprilo su iPhone, iPad o Mac per aggiungerlo al Calendario Apple.');
    } else if (platform === 'android') {
      setFeedback('File .ics scaricato: toccalo su Android per importarlo in Google o Samsung Calendar.');
    } else {
      window.open('https://calendar.google.com/calendar/u/0/r/settings/export', '_blank', 'noopener,noreferrer');
      setFeedback('File .ics scaricato e pagina Importa di Google Calendar aperta.');
    }
  }

  const isEditingTask = editingItem?.source === 'task';

  return (
    <div className="calendar-section-wrap">
      <section className="calendar-actions" aria-label="Persona e azioni del calendario">
        <RecipientPicker recipients={recipients} selectedId={activeRecipient.id} onSelect={(id) => {
          onSelectRecipient(id);
          setComposerOpen(false);
          setEditingItem(null);
          setConfirmDeleteId('');
        }} />
        {!composerOpen && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!activeRecipient}
            onClick={() => openNewEventComposer()}
          >
            <Plus size={20} aria-hidden="true" /> Aggiungi appuntamento
          </button>
        )}
      </section>

      {feedback && <div className="form-success" role="status">{feedback}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}

      {/* Inline bright composer (create or edit) — no dark overlay */}
      {composerOpen && (
        <section id="cal-composer" className="panel inline-composer" aria-label={editingItem ? 'Modifica evento' : 'Nuova visita o scadenza'}>
          <div className="inline-composer-head">
            <div>
              <h2>
                {isEditingTask ? 'Modifica impegno' : editingItem ? 'Modifica appuntamento' : 'Aggiungi appuntamento'}
                {!patient && ` per ${activeRecipient.nickname}`}
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setComposerOpen(false);
                setEditingItem(null);
              }}
            >
              <X size={16} /> Chiudi
            </button>
          </div>

          <form className="simple-form" onSubmit={submitEvent}>
            {!isEditingTask && (
              <label>
                Tipo di appuntamento
                <select value={form.event_type} onChange={(event) => setForm({ ...form, event_type: event.target.value })}>
                  {CALENDAR_EVENT_TYPES.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                </select>
              </label>
            )}

            <div className="three-col-fields">
              <label>
                Nome
                <input
                  autoFocus
                  required
                  maxLength={140}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Es. Visita cardiologica / Rinnovo 104"
                />
              </label>
              <label>
                Data
                <input
                  type="date"
                  required
                  value={form.event_date}
                  onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                />
              </label>
              <label>
                Orario
                <input
                  type="time"
                  value={form.event_time}
                  onChange={(e) => setForm({ ...form, event_time: e.target.value })}
                />
              </label>
            </div>

            {!isEditingTask && (
              <div className="care-section">
                <h3 className="care-section-title">Altri dettagli <small>(facoltativi)</small></h3>
                <div className="care-disclosure-content">
                  <label>
                    Urgenza
                    <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                      {PRIORITY_LEVELS.map((priority) => <option key={priority.id} value={priority.id}>{priority.label}</option>)}
                    </select>
                  </label>
                  <div className="three-col-fields">
                    <label>
                      Luogo <small>(facoltativo)</small>
                      <input
                        maxLength={140}
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        placeholder="Es. Ospedale / Patronato"
                      />
                    </label>
                    <label>
                      Chi accompagna
                      <input
                        list="cal-circle-people"
                        maxLength={80}
                        value={form.responsible_name}
                        onChange={(e) => setForm({ ...form, responsible_name: e.target.value })}
                      />
                    </label>
                    <label>
                      Note <small>(facoltativo)</small>
                      <input
                        maxLength={400}
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Es. Portare referti o PDF"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            <datalist id="cal-circle-people">
              {circlePeople.map((person) => (
                <option key={person} value={person} />
              ))}
            </datalist>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setComposerOpen(false);
                  setEditingItem(null);
                }}
              >
                Annulla
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Salvataggio…' : editingItem ? 'Salva modifiche' : 'Salva in calendario'} <ArrowRight size={16} />
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel task-panel register-panel calendar-main-panel" aria-label="Appuntamenti per giorno">
        <div className="calendar-topbar">
          <div className="date-navigator">
            <button type="button" className="btn btn-outline" aria-label="Giorno precedente"
              onClick={() => focusDateInCalendar(shiftIsoDate(selectedDay, -1))}><ChevronLeft size={20} /></button>
            <time className="calendar-selected-date" dateTime={selectedDay} aria-live="polite">
              {dayFormatter.format(new Date(`${selectedDay}T12:00:00`))}
            </time>
            <button type="button" className="btn btn-outline" aria-label="Giorno successivo"
              onClick={() => focusDateInCalendar(shiftIsoDate(selectedDay, 1))}><ChevronRight size={20} /></button>
          </div>
          {selectedDay !== today && <button type="button" className="btn btn-outline" onClick={jumpToToday}>Torna a oggi</button>}
        </div>

        <div className="care-section calendar-month-view">
          <h3 className="care-section-title">Il mese</h3>
          <div className="care-disclosure-content">
            <label className="care-picker">
              <span>Scegli una data</span>
              <input type="date" value={selectedDay} onChange={(event) => focusDateInCalendar(event.target.value)} />
            </label>
            <div className="calendar-month-nav">
              <button type="button" className="btn btn-outline" aria-label="Mese precedente" onClick={() => stepMonth(-1)}>
                <ChevronLeft size={20} />
              </button>
              <h2 className="calendar-month-title">{monthTitle(year, monthIndex)}</h2>
              <button type="button" className="btn btn-outline" aria-label="Mese successivo" onClick={() => stepMonth(1)}>
                <ChevronRight size={20} />
              </button>
            </div>
            <div className="calendar-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <div key={day} className="calendar-weekday">
                  {day}
                </div>
              ))}
            </div>
            <div className="calendar-grid" role="group" aria-label={`Calendario di ${monthTitle(year, monthIndex)}`}>
              {gridCells.map((cell) => {
                const items = itemsByDate.get(cell.isoDate) || [];
                const isSelected = cell.isoDate === selectedDay;
                const isToday = cell.isoDate === today;
                const hasEvents = items.length > 0;
                return (
                  <button
                    key={cell.isoDate}
                    type="button"
                    onClick={() => focusDateInCalendar(cell.isoDate)}
                    aria-label={`${formatItalianDate(cell.isoDate)}${hasEvents ? `, ${items.length} ${items.length === 1 ? 'appuntamento' : 'appuntamenti'}` : ''}`}
                    className={`calendar-cell ${cell.inCurrentMonth ? '' : 'is-outside'} ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''} ${hasEvents ? 'has-events' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <div className="calendar-cell-head">
                      <span className="calendar-day-num">{cell.dayNumber}</span>
                      {hasEvents && <span className="calendar-event-count">{items.length}</span>}
                    </div>
                    {hasEvents && (
                      <div className="calendar-cell-events">
                        {items.slice(0, 2).map((item) => (
                          <span key={item.id} className={`cal-pill cal-type-${item.event_type} ${item.done ? 'is-done' : ''}`}>
                            <IosEmoji symbol={item.priority === 'urgent' ? '🚨' : eventTypeEmoji(item.event_type)} />{' '}
                            {item.time ? `${item.time} ` : ''}
                            {item.title}
                          </span>
                        ))}
                        {items.length > 2 && <span className="cal-more">+{items.length - 2} altre</span>}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <section className="calendar-day-drawer" aria-labelledby="calendar-day-title">
          <div className="calendar-drawer-head">
            <h2 id="calendar-day-title" tabIndex={-1}>{selectedDay === today ? 'Appuntamenti di oggi' : `Appuntamenti del ${formatItalianDate(selectedDay)}`}</h2>
          </div>

          {selectedDayItems.length ? (
            <div className="calendar-drawer-list">
              {selectedDayItems.map((item) => {
                const pInfo = item.priority && item.priority !== 'normal' ? priorityMeta(item.priority) : null;
                const canModify = item.source === 'calendar' || item.source === 'task';
                const itemRawId = item.raw?.id || item.id;
                const isConfirmingDelete = confirmDeleteId === itemRawId;

                return (
                  <article key={item.id} className={`calendar-drawer-item ${item.done ? 'is-done' : ''}`}>
                    <div className="calendar-drawer-item-top">
                      <span className={`cal-badge cal-type-${item.event_type}`}>
                        <IosEmoji symbol={eventTypeEmoji(item.event_type)} /> {eventTypeLabel(item.event_type)}
                      </span>
                      {pInfo && (
                        <span className={`priority-badge priority-${item.priority}`}>
                          <IosEmoji symbol={pInfo.emoji} /> {pInfo.label}
                        </span>
                      )}
                      {item.time && (
                        <span className="calendar-drawer-time">
                          <Clock3 size={13} /> {item.time}
                        </span>
                      )}
                    </div>
                    <strong>{item.title}</strong>
                    {item.location && (
                      <div className="calendar-drawer-meta">
                        <MapPin size={13} /> {item.location}
                      </div>
                    )}
                    {item.responsible_name && (
                      <div className="calendar-drawer-meta">Responsabile: {item.responsible_name}</div>
                    )}
                    {item.notes && <p className="calendar-drawer-note">{item.notes}</p>}

                    {canModify && (
                      <div className="calendar-drawer-actions">
                        <button
                          type="button"
                          className={`btn btn-sm ${item.done ? 'btn-primary' : 'btn-subtle'}`}
                          onClick={() => toggleItemDone(item)}
                        >
                          <Check size={14} /> {item.done ? 'Segna da fare' : 'Segna come fatto'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEditComposer(item, selectedDay)}
                        >
                          <Pencil size={13} /> Modifica
                        </button>
                        {!isConfirmingDelete ? (
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Elimina ${item.title}`}
                            title="Elimina evento"
                            onClick={() => setConfirmDeleteId(itemRawId)}
                          >
                            <Trash2 size={15} />
                          </button>
                        ) : (
                          <div className="inline-check-actions">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={busy}
                              onClick={() => handleDeleteItem(item)}
                            >
                              Elimina
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setConfirmDeleteId('')}
                            >
                              Annulla
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="quiet-area">
              <CalendarDays size={18} />
              <span>Nessuna visita o scadenza in questa data.</span>
            </div>
          )}
        </section>

        <div className="care-section">
          <h3 className="care-section-title">Cosa mostrare</h3>
          <div className="care-disclosure-content calendar-filters">
            <label className="care-picker">
              <span>Tipo di appuntamento</span>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="all">Tutti i tipi</option>
                {CALENDAR_EVENT_TYPES.map((type) => <option value={type.id} key={type.id}>{type.label}</option>)}
              </select>
            </label>
            <label className="calendar-toggle-label">
              <input type="checkbox" checked={includeTherapies} onChange={(event) => setIncludeTherapies(event.target.checked)} />
              Mostra anche le terapie
            </label>
          </div>
        </div>
      </section>

      {/* Upcoming summary tucked neatly below the calendar */}
      {upcomingAppointments.length > 0 && (
        <section className="panel upcoming-strip" aria-label="Prossimi appuntamenti">
          <div className="upcoming-strip-head">
            <div>
              <h2>Prossimi appuntamenti</h2>
            </div>
          </div>
          <div className="upcoming-cards-row">
            {upcomingAppointments.map((ev) => {
              const pInfo = priorityMeta(ev.priority);
              return (
                <article key={ev.id} className={`upcoming-card priority-row-${ev.priority || 'normal'}`}>
                  <button
                    type="button"
                    className="upcoming-card-body"
                    onClick={() => {
                      focusDateInCalendar(ev.event_date);
                      requestAnimationFrame(() => document.getElementById('calendar-day-title')?.focus());
                    }}
                  >
                    <div className="upcoming-card-top">
                      <span>
                        <IosEmoji symbol={eventTypeEmoji(ev.event_type)} /> {SHORT_FILTER_LABELS[ev.event_type] || eventTypeLabel(ev.event_type)}
                      </span>
                      {ev.priority && ev.priority !== 'normal' && (
                        <span className={`priority-badge priority-${ev.priority}`}>
                          <IosEmoji symbol={pInfo.emoji} /> {pInfo.label}
                        </span>
                      )}
                    </div>
                    <strong>{ev.title}</strong>
                    <small>
                      {formatItalianDate(ev.event_date)}
                      {ev.event_time ? ` · ${ev.event_time}` : ''}
                    </small>
                  </button>
                  <div className="upcoming-card-footer">
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        focusDateInCalendar(ev.event_date);
                        openEditComposer({ source: 'calendar', raw: ev, ...ev }, ev.event_date);
                      }}
                    >
                      <Pencil size={13} /> Modifica
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {/* Esportazione sempre visibile in fondo alla pagina: niente pannelli da aprire. */}
      {(

        <section className="panel sync-calendar-banner" aria-label="Collega al calendario del telefono o Google">
          <div className="sync-banner-copy">
            <h2>Esporta su Google, iPhone o Android</h2>
            <p>
              Porta visite e scadenze{includeTherapies ? ' (e terapie)' : ''} direttamente nell’app calendario che usi ogni
              giorno.
            </p>
          </div>
          <div className="sync-banner-buttons">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSyncPlatform('google')}>
              <CalendarDays size={14} /> Google Calendar <ExternalLink size={14} />
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSyncPlatform('apple')}>
              <Download size={14} /> Apple (iPhone / Mac)
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSyncPlatform('android')}>
              <Smartphone size={14} /> Android
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
