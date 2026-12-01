import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { supabase } from '../lib/supabase.js';
import { demoCalendarEvents, demoDailyLogs, demoDailyRoutines, demoFamilyCircle, demoRecipients, demoTasks } from '../lib/demoData.js';
import { REGIONI } from '../../shared/regioni.js';
import { erroreDb, puo } from '../lib/accesso.js';

// Colonne lette per gli assistiti (schema: supabase/schema.sql).
const COLONNE_ASSISTITO = 'id,nickname,relationship,regione,anno_nascita,sesso,created_at';
const COLONNE_ROUTINE = 'id,recipient_id,category,title,dosage_or_details,scheduled_time,responsible_name,assigned_to_name,priority,is_active,created_at';
const COLONNE_LOG = 'id,recipient_id,routine_id,log_date,category,title,dosage_or_details,scheduled_time,responsible_name,assigned_to_name,priority,status,completed_by_name,performed_by_name,completed_at,notes,created_at';
const COLONNE_CALENDARIO = 'id,recipient_id,event_type,title,event_date,event_time,location,responsible_name,priority,notes,done,created_at';

/** Regione, anno di nascita e sesso sono facoltativi: vuoto → null; valori impossibili → errore chiaro.
 *  Il sesso non passato (undefined) resta com'è: chi aggiorna senza quel campo non lo cancella. */
function datiFacoltativi({ regione, anno_nascita, sesso }) {
  const r = regione?.trim() || null;
  if (r && !REGIONI.includes(r)) throw new Error('Regione non valida');
  const testoAnno = String(anno_nascita ?? '').trim();
  const a = testoAnno ? Number(testoAnno) : null;
  if (a !== null && (!Number.isInteger(a) || a < 1900 || a > new Date().getFullYear())) throw new Error('Anno di nascita non valido');
  if (sesso === undefined) return { regione: r, anno_nascita: a };
  const s = sesso || null;
  if (s !== null && s !== 'f' && s !== 'm') throw new Error('Sesso non valido');
  return { regione: r, anno_nascita: a, sesso: s };
}

const CareContext = createContext(null);

