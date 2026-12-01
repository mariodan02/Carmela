import { ArrowRight } from 'lucide-react';
import { usePercorso } from '../context/PercorsoContext.jsx';

export default function BenvenutoPage({ navigate }) {
  const { segnaBenvenuto, vaiAlPasso } = usePercorso();

  function inizia() {
    segnaBenvenuto();
    vaiAlPasso(0);
    navigate('percorso');
  }

  function dopo() {
    segnaBenvenuto();
    navigate('dashboard');
  }

  return (
    <section className="panel welcome-simple">
      <h1>Benvenuto su Carmela</h1>
      <p>Ti aiutiamo a organizzare gli impegni, i farmaci e i documenti di chi assisti.</p>
      <p>Puoi aggiungere una persona con la guida oppure andare direttamente alla pagina di oggi.</p>
      <div className="welcome-simple-actions">
        <button type="button" className="btn btn-primary" onClick={inizia}>Inizia la guida <ArrowRight size={20} aria-hidden="true" /></button>
        <button type="button" className="btn btn-outline" onClick={dopo}>Vai a Oggi</button>
      </div>
    </section>
  );
}
