# Carmela — START HERE (lettura: 2 minuti)

**Obiettivo:** in 4, chiudere un flusso funzionante caregiver → assistito → attività → Carmelina con fonti. I pagamenti sono facoltativi e SOLO test; dati medici reali vietati in questo prototipo.

## Avvio in locale

```bash
npm ci
npm run hooks:install
cp .env.example .env.local
npm run dev
```

Apri http://localhost:5173 → **Accedi** → **Entra nella demo**. La demo non richiede chiavi.

## Branch Git

1. Crea un branch temporaneo da `main`, per esempio `feat/nuova-ui`.
2. Esegui `npm run lint` e `npm run check`, poi apri una pull request verso `main`.
3. Compila il template e chiedi una review. I dettagli sono nella [guida per contribuire](CONTRIBUTING.md).

## Chi fa cosa

| 01 UI                                  | 02 Auth/DB                     | 03 AI                              | 04 Deploy/Pagamenti                                       |
| -------------------------------------- | ------------------------------ | ---------------------------------- | --------------------------------------------------------- |
| `src/pages/` e `styles.css`            | `src/context/` e `supabase/`   | `api/chat.js` e `api/_data/`       | `api/checkout.js`, `api/stripe-webhook.js`, `vercel.json` |
| UI v2 responsive, landing, flusso demo | Supabase, JWT, RLS multiutente | retrieval + fonti verificate + LLM | URL pubblico, test, pitch, Stripe TEST se avanza tempo    |

## Stop prima di toccare file comuni

`package.json`, `src/App.jsx`, `.env.example` e i contratti di `docs/ARCHITECTURE.md` richiedono accordo del team.

## File importanti

- **[README.md](README.md)**: guida completa, setup Supabase e Vercel.
- **[docs/TEAM_GUIDE.md](docs/TEAM_GUIDE.md)**: mansioni e checklist con criteri di completamento.
- **[docs/AI_PROMPTS.md](docs/AI_PROMPTS.md)**: quattro prompt pronti per AI coding.
- **[docs/SECURITY.md](docs/SECURITY.md)**: cosa è e cosa NON è sicuro.
- **[docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)**: pitch di 90 secondi.

**Regola:** non dichiarare “funzionante” un pagamento senza webhook, non dichiarare “RAG” la risposta simulata, non dichiarare “cifrati” dati che non lo sono.

## UI v2 — regole di integrazione

È incluso il redesign Healthcare × SaaS minimal. Tutta la UI è in `src/pages/`, `src/layout/`, `src/components/ui/` e `src/styles.css`. Chi lavora alle API (team 3 e 4) **non riscriva il JSX** durante l’integrazione: concordi le modifiche con il team 1. Vedi [UI Design](docs/UI_DESIGN.md).
