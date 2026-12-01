// TEAM 3 — Akoma Ntoso (XML delle norme su Normattiva) → articoli e commi puliti.
// Funzioni pure: nessun accesso a rete o disco, si testano con un XML d'esempio.
//
// Struttura che ci interessa:
//   <article eId="art_33"><num>Art. 33.</num>
//     <paragraph><content><p>Agevolazioni</p></content></paragraph>   ← rubrica, senza eId
//     <paragraph eId="art_33__para_3"><num>3.</num><content>…</content></paragraph>
// L'XML di Normattiva è regolare e senza paragrafi annidati: bastano espressioni
// regolari mirate, senza aggiungere un parser XML alle dipendenze del progetto.

import { correggiAccenti, decodificaEntita } from './testo.js';

/** Testo leggibile di un frammento XML: niente tag, entità decodificate, spazi normalizzati. */
export function testoDi(xml) {
  // I riferimenti (<ref>) stanno dentro la frase: si tolgono senza aggiungere spazi.
  // Gli altri tag separano blocchi di testo: diventano uno spazio.
  const senzaTag = xml.replace(/<\/?ref\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ');
  // "((" e "))" segnano le parti modificate da leggi successive: per il lettore sono rumore.
  const senzaMarcatori = decodificaEntita(senzaTag).replace(/\(\(|\)\)/g, ' ');
  const compatto = senzaMarcatori.replace(/\s+/g, ' ').replace(/\s+([,.;:)])/g, '$1').replace(/\(\s+/g, '(');
  return correggiAccenti(compatto.trim());
}

/** "(Agevolazioni)" → "Agevolazioni": alcune rubriche sono scritte tra parentesi. */
function pulisciRubrica(testo) {
  const m = testo.match(/^\((.*)\)$/);
  return (m && !m[1].includes(')') ? m[1] : testo).trim();
}

const MAX_RUBRICA = 150;
const ABROGATO =/^(comma|lettera|numero|periodo)?\s*abrogat[oa]\b|^\(?\s*abrogat[oa]/i;

/**
 * Estrae gli articoli: [{ num: '33', rubrica: 'Agevolazioni', commi: [{ num: '3', testo }] }].
 * I commi abrogati e i paragrafi vuoti si scartano; un articolo senza commi numerati
 * diventa un unico comma con num null.
 */
export function estraiArticoli(xml) {
  const articoli = [];
  for (const [, eId, corpo] of xml.matchAll(/<article\b[^>]*\beId="art_([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)) {
    const paragrafi = [...corpo.matchAll(/<paragraph\b([^>]*)>([\s\S]*?)<\/paragraph>/g)];
    let rubrica = testoDi(corpo.match(/<heading>([\s\S]*?)<\/heading>/)?.[1] ?? '');
    const commi = [];
    for (const [, attributi, interno] of paragrafi) {
      const num = interno.match(/^\s*<num>([\s\S]*?)<\/num>/)?.[1];
      const testo = testoDi(num ? interno.replace(/^\s*<num>[\s\S]*?<\/num>/, '') : interno);
      if (!testo) continue;
      if (!/\beId=/.test(attributi) && !num) {
        // Paragrafo senza numero. Prima dei commi e breve: è la rubrica ("Agevolazioni").
        // Lungo: è il testo di un articolo senza commi numerati (es. L. 18/1980, art. 1).
        // Dopo un comma: ne è la continuazione.
        if (!rubrica && commi.length === 0 && testo.length <= MAX_RUBRICA) rubrica = testo;
        else if (commi.length && commi.at(-1).num !== null) commi.at(-1).testo += ' ' + testo;
        else if (commi.length) commi.at(-1).testo += '\n' + testo;
        else commi.push({ num: null, testo });
        continue;
      }
      if (ABROGATO.test(testo)) continue;
      commi.push({ num: num ? testoDi(num).replace(/\.$/, '') : null, testo });
    }
    if (commi.length) articoli.push({ num: eId, rubrica: pulisciRubrica(rubrica), commi });
  }
  return articoli;
}
