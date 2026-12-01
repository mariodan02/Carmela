# Missione della giornata: 4 persone, un prodotto dimostrabile

## Accordo iniziale (15–20 min)

- Nome prodotto: **Carmela**, alleata dei caregiver. Il Business Model Canvas prevede gratuità per caregiver, rete di professionisti e monetizzazione futura con abbonamenti/servizi.
- **Percorso MVP da dimostrare:** account caregiver → assistito generico → attività → chatbot con fonti.
- **Non cambiare la base architetturale oggi** a metà implementazione. React + Vite, Supabase, Vercel Functions.
- **Niente dati sanitari reali**; no diagnosi, farmaci o referti in queste tabelle.
- Dalla seconda metà della giornata ogni modifica deve aiutare direttamente la demo.

## Persona 1 — Frontend / Visual design

**Branch:** `feat/01-nuova-ui`

**File assegnati:** `src/pages/LandingPage.jsx`, `LoginPage.jsx` (stile), `DashboardPage.jsx`, `RecipientsPage.jsx` (stile), `TasksPage.jsx` (stile), `ProfessionalsPage.jsx` (stile), `src/layout/AppLayout.jsx`, `src/components/Modal.jsx`, `src/styles.css`.

**Tasks**
1. Migliora il nuovo design rispetto allo starter, mobile first.
2. Testa la demo con dati fittizi (login, nuova persona, nuova attività, toggle).
3. Migliora keyboard accessibility, modali (ESC/focus trap), error states e loading.
4. Rendi chiaro che chatbot e professionisti sono simulati in demo.

**Criterio di completamento:** demo dall'inizio alla fine su laptop e telefono, senza scroll laterale/elementi rotti.

**Non toccare:** SQL/RLS, endpoints API, segreti. Se serve uno schema diverso, chiedi al Team 2.

## Persona 2 — Auth / Backend / Database

**Branch:** `feat/02-auth-db`

**File assegnati:** `supabase/schema.sql`, `src/context/AuthContext.jsx`, `src/context/CareDataContext.jsx`, `src/lib/supabase.js`, `api/_lib/auth.js` (in accordo con Team 3).

**Tasks**
1. Crea Supabase, esegui migration e fornisci al team **solo** URL + publishable key (condivisione delle chiavi server tramite Vercel env, non chat pubbliche).
2. Verifica registrazione/login/logout, email confirmation, refresh session.
3. Verifica che il trigger assegni sempre `caregiver` e non accetti escalation su `role`.
4. Esegui test incrociati con due utenti: A non vede dati di B e non può scriverli. Verifica CRUD.
5. Metti per iscritto il piano di encryption & privacy; non implementare raccolta medica reale affrettata.

**Criterio di completamento:** due account reali separati e CRUD persistente.

**Non toccare:** stile generale e marketplace.

## Persona 3 — Carmelina AI / Retrieval

**Branch:** `feat/03-rag`

**File assegnati:** `api/chat.js`, `api/_lib/retrieval.js`, `api/_data/knowledge.js`, `src/pages/CarmelinaPage.jsx` (solo chat, coordinarsi con UI), `tests/retrieval.test.js`.

**Tasks**
1. Verifica che `/api/chat` risponda solo a utenti autenticati e abbia la key lato server.
2. Sostituisci il corpus segnaposto con 3–5 fonti ufficiali **specifiche, verificate e datate**: URL precisi, estratti tracciabili, aggiornamento.
3. Migliora il ranking, testa domande conosciute e fuori contesto, restituisci sempre le fonti effettivamente usate.
4. Gestisci `401`, `429`, timeout, errore LLM, e risposte prudenti su salute/leggi.
5. Se rimane tempo: embeddings/pgvector; meglio un retrieval testuale verificato che una pipeline complessa fragile.

**Criterio di completamento:** domanda Legge 104 → risposta coerente e fonte corretta; domanda non prevista → nessuna invenzione.

**Non toccare:** AuthContext, RLS, Stripe.

## Persona 4 — Deploy / Monetizzazione / Demo

**Branch:** `feat/04-deploy-payments`

**File assegnati:** `vercel.json`, `api/health.js`, `api/checkout.js`, `api/stripe-webhook.js`, `src/pages/BillingPage.jsx`, `docs/DEMO_SCRIPT.md`.

**Tasks**
1. Avvia un deploy preview Vercel e verifica `/api/health`.
2. Configura environment frontend e server (segreti NON nel frontend).
3. Se c'è tempo, crea prodotto e prezzo Stripe TEST, apri un checkout dall'account professional autorizzato; non mostrare pagamento come reale.
4. Prima di dichiarare gli abbonamenti funzionanti: implementa webhook verificato, ledger e idempotenza, solo in test; se non c'è tempo, lascia 501.
5. Prepara pitch, percorso demo e account fittizio; valuta Business Model e sostenibilità.

**Criterio di completamento:** URL dell'app navigabile, API health funzionante, script demo provato almeno due volte.

## Timeline indicativa e checkpoints

| Momento | Tutti | Sblocco |
|---|---|---|
| 0–20 min | Clona starter, install, branch e contratti | UI in demo per tutti |
| 20–140 min | Sviluppo parallelo | Auth/DB + RAG/landing separati |
| 140–210 min | Prima integrazione | login e CRUD live |
| 210–270 min | Bug fixing + fonti AI | test end-to-end |
| Ultima ora | **Freeze feature** e prova demo | niente refactor grandi |

## Integrazioni da decidere una sola volta

- **Ruoli:** `caregiver`, `professional`, `admin`. Il form pubblico crea caregiver soltanto.
- **Nomi delle colonne:** usare lo SQL corrente come contratto. No rinomina arbitraria.
- **API chat:** `{question}` → `{reply,sources[]}`.
- **API checkout:** `{plan:'pro_monthly'}` → `{url}`; solo Stripe test.
- **Dati:** nickname/relazione/attività generiche nell'MVP; dati sanitari reali fuori scope.

## Regola d'oro

Un percorso funzionante, sicuro nella sua portata e ben presentato conta più di molte schermate finte. Se manca tempo, taglia **pagamenti, marketplace, chat vettoriale**; non tagliare test d'accesso, navigazione e qualità della demo.

## UI v2 — allineamento con il redesign

Il frontend viene sostituito dal design minimal Healthcare × SaaS v2. Le pagine `src/pages/` appartengono al **team 1** anche quando usano API degli altri. Team 3 e 4 devono concordare qualsiasi modifica al markup di `CarmelinaPage.jsx` o `BillingPage.jsx` per evitare conflitti in merge. Vedi [`UI_DESIGN.md`](UI_DESIGN.md).
