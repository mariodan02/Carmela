# Demo per il pitch — copione e piano B

Sito: **https://carmela-lime.vercel.app** (indirizzo fisso, va bene anche per il QR code).
Tutti i dati sono **inventati**: Antonio (Caserta, 1948, ipertensione e diabete) gestisce il suo profilo. La figlia Maria lo aiuta e assiste anche la zia Lucia; l'altro figlio, Luca, dà una mano con le terapie.

## Prima di salire sul palco

- **Dati puliti**: 10 minuti prima Mario lancia `supabase/demo.sql` nell'SQL Editor di Supabase. Riporta gli account demo allo stato iniziale, con date calcolate da oggi.
- **Tab aperte**: il sito sulla pagina di login e una seconda tab con `/api/health`, per mostrare che il backend è vivo.
- **Carmelina scaldata**: fare una domanda di prova. La prima risposta può essere più lenta perché il server deve ripartire.
- **Schermo**: zoom del browser al 110-125% per la sala. Chiudere le notifiche.
- Sul palco mai password personali, chiavi API o dati veri.

## Account demo

Nella pagina di login c'è il riquadro **"Account demo pronti all'uso"**: si clicca **Entra** e si è dentro. La password è solo per la demo ed è pubblica di proposito.

| Account | Chi è | Cosa mostra |
|---|---|---|
| `caregiver@carmela.test` | **Maria**, caregiver | tutto: Home, registro, calendario, profilo di Antonio (permesso completo nel suo cerchio), profilo di Lucia, Carmelina |
| `paziente@carmela.test` | **Antonio**, paziente | è proprietario del suo profilo: lo compila e decide chi entra nel cerchio e con quale permesso |
| `familiare@carmela.test` | **Luca**, figlio di Antonio | è nel cerchio di Antonio con permesso "terapie", invitato da Antonio |
| `medico@carmela.test` | **Dott. Marco D.** | area professionista (dalla scheda "Dottore / Dottoressa") |

## Copione (circa 2 minuti, versione corta in fondo)

**0:00–0:15 — Il problema.** Maria lavora e assiste il papà. Farmaci, visite, pratiche INPS e fratelli da coordinare stanno in cinque posti diversi. Le regole su permessi e agevolazioni sono sparse tra INPS, leggi e Agenzia delle Entrate.

**0:15–0:30 — Entrare.** Login → **Entra** su *Caregiver*. "Niente registrazione per la demo, ma l'account è vero, su database."
In **Home** compaiono Antonio e Lucia, con il prossimo passo da fare.

**0:30–0:50 — La giornata.** **Registro e storico**: il Ramipril delle 8 l'ha dato Marco alle 8:07. Ieri sera la Metformina è stata **saltata**, con la nota "da segnalare al medico".
"Chi fa cosa e quando, senza messaggi su WhatsApp." Il registro si esporta per il medico.

**0:50–1:00 — Le scadenze.** **Calendario**: visita geriatrica tra 2 giorni e scadenza della pratica 104 tra 5.

**1:00–1:40 — Carmelina.** Aprire **Carmelina** dal menu (tutto schermo) e scegliere **"Per Antonio (Papà)"**. Fare 2 domande dalla lista sotto. Mentre risponde, dire:
"Non risponde a memoria. Cerca nei documenti ufficiali, INPS, Normattiva e Agenzia delle Entrate, e **cita la fonte** di ogni affermazione. Le cifre vengono controllate una per una nei documenti. Se la risposta non c'è, lo dice."
Aprire **Fonti (n)** sotto la risposta e cliccarne una: si apre la pagina ufficiale.

**1:40–2:00 — La famiglia e i professionisti.** Tornare al login, **Entra** su *Paziente*: il profilo è di Antonio, ed è lui a decidere chi lo aiuta e con quale permesso (Maria completo, Luca terapie). Chiudere con **Professionisti**, l'elenco con i filtri per regione, oppure l'**Area professionista** del medico.

