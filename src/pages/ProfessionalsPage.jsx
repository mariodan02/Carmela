import { useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  HandHeart,
  Linkedin,
  MapPin,
  Search,
  Share2,
  ShieldAlert,
  UsersRound,
  X,
} from 'lucide-react';
import { demoProfessionals } from '../lib/demoData.js';
import { COSTI, FILTRI_VUOTI, PROFESSIONI, filtraProfessionisti, filtriAttivi, provinceDisponibili } from '../lib/professionisti.js';
import { sanitizeAvatarSrc, sanitizeExternalUrl } from '../lib/professionalProfile.js';
import { REGIONI } from '../../shared/regioni.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import './professionisti.css';

// RF-23: ricerca per regione, provincia, professione e costo (a pagamento / volontario).
// TEAM 4: elenco dimostrativo; i profili veri e verificati arriveranno dalla tabella professionals.
export default function ProfessionalsPage() {
  const [filtri, setFiltri] = useState(FILTRI_VUOTI);
  const risultati = filtraProfessionisti(demoProfessionals, filtri);
  const province = provinceDisponibili(demoProfessionals, filtri.regione);
  const attivi = filtriAttivi(filtri);
  const set = (k) => (e) => setFiltri((f) => ({ ...f, [k]: e.target.value, ...(k === 'regione' ? { provincia: '' } : {}) }));

  return <div className="screen-enter"><PageHeader eyebrow="QUANDO SERVE UNA MANO IN PIÙ" title="Professionisti" description="Medici, psicologi, infermieri e volontari vicino a te."/>
    <div className="inline-banner"><ShieldAlert size={18}/><span>Questi sono <strong>profili di esempio</strong>, non professionisti verificati o prenotabili.</span></div>

    <section className="panel pro-filters" aria-label="Filtra i professionisti">
      <div className="directory-search"><Search size={19}/><input aria-label="Cerca per nome o servizio" value={filtri.testo} onChange={set('testo')} placeholder="Cerca per nome o servizio (es. Alzheimer)"/></div>
      <div className="pro-filter-grid">
        <label>Regione<select value={filtri.regione} onChange={set('regione')}><option value="">Tutte le regioni</option>{REGIONI.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Provincia<select value={filtri.provincia} onChange={set('provincia')} disabled={!filtri.regione}>
          <option value="">{filtri.regione ? 'Tutte le province' : 'Scegli prima la regione'}</option>
          {province.map((p) => <option key={p}>{p}</option>)}
        </select></label>
        <label>Professione<select value={filtri.professione} onChange={set('professione')}><option value="">Tutte le professioni</option>{PROFESSIONI.map((p) => <option key={p}>{p}</option>)}</select></label>
        <fieldset className="pro-cost"><legend>Costo</legend>
          <div className="segmented" role="group">{COSTI.map((c) => <button key={c.id || 'tutti'} type="button" className={filtri.costo === c.id ? 'selected' : ''} aria-pressed={filtri.costo === c.id} onClick={() => setFiltri((f) => ({ ...f, costo: c.id }))}>{c.label}</button>)}</div>
        </fieldset>
      </div>
      <div className="pro-filter-summary" role="status">
        <span>{risultati.length === 1 ? '1 professionista trovato' : `${risultati.length} professionisti trovati`}</span>
        {attivi > 0 && <button type="button" className="text-link" onClick={() => setFiltri(FILTRI_VUOTI)}><X size={15}/> Azzera filtri</button>}
      </div>
    </section>

    {risultati.length ? <div className="directory-grid">{risultati.map((person, i) => {
      const avatarSrc = sanitizeAvatarSrc(person.avatarUrl);
      const linkedin = sanitizeExternalUrl(person.linkedinUrl);
      const website = sanitizeExternalUrl(person.websiteUrl);
      const social = sanitizeExternalUrl(person.socialUrl);

      return <article className="directory-card" key={person.id}>
        <div className="pro-card-top">
          <span className={`directory-avatar avatar-shade-${i % 4}`}>
            {avatarSrc ? <img src={avatarSrc} alt={`Foto di ${person.name}`} /> : person.initials}
          </span>
          <span className={`pro-cost-badge ${person.volontario ? 'is-volunteer' : ''}`}>{person.volontario ? <><HandHeart size={13}/> Volontario</> : 'A pagamento'}</span>
        </div>
        <span className="eyebrow">{person.ordine || 'PROFILO DIMOSTRATIVO'}</span>
        <h2>{person.name}</h2>
        <p className="directory-specialty">{person.professione} · {person.specializzazione}</p>
        <p className="directory-location"><MapPin size={16}/>{person.citta} ({person.provincia}), {person.regione}</p>
        {(linkedin || website || social) && (
          <div className="pro-social-links" style={{ marginTop: 14 }}>
            {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer" className="pro-link-pill is-linkedin"><Linkedin size={13}/> LinkedIn <ExternalLink size={11}/></a>}
            {website && <a href={website} target="_blank" rel="noopener noreferrer" className="pro-link-pill"><Globe size={13}/> Sito <ExternalLink size={11}/></a>}
            {social && <a href={social} target="_blank" rel="noopener noreferrer" className="pro-link-pill"><Share2 size={13}/> {person.socialPlatform || 'Social'} <ExternalLink size={11}/></a>}
          </div>
        )}
        <div className="directory-card-footer"><button type="button" className="btn btn-outline btn-block" disabled>Contatto non disponibile <ArrowRight size={16}/></button></div>
      </article>;
    })}</div> : <div className="panel"><EmptyState icon={UsersRound} title="Nessun risultato" description="Prova a togliere un filtro o a scegliere una zona più ampia." action={<button type="button" className="btn btn-outline" onClick={() => setFiltri(FILTRI_VUOTI)}>Azzera filtri</button>}/></div>}
  </div>;
}
