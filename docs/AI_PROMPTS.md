# Prompt da copiare negli strumenti AI del team

**Regola comune:** dai all'AI il contesto dei file assegnati, `README.md`, `docs/ARCHITECTURE.md` e `docs/SECURITY.md`. Chiedi patch minimali e test, non una riscrittura totale. Fai revisionare ogni modifica che tocca auth, RLS o pagamenti.

## Persona 1 — UI

> Lavora SOLO su `src/pages/LandingPage.jsx`, `DashboardPage.jsx`, `RecipientsPage.jsx` (stile), `TasksPage.jsx` (stile), `ProfessionalsPage.jsx`, `src/layout/*`, `src/components/*`, `src/styles.css`. Migliora il design moderno, accessibilità e responsive mobile del nuovo Carmela React/Vite. NON alterare firme di `useAuth`, `useCareData`, API né SQL. Mantieni messaggi trasparenti su dati fittizi, AI simulata e professionisti d'esempio. Mostrami i file modificati e come verificarli con npm run build.

## Persona 2 — Supabase

> Lavora SOLO su `supabase/schema.sql`, `src/context/AuthContext.jsx`, `src/context/CareDataContext.jsx`, `src/lib/supabase.js`, `api/_lib/auth.js`. Realizza e verifica autenticazione Supabase, CRUD e RLS multiutente. Gli utenti pubblici possono essere SOLO caregiver; il ruolo `professional`/`admin` non può essere assegnato dal browser, né modificato da un account normale. Due utenti non possono leggere o modificare dati reciproci. Il repository NON deve memorizzare dati sanitari reali. Proponi test concreti per tutte le policy e non toccare altri file senza accordo.

## Persona 3 — AI

> Lavora SOLO su `api/chat.js`, `api/_lib/retrieval.js`, `api/_data/knowledge.js`, `src/pages/CarmelinaPage.jsx`, `tests/retrieval.test.js`. Migliora Carmelina come RAG **source-grounded**, verifica sempre JWT lato server, non mettere OPENAI_API_KEY nel browser, non memorizzare conversazioni, non inventare diritti o informazioni cliniche. Usa 3–5 fonti pubbliche ufficiali e specifiche, cita l'URL realmente recuperato nella risposta; se una fonte non copre la domanda, dichiara che non sai. Gestisci timeout ed errori. Includi test per retrieval e fonti. Mantieni il contratto `{question}` → `{reply,sources[]}`.

## Persona 4 — Deploy/Stripe

> Lavora SOLO su `api/checkout.js`, `api/stripe-webhook.js`, `api/health.js`, `src/pages/BillingPage.jsx`, `vercel.json`, `docs/DEMO_SCRIPT.md`. Prepara il deploy Vercel React/Vite, test di `/api/health`, e solo se fattibile checkout Stripe **sk_test_** per professionisti autorizzati. Non considerare il redirect di successo prova di pagamento. Se implementi webhook, verifica firma su body raw, idempotenza, aggiorna subscription solo lato server, aggiungi test. Niente prezzi inventati o key live. Fornisci checklist di deploy e script di demo 90 secondi.

## Prompt per PR reviewer (coordinatore)

> Controlla questo PR per: compilazione, confini di file ownership, regressioni React, leakage di chiavi, auth non verificata, RLS bypassabile, accessi tra utenti, dichiarazioni false (demo ≠ reale), endpoint Stripe non sicuro, mancanza di fonti in AI. Riporta soltanto bug riproducibili e fix minimali. Non cambiare schema/API senza discutere l'impatto su tutti e quattro.
