# Carmela 🌿

> **Starter kit full-stack JavaScript** per costruire in quattro un MVP per caregiver familiari. Frontend **ridisegnato (UI v2 minimal healthcare)**, React + Vite; Supabase Auth/PostgreSQL; endpoint serverless Vercel; scheletro RAG e Stripe test.
>
> **Stato:** starter, non prodotto sanitario pronto per utenti reali. Non inserire mai dati clinici o identificativi reali.

## 0. Si parte qui (tutti e quattro)

**Prerequisiti:** Node.js 22 LTS aggiornato (almeno 22.22.1), npm, Git e GitHub. Facoltativi fino all'integrazione: un account Supabase, Vercel, API LLM, Stripe test.

```bash
# Da dentro la cartella carmela-starter-2026
npm ci
npm run hooks:install
cp .env.example .env.local
npm run dev
```

Apri **http://localhost:5173**. Non compilare le variabili: entra con **Esplora la demo con dati fittizi**. La demo è completamente in memoria, non salva dati clinici né invia richieste AI. Le modifiche spariscono al refresh o al logout.

**IMPORTANTE:** `npm run dev` avvia **solo il frontend**. Gli endpoint `/api/*` funzionano su Vercel, oppure con `npx vercel dev` (tipicamente http://localhost:3000), dopo la configurazione delle variabili. La chat demo invece funziona senza API.

## 1. Cosa esiste e cosa NO

| Funzione                 | Demo senza chiavi                | Supabase/Vercel configurati                         | Stato                                       |
| ------------------------ | -------------------------------- | --------------------------------------------------- | ------------------------------------------- |
| UI v2 minimal responsive | ✅                               | ✅                                                  | implementata, build da verificare in locale |
| Registrazione e login    | demo fittizia                    | Supabase Auth reale                                 | base funzionante, email da configurare      |
| Ruoli                    | caregiver fittizio               | paziente e caregiver, pro/admin gestiti dal backend | schema predisposto                          |
| Assistiti e attività     | memoria volatile                 | CRUD con RLS                                        | base funzionante                            |
| Chat Carmelina           | **risposte simulate dichiarate** | recupero testuale fonti + LLM (`/api/chat`)         | pipeline iniziale, da testare con chiavi    |
| Professionisti           | **profili inventati**            | elenco pubblico da collegare                        | solo visualizzazione                        |
| Stripe                   | non disponibile                  | checkout **TEST** per professionisti                | preparato, webhook NON implementato         |
| Cifratura clinica        | non disponibile                  | non disponibile                                     | **non implementata**                        |

**Mai chiamare “RAG” la chat DEMO**: è una simulazione. RAG reale = retrieval della documentazione + LLM eseguiti nel server. Non chiamare “pagamenti attivi” l'attuale Checkout senza il webhook.

## 2. Branch e pull request

Crea un branch temporaneo da `main` e apri una pull request verso `main`. Puntiamo ad almeno una review e ai controlli CI superati prima del merge. Trovi le istruzioni per Git, gli hook e Discord nella [guida per contribuire](CONTRIBUTING.md) e le assegnazioni nella [guida del team](docs/TEAM_GUIDE.md).

## 3. Assegnazioni immediate

| Persona             | Branch                    | File principali                                                                                                                     | Definizione di “finito”                                       |
| ------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1 — UI/UX           | `feat/01-nuova-ui`        | `src/pages/*`, `src/layout/*`, `src/components/*`, `src/styles.css`                                                                 | Layout bello e responsive; demo percorso utente completa      |
| 2 — Auth & Database | `feat/02-auth-db`         | `supabase/*`, `src/context/*`, `src/lib/supabase.js`                                                                                | 2 utenti separati, CRUD, RLS verificata                       |
| 3 — AI/RAG          | `feat/03-rag`             | `api/chat.js`, `api/_data/*`, `api/_lib/retrieval.js`, `api/chat.js` + `src/pages/CarmelinaPage.jsx` _solo previo coordinamento UI_ | API con fonti, senza risposte inventate su contenuti non noti |
| 4 — Deploy/Business | `feat/04-deploy-payments` | `api/checkout.js`, `api/stripe-webhook.js`, `vercel.json` (_BillingPage solo previo coordinamento UI_)                              | Vercel live e checkout test (se configurato), demo/pitch      |

**File condivisi da modificare solo con accordo:** `package.json`, `src/App.jsx`, `README.md`, `src/styles.css`, `.env.example`. **La persona UI controlla il markup di `src/pages/` per tutta la giornata:** AI e pagamenti lavorino prima sugli endpoint, poi integrino insieme alla persona UI.

Per il design v2, vedi [docs/UI_DESIGN.md](docs/UI_DESIGN.md).

## 4. Attivare il backend con Supabase (persona 2)

1. Crea un progetto Supabase e apri **SQL Editor**.
2. Esegui `supabase/schema.sql` (tutto lo schema in un file): incollalo nel SQL Editor e premi Run. È rieseguibile: su un database già configurato non cambia nulla. In fondo imposta nome e ruolo degli utenti di prova, se esistono.
3. Vai in **Connect** e recupera Project URL e **publishable key** (non secret/service-role key).
4. Scrivi in `.env.local`:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

5. In **Authentication**, configura email confirmation/redirect URL e Allowed URLs per localhost e produzione. Abilita **Confirm email** affinché l’indirizzo venga verificato prima di creare o aprire un invito.
6. Riavvia il server Vite. Con entrambe le variabili compilate la demo si **disattiva**, ed è disponibile il login reale.
7. Verifica l’isolamento con due caregiver e prova il collegamento con un account paziente. Il caregiver genera il codice in **Collegamenti** e lo invia in privato. Il paziente apre la richiesta con il codice, controlla il nome del caregiver e decide se approvare. Entrambi possono revocare il collegamento attivo.

**Sicurezza:** la publishable key nel browser non è un segreto; tutte le tabelle esposte hanno RLS. La service-role key e altre chiavi segrete vanno solo lato server. Il database iniziale **non contiene colonne per diagnosi/farmaci/referti**.

Documentazione ufficiale:

- [Supabase Auth React](https://supabase.com/docs/guides/auth/quickstarts/react)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

## 5. Attivare Carmelina RAG (persona 3)

Il server `api/chat.js` verifica il JWT Supabase, fa retrieval sulle tre **note dimostrative** in `api/_data/knowledge.js`, chiama la Responses API e restituisce `{ reply, sources }`.

In Vercel imposta `OPENAI_API_KEY` e `OPENAI_MODEL`. Localmente, per provare le API, puoi eseguire:

```bash
npx vercel dev
```

La funzione cerca per parole chiave; NON è ancora ricerca vettoriale. Il corpus è un **segnaposto editoriale** con link a siti istituzionali di base: va sostituito con pagine verificate, datate e specifiche prima della demo pubblica di contenuto. Non inviare dati identificativi/sanitari all'LLM. Aggiungere rate limiting e test di pertinenza prima dell'uso reale.

La versione senza Supabase non usa l'API: nella chat appare esplicitamente **risposta simulata**.

## 6. Checkout TEST (persona 4)

Servono, **solo sul server**:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PRICE_PRO_MONTHLY=price_...
PUBLIC_APP_URL=http://localhost:3000
```

`api/checkout.js` richiede un account con ruolo `professional` gestito lato database e **rifiuta chiavi live**. La pagina prezzi non inventa un importo; deve essere definito dal team commerciale.

**NON attivate realmente piani o vendite.** `api/stripe-webhook.js` restituisce volutamente 501: è il TODO della persona 4. Un redirect di successo non dimostra che un pagamento sia stato confermato. Da implementare: firma Stripe, webhook idempotente, gestione stati dell'abbonamento e reconciliation.

## 7. Deploy

- Importa il repository in Vercel e scegli `main` come branch di produzione.
- Framework: **Vite**. Build Command: `npm run build`, Output Directory: `dist`.
- Compila le variabili frontend e server in **Project Settings → Environment Variables**. Non copiarle nel repository.
- Controlla `/api/health`: deve rispondere `{ "status": "ok", ... }`.
- Esegui il percorso demo da mobile e desktop: login, assistito, attività, chat, professionisti.

## 8. Test e gestione del tempo

```bash
npm test                 # test del retrieval, senza rete
npm run build            # build frontend
npm run check            # test e build
npm run lint             # controlli ESLint
```

Ogni PR deve almeno avviarsi senza errori, passare i test e rispettare i contratti. Il coordinatore si riserva **almeno l'ultima ora** per demo e debugging; evitare merge a sorpresa.

## 9. Attenzione ai dati sensibili

Questo starter **non è idoneo a raccogliere dati sanitari reali**. Servono un'analisi privacy (inclusa gestione dei dati di persone assistite), progettazione di crittografia applicativa, segreti/key rotation, consenso o altra corretta base giuridica, controlli per i professionisti, gestione cancellazione/accesso, logging prudente, verifiche e test. Non dedurre conformità GDPR dall'uso di Supabase o HTTPS. Dettagli in [Sicurezza](docs/SECURITY.md).

## 10. Presentazione di 90 secondi

> “Maria, caregiver, ha tante cose da ricordare. Entra in Carmela, aggiunge il profilo fittizio di Antonio, registra un'attività, controlla il suo spazio e chiede a Carmelina dove trovare informazioni istituzionali. In un solo ambiente. Questa è la nostra prima prova funzionante: la prossima fase integra professionisti verificati e servizi.”

Per le attività e i prompt per AI: [TEAM_GUIDE](docs/TEAM_GUIDE.md), [Prompt per membri](docs/AI_PROMPTS.md), [Architettura](docs/ARCHITECTURE.md), [Script demo](docs/DEMO_SCRIPT.md).
