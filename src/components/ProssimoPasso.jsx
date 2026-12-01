import { ArrowRight } from 'lucide-react';
import { usePercorso } from '../context/PercorsoContext.jsx';
import { PASSI } from '../lib/percorso.js';

export default function ProssimoPasso({ navigate }) {
  const { attivo, stato, vaiAlPasso } = usePercorso();
  if (!attivo || stato.completo || !stato.prossimo) return null;
  const indice = PASSI.findIndex((passo) => passo.id === stato.prossimo.id);

  return (
    <section className="panel home-guide" aria-labelledby="home-guide-title">
      <div>
        <h2 id="home-guide-title">Configurazione guidata</h2>
        <p>{stato.prossimo.domanda}</p>
      </div>
      <button type="button" className="btn btn-outline" onClick={() => { vaiAlPasso(indice); navigate('percorso'); }}>
        {stato.fatti ? 'Riprendi la guida' : 'Apri la guida'} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
