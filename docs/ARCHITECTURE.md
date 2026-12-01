# Architettura e contratti — fissare prima dei PR

## Schema

```mermaid
flowchart TD
  U[Utente nel browser] --> F[React + Vite]
  F --> A[Supabase Auth - JWT]
  F --> DB[(Supabase PostgreSQL - RLS)]
  F --> CHAT[/api/chat su Vercel]
  CHAT --> V[Verifica JWT con Supabase Auth]
  CHAT --> R[Retrieval documenti pubblici]
  R --> L[Responses API LLM]
  F --> PAY[/api/checkout]
  PAY --> P[Stripe Checkout TEST]
```

## Cartelle

```text
src/
  App.jsx                  App entry/navigation semplice (TEAM 1)
  pages/                   UI e schermi (TEAM 1; con owner funzionali)
  context/AuthContext.jsx  Auth Supabase (TEAM 2)
  context/CareDataContext  CRUD con RLS (TEAM 2)
  lib/demoData.js          SOLO dati fittizi (TEAM 1)
  lib/supabase.js          Client anon/publishable (TEAM 2)
  layout/, components/     Layout (TEAM 1)
  styles.css               Design tokens, responsività (TEAM 1)
api/
  chat.js                  RAG serverless (TEAM 3)
  _lib/retrieval.js        Recupero fonti (TEAM 3)
  _data/knowledge.js       Knowledge base pubblica (TEAM 3)
  _lib/auth.js             verifica JWT (TEAM 2 + TEAM 3)
  checkout.js              Stripe TEST (TEAM 4)
  stripe-webhook.js        501 TODO esplicito (TEAM 4)
  health.js                Smoke test Vercel (TEAM 4)
supabase/schema.sql        DB e policy, schema completo (TEAM 2)
```

## Contratti database

**profiles**: `{id (auth.users), full_name, role}`. `role` è un valore di backend: `caregiver` / `professional` / `admin` e la registrazione pubblica assegna sempre caregiver.

**care_recipients**: `{id, caregiver_id, nickname, relationship, created_at}`. Solo info generiche, niente cliniche. `caregiver_id` è la chiave di isolamento via RLS.

**care_tasks**: `{id, caregiver_id, recipient_id, title, due_at, done}`. FK composta a (recipient_id, caregiver_id) previene link a profili di altri utenti. Date API in ISO string, UI con `datetime-local`.

**professionals**: `{id, user_id, display_name, specialty, city, description, is_published}`. Solo published visibili. Scrittura admin/backend, non client. La pagina React è ancora sintetica.

**NON esiste una tabella health_records** per scelta di sicurezza. Implementarla solo quando la persona 2 prepara cifratura e governance dei dati.

## Contratti API

`GET /api/health` → HTTP 200 `{status:'ok', service:'carmela-api', version:'0.1.0'}`.

`POST /api/chat`

```json
{
  "question": "Dove trovo informazioni sulla Legge 104?"
}
```

Richiede header `Authorization: Bearer <JWT Supabase>`. Risposta:

```json
{
  "reply": "Testo generato basato sui documenti recuperati",
  "sources": [{"id":"inps-diritti","title":"Portale INPS — prestazioni e servizi","url":"https://www.inps.it/"}]
}
```

Errori: `401` auth mancante/invalida, `400` domanda troppo breve/lunga, `503` key mancante, `502` errore provider. Se non c'è una fonte pertinente, risponde senza chiamare il modello. NO archiviazione delle conversazioni.

`POST /api/checkout` con `{"plan":"pro_monthly"}`. Richiede JWT e ruolo professional server-verified. Risponde `{url:'https://checkout.stripe.com/...'}` soltanto con configurazione test valida. Non attiva un abbonamento.

`/api/stripe-webhook` → `501` TODO, intenzionale.

## Sicurezza della sessione

- Usare Supabase Auth per registrazione/login/logout e verifica del JWT nelle API.
- Ruoli privilegiati letti dal database (mai fidarsi del frontend o di `user_metadata.role`).
- L'accesso a assistiti e attività è deciso da PostgreSQL RLS, non da nascondere componenti UI.
- NO service role key nel browser.
- Per dati sanitari: NON usare i form correnti e non inviare informazioni personali all'AI.
