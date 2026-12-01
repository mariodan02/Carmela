# Carmela · Come inserire la nuova UI nel vostro branch

Questa versione sostituisce **l'interfaccia del vecchio starter** con il redesign minimal Healthcare × SaaS (ispirazione Apple). Non modifica i contratti di Supabase, gli endpoint AI o i pagamenti.

## Se state già lavorando in 4

**Usate `carmela-ui-v2-solo-frontend.zip`** per non sovrascrivere le modifiche degli altri. Il pacchetto contiene esclusivamente file del frontend, il favicon e le istruzioni UI.

1. Da terminale, nella root del repository già esistente:

   ```bash
   git status
   git fetch origin
   git switch feat/01-nuova-ui
   ```

   Se il branch non esiste ancora:

   ```bash
   git switch -c feat/01-nuova-ui origin/feat/carmela-mvp-base
   ```

2. Estraete lo ZIP; **copiate il suo contenuto nella root**, allo stesso livello di `package.json`, sostituendo i file con lo stesso nome. **Non copiate la cartella contenitore**, non eliminate `.git`.
3. Verificate le differenze:

   ```bash
   git diff --stat
   npm install
   npm run build
   npm test
   npm run dev
   ```

4. Testate le pagine mobile e desktop, poi:

   ```bash
   git add src index.html public docs/UI_DESIGN.md UI_UPDATE_GUIDE.md
   git commit -m "feat(ui): redesigned minimal Carmela experience"
   git push -u origin feat/01-nuova-ui
   ```

5. Create una Pull Request **verso `feat/carmela-mvp-base`** e comunicatelo al team. Non fate merge diretto su `main`.

## Se non avete iniziato a modificare il precedente starter

Usate `carmela-ui-v2-completo.zip`: contiene l'intero progetto già aggiornato, inclusi README, backend e database, che sono rimasti invariati rispetto al vecchio starter.

## Responsabilità e limiti

- TEAM 1 UI: `src/pages/`, `src/layout/`, `src/components/`, `src/styles.css`, `public/carmela-mark.svg`, `index.html`.
- TEAM 2: `src/context/`, `src/lib/supabase.js`, `supabase/`.
- TEAM 3: `api/chat.js`, `api/_data/`, `api/_lib/retrieval.js`.
- TEAM 4: `api/checkout.js`, `api/stripe-webhook.js`, `vercel.json`.

Se qualcuno modifica `CarmelinaPage.jsx` o `BillingPage.jsx`, coordinate il merge con il team UI. Queste pagine consumano già gli stessi contratti API, quindi normalmente non richiedono modifiche dei team 3 o 4.

**Per vedere i dati demo:** avviate `npm run dev`, aprite `http://localhost:5173`, cliccate **Accedi** → **Entra nella demo**. Senza configurazione Supabase non esistono login o AI reali; i dati e le risposte della demo sono simulati.

**La cifratura applicativa dei dati sanitari e il webhook Stripe non sono stati implementati.** Non caricate dati sanitari reali o raccogliete pagamenti veri.
