// Registro settimanale / mensile: per ogni routine e per ogni giorno, chi ha fatto
// cosa e quando. Funzioni pure (date ISO "YYYY-MM-DD", orari "HH:MM" locali): la
// pagina le usa per la griglia e per i riquadri, i test le provano senza browser.

import { formatTimeFromIso, shiftIsoDate, todayIsoDate } from './dailyRegister.js';

export const STATI_CELLA = {
  fatto: 'Fatto',
  non_svolta: 'Non svolta',
  da_confermare: 'Da confermare',
  da_fare: 'Da fare',
};

const daIso = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const oraLocale = (data) => `${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')}`;

/** Il lunedì della settimana che contiene la data. */
export function inizioSettimana(iso) {
  const giorno = daIso(iso).getDay(); // 0 = domenica
  return shiftIsoDate(iso, giorno === 0 ? -6 : 1 - giorno);
}

/** I 7 giorni, da lunedì a domenica, della settimana che contiene la data. */
export function giorniSettimana(iso) {
  const lunedi = inizioSettimana(iso);
  return Array.from({ length: 7 }, (_, i) => shiftIsoDate(lunedi, i));
}

/**
 * Giorni del calendario del mese, a settimane intere: dal lunedì della prima
 * settimana alla domenica dell'ultima (con qualche giorno dei mesi accanto).
 */
export function giorniCalendarioMese(iso) {
  const giorni = giorniMese(iso);
  const inizio = inizioSettimana(giorni[0]);
  const fine = shiftIsoDate(inizioSettimana(giorni.at(-1)), 6);
  const tutti = [];
  for (let d = inizio; d <= fine; d = shiftIsoDate(d, 1)) tutti.push(d);
  return tutti;
}

/** Per ogni giorno: le celle delle routine, quante sono registrate (fatte o non svolte) e quante in tutto. */
export function riepilogoGiorni(righe) {
  const perGiorno = new Map();
  for (const { routine, celle } of righe) {
    for (const { data, cella } of celle) {
      if (!cella) continue;
      const giorno = perGiorno.get(data) || { celle: [], registrate: 0, totale: 0 };
      giorno.celle.push({ routine, cella });
      giorno.totale += 1;
      if (cella.stato === 'fatto' || cella.stato === 'non_svolta') giorno.registrate += 1;
      perGiorno.set(data, giorno);
    }
  }
  return perGiorno;
}

/** Tutti i giorni del mese che contiene la data. */
export function giorniMese(iso) {
  const [y, m] = iso.split('-').map(Number);
  const quanti = new Date(y, m, 0).getDate();
  return Array.from({ length: quanti }, (_, i) => `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
}

/**
 * Stato di una routine in un giorno:
 *   - c'è una voce svolta / non svolta → fatto / non_svolta, con chi e a che ora
 *     (chi l'ha svolta se indicato, altrimenti chi l'ha registrata);
 *   - nessuna voce registrata: da_confermare se l'orario è già passato, da_fare
 *     se deve ancora arrivare, con la persona a cui è assegnata;
 *   - null nei giorni prima che la routine esistesse (se non c'è una voce).
 */
export function statoCella({ routine, log, data, adesso = new Date() }) {
  if (log && (log.status === 'done' || log.status === 'missed')) {
    return {
      stato: log.status === 'done' ? 'fatto' : 'non_svolta',
      chi: (log.performed_by_name || log.completed_by_name || '').trim(),
      ora: formatTimeFromIso(log.completed_at),
      log,
    };
  }
  const creata = routine.created_at ? todayIsoDate(new Date(routine.created_at)) : null;
  if (!log && creata && data < creata) return null;
  const oggi = todayIsoDate(adesso);
  const passata = data < oggi || (data === oggi && (routine.scheduled_time || '00:00') <= oraLocale(adesso));
  return { stato: passata ? 'da_confermare' : 'da_fare', chi: (routine.assigned_to_name || '').trim(), ora: '', log: log || null };
}

/** Righe della griglia: le routine attive dell'assistito, in ordine di orario, con una cella per giorno. */
export function righeRegistro({ routines = [], logs = [], recipientId, giorni, adesso = new Date() }) {
  const perRoutine = new Map();
  for (const log of logs) {
    if (log.recipient_id === recipientId && log.routine_id) perRoutine.set(`${log.routine_id}|${log.log_date}`, log);
  }
  return routines
    .filter((r) => r.recipient_id === recipientId && r.is_active !== false)
    .sort((a, b) => (a.scheduled_time || '').localeCompare(b.scheduled_time || ''))
    .map((routine) => ({
      routine,
      celle: giorni.map((data) => ({ data, cella: statoCella({ routine, log: perRoutine.get(`${routine.id}|${data}`), data, adesso }) })),
    }));
}

/** Riquadro "Oggi": quante voci di oggi sono registrate e la prima ancora da confermare. */
export function riepilogoOggi(righe, oggi) {
  let totale = 0;
  let registrate = 0;
  let inSospeso = null;
  for (const { routine, celle } of righe) {
    const cella = celle.find((c) => c.data === oggi)?.cella;
    if (!cella) continue;
    totale += 1;
    if (cella.stato === 'fatto' || cella.stato === 'non_svolta') registrate += 1;
    else if (cella.stato === 'da_confermare' && !inSospeso) {
      inSospeso = { titolo: routine.title, ora: routine.scheduled_time, chi: cella.chi };
    }
  }
  return { totale, registrate, inSospeso };
}

/** Il prossimo evento di quel tipo ('visita', 'scadenza'…) non ancora fatto, da oggi in poi. */
export function prossimoEvento(eventi = [], recipientId, tipo, oggi) {
  return eventi
    .filter((e) => e.recipient_id === recipientId && e.event_type === tipo && !e.done && e.event_date >= oggi)
    .sort((a, b) => `${a.event_date} ${a.event_time || '99:99'}`.localeCompare(`${b.event_date} ${b.event_time || '99:99'}`))[0] || null;
}

/** "Note dalla cerchia" di un giorno: le voci registrate con una nota, in ordine di ora. */
export function noteDelGiorno(logs = [], recipientId, data) {
  return logs
    .filter((l) => l.recipient_id === recipientId && l.log_date === data && l.status !== 'pending' && (l.notes || '').trim())
    .sort((a, b) => (a.completed_at || '').localeCompare(b.completed_at || ''))
    .map((l) => ({
      id: l.id,
      chi: (l.performed_by_name || l.completed_by_name || '').trim() || '—',
      ora: formatTimeFromIso(l.completed_at),
      titolo: l.title,
      nota: l.notes.trim(),
    }));
}
