// TEAM 3 — Vettori dei chunk: compressione per il file di dati e similarità. Funzioni pure.
//
// Ogni vettore si salva in 8 bit: ogni numero diventa un intero tra -127 e 127
// (diviso per il valore più grande del vettore). Non serve salvare quel fattore:
// alla lettura il vettore si rinormalizza, e moltiplicare un vettore per una
// costante non ne cambia la direzione. Il file pesa un quarto rispetto ai float a
// 32 bit e la classifica non cambia (scarto di similarità ~0,001 sul nostro corpus).

/** Lista di vettori → { dimensione, dati } con i dati in base64. */
export function codifica(vettori) {
  const dimensione = vettori[0]?.length ?? 0;
  const dati = new Int8Array(vettori.length * dimensione);
  vettori.forEach((v, i) => {
    if (v.length !== dimensione) throw new Error('vettori di dimensioni diverse');
    const massimo = Math.max(...v.map(Math.abs)) || 1;
    for (let j = 0; j < dimensione; j++) dati[i * dimensione + j] = Math.round((v[j] / massimo) * 127);
  });
  return { dimensione, dati: Buffer.from(dati.buffer).toString('base64') };
}

/** Inverso di `codifica`: Float32Array normalizzati, pronti per il prodotto scalare. */
export function decodifica({ dimensione, dati }) {
  const d = new Int8Array(new Uint8Array(Buffer.from(dati, 'base64')).buffer);
  if (!dimensione || d.length % dimensione !== 0) throw new Error('vettori corrotti: lunghezza non coerente');
  return Array.from({ length: d.length / dimensione }, (_, i) => {
    const v = new Float32Array(dimensione);
    let norma = 0;
    for (let j = 0; j < dimensione; j++) {
      v[j] = d[i * dimensione + j];
      norma += v[j] * v[j];
    }
    norma = Math.sqrt(norma) || 1;
    for (let j = 0; j < dimensione; j++) v[j] /= norma;
    return v;
  });
}

/** Similarità coseno tra vettori già normalizzati. */
export function similarita(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Prepara la ricerca semantica: abbina i vettori ai documenti indicizzati (chunk
 * del corpus + guida dell'app) per id e controlla che
 * siano utilizzabili con il modello configurato. Restituisce { vettoriPerId } se
 * tutto torna, altrimenti { motivo } (e la ricerca resta solo lessicale).
 */
export function preparaDenso(file, documenti, modello) {
  if (!file) return { motivo: 'vettori assenti (ingestion senza embedding)' };
  if (modello && file.modello !== modello) return { motivo: `vettori calcolati con ${file.modello}, configurato ${modello}: rilancia l'ingestion` };
  const ids = new Set(documenti.map((c) => c.id));
  if (file.ids.length !== ids.size || !file.ids.every((id) => ids.has(id))) {
    return { motivo: 'vettori non allineati al corpus: rilancia l\'ingestion' };
  }
  const vettori = decodifica(file);
  if (vettori.length !== file.ids.length) return { motivo: 'vettori corrotti: numero diverso dagli id' };
  return { vettoriPerId: new Map(file.ids.map((id, i) => [id, vettori[i]])), dimensione: file.dimensione };
}
