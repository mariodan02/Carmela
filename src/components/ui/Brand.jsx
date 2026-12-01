// TEAM 1: a single brand mark for landing, login and application shell.
// Il simbolo è il logo ufficiale (public/brand/carmela-icon.png); la scritta
// "Carmela." riprende quella del logo, con il punto verde chiaro.
export default function Brand({ compact = false }) {
  return (
    <span className={`brand ${compact ? 'brand-compact' : ''}`}>
      <img className="brand-symbol" src="/brand/carmela-icon.png" alt="" aria-hidden="true" width="34" height="34" />
      <span className="brand-word">Carmela<span className="brand-dot">.</span></span>
    </span>
  );
}
