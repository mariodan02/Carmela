import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthGrid, collectCalendarItems, eventTypeEmoji } from '../src/lib/calendar.js';
import { buildGoogleCalendarUrl, buildIcsContent } from '../src/lib/calendarSync.js';

describe('calendario mensile (RF-15)', () => {
  it('costruisce una griglia che parte da lunedì e contiene tutti i giorni del mese', () => {
    // Novembre 2026 inizia di domenica (indice lunedì-based = 6) e ha 30 giorni
    const cells = buildMonthGrid(2026, 10);
    assert.equal(cells.length % 7, 0);
    assert.equal(cells[0].isoDate, '2026-10-26');
    const novDays = cells.filter((c) => c.inCurrentMonth);
    assert.equal(novDays.length, 30);
    assert.equal(novDays[0].isoDate, '2026-11-01');
    assert.equal(novDays[29].isoDate, '2026-11-30');
  });

  it('mostra visite, scadenze e task senza routine quotidiane quando i toggle sono spenti', () => {
    const map = collectCalendarItems({
      year: 2026,
      monthIndex: 10,
      recipientId: 'r1',
      calendarEvents: [
        { id: 'e1', recipient_id: 'r1', event_type: 'visita', title: 'Visita cardiologica', event_date: '2026-11-18', event_time: '10:30', done: false },
        { id: 'e2', recipient_id: 'r1', event_type: 'scadenza', title: 'Scadenza 104', event_date: '2026-11-25', event_time: '09:00', done: false },
      ],
      tasks: [
        { id: 't1', recipient_id: 'r1', title: 'Ritirare referti', due_at: '2026-11-18T15:00:00', done: false },
      ],
      routines: [
        { id: 'rt1', recipient_id: 'r1', category: 'terapia', title: 'Medicina X', scheduled_time: '08:00', is_active: true },
        { id: 'rt2', recipient_id: 'r1', category: 'alimentazione', title: 'Pranzo', scheduled_time: '12:30', is_active: true },
      ],
      includeTherapies: false,
      includeAllRoutines: false,
    });

    assert.equal(map.get('2026-11-18')?.length, 2);
    assert.equal(map.get('2026-11-19'), undefined);
  });

  it('include in automatico solo le terapie o tutte le routine quando richiesto', () => {
    const withTherapies = collectCalendarItems({
      year: 2026,
      monthIndex: 10,
      recipientId: 'r1',
      routines: [
        { id: 'rt1', recipient_id: 'r1', category: 'terapia', title: 'Medicina X', scheduled_time: '08:00', is_active: true },
        { id: 'rt2', recipient_id: 'r1', category: 'alimentazione', title: 'Pranzo', scheduled_time: '12:30', is_active: true },
      ],
      includeTherapies: true,
      includeAllRoutines: false,
    });
    assert.equal(withTherapies.get('2026-11-10')?.length, 1);
    assert.equal(withTherapies.get('2026-11-10')?.[0].event_type, 'terapia');

    const withAll = collectCalendarItems({
      year: 2026,
      monthIndex: 10,
      recipientId: 'r1',
      routines: [
        { id: 'rt1', recipient_id: 'r1', category: 'terapia', title: 'Medicina X', scheduled_time: '08:00', is_active: true },
        { id: 'rt2', recipient_id: 'r1', category: 'alimentazione', title: 'Pranzo', scheduled_time: '12:30', is_active: true },
      ],
      includeTherapies: true,
      includeAllRoutines: true,
    });
    assert.equal(withAll.get('2026-11-10')?.length, 2);
  });

  it('mappa correttamente le emoji per tipologia e preserva la priorità dell’evento', () => {
    assert.equal(eventTypeEmoji('visita'), '🩺');
    assert.equal(eventTypeEmoji('scadenza'), '⏰');
    const map = collectCalendarItems({
      year: 2026,
      monthIndex: 10,
      recipientId: 'r1',
      calendarEvents: [
        { id: 'e1', recipient_id: 'r1', event_type: 'visita', priority: 'urgent', title: 'Visita urgente', event_date: '2026-11-18', event_time: '10:30', done: false },
      ],
    });
    assert.equal(map.get('2026-11-18')?.[0].priority, 'urgent');
  });

  it('genera link Google Calendar e file .ics valido per Apple e Android', () => {
    const url = buildGoogleCalendarUrl({
      event_type: 'visita',
      title: 'Visita cardiologica',
      event_date: '2026-11-30',
      event_time: '10:30',
      location: 'Ospedale Caserta',
      responsible_name: 'Maria',
      notes: 'Portare PDF',
    });
    assert.ok(url.startsWith('https://calendar.google.com/calendar/render?'));
    assert.ok(url.includes('action=TEMPLATE'));
    assert.ok(url.includes('20261130T103000'));
    assert.ok(url.includes('Ospedale+Caserta'));

    const ics = buildIcsContent(
      [
        {
          id: 'ev-1',
          event_type: 'visita',
          title: 'Visita cardiologica',
          event_date: '2026-11-30',
          event_time: '10:30',
          location: 'Ospedale, Caserta',
          responsible_name: 'Maria',
          notes: 'Portare referti',
        },
      ],
      {
        calendarName: 'Carmela — Antonio',
        routines: [
          {
            id: 'rt-1',
            title: 'Farmaco A',
            scheduled_time: '08:00',
            responsible_name: 'Maria',
            assigned_to_name: 'Marco',
            is_active: true,
          },
        ],
      }
    );
    assert.ok(ics.includes('BEGIN:VCALENDAR'));
    assert.ok(ics.includes('END:VCALENDAR'));
    assert.ok(ics.includes('SUMMARY:🩺 Visita cardiologica'));
    assert.ok(ics.includes('LOCATION:Ospedale\\, Caserta'));
    assert.ok(ics.includes('RRULE:FREQ=DAILY'));
  });
});