// TEAM 2 — repository for care recipients, tasks, and daily register.
// DEMO: ephemeral React state. LIVE: Supabase with RLS; no localStorage for patient data.
// Gli assistiti caricati sono quelli che l'utente vede: i propri, quelli del cerchio
// di cui fa parte e, per un paziente, il suo. accessi dice con quale livello
// (src/lib/accesso.js). Sulle tabelle figlie caregiver_id lo imposta il database.
export function CareDataProvider({ children }) {
  const { user, isLiveMode } = useAuth();
  const [recipients, setRecipients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [accessi, setAccessi] = useState({}); // recipient_id → { access, owner_name, relazione }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [registerNotice, setRegisterNotice] = useState('');
  // Utente di cui sono arrivati i dati almeno una volta: finché non coincide con
  // quello collegato, pronto è false (App mostra il caricamento invece di decidere
  // pagine come il benvenuto su un elenco di assistiti ancora vuoto).
  const [caricatoPer, setCaricatoPer] = useState(null);

  const reload = useCallback(async () => {
    if (!user) {
      setRecipients([]);
      setTasks([]);
      setRoutines([]);
      setDailyLogs([]);
      setCalendarEvents([]);
      setAccessi({});
      setRegisterNotice('');
      setCaricatoPer(null);
      return;
    }
    if (!isLiveMode) {
      setAccessi(Object.fromEntries(demoRecipients.map((r) => [r.id, { access: 'proprietario', owner_name: user.name, relazione: r.relationship || '' }])));
      setRecipients(demoRecipients);
      setTasks(demoTasks);
      setRoutines(demoDailyRoutines);
      setDailyLogs(demoDailyLogs);
      setCalendarEvents(demoCalendarEvents);
      setRegisterNotice('');
      setCaricatoPer(user.id);
      return;
    }
    setLoading(true);
    setError('');
    setRegisterNotice('');
    let risultati;
    try {
      risultati = await Promise.all([
      supabase.from('care_recipients').select(COLONNE_ASSISTITO).order('created_at', { ascending: false }),
      supabase.from('care_tasks').select('id,recipient_id,title,due_at,done').order('due_at', { ascending: true }),
      supabase.from('daily_routines').select(COLONNE_ROUTINE).order('scheduled_time', { ascending: true }),
      supabase.from('daily_activity_logs').select(COLONNE_LOG).order('log_date', { ascending: false }),
      supabase.from('care_calendar_events').select(COLONNE_CALENDARIO).order('event_date', { ascending: true }),
      supabase.rpc('my_recipient_access'),
      ]);
    } catch {
      setError('Impossibile caricare i dati: controlla la connessione e riprova.');
      setLoading(false);
      setCaricatoPer(user.id);
      return;
    }
    const [recipientResult, taskResult, routineResult, logResult, calendarResult, accessResult] = risultati;
    setAccessi(Object.fromEntries((accessResult.data || []).map((a) => [a.recipient_id, { access: a.access, owner_name: a.owner_name, relazione: a.relazione || '' }])));
    if (recipientResult.error || taskResult.error) {
      setError(recipientResult.error?.message || taskResult.error?.message || 'Impossibile caricare i dati.');
    } else {
      setRecipients(recipientResult.data || []);
      setTasks(taskResult.data || []);
    }
    if (routineResult.error || logResult.error || calendarResult.error) {
      setRegisterNotice('Esegui supabase/schema.sql su Supabase per salvare registro e calendario nel database.');
      setRoutines(routineResult.data || []);
      setDailyLogs(logResult.data || []);
      setCalendarEvents(calendarResult.data || []);
    } else {
      setRoutines(routineResult.data || []);
      setDailyLogs(logResult.data || []);
      setCalendarEvents(calendarResult.data || []);
    }
    setLoading(false);
    setCaricatoPer(user.id);
  }, [user?.id, isLiveMode]);

  useEffect(() => { reload(); }, [reload]);

  async function addRecipient({ nickname, relationship, regione, anno_nascita, sesso }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!nickname?.trim()) throw new Error('Inserisci un nome o soprannome');
    const facoltativi = datiFacoltativi({ regione, anno_nascita, sesso });
    if (!isLiveMode) {
      const record = { id: crypto.randomUUID(), nickname: nickname.trim(), relationship: relationship.trim(), ...facoltativi, created_at: new Date().toISOString() };
      setRecipients((items) => [record, ...items]);
      setAccessi((m) => ({ ...m, [record.id]: { access: 'proprietario', owner_name: user.name, relazione: record.relationship } }));
      return record;
    }
    const { data, error: dbError } = await supabase.from('care_recipients')
      .insert({ caregiver_id: user.id, nickname: nickname.trim(), relationship: relationship.trim(), ...facoltativi })
      .select(COLONNE_ASSISTITO).single();
    if (dbError) throw erroreDb(dbError);
    setRecipients((items) => [data, ...items]);
    setAccessi((m) => ({ ...m, [data.id]: { access: 'proprietario', owner_name: user.name, relazione: data.relationship || '' } }));
    return data;
  }

  // La relazione ("Papà") è di chi guarda: si salva a parte con set_my_relationship
  // e non si manda per il paziente proprietario, per cui il profilo è "se stesso".
  async function updateRecipient(id, { nickname, relationship, regione, anno_nascita, sesso }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!nickname?.trim()) throw new Error('Inserisci un nome o soprannome');
    const dati = { nickname: nickname.trim(), ...datiFacoltativi({ regione, anno_nascita, sesso }) };
    const relazione = relationship === undefined ? null : relationship.trim().slice(0, 70);
    const cambiaRelazione = relazione !== null && accessi[id]?.relazione !== 'se stesso' && relazione !== (accessi[id]?.relazione || '');
    if (isLiveMode) {
      const { data, error: dbError } = await supabase.from('care_recipients').update(dati).eq('id', id).select(COLONNE_ASSISTITO).single();
      if (dbError) throw erroreDb(dbError);
      if (cambiaRelazione) {
        const { error: e } = await supabase.rpc('set_my_relationship', { target_recipient: id, relazione });
        if (e) throw erroreDb(e);
      }
      setRecipients((items) => items.map((item) => item.id === id ? data : item));
      if (cambiaRelazione) setAccessi((m) => ({ ...m, [id]: { ...m[id], relazione } }));
      return data;
    }
    setRecipients((items) => items.map((item) => item.id === id ? { ...item, ...dati } : item));
    if (cambiaRelazione) setAccessi((m) => ({ ...m, [id]: { ...m[id], relazione } }));
    return dati;
  }

  async function addTask({ title, recipient_id, due_at }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!title?.trim() || !recipient_id || !due_at) throw new Error('Compila i campi obbligatori');
    if (!isLiveMode) {
      const record = { id: crypto.randomUUID(), title: title.trim(), recipient_id, due_at, done: false };
      setTasks((items) => [...items, record]);
      return record;
    }
    const { data, error: dbError } = await supabase.from('care_tasks')
      .insert({ recipient_id, title: title.trim(), due_at: new Date(due_at).toISOString(), done: false })
      .select('id,title,recipient_id,due_at,done').single();
    if (dbError) throw erroreDb(dbError);
    setTasks((items) => [...items, data]);
    return data;
  }

  async function toggleTask(task) {
    if (!isLiveMode) {
      setTasks((items) => items.map((item) => item.id === task.id ? { ...item, done: !item.done } : item));
      return;
    }
    const { error: dbError } = await supabase.from('care_tasks').update({ done: !task.done }).eq('id', task.id);
    if (dbError) throw erroreDb(dbError);
    setTasks((items) => items.map((item) => item.id === task.id ? { ...item, done: !item.done } : item));
  }

  async function updateTask(id, { title, due_at }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!title?.trim() || !due_at) throw new Error('Compila titolo e data.');
    const payload = { title: title.trim(), due_at: isLiveMode ? new Date(due_at).toISOString() : due_at };
    if (!isLiveMode) {
      let updated = null;
      setTasks((items) => items.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, ...payload };
        return updated;
      }));
      return updated;
    }
    const { data, error: dbError } = await supabase.from('care_tasks')
      .update(payload).eq('id', id).select('id,title,recipient_id,due_at,done').single();
    if (dbError) throw erroreDb(dbError);
    setTasks((items) => items.map((item) => item.id === id ? data : item));
    return data;
  }

  async function deleteTask(id) {
    if (!user) throw new Error('Accesso richiesto');
    if (!isLiveMode) {
      setTasks((items) => items.filter((item) => item.id !== id));
      return;
    }
    // Con la RLS un'eliminazione non permessa non dà errore: tocca 0 righe.
    const { data, error: dbError } = await supabase.from('care_tasks').delete().eq('id', id).select('id');
    if (dbError) throw erroreDb(dbError);
    if (!data?.length) throw erroreDb({ code: '42501' });
    setTasks((items) => items.filter((item) => item.id !== id));
  }

  async function addRoutine({ recipient_id, category, title, dosage_or_details, scheduled_time, responsible_name, assigned_to_name, priority }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!recipient_id || !title?.trim() || !scheduled_time || !responsible_name?.trim() || !assigned_to_name?.trim()) {
      throw new Error('Compila assistito, titolo, orario, responsabile e assegnatario.');
    }
    const payload = {
      recipient_id,
      category: category || 'task',
      title: title.trim(),
      dosage_or_details: (dosage_or_details || '').trim(),
      scheduled_time,
      responsible_name: responsible_name.trim(),
      assigned_to_name: assigned_to_name.trim(),
      priority: priority || 'normal',
      is_active: true,
    };
    if (!isLiveMode) {
      const record = { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() };
      setRoutines((items) => [...items, record]);
      return record;
    }
    const { data, error: dbError } = await supabase.from('daily_routines')
      .insert(payload)
      .select(COLONNE_ROUTINE).single();
    if (dbError) throw erroreDb(dbError);
    setRoutines((items) => [...items, data]);
    return data;
  }

  async function toggleRoutineActive(routine) {
    const nextActive = routine.is_active === false;
    if (!isLiveMode) {
      setRoutines((items) => items.map((r) => r.id === routine.id ? { ...r, is_active: nextActive } : r));
      return;
    }
    const { error: dbError } = await supabase.from('daily_routines').update({ is_active: nextActive }).eq('id', routine.id);
    if (dbError) throw erroreDb(dbError);
    setRoutines((items) => items.map((r) => r.id === routine.id ? { ...r, is_active: nextActive } : r));
  }

  // Chi registra firma con il proprio account (in live lo scrive il database:
  // completed_by_name e completed_at). performed_by_name è facoltativo: chi ha
  // svolto l'attività, se è un'altra persona.
  async function recordDailyEntry({ entry, status, performed_by_name, completed_by_name, notes }) {
    if (!user) throw new Error('Accesso richiesto');
    const finalStatus = status || 'done';
    const svoltaDa = finalStatus === 'pending' ? '' : (performed_by_name || completed_by_name || '').trim().slice(0, 80);
    const firma = finalStatus === 'pending' ? '' : user.name;
    const nowIso = finalStatus === 'pending' ? null : new Date().toISOString();
    const cleanNotes = (notes ?? entry.notes ?? '').trim();

    if (!isLiveMode) {
      if (entry.id) {
        setDailyLogs((items) => items.map((item) => item.id === entry.id ? {
          ...item,
          status: finalStatus,
          completed_by_name: firma,
          performed_by_name: svoltaDa,
          completed_at: nowIso,
          notes: cleanNotes,
        } : item));
        return;
      }
      const created = {
        id: crypto.randomUUID(),
        recipient_id: entry.recipient_id,
        routine_id: entry.routine_id || null,
        log_date: entry.log_date,
        category: entry.category,
        title: entry.title,
        dosage_or_details: entry.dosage_or_details || '',
        scheduled_time: entry.scheduled_time || '',
        responsible_name: entry.responsible_name || '',
        assigned_to_name: entry.assigned_to_name || '',
        priority: entry.priority || 'normal',
        status: finalStatus,
        completed_by_name: firma,
        performed_by_name: svoltaDa,
        completed_at: nowIso,
        notes: cleanNotes,
        created_at: new Date().toISOString(),
      };
      setDailyLogs((items) => [created, ...items]);
      return created;
    }

    if (entry.id) {
      const { data, error: dbError } = await supabase.from('daily_activity_logs')
        .update({ status: finalStatus, performed_by_name: svoltaDa, notes: cleanNotes })
        .eq('id', entry.id)
        .select(COLONNE_LOG).single();
      if (dbError) throw erroreDb(dbError);
      setDailyLogs((items) => items.map((item) => item.id === entry.id ? data : item));
      return data;
    }

    const { data, error: dbError } = await supabase.from('daily_activity_logs')
      .insert({
        recipient_id: entry.recipient_id,
        routine_id: entry.routine_id || null,
        log_date: entry.log_date,
        category: entry.category,
        title: entry.title,
        dosage_or_details: entry.dosage_or_details || '',
        scheduled_time: entry.scheduled_time || '',
        responsible_name: entry.responsible_name || '',
        assigned_to_name: entry.assigned_to_name || '',
        priority: entry.priority || 'normal',
        status: finalStatus,
        performed_by_name: svoltaDa,
        notes: cleanNotes,
      })
      .select(COLONNE_LOG).single();
    if (dbError) throw erroreDb(dbError);
    setDailyLogs((items) => [data, ...items]);
    return data;
  }

  async function addAdHocLog({ recipient_id, log_date, category, title, scheduled_time, responsible_name, assigned_to_name, priority, status, performed_by_name, notes }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!recipient_id || !log_date || !title?.trim()) throw new Error('Compila assistito, data e descrizione.');
    const finalStatus = status || 'done';
    const svoltaDa = finalStatus === 'pending' ? '' : (performed_by_name || '').trim().slice(0, 80);
    const payload = {
      recipient_id,
      routine_id: null,
      log_date,
      category: category || 'alimentazione',
      title: title.trim(),
      dosage_or_details: '',
      scheduled_time: scheduled_time || '',
      responsible_name: (responsible_name || user.name || '').trim(),
      assigned_to_name: (assigned_to_name || svoltaDa || user.name || '').trim(),
      priority: priority || 'normal',
      status: finalStatus,
      performed_by_name: svoltaDa,
      notes: (notes || '').trim(),
    };

    if (!isLiveMode) {
      const created = {
        id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString(),
        completed_by_name: finalStatus === 'pending' ? '' : user.name,
        completed_at: finalStatus === 'pending' ? null : new Date().toISOString(),
      };
      setDailyLogs((items) => [created, ...items]);
      return created;
    }
    const { data, error: dbError } = await supabase.from('daily_activity_logs')
      .insert(payload)
      .select(COLONNE_LOG).single();
    if (dbError) throw erroreDb(dbError);
    setDailyLogs((items) => [data, ...items]);
    return data;
  }

  async function addCalendarEvent({ recipient_id, event_type, title, event_date, event_time, location, responsible_name, priority, notes }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!recipient_id || !title?.trim() || !event_date) throw new Error('Compila assistito, titolo e data.');
    const payload = {
      recipient_id,
      event_type: event_type || 'visita',
      title: title.trim(),
      event_date,
      event_time: event_time || '',
      location: (location || '').trim(),
      responsible_name: (responsible_name || '').trim(),
      priority: priority || 'normal',
      notes: (notes || '').trim(),
      done: false,
    };
    if (!isLiveMode) {
      const created = { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() };
      setCalendarEvents((items) => [...items, created]);
      return created;
    }
    const { data, error: dbError } = await supabase.from('care_calendar_events')
      .insert(payload)
      .select(COLONNE_CALENDARIO).single();
    if (dbError) throw erroreDb(dbError);
    setCalendarEvents((items) => [...items, data]);
    return data;
  }

  async function toggleCalendarEventDone(eventItem) {
    const nextDone = !eventItem.done;
    if (!isLiveMode) {
      setCalendarEvents((items) => items.map((item) => item.id === eventItem.id ? { ...item, done: nextDone } : item));
      return;
    }
    const { error: dbError } = await supabase.from('care_calendar_events').update({ done: nextDone }).eq('id', eventItem.id);
    if (dbError) throw erroreDb(dbError);
    setCalendarEvents((items) => items.map((item) => item.id === eventItem.id ? { ...item, done: nextDone } : item));
  }

  async function updateCalendarEvent(id, { event_type, title, event_date, event_time, location, responsible_name, priority, notes }) {
    if (!user) throw new Error('Accesso richiesto');
    if (!title?.trim() || !event_date) throw new Error('Compila titolo e data.');
    const payload = {
      event_type: event_type || 'visita',
      title: title.trim(),
      event_date,
      event_time: event_time || '',
      location: (location || '').trim(),
      responsible_name: (responsible_name || '').trim(),
      priority: priority || 'normal',
      notes: (notes || '').trim(),
    };
    if (!isLiveMode) {
      let updated = null;
      setCalendarEvents((items) => items.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, ...payload };
        return updated;
      }));
      return updated;
    }
    const { data, error: dbError } = await supabase.from('care_calendar_events')
      .update(payload).eq('id', id).select(COLONNE_CALENDARIO).single();
    if (dbError) throw erroreDb(dbError);
    setCalendarEvents((items) => items.map((item) => item.id === id ? data : item));
    return data;
  }

  async function deleteCalendarEvent(id) {
    if (!user) throw new Error('Accesso richiesto');
    if (!isLiveMode) {
      setCalendarEvents((items) => items.filter((item) => item.id !== id));
      return;
    }
    // Con la RLS un'eliminazione non permessa non dà errore: tocca 0 righe.
    const { data, error: dbError } = await supabase.from('care_calendar_events').delete().eq('id', id).select('id');
    if (dbError) throw erroreDb(dbError);
    if (!data?.length) throw erroreDb({ code: '42501' });
    setCalendarEvents((items) => items.filter((item) => item.id !== id));
  }

  const circlePeople = useMemo(() => {
    const names = new Set();
    if (user?.name) names.add(user.name);
    if (!isLiveMode) demoFamilyCircle.forEach((n) => names.add(n));
    routines.forEach((r) => {
      if (r.responsible_name) names.add(r.responsible_name);
      if (r.assigned_to_name) names.add(r.assigned_to_name);
    });
    dailyLogs.forEach((l) => {
      if (l.completed_by_name) names.add(l.completed_by_name);
      if (l.performed_by_name) names.add(l.performed_by_name);
    });
    calendarEvents.forEach((ev) => {
      if (ev.responsible_name) names.add(ev.responsible_name);
    });
    return Array.from(names);
  }, [user?.name, isLiveMode, routines, dailyLogs, calendarEvents]);

  /** Livello di accesso all'assistito (src/lib/accesso.js), o null. */
  const accessoDi = useCallback((recipientId) => accessi[recipientId]?.access || null, [accessi]);
  /** true se sull'assistito si può fare un'azione che richiede quel livello. */
  const puoSu = useCallback((recipientId, livello) => puo(accessi[recipientId]?.access, livello), [accessi]);
  /** Relazione di chi guarda con l'assistito: 'se stesso' se è il profilo del paziente collegato. */
  const relazioneDi = useCallback((recipientId) => accessi[recipientId]?.relazione ?? '', [accessi]);
  /** Nome del caregiver principale, per gli assistiti condivisi. */
  const proprietarioDi = useCallback((recipientId) => accessi[recipientId]?.owner_name || '', [accessi]);

  const pronto = Boolean(user) && caricatoPer === user.id;
  // Gli assistiti come li vede chi è collegato: relationship è la sua relazione
  // (dal cerchio o dal profilo), "Il mio profilo" per il paziente proprietario.
  const recipientsVisti = useMemo(() => recipients.map((r) => {
    const relazione = accessi[r.id]?.relazione;
    if (relazione === undefined) return r;
    return { ...r, relationship: relazione === 'se stesso' ? 'Il mio profilo' : relazione };
  }), [recipients, accessi]);

  const value = useMemo(() => ({
    pronto,
    recipients: recipientsVisti,
    accessoDi,
    puoSu,
    proprietarioDi,
    relazioneDi,
    tasks,
    routines,
    dailyLogs,
    calendarEvents,
    circlePeople,
    loading,
    error,
    registerNotice,
    reload,
    addRecipient,
    updateRecipient,
    addTask,
    toggleTask,
    updateTask,
    deleteTask,
    addRoutine,
    toggleRoutineActive,
    recordDailyEntry,
    addAdHocLog,
    addCalendarEvent,
    toggleCalendarEventDone,
    updateCalendarEvent,
    deleteCalendarEvent,
  }), [pronto, recipientsVisti, tasks, routines, dailyLogs, calendarEvents, circlePeople, loading, error, registerNotice, reload, accessoDi, puoSu, proprietarioDi, relazioneDi]);

  return <CareContext.Provider value={value}>{children}</CareContext.Provider>;
}

export function useCareData() {
  const context = useContext(CareContext);
  if (!context) throw new Error('useCareData must be used within CareDataProvider');
  return context;
}
