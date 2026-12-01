// TEAM 3 — Pulizia del testo, comune a tutte le fonti. Funzioni pure.

const ENTITA = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', egrave: 'è', agrave: 'à', ograve: 'ò', ugrave: 'ù', igrave: 'ì', eacute: 'é' };

export function decodificaEntita(testo) {
  return testo.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (tutto, nome) => {
    if (nome[0] === '#') {
      const codice = nome[1].toLowerCase() === 'x' ? parseInt(nome.slice(2), 16) : parseInt(nome.slice(1), 10);
      return Number.isFinite(codice) ? String.fromCodePoint(codice) : tutto;
    }
    return ENTITA[nome.toLowerCase()] ?? tutto;
  });
}

// La Gazzetta Ufficiale scrive le vocali accentate come vocale + apostrofo
// ("disabilita'"). Le riportiamo all'accento solo a fine parola, così le elisioni
// ("dell'articolo") restano intatte.
const ACCENTI = { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' };
export function correggiAccenti(testo) {
  return testo
    .replace(/([A-Za-z])([aeiouAEIOU])'(?=[\s.,;:)\]"]|$)/g, (_, prima, vocale) => prima + ACCENTI[vocale])
    // Il verbo "è", da solo, nella Gazzetta è "e'" ("e' concessa").
    .replace(/(^|[^A-Za-z])([eE])'(?=\s)/g, (_, prima, e) => prima + ACCENTI[e]);
}

const BLOCCHI = /<\/?(p|div|ul|ol|h[1-6]|section|article|header|footer|table|tr|blockquote|dl|dt|dd)\b[^>]*>/gi;

/**
 * HTML di una pagina web → righe di testo. I tag di blocco (paragrafi, titoli,
 * elenchi) separano le righe; quelli in linea (<strong>, <a>, <span>) si tolgono
 * senza aggiungere spazi, perché spesso spezzano una parola a metà
 * ("l<strong>avoratori</strong>").
 */
export function htmlInRighe(html) {
  const testo = decodificaEntita(
    html
      .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<\/li>/gi, '\n')
      .replace(BLOCCHI, '\n')
      .replace(/<\/?(td|th)\b[^>]*>/gi, ' ')
      .replace(/<[^>]+>/g, ''),
  );
  return testo
    .split('\n')
    .map((riga) => riga.replace(/[ \t ]+/g, ' ').replace(/\s+([,.;:)])/g, '$1').trim())
    .filter((riga) => riga && riga !== '-');
}

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/** "21 ottobre 2026" (anche "1° marzo 2026") → "2026-10-21". null se non c'è una data. */
export function dataItaliana(testo) {
  const m = testo.match(new RegExp(`(\\d{1,2})°?\\s+(${MESI.join('|')})\\s+(\\d{4})`, 'i'));
  if (!m) return null;
  const mese = String(MESI.indexOf(m[2].toLowerCase()) + 1).padStart(2, '0');
  return `${m[3]}-${mese}-${m[1].padStart(2, '0')}`;
}
