import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  HandHeart,
  ImagePlus,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Share2,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { REGIONI } from '../../shared/regioni.js';
import {
  DEFAULT_PRO_AVATARS,
  ORDINI_PROFESSIONALI,
  PRO_CATEGORIES,
  SOCIAL_PLATFORMS,
  loadProPreviewProfile,
  proInitials,
  sanitizeAvatarSrc,
  sanitizeExternalUrl,
  saveProPreviewProfile,
} from '../lib/professionalProfile.js';

export default function ProAreaPage({ navigate }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(() => loadProPreviewProfile(user?.name));
  const [saved, setSaved] = useState(false);
  const [imageError, setImageError] = useState('');
  const [linkNotice, setLinkNotice] = useState('');

  const updateField = (key, value) => {
    setSaved(false);
    setLinkNotice('');
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setImageError('Formato non supportato. Usa un file PNG, JPG o WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setImageError('L’immagine supera i 2 MB: scegli una foto più leggera.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const safe = sanitizeAvatarSrc(reader.result);
      if (!safe) {
        setImageError('Impossibile leggere il file immagine selezionato.');
        return;
      }
      updateField('avatarUrl', safe);
    };
    reader.readAsDataURL(file);
  }

  function saveProfile(e) {
    e.preventDefault();
    setImageError('');
    setLinkNotice('');

    const cleanLinkedin = profile.linkedinUrl.trim() ? sanitizeExternalUrl(profile.linkedinUrl) : '';
    const cleanWebsite = profile.websiteUrl.trim() ? sanitizeExternalUrl(profile.websiteUrl) : '';
    const cleanSocial = profile.socialUrl.trim() ? sanitizeExternalUrl(profile.socialUrl) : '';
    const cleanAvatar = profile.avatarUrl === '' ? '' : sanitizeAvatarSrc(profile.avatarUrl);

    if (
      (profile.linkedinUrl.trim() && !cleanLinkedin) ||
      (profile.websiteUrl.trim() && !cleanWebsite) ||
      (profile.socialUrl.trim() && !cleanSocial)
    ) {
      setLinkNotice('Uno o più link inseriti non erano URL validi (http/https) e non sono stati pubblicati.');
    }

    const nextProfile = {
      ...profile,
      avatarUrl: cleanAvatar,
      linkedinUrl: cleanLinkedin,
      websiteUrl: cleanWebsite,
      socialUrl: cleanSocial,
    };

    setProfile(nextProfile);
    saveProPreviewProfile(nextProfile);
    setSaved(true);
  }

  const previewAvatar = profile.avatarUrl === '' ? '' : sanitizeAvatarSrc(profile.avatarUrl);
  const previewLinkedin = sanitizeExternalUrl(profile.linkedinUrl);
  const previewWebsite = sanitizeExternalUrl(profile.websiteUrl);
  const previewSocial = sanitizeExternalUrl(profile.socialUrl);

  return (
    <div className="screen-enter">
      <PageHeader
        eyebrow="AREA PROFESSIONISTA"
        title="Il tuo spazio dottore / dottoressa"
        description="Gestisci foto profilo, iscrizione all’Ordine, LinkedIn, sito web, social professionale e il tuo abbonamento."
        action={
          <button type="button" className="btn btn-primary" onClick={() => navigate('billing')}>
            Il tuo abbonamento <ArrowRight size={17} />
          </button>
        }
      />

      {user?.isDemo && (
        <div className="inline-banner">
          <ShieldAlert size={18} />
          <span>
            Stai esplorando l’anteprima dell’<strong>Area professionista</strong> con dati dimostrativi modificabili
            localmente.
          </span>
        </div>
      )}

      <div className="pro-area-grid">
        <section className="panel task-panel register-panel">
          <div className="task-panel-top">
            <div>
              <span className="eyebrow">RF-24 · PROFILO PUBBLICO E PRESENZA ONLINE</span>
              <h2>La tua scheda visibile alle famiglie</h2>
            </div>
            <span className="status-chip status-done">✓ Ordine verificato (demo)</span>
          </div>

          <form className="simple-form" onSubmit={saveProfile}>
            <div className="pro-photo-editor">
              <div className="pro-avatar-preview">
                {previewAvatar ? (
                  <img src={previewAvatar} alt={`Foto profilo di ${profile.displayName}`} />
                ) : (
                  <span>{proInitials(profile.displayName)}</span>
                )}
              </div>
              <div className="pro-photo-controls">
                <strong>Immagine profilo professionale</strong>
                <small>Mostra il tuo volto o un ritratto ordinato nella scheda pubblica visibile a pazienti e caregiver.</small>
                <div className="pro-photo-buttons">
                  <label className="btn btn-outline btn-sm pro-upload-btn">
                    <ImagePlus size={15} /> Carica foto
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      hidden
                    />
                  </label>
                  {DEFAULT_PRO_AVATARS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`pro-avatar-chip ${profile.avatarUrl === preset.src ? 'active' : ''}`}
                      onClick={() => updateField('avatarUrl', preset.src)}
                    >
                      {preset.label}
                    </button>
                  ))}
                  {previewAvatar && (
                    <button
                      type="button"
                      className="btn btn-subtle btn-sm"
                      onClick={() => updateField('avatarUrl', '')}
                      title="Torna alle sole iniziali"
                    >
                      <Trash2 size={14} /> Rimuovi
                    </button>
                  )}
                </div>
                <label className="pro-url-inline">
                  Oppure URL immagine (https://)
                  <input
                    type="url"
                    value={profile.avatarUrl.startsWith('data:') ? '' : profile.avatarUrl}
                    onChange={(e) => updateField('avatarUrl', e.target.value)}
                    placeholder="https://www.tuostudio.it/foto-dottore.jpg"
                  />
                </label>
                {imageError && <div className="form-error">{imageError}</div>}
              </div>
            </div>

            <div className="two-col-fields">
              <label>
                Nome e titolo pubblico
                <input
                  required
                  value={profile.displayName}
                  onChange={(e) => updateField('displayName', e.target.value)}
                />
              </label>
              <label>
                Categoria professionale
                <select
                  value={profile.categoria}
                  onChange={(e) => updateField('categoria', e.target.value)}
                >
                  {PRO_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="two-col-fields">
              <label>
                Specializzazione
                <input
                  required
                  value={profile.professione}
                  onChange={(e) => updateField('professione', e.target.value)}
                />
              </label>
              <label>
                Telefono studio / Segreteria
                <input
                  type="tel"
                  value={profile.studioTelefono || ''}
                  onChange={(e) => updateField('studioTelefono', e.target.value)}
                  placeholder="Es. 0823 000000"
                />
              </label>
            </div>

            <div className="pro-albo-box">
              <span className="pro-albo-title">
                <Award size={16} /> Iscrizione all’Ordine / Albo professionale
              </span>
              <label>
                Ordine di appartenenza
                <select
                  value={profile.ordine}
                  onChange={(e) => updateField('ordine', e.target.value)}
                >
                  {ORDINI_PROFESSIONALI.map((ord) => (
                    <option key={ord} value={ord}>
                      {ord}
                    </option>
                  ))}
                </select>
              </label>
              <div className="pro-albo-row">
                <label>
                  Provincia Ordine
                  <input
                    value={profile.provinciaOrdine || ''}
                    onChange={(e) => updateField('provinciaOrdine', e.target.value)}
                    placeholder="Caserta"
                  />
                </label>
                <label>
                  N° iscrizione Albo
                  <input
                    value={profile.numeroIscrizione || ''}
                    onChange={(e) => updateField('numeroIscrizione', e.target.value)}
                    placeholder="CE-04821"
                  />
                </label>
                <label>
                  Anno iscrizione
                  <input
                    value={profile.annoIscrizione || ''}
                    onChange={(e) => updateField('annoIscrizione', e.target.value)}
                    placeholder="2014"
                  />
                </label>
              </div>
            </div>

            <div className="two-col-fields">
              <label>
                Regione
                <select value={profile.regione} onChange={(e) => updateField('regione', e.target.value)}>
                  {REGIONI.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Provincia / Città
                <input
                  required
                  value={profile.provincia}
                  onChange={(e) => updateField('provincia', e.target.value)}
                />
              </label>
            </div>

            <div className="pro-links-box">
              <span className="pro-albo-title">
                <Globe size={16} /> LinkedIn, sito web e social professionale
              </span>
              <div className="two-col-fields">
                <label>
                  <span className="pro-field-label">
                    <Linkedin size={14} /> Profilo LinkedIn
                  </span>
                  <input
                    type="url"
                    value={profile.linkedinUrl || ''}
                    onChange={(e) => updateField('linkedinUrl', e.target.value)}
                    placeholder="https://www.linkedin.com/in/nome-cognome"
                  />
                </label>
                <label>
                  <span className="pro-field-label">
                    <Globe size={14} /> Sito web o studio
                  </span>
                  <input
                    type="url"
                    value={profile.websiteUrl || ''}
                    onChange={(e) => updateField('websiteUrl', e.target.value)}
                    placeholder="https://www.tuostudio.it"
                  />
                </label>
              </div>
              <div className="two-col-fields">
                <label>
                  <span className="pro-field-label">
                    <Share2 size={14} /> Piattaforma social professionale
                  </span>
                  <select
                    value={profile.socialPlatform || SOCIAL_PLATFORMS[0]}
                    onChange={(e) => updateField('socialPlatform', e.target.value)}
                  >
                    {SOCIAL_PLATFORMS.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Link profilo social professionale
                  <input
                    type="url"
                    value={profile.socialUrl || ''}
                    onChange={(e) => updateField('socialUrl', e.target.value)}
                    placeholder="https://www.instagram.com/dott.nome"
                  />
                </label>
              </div>
            </div>

            <label>
              Servizi e disponibilità
              <textarea
                rows={3}
                value={profile.servizi}
                onChange={(e) => updateField('servizi', e.target.value)}
              />
            </label>
            <label className="calendar-toggle-label">
              <input
                type="checkbox"
                checked={profile.volontario}
                onChange={(e) => updateField('volontario', e.target.checked)}
              />
              <span>Offro anche ore di consulenza gratuita / volontaria</span>
            </label>

            {linkNotice && (
              <div className="form-error" role="alert">
                {linkNotice}
              </div>
            )}
            {saved && (
              <div className="form-success" role="status">
                Anteprima profilo, foto e collegamenti professionali aggiornati.
              </div>
            )}
            <div>
              <button type="submit" className="btn btn-primary">
                <CheckCircle2 size={16} /> Aggiorna anteprima scheda
              </button>
            </div>
          </form>
        </section>

        <div className="pro-area-side">
          <section className="panel task-panel register-panel pro-live-card" aria-label="Anteprima scheda pubblica">
            <span className="eyebrow">ANTEPRIMA SCHEDA PUBBLICA</span>
            <div className="pro-card-header">
              <div className="pro-avatar-preview is-card">
                {previewAvatar ? (
                  <img src={previewAvatar} alt={`Anteprima foto di ${profile.displayName}`} />
                ) : (
                  <span>{proInitials(profile.displayName)}</span>
                )}
              </div>
              <div className="pro-card-identity">
                <div className="pro-card-badges">
                  <span className="status-chip status-done">✓ Ordine {profile.numeroIscrizione || 'Verificato'}</span>
                  {profile.volontario && (
                    <span className="pro-cost-badge is-volunteer">
                      <HandHeart size={12} /> Volontario
                    </span>
                  )}
                </div>
                <h3>{profile.displayName}</h3>
                <p className="pro-card-specialty">
                  {profile.categoria} · {profile.professione}
                </p>
              </div>
            </div>

            <p className="pro-card-meta">
              <MapPin size={14} /> {profile.provincia}, {profile.regione}
              {profile.studioTelefono ? (
                <>
                  {' '}
                  · <Phone size={13} /> {profile.studioTelefono}
                </>
              ) : null}
            </p>
            <p className="pro-card-albo-line">
              {profile.ordine}
              {profile.provinciaOrdine ? ` (${profile.provinciaOrdine})` : ''}
              {profile.annoIscrizione ? ` · dal ${profile.annoIscrizione}` : ''}
            </p>
            <p className="quiet">{profile.servizi}</p>

            {(previewLinkedin || previewWebsite || previewSocial) && (
              <div className="pro-social-links" aria-label="Collegamenti esterni professionista">
                {previewLinkedin && (
                  <a
                    href={previewLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pro-link-pill is-linkedin"
                  >
                    <Linkedin size={14} /> LinkedIn <ExternalLink size={12} />
                  </a>
                )}
                {previewWebsite && (
                  <a
                    href={previewWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pro-link-pill is-website"
                  >
                    <Globe size={14} /> Sito web <ExternalLink size={12} />
                  </a>
                )}
                {previewSocial && (
                  <a
                    href={previewSocial}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pro-link-pill is-social"
                  >
                    <Share2 size={14} /> {profile.socialPlatform || 'Social'} <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}
          </section>

          <section className="panel task-panel register-panel">
            <span className="eyebrow">RF-25 · PRIVACY E COLLOQUIO CLINICO</span>
            <h3>
              <FileText size={18} /> Come ricevi i dati dell’assistito
            </h3>
            <p className="quiet">
              Per garantire la massima riservatezza, Carmela <strong>non trasmette mai</strong> cartelle o dati sanitari
              in piattaforma. Quando incontri la famiglia, il caregiver ti consegna il <strong>PDF esportato</strong>{' '}
              dal proprio Registro (aderenza terapie, pasti, note).
            </p>
          </section>

          <section className="panel task-panel register-panel">
            <span className="eyebrow">RICHIESTE DI CONTATTO</span>
            <h3>
              <Mail size={18} /> Richieste ricevute (esempio)
            </h3>
            <div className="pro-request-card">
              <strong>Maria R. · Caserta</strong>
              <p>«Buongiorno, vorrei chiedere disponibilità per una valutazione geriatrica domiciliare.»</p>
              <small>Contiene solo nome, contatto e messaggio (nessun dato sanitario dell’assistito).</small>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('professionals')}>
              <Stethoscope size={15} /> Vedi come appari nella ricerca
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
