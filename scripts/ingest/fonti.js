// TEAM 3 — Fonti ufficiali da indicizzare per Carmelina.
//
// Ogni fonte dichiara la sua `sorgente`, cioè quale estrattore la legge:
//   normattiva → serve `urn`; `articoli` filtra: '33' articolo intero,
//                { art: '1', commi: ['255'] } solo alcuni commi
//   inps       → serve `url` di una scheda INPS (servizio o informativa)
//   pdf        → serve `url` del PDF; `pagine: [da, a]` filtra (facoltativo)
//   ade        → serve `url` di una pagina dell'Agenzia delle Entrate;
//                `capitoli: true` segue anche i capitoli del menu della guida
// Solo domini istituzionali (DOMINI_UFFICIALI). Aggiorna `verificato_il` ogni
// volta che ricontrolli una fonte.

import { REGIONI } from '../../shared/regioni.js';

const INPS = 'https://www.inps.it/it/it';

// Le fonti ufficiali attive: Agenzia delle Entrate, Normattiva, INPS (28/11/2026).
export const fonti = [
  {
    id: 'ade-area-disabili', sorgente: 'ade', tipo: 'guida', ambito: 'nazionale', ente: 'Agenzia delle Entrate',
    titolo: 'Agenzia delle Entrate — Agevolazioni per le persone con disabilità',
    titoloEsteso: "Area tematica dell'Agenzia delle Entrate: agevolazioni per le persone con disabilità",
    url: 'https://www.agenziaentrate.gov.it/portale/aree-tematiche/agevolazioni-disabili',
    verificato_il: '2026-11-28',
  },
  {
    id: 'ade-guida-disabilita', sorgente: 'ade', tipo: 'guida', ambito: 'nazionale', ente: 'Agenzia delle Entrate',
    titolo: 'Guida Agenzia delle Entrate — Agevolazioni fiscali per le persone con disabilità',
    titoloEsteso: "Guida dell'Agenzia delle Entrate alle agevolazioni fiscali per le persone con disabilità (versione HTML, un capitolo per pagina)",
    url: 'https://www.agenziaentrate.gov.it/portale/le-agevolazioni-fiscali-per-le-persone-con-disabilita',
    capitoli: true,
    verificato_il: '2026-11-28',
  },
  // --- Norme (Normattiva, versione vigente al giorno dell'ingestion) ---
  {
    id: 'l104-1992', sorgente: 'normattiva', tipo: 'norma', ambito: 'nazionale', ente: 'Normattiva',
    titolo: 'L. 104/1992',
    titoloEsteso: 'Legge 5 febbraio 1992, n. 104 — assistenza, integrazione sociale e diritti delle persone con disabilità',
    urn: 'urn:nir:stato:legge:1992-02-05;104',
    articoli: ['3', '4', '33'],
    verificato_il: '2026-11-28',
  },
  {
    id: 'dlgs151-2001', sorgente: 'normattiva', tipo: 'norma', ambito: 'nazionale', ente: 'Normattiva',
    titolo: 'D.Lgs. 151/2001',
    titoloEsteso: 'Decreto legislativo 26 marzo 2001, n. 151 — testo unico maternità e paternità',
    urn: 'urn:nir:stato:decreto.legislativo:2001-03-26;151',
    articoli: ['42'],
    verificato_il: '2026-11-28',
  },
  {
    id: 'l18-1980', sorgente: 'normattiva', tipo: 'norma', ambito: 'nazionale', ente: 'Normattiva',
    titolo: 'L. 18/1980',
    titoloEsteso: 'Legge 11 febbraio 1980, n. 18 — indennità di accompagnamento agli invalidi civili totalmente inabili',
    urn: 'urn:nir:stato:legge:1980-02-11;18',
    articoli: ['1'],
    verificato_il: '2026-11-28',
  },
  {
    id: 'l205-2017', sorgente: 'normattiva', tipo: 'norma', ambito: 'nazionale', ente: 'Normattiva',
    titolo: 'L. 205/2017',
    titoloEsteso: 'Legge 27 dicembre 2017, n. 205 — bilancio 2018, definizione di caregiver familiare',
    urn: 'urn:nir:stato:legge:2017-12-27;205',
    // Il comma 254 (fondo per il caregiver) è stato abrogato dalla L. 213/2023.
    articoli: [{ art: '1', commi: ['255', '256'] }],
    verificato_il: '2026-11-28',
  },

  // --- Schede INPS: requisiti, importi e domanda, aggiornati ---
  {
    id: 'inps-permessi-104', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Permessi legge 104/1992',
    titoloEsteso: 'Scheda INPS: permessi retribuiti per lavoratori disabili o che assistono familiari con disabilità grave',
    url: `${INPS}/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50098.indennit-per-permessi-fruiti-dai-lavoratori-per-assistere-familiari-disabili-in-situazione-di-gravit-o-fruiti-dai-lavoratori-disabili.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-congedo-straordinario', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Congedo straordinario',
    titoloEsteso: 'Scheda INPS: congedo straordinario retribuito per assistere familiari con disabilità grave',
    url: `${INPS}/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50097.indennit-per-congedi-straordinari-assistenza-familiari-disabili-.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-invalidita-domanda', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Domanda di invalidità civile',
    titoloEsteso: 'Scheda INPS: domanda di invalidità civile e accertamento sanitario',
    url: `${INPS}/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.domanda-invalidita-civile-e-accertamento-sanitario-50004.accertamento-sanitario.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-certificato-medico', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Certificato medico introduttivo',
    titoloEsteso: 'Scheda INPS: certificato medico introduttivo per l\'invalidità civile',
    url: `${INPS}/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.certificato-medico-introduttivo---invalidit--civile.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-accompagnamento', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Indennità di accompagnamento',
    titoloEsteso: 'Scheda informativa INPS: indennità di accompagnamento agli invalidi civili',
    url: `${INPS}/dettaglio-approfondimento.schede-informative.indennit-di-accompagnamento-agli-invalidi-civili.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-assegno-mensile', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Assegno mensile di assistenza',
    titoloEsteso: 'Scheda informativa INPS: assegno mensile di assistenza agli invalidi civili parziali',
    url: `${INPS}/dettaglio-approfondimento.schede-informative.assegno-mensile-di-assistenza.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-prestazione-universale', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Prestazione Universale (Decreto Anziani)',
    titoloEsteso: 'Scheda INPS: prestazione universale per anziani non autosufficienti',
    url: `${INPS}/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.decreto-anziani-prestazione-universale.html`,
    verificato_il: '2026-11-28',
  },
  {
    id: 'inps-home-care-premium', sorgente: 'inps', tipo: 'guida', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Home Care Premium',
    titoloEsteso: 'Scheda INPS: assistenza domiciliare HCP per persone non autosufficienti',
    url: `${INPS}/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.hcp-assistenza-domiciliare-per-persone-non-autosufficienti-home-care-premium--50014.hcp-assistenza-domiciliare-per-persone-non-autosufficienti-home-care-premium-domanda-e-gestione-benefici.html`,
    verificato_il: '2026-11-28',
  },

  // --- PDF ---
  {
    id: 'inps-msg-628-2026', sorgente: 'pdf', tipo: 'circolare', ambito: 'nazionale', ente: 'INPS',
    titolo: 'INPS — Messaggio n. 628 del 23/02/2026',
    titoloEsteso: 'Messaggio INPS 628/2026: importi 2026 delle prestazioni di invalidità civile (rettifica circolare 153/2025)',
    url: 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15173/Allegati/16580_Messaggio-numero-628-del-23-02-2026.pdf',
    pubblicato_il: '2026-02-23',
    verificato_il: '2026-11-28',
  },
];

