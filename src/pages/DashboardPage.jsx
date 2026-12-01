import { ArrowRight, CheckCircle2, ChevronRight, Heart, MessageCircle, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import ProssimoPasso from '../components/ProssimoPasso.jsx';
import InvitiCerchio from '../components/InvitiCerchio.jsx';
import { isoDateFromTimestamp } from '../lib/calendar.js';
import { buildDayEntries, formatTimeFromIso, todayIsoDate } from '../lib/dailyRegister.js';
import { RichiesteInAttesa } from './ConnectionsPage.jsx';

const dateFormatter = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

export default function DashboardPage({ navigate }) {
  const { user } = useAuth();
  const { recipients, tasks, routines, dailyLogs, loading, error } = useCareData();
  const patient = user.role === 'patient';
  const name = user.name?.trim().split(/\s+/)[0];
  const now = new Date();
  const today = todayIsoDate(now);
  const pending = recipients.flatMap((person) => [
    ...buildDayEntries({ routines, logs: dailyLogs, recipientId: person.id, date: today })
      .filter((entry) => entry.status === 'pending')
      .map((entry) => ({ key: entry.key, title: entry.title, time: entry.scheduled_time?.slice(0, 5), person })),
    ...tasks.filter((task) => task.recipient_id === person.id && !task.done && isoDateFromTimestamp(task.due_at) === today)
      .map((task) => ({ key: `task-${task.id}`, title: task.title, time: formatTimeFromIso(task.due_at), person })),
  ]).sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

  return (
    <div className="home-screen">
      <header className="home-heading">
        <p><time dateTime={today}>{dateFormatter.format(now)}</time></p>
        <h1>{name ? `Ciao, ${name}` : 'Ciao'}</h1>
      </header>

      {!user.isDemo && (patient ? <RichiesteInAttesa /> : <InvitiCerchio />)}
      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="panel home-activities" aria-labelledby="home-activities-title">
        <h2 id="home-activities-title">Da fare oggi</h2>
        {loading ? <p role="status">Caricamento delle attività…</p> : pending.length > 0 ? (
          <>
            <ul className="home-activity-list">
              {pending.slice(0, 3).map(({ key, title, time, person }) => (
                <li key={key}>
                  <button type="button" onClick={() => navigate('tasks', person.id)}>
                    {time && <time dateTime={time}>{time}</time>}
                    <span className="home-activity-name">
                      <strong>{title}</strong>
                      {!patient && <small>Per {person.nickname}</small>}
                    </span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {pending.length > 3 && <p className="home-activity-extra">{pending.length - 3 === 1 ? 'C’è un’altra attività per oggi.' : `Ci sono altre ${pending.length - 3} attività per oggi.`}</p>}
          </>
        ) : !error && (
          <p className="home-empty"><CheckCircle2 size={24} aria-hidden="true" /> Non hai attività da fare oggi.</p>
        )}
        {recipients.length > 0 ? (
          <button type="button" className="btn btn-primary" onClick={() => navigate('tasks', pending[0]?.person.id)}>
            Apri le attività <ArrowRight size={20} aria-hidden="true" />
          </button>
        ) : !patient && !loading && !error && (
          <button type="button" className="btn btn-primary" onClick={() => navigate('recipients')}>
            <Plus size={20} aria-hidden="true" /> Aggiungi una persona
          </button>
        )}
      </section>

      <section className="home-shortcuts" aria-label="Accessi rapidi">
        {(patient || recipients.length > 0) && (
          <button type="button" className="panel home-shortcut" onClick={() => navigate('recipients')}>
            <Heart size={24} aria-hidden="true" />
            <span><strong>{patient ? 'La mia salute' : 'Persone che seguo'}</strong><small>Dati, farmaci e documenti</small></span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="panel home-shortcut" onClick={() => navigate('ai')}>
          <MessageCircle size={24} aria-hidden="true" />
          <span><strong>Chiedi a Carmelina</strong><small>Informazioni su servizi e agevolazioni</small></span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </section>

      <ProssimoPasso navigate={navigate} />
    </div>
  );
}
