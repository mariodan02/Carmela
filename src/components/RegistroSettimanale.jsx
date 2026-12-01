import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import { useProfileData } from '../context/ProfileDataContext.jsx';
import { ETICHETTE_ACCESSO } from '../lib/accesso.js';
import { categoryLabel, shiftIsoDate, todayIsoDate } from '../lib/dailyRegister.js';
import {
  STATI_CELLA, giorniCalendarioMese, giorniSettimana, noteDelGiorno, prossimoEvento, riepilogoGiorni, riepilogoOggi, righeRegistro,
} from '../lib/registroGriglia.js';
import './registro-griglia.css';

const daIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const giornoBreve = (iso) => daIso(iso).toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '');
const dataBreve = (iso) => daIso(iso).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
const maiuscola = (testo) => testo.charAt(0).toUpperCase() + testo.slice(1);
// Lo stesso nome ha sempre lo stesso colore di avatar.
const tonalita = (nome = '') => [...nome].reduce((somma, c) => somma + c.charCodeAt(0), 0) % 4;
const CATEGORIE_COLORE = { terapia: 'is-terapia', alimentazione: 'is-alimentazione', igiene: 'is-igiene', visita: 'is-visita', task: 'is-task' };

// Nelle celle basta il primo nome ("Marco (Figlio)" → "Marco"): quello completo è nel tooltip.
function Persona({ nome, piccola = false, breve = false }) {
  if (!nome) return null;
  return <span className={`griglia-persona ${piccola ? 'is-piccola' : ''}`}>
    <span className={`griglia-avatar avatar-shade-${tonalita(nome)}`} aria-hidden="true">{nome.charAt(0).toUpperCase()}</span>
    {!piccola && <span className="griglia-nome">{breve ? nome.split(/[\s(]/)[0] : nome}</span>}
  </span>;
}

const INTESTAZIONE_SETTIMANA = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

/**
 * Vista mese: un calendario a settimane. Ogni giorno mostra quante voci sono state
 * registrate e un pallino per routine col suo stato; un clic apre quel giorno.
 */
function CalendarioMese({ righe, giorni, mese, oggi, onApriGiorno }) {
  const perGiorno = riepilogoGiorni(righe);
  return <div className="griglia-mese" role="grid" aria-label="Registro del mese">
    {INTESTAZIONE_SETTIMANA.map((g) => <span key={g} className="griglia-mese-testa" role="columnheader">{g}</span>)}
    {giorni.map((data) => {
      const giorno = perGiorno.get(data);
      const fuori = !data.startsWith(mese);
      const dettaglio = giorno?.celle.map(({ routine, cella }) => `${routine.scheduled_time} ${routine.title}: ${STATI_CELLA[cella.stato]}${cella.chi ? ` (${cella.chi})` : ''}`).join('\n');
      return <button key={data} type="button" role="gridcell" onClick={() => onApriGiorno(data)} title={dettaglio || dataBreve(data)}
        className={`griglia-giorno ${fuori ? 'is-fuori' : ''} ${data === oggi ? 'is-oggi' : ''}`}>
        <b>{daIso(data).getDate()}</b>
        {giorno ? <>
          <span className="griglia-giorno-conto">{giorno.celle.every(({ cella }) => cella.stato === 'da_fare') ? `${giorno.totale} da fare` : `${giorno.registrate} di ${giorno.totale}`}</span>
          <span className="griglia-pallini" aria-hidden="true">{giorno.celle.map(({ routine, cella }) => <i key={routine.id} className={`is-${cella.stato}`} />)}</span>
        </> : <span className="griglia-giorno-conto is-vuoto">—</span>}
      </button>;
    })}
  </div>;
}

/**
 * Registro settimanale (o mensile) di un assistito, come nello schizzo di Mario:
 * riquadri Oggi / Prossima visita / Scadenza, griglia routine × giorni con chi ha
 * fatto cosa e quando, note del giorno e cerchio di cura.
 */
export default function RegistroSettimanale({ recipient, puoRegistrare, onNuovaVoce, onApriGiorno, onVediStorico, onInvita, navigate }) {
  const { user } = useAuth();
  const { routines, dailyLogs, calendarEvents, accessoDi, proprietarioDi } = useCareData();
  const { cerchio } = useProfileData();
  const oggi = todayIsoDate();
  const [vista, setVista] = useState('settimana'); // settimana | mese
  const [riferimento, setRiferimento] = useState(oggi);

  const giorni = useMemo(() => (vista === 'mese' ? giorniCalendarioMese(riferimento) : giorniSettimana(riferimento)), [vista, riferimento]);
  const righe = useMemo(() => righeRegistro({ routines, logs: dailyLogs, recipientId: recipient.id, giorni }), [routines, dailyLogs, recipient.id, giorni]);
  const righeOggi = useMemo(() => righeRegistro({ routines, logs: dailyLogs, recipientId: recipient.id, giorni: [oggi] }), [routines, dailyLogs, recipient.id, oggi]);
  const oggiStato = riepilogoOggi(righeOggi, oggi);
  const visita = prossimoEvento(calendarEvents, recipient.id, 'visita', oggi);
  const scadenza = prossimoEvento(calendarEvents, recipient.id, 'scadenza', oggi);
  const note = noteDelGiorno(dailyLogs, recipient.id, oggi);

  const accesso = accessoDi(recipient.id);
  const proprietario = accesso === 'proprietario';
  const persone = proprietario
    ? cerchio.filter((m) => m.recipient_id === recipient.id && ['attivo', 'invitato'].includes(m.stato))
      .map((m) => ({ id: m.id, nome: m.nome, ruolo: m.stato === 'invitato' ? 'invito in attesa' : m.rapporto || 'nella cerchia' }))
    : [{ id: 'proprietario', nome: proprietarioDi(recipient.id) || 'Caregiver principale', ruolo: 'proprietario del profilo' }];
  const ruoloMio = proprietario ? (user.role === 'patient' ? 'il profilo è tuo' : 'caregiver · tu') : `${(ETICHETTE_ACCESSO[accesso] || '').toLowerCase()} · tu`;

  const sposta = (verso) => setRiferimento((d) => (vista === 'mese'
    ? (() => { const x = daIso(d); x.setDate(1); x.setMonth(x.getMonth() + verso); return todayIsoDate(x); })()
    : shiftIsoDate(d, verso * 7)));
  const etichettaPeriodo = vista === 'mese'
    ? maiuscola(daIso(riferimento).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }))
    : `${daIso(giorni[0]).getDate()} – ${daIso(giorni[6]).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')}`;
  const percentuale = oggiStato.totale ? Math.round((oggiStato.registrate / oggiStato.totale) * 100) : 0;

  return <div className="registro-griglia">
    <div className="griglia-riquadri">
      <section className="panel griglia-riquadro" aria-label="Oggi">
        <span className="eyebrow">OGGI · {dataBreve(oggi).toUpperCase()}</span>
        <strong>{oggiStato.totale ? `${oggiStato.registrate} di ${oggiStato.totale} voci registrate` : 'Nessuna routine per oggi'}</strong>
        {oggiStato.totale > 0 && <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={oggiStato.totale} aria-valuenow={oggiStato.registrate} aria-label="Voci registrate oggi">
          <span style={{ width: `${percentuale}%` }} />
        </div>}
        {oggiStato.inSospeso && <p className="griglia-avviso">{oggiStato.inSospeso.titolo} delle {oggiStato.inSospeso.ora} non ancora confermato{oggiStato.inSospeso.chi ? ` · ${oggiStato.inSospeso.chi}` : ''}</p>}
      </section>
      <section className="panel griglia-riquadro" aria-label="Prossima visita">
        <span className="eyebrow">PROSSIMA VISITA</span>
        {visita ? <>
          <strong>{maiuscola(dataBreve(visita.event_date))}{visita.event_time ? ` · ${visita.event_time}` : ''}</strong>
          <p>{[visita.title, visita.location].filter(Boolean).join(' · ')}{visita.notes ? `. ${visita.notes}` : ''}</p>
        </> : <p>Nessuna visita in calendario.</p>}
      </section>
      <section className={`panel griglia-riquadro ${scadenza ? 'is-scadenza' : ''}`} aria-label="Scadenza">
        <span className="eyebrow">{scadenza?.priority === 'urgent' ? 'SCADENZA URGENTE' : 'PROSSIMA SCADENZA'}</span>
        {scadenza ? <>
          <strong>{maiuscola(dataBreve(scadenza.event_date))} · {scadenza.title}</strong>
          <p>{[scadenza.location, scadenza.responsible_name && `se ne occupa ${scadenza.responsible_name}`].filter(Boolean).join(' · ')}</p>
        </> : <p>Nessuna scadenza in calendario.</p>}
      </section>
    </div>

    <section className="panel griglia-pannello" aria-label="Registro della settimana">
      <div className="griglia-barra">
        <div className="griglia-periodo">
          <button type="button" className="icon-btn" aria-label={vista === 'mese' ? 'Mese precedente' : 'Settimana precedente'} onClick={() => sposta(-1)}><ChevronLeft size={16} /></button>
          <span>{etichettaPeriodo}</span>
          <button type="button" className="icon-btn" aria-label={vista === 'mese' ? 'Mese successivo' : 'Settimana successiva'} onClick={() => sposta(1)}><ChevronRight size={16} /></button>
        </div>
        <div className="segmented griglia-vista" role="group" aria-label="Vista">
          <button type="button" className={vista === 'settimana' ? 'selected' : ''} aria-pressed={vista === 'settimana'} onClick={() => setVista('settimana')}>Settimana</button>
          <button type="button" className={vista === 'mese' ? 'selected' : ''} aria-pressed={vista === 'mese'} onClick={() => setVista('mese')}>Mese</button>
        </div>
        <div className="griglia-legenda" aria-label="Legenda">
          <span><i className="is-fatto" /> Fatto</span>
          <span><i className="is-da_confermare" /> Da confermare</span>
          <span><i className="is-da_fare" /> Da fare</span>
          <span><i className="is-non_svolta" /> Non svolta</span>
        </div>
        {puoRegistrare && <button type="button" className="btn btn-primary btn-sm griglia-nuova" onClick={onNuovaVoce}><Plus size={15} /> Nuova voce</button>}
      </div>

      {righe.length && vista === 'mese' ? <CalendarioMese righe={righe} giorni={giorni} mese={riferimento.slice(0, 7)} oggi={oggi} onApriGiorno={onApriGiorno} />
      : righe.length ? <div className="griglia-scorri">
        <table className="griglia-tabella">
          <thead>
            <tr>
              <th scope="col" className="griglia-col-routine">Routine</th>
              {giorni.map((g) => <th scope="col" key={g} className={g === oggi ? 'is-oggi' : ''}>
                <span>{giornoBreve(g).toUpperCase()}</span>
                <b>{daIso(g).getDate()}</b>
              </th>)}
            </tr>
          </thead>
          <tbody>
            {righe.map(({ routine, celle }) => <tr key={routine.id}>
              <th scope="row" className="griglia-col-routine">
                <span className="griglia-ora">{routine.scheduled_time}</span>
                <span className="griglia-titolo">{routine.title}</span>
                <span className={`griglia-categoria ${CATEGORIE_COLORE[routine.category] || ''}`}>{categoryLabel(routine.category).split(' ')[0]}</span>
              </th>
              {celle.map(({ data, cella }) => <td key={data}>
                {cella ? <button type="button" className={`griglia-cella is-${cella.stato}`} onClick={() => onApriGiorno(data)}
                  title={`${routine.title} · ${dataBreve(data)} · ${STATI_CELLA[cella.stato]}${cella.chi ? ` · ${cella.chi}` : ''}${cella.ora ? ` alle ${cella.ora}` : ''}`}>
                  <Persona nome={cella.chi} breve />
                  <span className="griglia-stato">{STATI_CELLA[cella.stato]}{cella.ora ? ` · ${cella.ora}` : ''}</span>
                </button> : <span className="griglia-vuota" aria-label="Routine non ancora attiva">—</span>}
              </td>)}
            </tr>)}
          </tbody>
        </table>
      </div> : <p className="griglia-niente">Nessuna attività di tutti i giorni per {recipient.nickname}. Aggiungila con «Nuova voce», scegliendo «Tutti i giorni».</p>}
    </section>

    <div className="griglia-sotto">
      <section className="panel griglia-note" aria-label="Note dalla cerchia di oggi">
        <div className="griglia-sotto-testa"><h3>Note dalla cerchia · oggi</h3><button type="button" className="text-link" onClick={onVediStorico}>Vedi storico</button></div>
        {note.length ? <ul>{note.map((n) => <li key={n.id}>
          <Persona nome={n.chi} piccola />
          <p><strong>{n.chi}{n.ora ? ` · ${n.ora}` : ''}</strong> — {n.titolo}: {n.nota}</p>
        </li>)}</ul> : <p className="quiet">Ancora nessuna nota oggi.</p>}
      </section>
      <section className="panel griglia-cerchio" aria-label="Cerchia di cura">
        <h3>Cerchia di cura</h3>
        <ul>
          <li><Persona nome={user.name} piccola /><p><strong>{user.name}</strong> <span>{ruoloMio}</span></p></li>
          {persone.map((p) => <li key={p.id}><Persona nome={p.nome} piccola /><p><strong>{p.nome}</strong> <span>{p.ruolo}</span></p></li>)}
        </ul>
        {proprietario && <button type="button" className="text-link" onClick={() => (onInvita ? onInvita() : navigate('recipients', recipient.id))}>+ Invita un familiare o un infermiere</button>}
      </section>
    </div>
  </div>;
}
