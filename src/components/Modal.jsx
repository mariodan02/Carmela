import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// TEAM 1: dialog with escape handling, initial focus and focus containment.
export default function Modal({ title, subtitle, onClose, className = '', children }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  // Captured during the first render, before any autoFocus inside the dialog moves focus.
  const previousRef = useRef(typeof document !== 'undefined' ? document.activeElement : null);
  useEffect(()=>{closeRef.current=onClose;},[onClose]);
  useEffect(() => {
    const previous = previousRef.current;
    const panel = panelRef.current;
    // Keep a field focused by autoFocus; otherwise focus the first control of the content, not the close button.
    if (panel && !panel.contains(document.activeElement)) {
      (panel.querySelector('.modal-content :is(input, select, textarea, button)') || panel.querySelector('button'))?.focus();
    }
    const keydown = (event) => {
      if(event.key === 'Escape') {event.preventDefault();closeRef.current();}
      if(event.key !== 'Tab' || !panel) return;
      const focusable = Array.from(panel.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href]'));
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey && document.activeElement === first){event.preventDefault();last.focus();}
      else if(!event.shiftKey && document.activeElement === last){event.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',keydown);
    return ()=>{document.removeEventListener('keydown',keydown);previous?.focus?.();};
  },[]);
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className={`modal-panel ${className}`.trim()} role="dialog" aria-modal="true" aria-label={title} ref={panelRef}><div className="modal-top"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button className="btn btn-outline" type="button" onClick={onClose}><X size={18} aria-hidden="true"/> Chiudi</button></div><div className="modal-content">{children}</div></section></div>;
}
