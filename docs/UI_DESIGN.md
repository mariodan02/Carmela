# Carmela · UI v2 (Healthcare × SaaS × minimal Apple)

**Owner:** TEAM 1 — `feat/01-nuova-ui`  
**Obiettivo:** un caregiver deve sapere in 5 secondi cosa fare oggi, poter aggiungere un assistito e un'attività, e parlare con Carmelina. **Poche funzioni, ma funzionanti.**

## Linguaggio visivo

- Sfondo `#F7F8F6`, superfici bianche, testo `#25313A`, primario `#3F6572`, salvia tenue `#8FA99B`.
- Tipografia di sistema (Inter se presente, altrimenti `-apple-system`), gerarchia semplice, ampio respiro.
- Card con angoli da 18–26 px, bordi sottili, ombre appena percettibili.
- Pulsante primario unico per ogni schermata; nessun grafico o statistica ornamentale.
- Componenti base in `src/components/ui/`: `Brand`, `PageHeader`, `EmptyState`.
- Tutti gli elementi UI sono responsive; `src/styles.css` contiene design token e breakpoints (1160, 920, 700, 430 px).

## Informazioni per pagina

| Pagina | Scopo | Cosa NON fare |
|---|---|---|
| Landing | Spiegare in 10 secondi perché esiste Carmela | Contatori non verificabili, claim sanitari |
| Login | Login/registrazione/demo | Simulare autenticazione vera |
| Home | Attività di oggi, assistito prioritario, una CTA per Carmelina | KPI, grafici, duplicazioni |
| Assistiti | Soprannome e relazione + impegni collegati | Diagnosi, farmaci, documenti clinici non cifrati |
| Attività | Da fare, oggi, completate | Calendario complesso, notifiche inesistenti |
| Carmelina | Conversazione, fonti, avvisi sanitari | Risposte demo presentate come RAG reale |
| Supporto | Profili di esempio, ricerca minimale | Finti professionisti “verificati” o prenotabili |
| Carmela Pro | Spiegazione offerta e checkout solo test | Monetizzazione dichiarata attiva |

## Contratti che NON devono cambiare

- `App.jsx` gestisce `navigate(page)`, `onStart()`, `onBack()` e i page ID `dashboard`, `recipients`, `tasks`, `ai`, `professionals`, `billing`.
- `useAuth()` fornisce `user`, `isLiveMode`, `signIn`, `signUp`, `demoSignIn`, `signOut`.
- `useCareData()` fornisce `recipients`, `tasks`, `loading`, `error`, `addRecipient`, `addTask`, `toggleTask`.
- Chat reale: `POST /api/chat` con Bearer token e `{ question }`, risposta `{ reply, sources }`.
- Checkout: `POST /api/checkout` con Bearer token e `{plan: 'pro_monthly'}`; test-only.

## Divisione in parallelo senza conflitti

- **TEAM 1:** `src/styles.css`, `src/pages/*.jsx`, `src/layout/`, `src/components/`.
- **TEAM 2:** `src/context/`, `src/lib/supabase.js`, `supabase/`.
- **TEAM 3:** `api/chat.js`, `api/_lib/retrieval.js`, `api/_data/`; chiedere al TEAM 1 se serve modificare `CarmelinaPage.jsx`.
- **TEAM 4:** `api/checkout.js`, `api/stripe-webhook.js`, `vercel.json` e deploy; chiedere al TEAM 1 se serve modificare `BillingPage.jsx`.
- `src/App.jsx`, `README.md`, `.env.example`, `package.json` restano condivisi: chiedere prima.

## Demo consigliata (meno di 2 minuti)

1. Landing → Accedi → Entra nella demo.
2. Home: mostrare la giornata del caregiver.
3. Assistiti: aggiungere "Nonna" come soprannome e "Nonna" come relazione.
4. Attività: aggiungere "Ritirare documenti" e mostrarla in Home.
5. Carmelina: provare una domanda e **dichiarare** se la risposta è simulata oppure il RAG reale è effettivamente attivo.

**Privacy:** sono ammessi solo dati sintetici o non identificativi. Niente informazioni sanitarie reali. Lo stesso vale per il testo digitato nella chat.

## Verifiche prima della PR

```bash
npm install
npm run build
npm test
```

Verificare su desktop e mobile (almeno 390px). Controllare che menu, login, demo, aggiunta assistito, aggiunta attività, completamento task e chat funzionino. Se le dipendenze non sono installabili nell'ambiente, non dichiarare la build verificata.
