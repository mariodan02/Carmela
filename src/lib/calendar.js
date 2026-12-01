import { todayIsoDate } from './dailyRegister.js';

export const CALENDAR_EVENT_TYPES = [
  { id: 'visita', label: 'Visita medica', emoji: '🩺' },
  { id: 'scadenza', label: 'Scadenza pratica / bonus', emoji: '⏰' },
  { id: 'task', label: 'Impegno / Commissione', emoji: '📌' },
];

export function eventTypeEmoji(typeId) {
  if (typeId === 'terapia') return '💊';
  if (typeId === 'alimentazione') return '🍽️';
  if (typeId === 'igiene') return '🧼';
  return CALENDAR_EVENT_TYPES.find((item) => item.id === typeId)?.emoji || '📌';
}

export function eventTypeLabel(typeId) {
  if (typeId === 'terapia') return 'Terapia';
  if (typeId === 'alimentazione') return 'Alimentazione';
  if (typeId === 'igiene') return 'Igiene';
  return CALENDAR_EVENT_TYPES.find((item) => item.id === typeId)?.label || 'Evento';
}

export function isoDateFromTimestamp(timestamp) {
  if (!timestamp) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(timestamp)) return timestamp;
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  return todayIsoDate(d);
}

export function timeFromTimestamp(timestamp) {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

export function monthTitle(year, monthIndex) {
  const d = new Date(year, monthIndex, 1);
  return d.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
}

/**
 * Builds a Monday-first 6-week (or 5-week) calendar grid for the given year and 0-based monthIndex.
 */
export function buildMonthGrid(year, monthIndex) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const lastOfMonth = new Date(year, monthIndex + 1, 0);
  const startWeekday = (firstOfMonth.getDay() + 6) % 7; // 0 = Monday ... 6 = Sunday
  const totalDays = lastOfMonth.getDate();
  const totalCells = Math.ceil((startWeekday + totalDays) / 7) * 7;

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex, 1 - startWeekday + i);
    cells.push({
      isoDate: todayIsoDate(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex,
    });
  }
  return cells;
}

/**
 * Collects calendar items for a given month and recipient with explicit filtering so the user
 * can choose between a clean view (visits/deadlines only) or including recurring therapies/tasks.
 */
export function collectCalendarItems({
  year,
  monthIndex,
  recipientId,
  calendarEvents = [],
  tasks = [],
  routines = [],
  typeFilter = 'all',
  includeTherapies = false,
  includeAllRoutines = false,
}) {
  if (!recipientId) return new Map();

  const cells = buildMonthGrid(year, monthIndex);
  const firstDate = cells[0]?.isoDate || '';
  const lastDate = cells[cells.length - 1]?.isoDate || '';
  const byDate = new Map();

  const pushItem = (isoDate, item) => {
    if (!isoDate || isoDate < firstDate || isoDate > lastDate) return;
    if (!byDate.has(isoDate)) byDate.set(isoDate, []);
    byDate.get(isoDate).push(item);
  };

  // 1. Explicit calendar events (visite, scadenze, task)
  for (const ev of calendarEvents) {
    if (ev.recipient_id !== recipientId) continue;
    if (typeFilter !== 'all' && ev.event_type !== typeFilter) continue;
    pushItem(ev.event_date, {
      id: ev.id,
      source: 'calendar',
      event_type: ev.event_type,
      title: ev.title,
      time: ev.event_time || '',
      location: ev.location || '',
      responsible_name: ev.responsible_name || '',
      priority: ev.priority || 'normal',
      notes: ev.notes || '',
      done: Boolean(ev.done),
      raw: ev,
    });
  }

  // 2. One-off care_tasks from the Attività section
  if (typeFilter === 'all' || typeFilter === 'task') {
    for (const task of tasks) {
      if (task.recipient_id !== recipientId) continue;
      const dateStr = isoDateFromTimestamp(task.due_at);
      pushItem(dateStr, {
        id: `task-${task.id}`,
        source: 'task',
        event_type: 'task',
        title: task.title,
        time: timeFromTimestamp(task.due_at),
        location: '',
        responsible_name: '',
        notes: '',
        done: Boolean(task.done),
        raw: task,
      });
    }
  }

  // 3. Recurring daily routines (included only when requested via switches, or filtered)
  if ((includeTherapies || includeAllRoutines) && typeFilter === 'all') {
    const activeRoutines = routines.filter((r) => {
      if (r.recipient_id !== recipientId || r.is_active === false) return false;
      if (includeAllRoutines) return true;
      return includeTherapies && r.category === 'terapia';
    });

    for (const cell of cells) {
      if (!cell.inCurrentMonth) continue;
      for (const routine of activeRoutines) {
        pushItem(cell.isoDate, {
          id: `routine-${routine.id}-${cell.isoDate}`,
          source: 'routine',
          event_type: routine.category,
          title: routine.title,
          time: routine.scheduled_time || '',
          location: '',
          responsible_name: routine.responsible_name || '',
          notes: routine.dosage_or_details || '',
          done: false,
          raw: routine,
        });
      }
    }
  }

  for (const [, list] of byDate) {
    list.sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  }

  return byDate;
}