// Fonti verificate ma non indicizzate (per spostarne una qui basta toglierla da `fonti`).
export const fontiInAttesa = [];

// Solo questi domini (e i loro sottodomini) possono comparire tra le fonti.
export const DOMINI_UFFICIALI = ['normattiva.it', 'inps.it', 'agenziaentrate.gov.it', 'regione.campania.it', 'salute.gov.it', 'lavoro.gov.it', 'gazzettaufficiale.it'];

export { REGIONI };
const SORGENTI = ['normattiva', 'inps', 'pdf', 'ade'];
const TIPI = ['norma', 'circolare', 'guida', 'faq'];
const URN = /^urn:nir:[a-z.]+:[a-z.]+:\d{4}-\d{2}-\d{2};[\w.-]+$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

export function dominioUfficiale(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && DOMINI_UFFICIALI.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

/**
 * Controlla l'elenco prima di scaricare qualsiasi cosa. Restituisce l'elenco degli
 * errori (vuoto = tutto a posto): meglio vederli tutti insieme che uno alla volta.
 */
export function validaFonti(elenco) {
  const errori = [];
  const visti = { id: new Set(), urn: new Set(), url: new Set() };
  for (const [i, f] of elenco.entries()) {
    const dove = `fonte ${f?.id ?? `#${i}`}`;
    if (!/^[a-z0-9-]+$/.test(f?.id ?? '')) errori.push(`${dove}: id mancante o non valido`);
    for (const campo of ['titolo', 'titoloEsteso', 'ente']) {
      if (!f?.[campo]?.trim?.()) errori.push(`${dove}: ${campo} mancante`);
    }
    if (!SORGENTI.includes(f?.sorgente)) errori.push(`${dove}: sorgente sconosciuta "${f?.sorgente}"`);
    if (f?.ambito !== 'nazionale' && !REGIONI.includes(f?.ambito)) errori.push(`${dove}: ambito sconosciuto "${f?.ambito}"`);
    if (!TIPI.includes(f?.tipo)) errori.push(`${dove}: tipo sconosciuto "${f?.tipo}"`);
    for (const campo of ['verificato_il', 'valido_fino', 'pubblicato_il']) {
      if ((campo === 'verificato_il' || f?.[campo] !== undefined) && !DATA.test(f?.[campo] ?? '')) {
        errori.push(`${dove}: ${campo} deve essere AAAA-MM-GG`);
      }
    }
    if (f?.sorgente === 'normattiva') {
      if (!URN.test(f.urn ?? '')) errori.push(`${dove}: urn non valido`);
      if (f.articoli !== undefined) {
        const ok = Array.isArray(f.articoli) && f.articoli.length > 0 && f.articoli.every(
          (a) => typeof a === 'string' || (typeof a?.art === 'string' && Array.isArray(a.commi) && a.commi.length > 0),
        );
        if (!ok) errori.push(`${dove}: articoli non valido`);
      }
    }
    if (['inps', 'pdf', 'ade'].includes(f?.sorgente)) {
      if (!dominioUfficiale(f.url)) errori.push(`${dove}: url mancante, non https o fuori dai domini ufficiali`);
      const sito = { inps: 'inps.it', ade: 'agenziaentrate.gov.it' }[f.sorgente];
      if (sito && dominioUfficiale(f.url) && !new URL(f.url).hostname.endsWith(sito)) {
        errori.push(`${dove}: la sorgente ${f.sorgente} accetta solo pagine di ${sito}`);
      }
    }
    if (f?.capitoli !== undefined && (f.sorgente !== 'ade' || typeof f.capitoli !== 'boolean')) {
      errori.push(`${dove}: capitoli vale true/false e solo per la sorgente ade`);
    }
    if (f?.pagine !== undefined) {
      const [da, a] = Array.isArray(f.pagine) ? f.pagine : [];
      if (f.sorgente !== 'pdf' || !Number.isInteger(da) || !Number.isInteger(a) || da < 1 || a < da) {
        errori.push(`${dove}: pagine deve essere [da, a] e solo per i PDF`);
      }
    }
    for (const campo of ['id', 'urn', 'url']) {
      if (f?.[campo] && visti[campo].has(f[campo])) errori.push(`${dove}: ${campo} duplicato`);
      if (f?.[campo]) visti[campo].add(f[campo]);
    }
  }
  return errori;
}
