// Guida "Come richiedere la Legge 104 in Campania" (SRS RF-20, RF-21, UC-09).
// Contenuto separato dal codice (RNF-25): in futuro lo aggiornerà il superadmin,
// ora si modifica solo questo file. Testo fornito dal team, aggiornato al 28/11/2026,
// basato su INPS e sulla riforma della disabilità (D.Lgs. 62/2024).
// Va riverificato sulle fonti ufficiali a ogni cambio normativo.

export const GUIDA_104 = {
  id: 'legge-104-campania',
  titolo: 'Come richiedere la Legge 104 in Campania',
  sottotitolo: 'Una guida passo dopo passo per l’assistito e per chi lo assiste.',
  aggiornataAl: '28 novembre 2026',
  baseNormativa: 'Informazioni ufficiali INPS e riforma della disabilità (D.Lgs. 62/2024)',
  immagine: {
    src: '/img/tutorial/legge104.webp',
    alt: 'Una figlia abbraccia il padre anziano in sedia a rotelle accanto a una cartellina con scritto Legge 104, una lista di controllo, un calendario e un certificato medico.',
  },
  notaNazionale: 'Secondo l’INPS, dal 1° gennaio 2027 la nuova procedura entrerà in vigore in tutta Italia.',

  province: [
    { nome: 'Napoli', procedura: 'ordinaria' },
    { nome: 'Avellino', procedura: 'ordinaria' },
    { nome: 'Benevento', procedura: 'ordinaria' },
    { nome: 'Salerno', procedura: 'nuova', dal: '1° gennaio 2025' },
    { nome: 'Caserta', procedura: 'nuova', dal: '1° marzo 2026' },
  ],

  procedure: {
    ordinaria: {
      titolo: 'Procedura ordinaria',
      riassunto: 'Servono il certificato del medico e poi una domanda all’INPS.',
      domandaInps: true,
      passi: [
        { titolo: 'Raccogli la documentazione sanitaria', testo: 'Referti, diagnosi, cartelle cliniche e certificati degli specialisti.' },
        { titolo: 'Vai dal medico certificatore', testo: 'Il medico compila il certificato medico introduttivo, lo invia online all’INPS e ti consegna una ricevuta con un codice: conservala.' },
        { titolo: 'Presenta la domanda all’INPS', testo: 'Entro 90 giorni dal certificato, online o tramite un patronato, chiedendo il riconoscimento della Legge 104.' },
        { titolo: 'Aspetta la convocazione', testo: 'Arriva l’invito alla visita medico-legale presso la commissione.' },
        { titolo: 'Fai la visita medico-legale', testo: 'La commissione valuta documenti, patologie e condizioni della persona.' },
        { titolo: 'Ricevi il verbale', testo: 'L’INPS comunica l’esito e rende disponibile il verbale.' },
        { titolo: 'Chiedi le agevolazioni', testo: 'Con il riconoscimento, assistito e caregiver possono chiedere i benefici spettanti.' },
      ],
      fonte: { titolo: 'INPS – Domanda di invalidità civile e accertamento sanitario', url: 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.domanda-invalidita-civile-e-accertamento-sanitario-50004.accertamento-sanitario.html' },
    },
    nuova: {
      titolo: 'Nuova procedura semplificata',
      riassunto: 'Il certificato del medico vale già come domanda: non serve una seconda domanda all’INPS.',
      domandaInps: false,
      passi: [
        { titolo: 'Raccogli la documentazione sanitaria', testo: 'Referti, diagnosi, cartelle cliniche e certificati degli specialisti.' },
        { titolo: 'Vai dal medico certificatore', testo: 'Il medico compila il nuovo certificato medico introduttivo e invia all’INPS la documentazione sanitaria.' },
        { titolo: 'La pratica parte da sola', testo: 'Il certificato è già la richiesta di accertamento: non devi presentare altre domande.' },
        { titolo: 'Aspetta la convocazione INPS', testo: 'Puoi aggiungere documenti sanitari fino a 7 giorni prima della visita.' },
        { titolo: 'Valutazione di base', testo: 'La commissione valuta salute, autonomia e bisogno di sostegno.' },
        { titolo: 'Ricevi la certificazione', testo: 'Un’unica certificazione con l’esito.' },
        { titolo: 'Chiedi le agevolazioni', testo: 'Con il riconoscimento, assistito e caregiver possono chiedere i benefici spettanti.' },
      ],
      fonte: { titolo: 'Presidenza del Consiglio dei Ministri – Valutazione di base', url: 'https://riformadisabilita.gov.it/valutazione-di-base/' },
    },
  },

  eccezioneOver70: {
    titolo: 'Eccezione per gli anziani non autosufficienti',
    testo: 'Dal 1° giugno 2026, anche a Salerno e Caserta resta la procedura ordinaria per chi ha almeno 70 anni e ha entrambe queste condizioni:',
    condizioni: ['patologie croniche rilevanti;', 'una progressiva riduzione delle funzioni dell’organismo, con rischio di perdere l’autonomia.'],
    nota: 'Lo verifica il medico certificatore quando compila il certificato.',
  },

  documenti: [
    'Documento di identità',
    'Codice fiscale e tessera sanitaria',
    'Certificati medici specialistici',
    'Cartelle cliniche',
    'Lettere di dimissione dall’ospedale',
    'Referti degli esami',
    'Elenco dei farmaci che prende',
    'Eventuali verbali di invalidità precedenti',
    'Certificato medico introduttivo e la sua ricevuta',
    'SPID, CIE o CNS per accedere da solo al sito INPS',
  ],
  notaDocumenti: 'I documenti sanitari necessari dipendono dalle patologie della persona.',

  tempi: {
    intro: 'Dove vale la nuova procedura, la valutazione deve concludersi entro:',
    voci: [
      { giorni: 90, label: 'procedura ordinaria di valutazione di base' },
      { giorni: 30, label: 'per i minorenni' },
      { giorni: 15, label: 'per le patologie oncologiche' },
    ],
    nota: 'I termini partono dall’invio del certificato e possono fermarsi se servono altri accertamenti: non sono una garanzia sui tempi reali.',
    fonte: { titolo: 'Portale Riforma Disabilità', url: 'https://riformadisabilita.gov.it/' },
  },

  esiti: [
    { esito: 'Mancato riconoscimento', significato: 'Non ci sono i requisiti.' },
    { esito: 'Art. 3, comma 1', significato: 'Riconosciuta la condizione di disabilità.' },
    { esito: 'Art. 3, comma 3', significato: 'Riconosciuta la condizione di gravità (nella nuova terminologia: necessità di sostegno intensivo).' },
  ],

  agevolazioni: [
    { nome: 'Tre giorni al mese di permesso retribuito', perChi: 'Lavoratore caregiver o lavoratore con disabilità grave', url: 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50098.indennit-per-permessi-fruiti-dai-lavoratori-per-assistere-familiari-disabili-in-situazione-di-gravit-o-fruiti-dai-lavoratori-disabili.html' },
    { nome: 'Congedo straordinario fino a due anni', perChi: 'Caregiver lavoratore che ne ha diritto', url: 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50097.indennit-per-congedi-straordinari-assistenza-familiari-disabili-.html' },
    { nome: 'Agevolazioni fiscali per i veicoli', perChi: 'Assistito o familiare che ne ha diritto' },
    { nome: 'Agevolazioni per ausili tecnici e informatici', perChi: 'Assistito' },
    { nome: 'Tutele sulla sede di lavoro', perChi: 'Lavoratore che ne ha diritto' },
  ],
  // Consigli presenti nei video, riportati anche nella versione testuale (RF-20: stesso contenuto).
  consigli: [
    { titolo: 'Fatti aiutare da un patronato', testo: 'Se devi presentare la domanda, il patronato la compila e la invia con te. Porta i documenti personali e la ricevuta del certificato medico.' },
    { titolo: 'Oppure fai da casa', testo: 'Sul sito www.inps.it cerca il servizio per l’accertamento sanitario, entra con SPID, CIE o CNS, compila la domanda e conserva la ricevuta.' },
    { titolo: 'Se la persona non può spostarsi', testo: 'Chiedi al medico se è possibile richiedere la visita a domicilio.' },
    { titolo: 'Il giorno della visita', testo: 'Porta documenti personali e tutta la documentazione sanitaria. Spiega le difficoltà di ogni giorno: camminare, vestirsi, lavarsi, prendere da solo i farmaci.' },
    { titolo: 'Dopo il verbale', testo: 'Conservalo: serve per chiedere le agevolazioni. Il patronato può aiutarti a capire l’esito. I benefici non sono sempre automatici e possono richiedere una domanda a parte.' },
  ],
  contattiInps: { fisso: '803 164', cellulare: '06 164 164' },

  notaAgevolazioni: 'La Legge 104 non dà automaticamente una pensione o l’indennità di accompagnamento: hanno requisiti diversi.',

  fonti: [
    { titolo: 'INPS – Certificato medico introduttivo', url: 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.certificato-medico-introduttivo---invalidit--civile.html' },
    { titolo: 'INPS – Domanda di invalidità civile e accertamento sanitario', url: 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.domanda-invalidita-civile-e-accertamento-sanitario-50004.accertamento-sanitario.html' },
    { titolo: 'INPS – Terza fase sperimentale della riforma della disabilità', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.riforma-della-disabilit-al-via-la-terza-fase-sperimentale.html' },
    { titolo: 'INPS – Disabilità over 70, novità dal 1° giugno 2026', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.05.disabilit-over-70-le-novit-dal-1-giugno.html' },
    { titolo: 'Presidenza del Consiglio dei Ministri – Portale Riforma Disabilità', url: 'https://riformadisabilita.gov.it/' },
    { titolo: 'ASL Napoli 3 Sud – Accertamento invalidità civile e Legge 104', url: 'https://aslnapoli3sud.it/web/guest/accertamento-invalidit%C3%A0-civile' },
  ],
  portaleInps: 'https://www.inps.it/',
};

/**
 * Quale procedura vale per la persona (sezioni 1 e 4 della guida).
 * provincia: nome della provincia campana, o '' se non è in Campania / non indicata.
 * over70: true se ha almeno 70 anni; condizioniOver70: true se ha entrambe le condizioni.
 */
export function proceduraPer({ provincia, over70 = false, condizioniOver70 = false }, guida = GUIDA_104) {
  const p = guida.province.find((x) => x.nome === provincia);
  if (!p) return { procedura: null, motivo: 'Questa guida vale per la Campania: scegli una provincia campana.' };
  if (p.procedura === 'nuova' && over70 && condizioniOver70) {
    return { procedura: 'ordinaria', motivo: `A ${p.nome} vale la nuova procedura, ma per chi ha almeno 70 anni ed è non autosufficiente resta quella ordinaria.` };
  }
  if (p.procedura === 'nuova') {
    return { procedura: 'nuova', motivo: `A ${p.nome} vale la nuova procedura dal ${p.dal}.`, verificaOver70: over70 };
  }
  return { procedura: 'ordinaria', motivo: `A ${p.nome} vale la procedura ordinaria.` };
}

/** Provincia campana a partire dal comune salvato nel profilo (solo i capoluoghi), altrimenti ''. */
export function provinciaDaComune(comune, guida = GUIDA_104) {
  const c = String(comune ?? '').trim().toLowerCase();
  return guida.province.find((p) => p.nome.toLowerCase() === c)?.nome || '';
}
