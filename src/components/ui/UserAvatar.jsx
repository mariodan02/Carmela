import { avatarPersona } from '../../lib/avatar.js';

// Ritratto dell'utente (da sesso ed età del profilo personale) o, se manca il
// sesso, l'iniziale del nome come prima. Per un assistito si passa src
// (avatarAssistito); fallback sostituisce l'iniziale quando non c'è ritratto.
export default function UserAvatar({ profilo, src, nome, className, fallback }) {
  const ritratto = src === undefined ? avatarPersona(profilo) : src;
  const iniziale = String(nome || '').trim().charAt(0).toUpperCase();
  return <span className={`${className}${ritratto ? ' has-portrait' : ''}`} aria-hidden="true">
    {ritratto ? <img src={ritratto} alt="" /> : (fallback ?? iniziale)}
  </span>;
}
