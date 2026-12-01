import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDayEntries,
  buildMedicalSummary,
  buildPrintableReportHtml,
  categoryEmoji,
  descriviFirma,
  exportMedicalCsv,
  exportMedicalJson,
  filterHistoryLogs,
  priorityMeta,
} from '../src/lib/dailyRegister.js';

const routines = [
  {
    id: 'r1',
    recipient_id: 'rec-1',
    category: 'terapia',
    title: 'Medicina X (1 compressa)',
    dosage_or_details: 'Dopo colazione',
    scheduled_time: '08:00',
    responsible_name: 'Maria',
    assigned_to_name: 'Marco',
    is_active: true,
  },
  {
    id: 'r2',
    recipient_id: 'rec-1',
    category: 'alimentazione',
    title: 'Pranzo',
    dosage_or_details: 'Dieta leggera, almeno 2 bicchieri d’acqua',
    scheduled_time: '12:30',
    responsible_name: 'Maria',
    assigned_to_name: 'Maria',
    is_active: true,
  },
  {
    id: 'r3',
    recipient_id: 'rec-2',
    category: 'terapia',
    title: 'Altra medicina',
    scheduled_time: '09:00',
    responsible_name: 'Elena',
    assigned_to_name: 'Elena',
    is_active: true,
  },
];

const logs = [
  {
    id: 'l1',
    routine_id: 'r1',
    recipient_id: 'rec-1',
    log_date: '2026-11-28',
    category: 'terapia',
    title: 'Medicina X (1 compressa)',
    scheduled_time: '08:00',
    responsible_name: 'Maria',
    assigned_to_name: 'Marco',
    status: 'done',
    completed_by_name: 'Elena',
    completed_at: '2026-11-28T08:12:00Z',
    notes: 'Presa regolarmente con acqua',
  },
  {
    id: 'l2',
    routine_id: 'r1',
    recipient_id: 'rec-1',
    log_date: '2026-11-27',
    category: 'terapia',
    title: 'Medicina X (1 compressa)',
    scheduled_time: '08:00',
    responsible_name: 'Maria',
    assigned_to_name: 'Marco',
    status: 'missed',
    completed_by_name: 'Marco',
    completed_at: '2026-11-27T09:00:00Z',
    notes: 'Nausea al risveglio',
  },
  {
    id: 'l3',
    routine_id: null,
    recipient_id: 'rec-1',
    log_date: '2026-11-28',
    category: 'alimentazione',
    title: 'Merenda pomeridiana',
    scheduled_time: '16:30',
    responsible_name: 'Maria',
    assigned_to_name: 'Maria',
    status: 'done',
    completed_by_name: 'Maria',
    completed_at: '2026-11-28T16:35:00Z',
    notes: 'Yogurt bianco e mela grattugiata',
  },
];

describe('registro quotidiano', () => {
  it('costruisce la giornata unendo routine attive, log registrati e voci extra in ordine di orario', () => {
    const entries = buildDayEntries({ routines, logs, recipientId: 'rec-1', date: '2026-11-28' });
    assert.equal(entries.length, 3);
    assert.deepEqual(
      entries.map((e) => [e.scheduled_time, e.status, e.completed_by_name]),
      [
        ['08:00', 'done', 'Elena'],
        ['12:30', 'pending', ''],
        ['16:30', 'done', 'Maria'],
      ]
    );
  });

  it('filtra lo storico per assistito, categoria e intervallo di date', () => {
    const meds = filterHistoryLogs({
      logs,
      recipientId: 'rec-1',
      category: 'terapia',
      fromDate: '2026-11-27',
      toDate: '2026-11-28',
    });
    assert.equal(meds.length, 2);
    assert.equal(meds[0].log_date, '2026-11-28');
    assert.equal(meds[1].status, 'missed');
  });

  it('genera riepilogo medico, CSV sicuro, JSON e report HTML stampabile', () => {
    const summary = buildMedicalSummary({
      recipient: { id: 'rec-1', nickname: 'Antonio', relationship: 'Papà' },
      routines,
      logs: [
        ...logs,
        {
          id: 'l4',
          routine_id: null,
          recipient_id: 'rec-1',
          log_date: '2026-11-28',
          category: 'task',
          title: '=FormulaMalevola()',
          scheduled_time: '18:00',
          status: 'done',
          completed_by_name: 'Maria',
          completed_at: '2026-11-28T18:00:00Z',
          notes: '',
        },
      ],
      fromDate: '2026-11-27',
      toDate: '2026-11-28',
    });

    assert.equal(summary.adherence.done, 1);
    assert.equal(summary.adherence.missed, 1);
    assert.equal(summary.nutritionLogs.length, 1);

    const csv = exportMedicalCsv(summary);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"\'=FormulaMalevola()"'));
    assert.ok(csv.includes('Medicina X (1 compressa)'));

    const parsedJson = JSON.parse(exportMedicalJson(summary));
    assert.equal(parsedJson.recipient.nickname, 'Antonio');
    assert.equal(parsedJson.adherence.total, 2);

    const html = buildPrintableReportHtml(summary);
    assert.ok(html.includes('Riepilogo quotidiano per il medico'));
    assert.ok(html.includes('Yogurt bianco e mela grattugiata'));
    assert.ok(!html.includes('<script>'));
  });

  it('espone emoji chiare per categorie e livelli di urgenza', () => {
    assert.equal(categoryEmoji('terapia'), '💊');
    assert.equal(categoryEmoji('alimentazione'), '🍽️');
    assert.equal(priorityMeta('urgent').emoji, '🚨');
    assert.equal(priorityMeta('important').emoji, '🟠');
    assert.equal(priorityMeta('normal').emoji, '🟢');
  });
});

describe('firma delle voci del registro', () => {
  it('voce da fare: nessuna firma', () => {
    assert.equal(descriviFirma({ status: 'pending', completed_by_name: 'Maria', performed_by_name: 'Rosa' }), '');
  });
  it('svolta da chi la registra: un nome solo', () => {
    assert.equal(descriviFirma({ status: 'done', completed_by_name: 'Maria', performed_by_name: '' }), 'Maria');
    assert.equal(descriviFirma({ status: 'done', completed_by_name: 'Maria', performed_by_name: ' Maria ' }), 'Maria');
  });
  it('svolta da un’altra persona: compaiono entrambe, chi ha svolto e l’account', () => {
    assert.equal(descriviFirma({ status: 'missed', completed_by_name: 'Maria', performed_by_name: 'Rosa (badante)' }),
      'Rosa (badante) (registrata da Maria)');
  });
  it('voci vecchie o demo senza account: resta il nome dichiarato, altrimenti un trattino', () => {
    assert.equal(descriviFirma({ status: 'done', completed_by_name: '', performed_by_name: 'Marco' }), 'Marco');
    assert.equal(descriviFirma({ status: 'done' }), '—');
  });
  it('nel CSV chi ha svolto e l’account stanno in due colonne', () => {
    const csv = exportMedicalCsv({ allLogs: [{ log_date: '2026-11-29', title: 'Pranzo', category: 'alimentazione',
      status: 'done', completed_by_name: 'Maria', performed_by_name: 'Rosa', completed_at: null }] });
    const [header, riga] = csv.replace('\uFEFF', '').split('\r\n').map((r) => r.split(';'));
    assert.equal(riga[header.indexOf('"Svolta da"')], '"Rosa"');
    assert.equal(riga[header.indexOf('"Registrata da (account)"')], '"Maria"');
  });
});
