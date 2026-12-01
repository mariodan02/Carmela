import { eventTypeEmoji, eventTypeLabel } from './calendar.js';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatIcsDate(isoDate) {
  return String(isoDate || '').replace(/-/g, '');
}

function addMinutesToTime(timeStr, minutesToAdd) {
  const [hh, mm] = (timeStr || '09:00').split(':').map(Number);
  const total = (Number.isFinite(hh) ? hh : 9) * 60 + (Number.isFinite(mm) ? mm : 0) + minutesToAdd;
  const clamped = Math.min(total, 23 * 60 + 59);
  return `${pad2(Math.floor(clamped / 60))}${pad2(clamped % 60)}00`;
}

function formatIcsDateTime(isoDate, timeStr) {
  const cleanDate = formatIcsDate(isoDate);
  const [hh, mm] = (timeStr || '09:00').split(':').map(Number);
  return `${cleanDate}T${pad2(Number.isFinite(hh) ? hh : 9)}${pad2(Number.isFinite(mm) ? mm : 0)}00`;
}

function formatIcsEndDateTime(isoDate, timeStr) {
  const cleanDate = formatIcsDate(isoDate);
  return `${cleanDate}T${addMinutesToTime(timeStr, 45)}`;
}

function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function foldIcsLine(line) {
  if (line.length <= 72) return line;
  const parts = [];
  let rest = line;
  parts.push(rest.slice(0, 72));
  rest = rest.slice(72);
  while (rest.length > 0) {
    parts.push(` ${rest.slice(0, 71)}`);
    rest = rest.slice(71);
  }
  return parts.join('\r\n');
}

/**
 * Builds a direct Google Calendar template URL so a user can add an appointment
 * with one tap on desktop, Android, or iOS.
 */
export function buildGoogleCalendarUrl({ title, event_date, event_time, location, responsible_name, notes, event_type }) {
  const cleanDate = formatIcsDate(event_date);
  const dates = event_time
    ? `${formatIcsDateTime(event_date, event_time)}/${formatIcsEndDateTime(event_date, event_time)}`
    : `${cleanDate}/${cleanDate}`;

  const detailsParts = [];
  if (event_type) detailsParts.push(`Tipo: ${eventTypeLabel(event_type)}`);
  if (responsible_name) detailsParts.push(`Responsabile: ${responsible_name}`);
  if (notes) detailsParts.push(notes);
  detailsParts.push('Creato con Carmela');

  const prefix = event_type ? `${eventTypeEmoji(event_type)} ` : '';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${prefix}${title || 'Appuntamento Carmela'}`,
    dates,
    details: detailsParts.join('\n'),
    ctz: 'Europe/Rome',
  });
  if (location) params.set('location', location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Generates an RFC 5545 iCalendar (.ics) payload compatible with Apple Calendar,
 * Google Calendar, Samsung Calendar, and Android devices.
 */
export function buildIcsContent(events = [], { calendarName = 'Carmela — Calendario Assistenza', routines = [] } = {}) {
  const now = new Date();
  const dtstamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Carmela//Calendario Assistenza//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    foldIcsLine(`X-WR-CALNAME:${escapeIcsText(calendarName)}`),
    'X-WR-TIMEZONE:Europe/Rome',
  ];

  for (const ev of events) {
    if (!ev?.event_date || !ev?.title) continue;
    const prefix = ev.event_type ? `${eventTypeEmoji(ev.event_type)} ` : '';
    const descParts = [];
    if (ev.event_type) descParts.push(`Tipo: ${eventTypeLabel(ev.event_type)}`);
    if (ev.responsible_name) descParts.push(`Responsabile: ${ev.responsible_name}`);
    if (ev.notes) descParts.push(ev.notes);

    lines.push('BEGIN:VEVENT');
    lines.push(foldIcsLine(`UID:${escapeIcsText(ev.id || `${ev.event_date}-${ev.title}`)}@carmela.app`));
    lines.push(`DTSTAMP:${dtstamp}`);
    if (ev.event_time) {
      lines.push(`DTSTART;TZID=Europe/Rome:${formatIcsDateTime(ev.event_date, ev.event_time)}`);
      lines.push(`DTEND;TZID=Europe/Rome:${formatIcsEndDateTime(ev.event_date, ev.event_time)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(ev.event_date)}`);
      lines.push(`DTEND;VALUE=DATE:${formatIcsDate(ev.event_date)}`);
    }
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(`${prefix}${ev.title}`)}`));
    if (descParts.length) {
      lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`));
    }
    if (ev.location) {
      lines.push(foldIcsLine(`LOCATION:${escapeIcsText(ev.location)}`));
    }
    lines.push('END:VEVENT');
  }

  for (const r of routines) {
    if (!r?.scheduled_time || !r?.title || r.is_active === false) continue;
    const baseDate = formatIcsDate(r.created_at ? r.created_at.slice(0, 10) : now.toISOString().slice(0, 10));
    const descParts = [];
    if (r.dosage_or_details) descParts.push(r.dosage_or_details);
    if (r.responsible_name) descParts.push(`Responsabile: ${r.responsible_name}`);
    if (r.assigned_to_name) descParts.push(`Assegnata a: ${r.assigned_to_name}`);

    lines.push('BEGIN:VEVENT');
    lines.push(foldIcsLine(`UID:routine-${escapeIcsText(r.id || r.title)}@carmela.app`));
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART;TZID=Europe/Rome:${formatIcsDateTime(baseDate, r.scheduled_time)}`);
    lines.push(`DTEND;TZID=Europe/Rome:${formatIcsEndDateTime(baseDate, r.scheduled_time)}`);
    lines.push('RRULE:FREQ=DAILY');
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(`💊 ${r.title}`)}`));
    if (descParts.length) {
      lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`));
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
