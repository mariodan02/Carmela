import { LockKeyhole, Mail, Phone, ShieldCheck } from 'lucide-react';

export const PRIVACY_LAST_UPDATED = '1 dicembre 2026';

/**
 * Informativa sul trattamento dei dati personali (art. 13 Regolamento UE 2016/679 - GDPR).
 * Utilizzata sia nella pagina dedicata (/privacy) sia nel modale in fase di registrazione.
 */
export default function PrivacyPolicyContent({ compact = false }) {
  return (
    <div className={`privacy-doc ${compact ? 'is-compact' : ''}`}>
      <div className="privacy-doc-meta">
        <span>
          <ShieldCheck size={16} aria-hidden="true" /> Regolamento (UE) 2016/679 (GDPR) · Art. 13
        </span>
        <span>Ultimo aggiornamento: {PRIVACY_LAST_UPDATED}</span>
      </div>

      <p className="privacy-doc-intro">
        Questa informativa spiega in modo chiaro e trasparente come <strong>Carmela</strong> raccoglie, utilizza e
        protegge i tuoi dati personali — in particolare <strong>indirizzo email</strong> e{' '}
        <strong>numero di telefono</strong> — quando ti iscrivi alla lista d’attesa, ti registri, invii una candidatura
        o utilizzi l’applicazione.
      </p>

      <section className="privacy-section">
        <h3>1. Titolare del trattamento e contatti</h3>
        <p>
          Il trattamento dei dati è curato dal <strong>Team Carmela</strong> (progetto sviluppato nell’ambito di{' '}
          <em>Startup Weekend Caserta</em>).
        </p>
        <p className="privacy-placeholder-note">
          <strong>Referente e contatto privacy:</strong> prima della messa in produzione definitiva, inserisci qui
          nome/ragione sociale del titolare e l’email dedicata alle richieste GDPR (es.{' '}
          <code>privacy@tuodominio.it</code>).
        </p>
      </section>

      <section className="privacy-section">
        <h3>2. Quali dati personali raccogliamo</h3>
        <ul className="privacy-list">
          <li>
            <strong>
              <Mail size={15} aria-hidden="true" /> Indirizzo email e credenziali di accesso:
            </strong>{' '}
            raccolti nella <em>lista d’attesa</em>, al momento della registrazione (Famiglia/Caregiver, Paziente o
            Dottore/Professionista) o nel modulo di candidatura, per avvisarti al lancio del servizio, inviare l’email di
            conferma, consentire il login, gestire il recupero password e collegare gli inviti nella cerchia familiare.
          </li>
          <li>
            <strong>
              <Phone size={15} aria-hidden="true" /> Numero di telefono:
            </strong>{' '}
            raccolto nella <em>lista d’attesa</em> (in formato internazionale <code>+39</code>) per avvisarti quando
            Carmela sarà disponibile, se fornito facoltativamente in fase di registrazione o in <em>Il tuo profilo</em>,
            oppure come recapito dello studio per i medici e professionisti che richiedono l’iscrizione al portale.
          </li>
          <li>
            <strong>Dati dell’account e dell’organizzazione quotidiana:</strong> nome o titolo visualizzato, città/zona,
            nomi o soprannomi degli assistiti, attività del registro quotidiano, impegni in calendario ed eventuali note
            inserite dall’utente.
          </li>
          <li>
            <strong>Dati di verifica professionale (solo area Dottori e Professionisti):</strong> categoria sanitaria o
            sociale, Ordine/Albo di appartenenza, provincia e numero/anno di iscrizione, sede e link professionali
            inseriti volontariamente.
          </li>
          <li>
            <strong>Dati tecnici essenziali:</strong> token tecnici di sessione e preferenze locali nel browser (
            <code>localStorage</code>) necessari al funzionamento del sito. Carmela non utilizza cookie di profilazione
            pubblicitaria di terze parti.
          </li>
        </ul>
      </section>

      <section className="privacy-section">
        <h3>3. Perché trattiamo questi dati e su quale base giuridica</h3>
        <ul className="privacy-list">
          <li>
            <strong>Creazione dell’account, candidature ed erogazione del servizio</strong> (
            <em>art. 6, par. 1, lett. b GDPR</em>): permetterti di accedere, organizzare attività e calendario, gestire
            gli inviti familiari, valutare le candidature e verificare l’iscrizione all’Albo dei professionisti.
          </li>
          <li>
            <strong>Contatti diretti tramite email o telefono e aggiornamenti sul progetto</strong> (
            <em>art. 6, par. 1, lett. a GDPR – consenso esplicito</em>): se lasci il tuo recapito e presti il consenso,
            possiamo contattarti via email o telefono per supporto sull’onboarding, test del servizio o comunicazioni
            informative sull’evoluzione di Carmela. Puoi revocare il consenso in qualsiasi momento.
          </li>
          <li>
            <strong>Sicurezza, prevenzione abusi e adempimenti di legge</strong> (
            <em>art. 6, par. 1, lett. c ed f GDPR</em>): tutela degli account, controllo dei tentativi ripetuti sulle
            ricerche email e risposta alle richieste esercitate ai sensi del GDPR.
          </li>
        </ul>
      </section>

      <section className="privacy-section">
        <h3>4. Obbligatorietà o facoltatività del conferimento</h3>
        <p>
          L’indirizzo email, la password e (per i professionisti) i dati dell’Ordine sono necessari per creare
          l’account e accedere al servizio. Il <strong>numero di telefono</strong> per famiglie e caregiver è invece{' '}
          <strong>facoltativo</strong>: il mancato inserimento non impedisce l’uso dell’app.
        </p>
      </section>

      <section className="privacy-section">
        <h3>5. Dati particolari/sanitari, modalità Demo e assistente Carmelina</h3>
        <ul className="privacy-list">
          <li>
            <strong>Modalità Demo / Prototipo:</strong> nell’anteprima dimostrativa i dati sono fittizi e restano solo
            nella sessione corrente o nella memoria locale del browser; non inserire dati sanitari reali nell’ambiente
            demo.
          </li>
          <li>
            <strong>Separazione verso i professionisti:</strong> i professionisti presenti nell’elenco pubblico non
            accedono ai registri, alle terapie né ai dati privati delle famiglie sulla piattaforma.
          </li>
          <li>
            <strong>Assistente AI Carmelina:</strong> evita di scrivere nomi completi, codici fiscali, recapiti o
            diagnosi cliniche nei messaggi inviati alla chat.
          </li>
        </ul>
      </section>

      <section className="privacy-section">
        <h3>6. Conservazione e condivisione dei dati</h3>
        <p>
          I dati personali sono conservati per il tempo necessario a erogare il servizio e finché il tuo account resta
          attivo, oppure fino alla revoca del consenso per i contatti diretti via email/telefono. I tuoi recapiti non
          vengono mai venduti né ceduti a terzi per marketing di terze parti.
        </p>
        <p>
          Per l’infrastruttura tecnica il servizio può avvalersi di fornitori cloud dedicati ad autenticazione, database
          e hosting (es. Supabase / Vercel), vincolati al trattamento sicuro dei dati nei limiti delle finalità descritte.
        </p>
      </section>

      <section className="privacy-section">
        <h3>7. I tuoi diritti (artt. 15–22 GDPR)</h3>
        <p>In ogni momento puoi esercitare i diritti previsti dal GDPR:</p>
        <ul className="privacy-list">
          <li>chiedere l’accesso, la rettifica o l’aggiornamento di email, telefono e profilo;</li>
          <li>revocare il consenso precedentemente prestato per i contatti informativi;</li>
          <li>
            <strong>cancellare il tuo account e i dati collegati</strong> direttamente dall’app nella sezione{' '}
            <em>Il mio account → Elimina account</em>;
          </li>
          <li>esportare i dati del registro quotidiano in formato PDF, CSV o JSON (portabilità);</li>
          <li>
            proporre reclamo all’Autorità Garante per la protezione dei dati personali (
            <a href="https://www.garanteprivacy.it/" target="_blank" rel="noopener noreferrer">
              garanteprivacy.it
            </a>
            ).
          </li>
        </ul>
      </section>

      <p className="privacy-footnote">
        <LockKeyhole size={16} aria-hidden="true" /> Modello redatto per il progetto Carmela ai sensi del GDPR: verifica o
        completa i dati identificativi e l’email del Titolare prima della raccolta su scala pubblica.
      </p>
    </div>
  );
}
