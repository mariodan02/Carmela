import { useEffect, useRef, useState } from 'react';
import CarmelinaPage from '../pages/CarmelinaPage.jsx';
import './carmelina-widget.css';

export default function CarmelinaWidget({ open, onClose }) {
  const [started, setStarted] = useState(open);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (open) setStarted(true);
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="carmelina-panel" aria-label="Carmelina"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      {(open || started) && <CarmelinaPage onClose={onClose} />}
    </dialog>
  );
}
