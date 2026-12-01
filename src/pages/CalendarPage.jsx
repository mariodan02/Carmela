import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCareData } from '../context/CareDataContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import CalendarSection from '../components/CalendarSection.jsx';

export default function CalendarPage({ navigate }) {
  const { user } = useAuth();
  const patient = user.role === 'patient';
  const { recipients } = useCareData();
  const [selectedRecipientId, setSelectedRecipientId] = useState('');

  const activeRecipient = useMemo(
    () => recipients.find((r) => r.id === selectedRecipientId) || recipients[0] || null,
    [recipients, selectedRecipientId]
  );

  return (
    <div className="screen-enter">
      <PageHeader title="Calendario" />

      {!recipients.length ? (
        <div className="panel">
          <EmptyState
            icon={CalendarDays}
            title={patient ? 'Il tuo profilo di cura non è disponibile' : 'Aggiungi la persona che aiuti'}
            description={patient ? 'Riprova tra poco.' : 'Potrai poi aggiungere le sue visite e scadenze.'}
            action={patient ? undefined : (
              <button type="button" className="btn btn-primary" onClick={() => navigate('recipients')}>
                Vai a Persone che seguo <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
          />
        </div>
      ) : (
        <CalendarSection
          activeRecipient={activeRecipient}
          recipients={recipients}
          onSelectRecipient={setSelectedRecipientId}
        />
      )}
    </div>
  );
}
