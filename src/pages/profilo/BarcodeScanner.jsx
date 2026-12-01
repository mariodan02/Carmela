import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';

const FORMATI_UTILI = ['code_39', 'code_128', 'ean_13', 'data_matrix'];

// RF-19: legge il codice a barre della confezione con la fotocamera (API BarcodeDetector,
// disponibile su Chrome/Edge e Android). Dove non c'è, l'utente scrive il codice a mano.
// Nessuna immagine lascia il dispositivo: il riconoscimento avviene nel browser.
export default function BarcodeScanner({ onCode }) {
  const videoRef = useRef(null);
  const [stato, setStato] = useState('avvio'); // avvio | attivo | non_supportato | negato
  const [manuale, setManuale] = useState('');
  const onCodeRef = useRef(onCode);
  useEffect(() => { onCodeRef.current = onCode; }, [onCode]);

  useEffect(() => {
    let stream; let timer; let fermo = false;
    async function avvia() {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { setStato('non_supportato'); return; }
      try {
        const supportati = await window.BarcodeDetector.getSupportedFormats();
        const formati = FORMATI_UTILI.filter((f) => supportati.includes(f));
        if (!formati.length) { setStato('non_supportato'); return; }
        const detector = new window.BarcodeDetector({ formats: formati });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (fermo) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStato('attivo');
        const leggi = async () => {
          if (fermo) return;
          try {
            const [primo] = await detector.detect(videoRef.current);
            if (primo?.rawValue) { onCodeRef.current(primo.rawValue); return; }
          } catch { /* fotogramma non pronto: riprova */ }
          timer = setTimeout(leggi, 350);
        };
        leggi();
      } catch {
        if (!fermo) setStato('negato');
      }
    }
    avvia();
    return () => { fermo = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return <div className="scanner">
    {stato !== 'non_supportato' && stato !== 'negato' && <div className="scanner-frame">
      <video ref={videoRef} muted playsInline aria-label="Anteprima della fotocamera" />
      <span className="scanner-target" aria-hidden="true" />
      {stato === 'avvio' && <span className="scanner-status"><Camera size={18}/> Apro la fotocamera…</span>}
    </div>}
    {stato === 'attivo' && <p className="quiet">Inquadra il codice a barre sul bollino della confezione.</p>}
    {(stato === 'non_supportato' || stato === 'negato') && <div className="inline-banner"><CameraOff size={18}/><span>{stato === 'negato'
      ? 'Non posso usare la fotocamera: controlla i permessi del browser, oppure scrivi il codice qui sotto.'
      : 'Questo browser non legge i codici a barre. Scrivi il codice stampato sotto il bollino (A seguita da 9 cifre).'}</span></div>}
    <form className="simple-form scanner-manual" onSubmit={(e) => { e.preventDefault(); if (manuale.trim()) onCode(manuale); }}>
      <label>Codice del bollino<input inputMode="text" autoComplete="off" spellCheck={false} maxLength={20} value={manuale} onChange={(e) => setManuale(e.target.value)} placeholder="A012745093" /></label>
      <button className="btn btn-outline" type="submit">Usa codice</button>
    </form>
  </div>;
}
