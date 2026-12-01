import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import { usePercorso } from './context/PercorsoContext.jsx';
import { useCareData } from './context/CareDataContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AppLayout from './layout/AppLayout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import ProfessionalsPage from './pages/ProfessionalsPage.jsx';
import ProAreaPage from './pages/ProAreaPage.jsx';
import ConnectionsPage from './pages/ConnectionsPage.jsx';
import BillingPage from './pages/BillingPage.jsx';
import BenvenutoPage from './pages/BenvenutoPage.jsx';
import PercorsoPage from './pages/PercorsoPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import RecipientsPage from './pages/RecipientsPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';

const screens = {
  dashboard: DashboardPage,
  tasks: TasksPage,
  daily: TasksPage,
  calendar: CalendarPage,
  history: TasksPage,
  professionals: ProfessionalsPage,
  'pro-area': ProAreaPage,
  billing: BillingPage,
  connections: ConnectionsPage,
  recipients: (props) => <RecipientsPage {...props} selectedIdOverride={props.recipientFocus} onSelectRecipient={props.onRecipientFocus} />,
  benvenuto: BenvenutoPage,
  percorso: PercorsoPage,
  guide: GuidePage,
  'guide-104': (props) => <GuidePage {...props} tutorial="legge104" />,
  account: AccountPage,
  privacy: PrivacyPage,
};

export default function App() {
  const { user, loading } = useAuth();
  const { attivo: percorsoAttivo, percorso, segnaBenvenuto } = usePercorso();
  const { pronto: careReady } = useCareData();
  const [publicPage, setPublicPage] = useState('landing');
  const [loginAudience, setLoginAudience] = useState('family');
  const [page, setPage] = useState('dashboard');
  const [chatOpen, setChatOpen] = useState(false);
  const [recipientFocus, setRecipientFocus] = useState(null);

  useEffect(() => {
    setPage(user?.role === 'professional' ? 'pro-area' : 'dashboard');
    setChatOpen(false);
    setRecipientFocus(null);
  }, [user?.id, user?.role]);

  if (loading || (user && !careReady)) return <div className="fullscreen-loader" role="status">Caricamento Carmela…</div>;
  if (!user) {
    if (publicPage === 'privacy') {
      return (
        <PrivacyPage
          isPublic
          onBack={() => { setPublicPage('landing'); window.scrollTo({ top: 0, behavior: 'auto' }); }}
          onOpenAuth={(audience = 'family') => { setLoginAudience(audience); setPublicPage('login'); window.scrollTo({ top: 0, behavior: 'auto' }); }}
        />
      );
    }
    return publicPage === 'landing'
      ? <LandingPage
          onStart={(audience = 'family') => { setLoginAudience(audience); setPublicPage('login'); window.scrollTo({ top: 0, behavior: 'auto' }); }}
          onPrivacy={() => { setPublicPage('privacy'); window.scrollTo({ top: 0, behavior: 'auto' }); }}
        />
      : <LoginPage initialAudience={loginAudience} onBack={() => setPublicPage('landing')} />;
  }

  const professional = user.role === 'professional';
  const patient = user.role === 'patient';
  const pagina = professional ? (['pro-area', 'billing', 'professionals', 'account', 'privacy'].includes(page) ? page : 'pro-area')
    : page === 'connections' && !patient ? 'dashboard'
    : page === 'recipients' && patient ? 'tasks'
    : ['benvenuto', 'percorso'].includes(page) && !percorsoAttivo ? 'dashboard' : page;
  const currentPage = !professional && percorsoAttivo && !percorso.benvenutoVisto && pagina === 'dashboard' ? 'benvenuto' : pagina;
  const Screen = screens[currentPage] || DashboardPage;

  function navigate(destinazione, recipientId) {
    if (destinazione === 'ai') {
      setChatOpen(true);
      return;
    }
    if (recipientId) setRecipientFocus(recipientId);
    // Dal benvenuto, scegliere una voce del menu vale come "Lo faccio più tardi":
    // altrimenti la pagina resterebbe il benvenuto e il menu sembrerebbe non andare.
    if (percorsoAttivo && !percorso.benvenutoVisto && !['percorso', 'privacy'].includes(destinazione)) segnaBenvenuto();
    setPage(destinazione);
    setChatOpen(false);
  }

  return <AppLayout key={user.id} currentPage={['history', 'daily'].includes(currentPage) ? 'tasks' : currentPage}
    navigate={navigate} chatOpen={chatOpen} onCloseChat={() => setChatOpen(false)}>
    <Screen key={currentPage} navigate={navigate}
      initialTab={currentPage === 'history' ? 'history' : patient && page === 'recipients' ? 'panoramica' : 'today'}
      recipientFocus={recipientFocus} onRecipientFocus={setRecipientFocus} />
  </AppLayout>;
}
