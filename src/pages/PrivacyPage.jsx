import { ArrowLeft, ArrowRight } from 'lucide-react';
import Brand from '../components/ui/Brand.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import PrivacyPolicyContent from '../components/PrivacyPolicyContent.jsx';

export default function PrivacyPage({ isPublic = false, onBack, onOpenAuth, navigate }) {
  const body = (
    <div className="screen-enter privacy-page">
      <PageHeader
        eyebrow="TRASPARENZA E GDPR · ART. 13"
        title="Informativa sulla Privacy"
        description="Come raccogliamo, proteggiamo e utilizziamo indirizzi email, numeri di telefono e dati dell’account su Carmela."
        action={
          isPublic && onBack ? (
            <button type="button" className="btn btn-outline" onClick={onBack}>
              <ArrowLeft size={18} aria-hidden="true" /> Torna al sito
            </button>
          ) : navigate ? (
            <button type="button" className="btn btn-outline" onClick={() => navigate('account')}>
              <ArrowLeft size={18} aria-hidden="true" /> Il mio account
            </button>
          ) : null
        }
      />

      <section className="panel privacy-page-panel" aria-label="Testo completo dell’informativa sulla privacy">
        <PrivacyPolicyContent />
      </section>
    </div>
  );

  if (!isPublic) return body;

  return (
    <div className="public-page">
      <header className="public-header">
        <button type="button" className="brand-button" onClick={onBack} aria-label="Torna alla pagina iniziale">
          <Brand />
        </button>
        <div className="privacy-header-actions">
          <button type="button" className="btn btn-outline" onClick={onBack}>
            <ArrowLeft size={18} aria-hidden="true" /> Indietro
          </button>
          {onOpenAuth && (
            <button type="button" onClick={() => onOpenAuth('family')} className="btn btn-primary">
              Accedi <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>
      <main className="public-main">{body}</main>
      <footer className="public-footer">
        <span>Carmela · per chi assiste un familiare</span>
        <span>Informativa ai sensi dell’art. 13 GDPR</span>
      </footer>
    </div>
  );
}
