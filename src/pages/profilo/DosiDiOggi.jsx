import { Check, Pill } from 'lucide-react';
import { useCareData } from '../../context/CareDataContext.jsx';
import { useProfileData } from '../../context/ProfileDataContext.jsx';
import './profilo.css';

/** Raggruppa le terapie per orario: [{ orario, dosi: [{ terapia, recipient }] }]. */
export function dosiPerOrario(terapie, recipients) {
  const perOrario = new Map();
  for (const terapia of terapie) {
    const recipient = recipients.find((r) => r.id === terapia.recipient_id);
    if (!recipient) continue;
    for (const orario of terapia.orari) {
      if (!perOrario.has(orario)) perOrario.set(orario, []);
      perOrario.get(orario).push({ terapia, recipient });
    }
  }
  return [...perOrario.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([orario, dosi]) => ({ orario, dosi }));
}

// RF-13: i promemoria del giorno nascono dalle terapie inserite nel profilo.
export default function DosiDiOggi({ navigate }) {
  const { recipients } = useCareData();
  const { terapie, segnaAssunzione, assunta } = useProfileData();
  const fasce = dosiPerOrario(terapie, recipients);
  if (!fasce.length) return null;
  const totale = fasce.reduce((n, f) => n + f.dosi.length, 0);
  const fatte = fasce.reduce((n, f) => n + f.dosi.filter((d) => assunta(d.terapia.id, f.orario)).length, 0);

  return <section className="panel doses-panel" aria-labelledby="dosi-titolo">
    <div className="panel-heading">
      <div><span className="eyebrow">FARMACI DI OGGI</span><h2 id="dosi-titolo">{fatte} di {totale} dosi segnate</h2></div>
      <button type="button" className="text-link" onClick={() => navigate('dashboard')}>Gestisci in Home</button>
    </div>
    {fasce.map(({ orario, dosi }) => <div className="dose-slot" key={orario}>
      <time>{orario}</time>
      <div className="dose-items">{dosi.map(({ terapia, recipient }) => {
        const presa = assunta(terapia.id, orario);
        return <div key={terapia.id} className={`dose-item ${presa ? 'is-taken' : ''}`}>
          <button type="button" className={`task-toggle ${presa ? 'completed' : ''}`} aria-pressed={presa}
            aria-label={`${presa ? 'Segna come da prendere' : 'Segna come preso'}: ${terapia.farmaco} per ${recipient.nickname} alle ${orario}`}
            onClick={() => segnaAssunzione(terapia.id, orario)}>{presa && <Check size={15}/>}</button>
          <span className="item-main"><strong>{terapia.farmaco}</strong><small><Pill size={12}/> {terapia.dose} · {recipient.nickname}</small></span>
        </div>;
      })}</div>
    </div>)}
  </section>;
}
