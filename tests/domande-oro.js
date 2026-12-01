// Domande di prova per la qualità del retrieval: il criterio di completamento del
// team ("fonte corretta; domanda non prevista → nessuna invenzione") in forma di dati.
// `atteso`: pezzo dell'URL (o id) che deve comparire tra i primi 3; null = fuori
// tema, nessun chunk. L'ingestion ne calcola i vettori (tests/domande-oro.vettori.js)
// così i test della ricerca ibrida girano senza rete, con i vettori veri del modello.
export const domandeOro = [
  { domanda: 'quanto posso detrarre per la badante?', atteso: 'la-detrazione-per-gli-addetti-all-assistenza' },
  { domanda: 'chi mi aiuta a casa con la mamma, posso scaricare qualcosa?', atteso: 'la-detrazione-per-gli-addetti-all-assistenza' },
  { domanda: 'esenzione dal bollo auto per disabili', atteso: 'esenzione-permanente-dal-pagamento-del-bollo' },
  { domanda: 'detrazione per eliminare le barriere architettoniche in casa', atteso: 'eliminazione-delle-barriere-architettoniche' },
  { domanda: 'devo mettere un montascale a casa', atteso: 'eliminazione-delle-barriere-architettoniche' },
  { domanda: "IVA agevolata al 4% per comprare l'auto", atteso: 'agevolazione-iva' },
  { domanda: 'quanti giorni di permesso dal lavoro dà la legge 104?', atteso: 'indennit-per-permessi-fruiti' },
  { domanda: "cos'è il congedo straordinario retribuito di due anni", atteso: 'congedi-straordinari-assistenza-familiari' },
  { domanda: 'come si presenta la domanda di invalidità civile', atteso: 'domanda-invalidita-civile' },
  { domanda: 'chi è il caregiver familiare secondo la legge', atteso: ';205~art1' },
  { domanda: "quanto è l'indennità di accompagnamento?", atteso: 'indennit-di-accompagnamento-agli-invalidi-civili' },
  { domanda: 'come organizzo gli impegni della settimana?', atteso: 'app-organizzazione' },
  { domanda: 'ricetta del gelato al cioccolato', atteso: null },
  { domanda: 'che tempo fa a Napoli domani', atteso: null },
  { domanda: 'prenotare un volo per Milano', atteso: null },
  { domanda: 'quanto costa un caffè al bar', atteso: null },
  { domanda: 'orari della farmacia di turno', atteso: null },
  { domanda: 'chi ha vinto il campionato di calcio', atteso: null },
];
