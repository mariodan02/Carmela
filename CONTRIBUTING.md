# Contribuire a Carmela

## Configurazione nel repository

### Installare gli hook Git

Usa Node.js 22 LTS aggiornato (almeno 22.22.1). Dalla radice del clone esegui questi comandi una volta.

```bash
npm ci
npm run hooks:install
```

`pre-commit` applica Prettier ed ESLint ai file JavaScript e JSX in staging. Prettier formatta anche CSS, HTML, JSON, Markdown e YAML. `commit-msg` verifica il messaggio con Commitlint.

### Creare un branch e aprire una pull request

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/dashboard-caregiver
```

Usa `feat/nome-funzionalita`, `fix/nome-problema`, `refactor/nome-componente` o `docs/nome-documentazione`. Mantieni `main` come branch di integrazione e cancella i branch temporanei dopo il merge.

Scrivi l'oggetto del commit come `tipo: descrizione`, oppure `tipo(ambito): descrizione` se l'ambito aiuta a orientarsi. I tipi includono `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `style`, `perf` e `ci`.

```text
feat: add caregiver dashboard
fix: resolve authentication issue
docs: update README
```

Esegui `npm run lint` e `npm run check` per lint, test e build. Per controllare il formato di un file specifico, usa `npm run format:check -- src/App.jsx`, indicando il percorso del file modificato.

```bash
git add src/App.jsx
git commit -m "feat: add caregiver dashboard"
git push -u origin feat/dashboard-caregiver
```

Su GitHub apri una pull request con base `main`, compila il template e chiedi una review.

La CI verifica il formato dei file modificati nella PR o nel push e applica ESLint all'intero codice sorgente, salvo i file generati. Esegue anche i test e la build. Le notifiche Discord coprono le PR aperte o integrate su `main` e i fallimenti della CI dopo un push su `main`. I messaggi riportano l'evento e il link, con le menzioni disabilitate.

### Lavorare nel team

- Concorda l'interfaccia con chi gestisce un'altra area prima di intervenire sui suoi file. Per problemi bloccanti, valuta il pairing.
- Aggiorna `docs/ARCHITECTURE.md` e informa il team se cambi lo schema SQL o i contratti JSON delle API.
- Per le modifiche alla UI, verifica dove pertinente browser desktop e mobile, sessione e logout.
- Usa dati fittizi nei test, nei log e negli screenshot. Tieni credenziali e dati di produzione fuori dal repository e dalle notifiche.
- Se usi AI, indica nella PR i file modificati e le verifiche manuali. Mantieni i controlli RLS.

## Impostazioni manuali su GitHub e Discord

### Proteggere `main`

1. Verifica che `main` sia il branch predefinito e attendi la prima esecuzione del workflow `CI`.
2. Nel repository GitHub, vai a **Settings → Branches → Add branch protection rule** e imposta `main` come **Branch name pattern**.
3. Attiva **Require a pull request before merging**, poi **Require approvals** e imposta almeno `1` approvazione.
4. Attiva **Require status checks to pass before merging** e seleziona il job **Controlli** del workflow **CI**.
5. Attiva **Do not allow bypassing the above settings** per applicare la regola anche agli amministratori. Lascia disattivati i force push su `main` e salva la regola.

[Guida GitHub alla protezione dei branch](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)

### Attivare Discord

1. In Discord apri **Impostazioni del server → Integrazioni → Webhook**, creane uno nel canale scelto e copia l'URL. [Guida Discord ai webhook](https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks)
2. Nel repository GitHub, vai a **Settings → Environments** e crea l'ambiente `discord-notifications`.
3. In **Deployment branches and tags**, scegli **Selected branches and tags** e aggiungi una regola di tipo **Branch** per `main`. [Guida GitHub agli ambienti](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
4. In **Environment secrets**, crea `DISCORD_WEBHOOK_URL` con l'URL copiato. Salvalo soltanto in questo ambiente, così il job CI delle PR resta privo di accesso al secret.
5. Quando i workflow sono su `main`, apri una PR verso `main` e verifica il messaggio nel canale. L'invio è facoltativo e la CI funziona anche con il secret assente.

## Problemi noti del prototipo

- Navigazione interna non conserva l'URL; si può sostituire con React Router in un secondo momento.
- Il dialog base non ha ancora focus trap completo (TODO UI).
- Demo in memoria e UI dei professionisti non sono funzionalità live.
- `/api/chat` non va testato con dati sanitari/personali reali.
