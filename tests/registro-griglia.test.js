import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  giorniCalendarioMese, giorniMese, giorniSettimana, inizioSettimana, riepilogoGiorni, noteDelGiorno, prossimoEvento, riepilogoOggi, righeRegistro, statoCella,
} from '../src/lib/registroGriglia.js';

// Sabato 28 novembre 2026, ore 13:00 (ora locale).
const ADESSO = new Date(2026, 10, 28, 13, 0);
const OGGI = '2026-11-28';
const routine = (id, ora, extra = {}) => ({
  id, recipient_id: 'r1', title: `Routine ${ora}`, scheduled_time: ora, assigned_to_name: 'Elena',
  is_active: true, created_at: new Date(2026, 10, 1).toISOString(), ...extra,
});
const voce = (routine_id, log_date, status, extra = {}) => ({
  id: `${routine_id}-${log_date}`, recipient_id: 'r1', routine_id, log_date, status,
  completed_by_name: 'Maria', performed_by_name: '', completed_at: new Date(2026, 10, 28, 8, 7).toISOString(), notes: '', ...extra,
});

describe('giorni della griglia', () => {
  it('la settimana va da lunedì a domenica, anche partendo dalla domenica', () => {
    assert.deepEqual(giorniSettimana('2026-11-28'), ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
    assert.equal(inizioSettimana('2026-11-29'), '2026-11-23');
    assert.equal(inizioSettimana('2026-11-23'), '2026-11-23');
  });
  it('a cavallo di mese e anno la settimana resta di 7 giorni consecutivi', () => {
    assert.deepEqual(giorniSettimana('2027-01-01'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  });
  it('il mese ha tutti i suoi giorni, anche febbraio bisestile', () => {
    assert.equal(giorniMese('2026-11-15').length, 30);
    assert.equal(giorniMese('2028-02-10').length, 29);
    assert.equal(giorniMese('2027-02-10').at(-1), '2027-02-28');
  });
});

describe('calendario del mese', () => {
  it('copre settimane intere da lunedì a domenica, con i giorni dei mesi accanto', () => {
    const nov = giorniCalendarioMese('2026-11-15'); // il 1° novembre 2026 è domenica
    assert.equal(nov[0], '2026-10-26');
    assert.equal(nov.at(-1), '2026-12-06');
    assert.equal(nov.length % 7, 0);
    assert.equal(giorniCalendarioMese('2027-02-10').length, 28, 'febbraio 2027 parte di lunedì e finisce di domenica');
  });
  it('riepilogo per giorno: registrate (fatte o non svolte) su totale, celle vuote escluse', () => {
    const r = { id: 'a', title: 'A', scheduled_time: '08:00' };
    const per = riepilogoGiorni([
      { routine: r, celle: [{ data: 'd1', cella: { stato: 'fatto' } }, { data: 'd2', cella: null }] },
      { routine: { ...r, id: 'b' }, celle: [{ data: 'd1', cella: { stato: 'non_svolta' } }, { data: 'd2', cella: { stato: 'da_fare' } }] },
      { routine: { ...r, id: 'c' }, celle: [{ data: 'd1', cella: { stato: 'da_confermare' } }, { data: 'd2', cella: null }] },
    ]);
    assert.deepEqual([per.get('d1').registrate, per.get('d1').totale], [2, 3]);
    assert.deepEqual([per.get('d2').registrate, per.get('d2').totale], [0, 1]);
  });
});

describe('stato di ogni cella', () => {
  const r = routine('a', '08:00');
  it('svolta: chi l’ha svolta (se indicato) e a che ora; altrimenti chi l’ha registrata', () => {
    assert.deepEqual(
      { ...statoCella({ routine: r, log: voce('a', OGGI, 'done', { performed_by_name: 'Marco' }), data: OGGI, adesso: ADESSO }), log: undefined },
      { stato: 'fatto', chi: 'Marco', ora: '08:07', log: undefined });
    assert.equal(statoCella({ routine: r, log: voce('a', OGGI, 'done'), data: OGGI, adesso: ADESSO }).chi, 'Maria');
  });
  it('non svolta resta distinta da fatto', () => {
    assert.equal(statoCella({ routine: r, log: voce('a', OGGI, 'missed'), data: OGGI, adesso: ADESSO }).stato, 'non_svolta');
  });
  it('senza voce: orario passato → da confermare, orario futuro → da fare, con l’assegnataria', () => {
    assert.deepEqual(statoCella({ routine: r, data: OGGI, adesso: ADESSO }), { stato: 'da_confermare', chi: 'Elena', ora: '', log: null });
    assert.equal(statoCella({ routine: routine('b', '20:00'), data: OGGI, adesso: ADESSO }).stato, 'da_fare');
    assert.equal(statoCella({ routine: routine('b', '13:00'), data: OGGI, adesso: ADESSO }).stato, 'da_confermare', 'alle 13:00 in punto è già passata');
    assert.equal(statoCella({ routine: routine('b', '20:00'), data: '2026-11-27', adesso: ADESSO }).stato, 'da_confermare', 'ieri è passato');
    assert.equal(statoCella({ routine: r, data: '2026-11-29', adesso: ADESSO }).stato, 'da_fare', 'domani');
  });
  it('una voce rimessa su "da fare" conta come non registrata', () => {
    assert.equal(statoCella({ routine: r, log: voce('a', OGGI, 'pending'), data: OGGI, adesso: ADESSO }).stato, 'da_confermare');
  });
  it('prima che la routine esistesse la cella è vuota, a meno che ci sia una voce', () => {
    const nuova = routine('c', '08:00', { created_at: new Date(2026, 10, 28, 9, 0).toISOString() });
    assert.equal(statoCella({ routine: nuova, data: '2026-11-27', adesso: ADESSO }), null);
    assert.equal(statoCella({ routine: nuova, log: voce('c', '2026-11-27', 'done'), data: '2026-11-27', adesso: ADESSO }).stato, 'fatto');
  });
});

describe('righe e riquadri', () => {
  const routines = [routine('sera', '20:00'), routine('mattina', '08:00'), routine('pausa', '12:00', { is_active: false }),
    routine('altro', '09:00', { recipient_id: 'r2' })];
  const logs = [voce('mattina', OGGI, 'done'), voce('mattina', '2026-11-27', 'missed'), voce('altro', OGGI, 'done', { recipient_id: 'r2' })];
  const righe = righeRegistro({ routines, logs, recipientId: 'r1', giorni: giorniSettimana(OGGI), adesso: ADESSO });

  it('solo le routine attive dell’assistito, in ordine di orario, una cella per giorno', () => {
    assert.deepEqual(righe.map((r) => r.routine.id), ['mattina', 'sera']);
    assert.ok(righe.every((r) => r.celle.length === 7));
    assert.equal(righe[0].celle[5].cella.stato, 'fatto');
    assert.equal(righe[0].celle[4].cella.stato, 'non_svolta');
  });
  it('"Oggi": registrate su totale e la prima voce da confermare', () => {
    const conSospesa = righeRegistro({ routines: [...routines, routine('pranzo', '12:30')], logs, recipientId: 'r1', giorni: [OGGI], adesso: ADESSO });
    assert.deepEqual(riepilogoOggi(conSospesa, OGGI), { totale: 3, registrate: 1, inSospeso: { titolo: 'Routine 12:30', ora: '12:30', chi: 'Elena' } });
    assert.equal(riepilogoOggi(righe, OGGI).inSospeso, null, 'la sera non è ancora arrivata');
  });
  it('prossima visita e scadenza: la prima non fatta da oggi in poi, del tipo giusto', () => {
    const eventi = [
      { id: 1, recipient_id: 'r1', event_type: 'visita', event_date: '2026-11-25', done: false },
      { id: 2, recipient_id: 'r1', event_type: 'visita', event_date: '2026-12-02', event_time: '09:00', done: false },
      { id: 3, recipient_id: 'r1', event_type: 'visita', event_date: '2026-11-30', event_time: '10:30', done: false },
      { id: 4, recipient_id: 'r1', event_type: 'visita', event_date: '2026-11-29', done: true },
      { id: 5, recipient_id: 'r2', event_type: 'visita', event_date: '2026-11-28', done: false },
      { id: 6, recipient_id: 'r1', event_type: 'scadenza', event_date: '2026-12-03', done: false },
    ];
    assert.equal(prossimoEvento(eventi, 'r1', 'visita', OGGI).id, 3);
    assert.equal(prossimoEvento(eventi, 'r1', 'scadenza', OGGI).id, 6);
    assert.equal(prossimoEvento(eventi, 'r2', 'scadenza', OGGI), null);
  });
  it('note dal cerchio: solo voci registrate con nota, del giorno, in ordine di ora', () => {
    const note = noteDelGiorno([
      voce('x', OGGI, 'done', { notes: 'Pranzo completo', completed_at: new Date(2026, 10, 28, 13, 5).toISOString() }),
      voce('y', OGGI, 'done', { notes: 'Tè e fette biscottate', performed_by_name: 'Marco', completed_at: new Date(2026, 10, 28, 8, 45).toISOString() }),
      voce('z', OGGI, 'done', { notes: '   ' }),
      voce('w', OGGI, 'pending', { notes: 'bozza' }),
      voce('v', '2026-11-27', 'done', { notes: 'ieri' }),
    ], 'r1', OGGI);
    assert.deepEqual(note.map((n) => [n.chi, n.ora, n.nota]), [['Marco', '08:45', 'Tè e fette biscottate'], ['Maria', '13:05', 'Pranzo completo']]);
  });
});
