import { useEffect, useRef, useState } from 'react';
import {
  BookOpen, CalendarDays, ClipboardCheck, Heart, House, Menu, MessageCircle,
  ShieldCheck, Stethoscope, UserRound, UsersRound, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePercorso } from '../context/PercorsoContext.jsx';
import Brand from '../components/ui/Brand.jsx';
import CarmelinaWidget from '../components/CarmelinaWidget.jsx';

const dailyLinks = [
  { id: 'dashboard', title: 'Oggi', icon: House },
  { id: 'tasks', title: 'Attività', icon: ClipboardCheck },
  { id: 'calendar', title: 'Calendario', icon: CalendarDays },
];

const proLinks = [
  { id: 'pro-area', title: 'Area professionista', icon: Stethoscope },
  { id: 'professionals', title: 'Elenco pubblico', icon: UsersRound },
];

const compactLayout = '(max-width: 920px)';

function NavigationButtons({ items, isCurrent, onNavigate }) {
  return items.map(({ id, title, icon: Icon }) => (
    <button type="button" key={id} aria-current={isCurrent(id) ? 'page' : undefined} onClick={() => onNavigate(id)}>
      <Icon size={22} aria-hidden="true" />
      {title}
    </button>
  ));
}

export default function AppLayout({ currentPage, navigate, children, chatOpen, onCloseChat }) {
  const { user } = useAuth();
  const { attivo } = usePercorso();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const mainRef = useRef(null);
  const previousPage = useRef(currentPage);
  const professional = user.role === 'professional';
  const patient = user.role === 'patient';
  const homePage = professional ? 'pro-area' : 'dashboard';
  const primary = professional ? proLinks : dailyLinks;
  const secondary = professional
    ? [{ id: 'billing', title: 'Abbonamento', icon: ClipboardCheck }, { id: 'ai', title: 'Chiedi a Carmelina', icon: MessageCircle }]
    : [
      // Il paziente ritrova la sua scheda (dati, salute, farmaci, documenti, familiari) in Attività.
      ...(patient ? [] : [{ id: 'recipients', title: 'Persone che seguo', icon: Heart }]),
      ...(patient ? [{ id: 'connections', title: 'Chi mi aiuta', icon: UsersRound }] : []),
      { id: 'ai', title: 'Chiedi a Carmelina', icon: MessageCircle },
      { id: 'guide', title: 'Guide e video', icon: BookOpen },
      { id: 'professionals', title: 'Trova un professionista', icon: Stethoscope },
      ...(attivo ? [{ id: 'percorso', title: 'Configurazione guidata', icon: ClipboardCheck }] : []),
    ];
  const accountLink = { id: 'account', title: 'Il mio account', icon: UserRound };
  const privacyLink = { id: 'privacy', title: 'Informativa sulla Privacy', icon: ShieldCheck };

  useEffect(() => {
    if (previousPage.current === currentPage) return;
    previousPage.current = currentPage;
    window.scrollTo({ top: 0, behavior: 'instant' });
    mainRef.current?.focus({ preventScroll: true });
  }, [currentPage]);

  useEffect(() => {
    const compact = window.matchMedia(compactLayout);
    const closeOnDesktop = (event) => {
      if (!event.matches && menuRef.current?.open) menuRef.current.close();
    };
    compact.addEventListener('change', closeOnDesktop);
    return () => compact.removeEventListener('change', closeOnDesktop);
  }, []);

  function isCurrent(id) {
    return currentPage === id
      || (id === 'dashboard' && currentPage === 'benvenuto')
      || (id === 'guide' && currentPage === 'guide-104');
  }

  function go(id) {
    if (menuRef.current?.open) menuRef.current.close();
    navigate(id);
  }

  const brand = (
    <div className="care-header-inner">
      <button type="button" className="brand-button" aria-label={professional ? 'Vai all’area professionista' : 'Vai a Oggi'} onClick={() => go(homePage)}>
        <Brand />
      </button>
      {user.isDemo && <span className="care-demo-label">Demo</span>}
    </div>
  );

  const sidebarLinks = (
    <nav className="care-nav" aria-label="Navigazione principale">
      <div className="care-nav-group">
        <NavigationButtons items={primary} isCurrent={isCurrent} onNavigate={go} />
      </div>
      <div className="care-nav-group">
        <NavigationButtons items={secondary} isCurrent={isCurrent} onNavigate={go} />
      </div>
      <div className="care-nav-group">
        <NavigationButtons items={[accountLink, privacyLink]} isCurrent={isCurrent} onNavigate={go} />
      </div>
    </nav>
  );

  return (
    <div className="care-shell">
      <a className="skip-link" href="#main-content">Vai al contenuto</a>
      <aside className="care-sidebar">
        {brand}
        {sidebarLinks}
      </aside>

      <header className="care-header">
        {brand}
      </header>

      <main className="care-main" id="main-content" tabIndex={-1} ref={mainRef}>
        {children}
      </main>

      <nav className="care-quick-nav" aria-label="Accessi rapidi">
        <button type="button" aria-haspopup="dialog" aria-controls="care-menu" aria-expanded={menuOpen}
          onClick={() => { menuRef.current.showModal(); setMenuOpen(true); }}>
          <Menu size={22} aria-hidden="true" />
          Menu
        </button>
        <NavigationButtons items={primary} isCurrent={isCurrent} onNavigate={go} />
      </nav>

      <dialog id="care-menu" ref={menuRef} className="care-drawer" aria-labelledby="care-menu-title"
        onClose={() => setMenuOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) menuRef.current.close(); }}>
        <div className="care-drawer-content">
          <div className="care-drawer-heading">
            <h2 id="care-menu-title">Menu</h2>
            <button type="button" className="btn btn-outline" onClick={() => menuRef.current.close()}>
              <X size={18} aria-hidden="true" /> Chiudi
            </button>
          </div>
          {sidebarLinks}
        </div>
      </dialog>

      <CarmelinaWidget open={chatOpen} onClose={onCloseChat} />
    </div>
  );
}