**Chiusura:** "Un solo posto per la cura quotidiana, la famiglia che si coordina e risposte affidabili sui diritti. Il prossimo passo è validarlo con caregiver veri."

**Versione da 90 secondi:** saltare Calendario e Paziente, e fare una sola domanda a Carmelina.

## Domande per Carmelina

Provate sul sito il 29/11/2026 con l'account di Maria e **"Per Antonio (Papà)"** selezionato. Ogni risposta arriva in 5-10 secondi.

1. **"Quanti giorni di permesso ho con la legge 104 per assistere mio padre?"**
   → 3 giorni al mese retribuiti. Fonti: INPS "Permessi legge 104/1992" e L. 104/1992, art. 33, comma 3.
2. **"Che IVA pago se compro una carrozzina per mio padre?"**
   → IVA al 4% invece del 22%. Fonte: guida Agenzia delle Entrate. È breve e chiara: è la domanda migliore se il tempo è poco.
3. **"Posso detrarre i contributi della badante di mio papà?"**
   → contributi deducibili fino a 1.549,37 €, più la detrazione del 19% su massimo 2.100 € con reddito fino a 40.000 €. Fonte: Agenzia delle Entrate.
   Mostra che Carmelina capisce la lingua di tutti i giorni: "badante" non compare nella norma, che parla di "addetti all'assistenza personale".
4. **"Che tempo fa domani a Caserta?"** (fuori tema, da fare apposta)
   → "Non ho trovato una fonte adatta…" e nessuna fonte mostrata. Non inventa: se la domanda è fuori tema, il modello non viene nemmeno chiamato.

Evitare per ora **"Come si chiede l'indennità di accompagnamento?"**: la risposta mescola i requisiti dell'invalidità civile con quelli dell'handicap.

Se Carmelina risponde "Non riesco a risponderti ora", il servizio del modello (NVIDIA) è lento o fuori uso. Riprovare una volta, poi passare alla domanda 4, che non usa il modello, oppure al video.

## Domande difficili della giuria

- **Come proteggete i dati sanitari?** "Nella demo ci sono solo dati inventati. Ogni tabella ha regole di accesso nel database: il paziente è proprietario del suo profilo e decide chi lo vede; caregiver e familiari accedono solo con il permesso che lui concede (lettura, terapie o completo). Prima di accettare dati veri servono cifratura lato server, valutazione d'impatto (DPIA) e audit degli accessi."
- **Cosa sa l'AI di Antonio?** "Al modello arrivano solo il rapporto di parentela ('papà'), la regione e l'età approssimativa. Nome, patologie e terapie non escono mai."
- **L'AI inventa?** "Risponde solo partendo dai documenti ufficiali che trova e li cita. Ogni cifra viene confrontata con i documenti: se un numero non c'è, la risposta viene rifatta oppure segnalata. Se nessun documento è pertinente non chiamiamo nemmeno il modello. Il limite attuale è che le cifre le controlliamo, il resto del testo non ancora."
- **Quanto è aggiornato?** "I documenti si scaricano dalle fonti ufficiali con uno script, che indica la data di aggiornamento di ciascuno. Il prossimo passo sono le fonti regionali, a partire dalla Campania."
- **Dove sono i dati?** "Per la demo su Supabase e Vercel, in data center europei (Francoforte). L'obiettivo è passare a fornitori europei."
- **Come guadagnate?** "Per il caregiver resta gratuito. I ricavi vengono dai professionisti (Carmela Pro), ma il prezzo è un'ipotesi da validare. Il pagamento Stripe è solo in modalità test."

## Piano B

1. **Rete lenta**: hotspot del telefono. Il sito è leggero, Carmelina è la parte più lenta.
2. **Sito irraggiungibile**: portatile di Mario in locale con `npm run dev` e `npm run dev:api` (http://127.0.0.1:5173), stessi account e stesso database.
3. **Niente internet**: video registrato della demo, presentato come **registrazione**.
