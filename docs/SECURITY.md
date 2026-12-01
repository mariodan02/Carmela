# Sicurezza, privacy e limiti del prototipo

> Nota: checklist tecnica preliminare, non parere legale. Carmela affronta un dominio che può coinvolgere **dati sanitari**, che richiedono protezione particolarmente rigorosa. La demo iniziale non è idonea a trattarli.

## Già presente nel codice

- Supabase Auth per registrazione/login; sessione JWT gestita dalla libreria.
- Autorizzazione record a livello di database: RLS basata su `my_recipient_ids(livello)` (proprietario del profilo — il paziente, o il caregiver per chi non ha un account —, cerchio con permesso `lettura`/`terapie`/`completo`; il caregiver collegato a un paziente è nel cerchio con `completo`); FK composte `(recipient_id, caregiver_id)` e `caregiver_id` impostato dal database.
- Il trigger di registrazione assegna `patient` o `caregiver`. I ruoli privilegiati sono assegnati tramite operazioni amministrative.
- Collegamento paziente e cerchio familiare per email: la richiesta va all’account con email confermata e ruolo giusto, e l’accesso parte solo quando il destinatario accetta; si revoca in ogni momento. Le ricerche per email sono limitate a 20 l’ora per account, contro la scoperta di chi è iscritto. Le funzioni del database controllano ruolo, identità e stato.
- L’approvazione rende visibile il nome di profilo alle due parti fino alla revoca. Il database registra i tempi di creazione, decisione e chiusura.
- Registro firmato dal database: account, nome e ora di chi segna una voce li scrive un trigger, non il browser; “svolto da” resta un’indicazione dichiarata.
- Concessioni di update sui profili limitate alla colonna `full_name`, non `role`.
- Check lato server del JWT prima di `/api/chat` e `/api/checkout`.
- Segreti lato server. `.env.local` ignorato da Git; `VITE_` è pubblico.
- Nessuna tabella dati clinici; demo senza storage durevole.
- Stripe checkout limitato a chiave `sk_test_`, e webhook non attivo.

## Prima di salvare dati sanitari reali (NON farlo oggi)

1. Definire ruoli, titolarità e autorizzazioni per il caregiver, l'assistito, il professionista e le eventuali deleghe; documentare base giuridica appropriata (GDPR artt. 6 e 9), informative, diritti e retention.
2. Condurre verifica privacy/compliance e valutare DPIA; definire responsabili del trattamento e accordi con i fornitori.
3. Progettare **crittografia applicativa** (es. AES-256-GCM lato server), con chiavi in secret manager, rotazione, piano backup/recovery. Non chiamare “cifrati” i dati solo perché c'è HTTPS.
4. Separare metadati generici e contenuti clinici cifrati; idealmente impiegare uno schema privato non esposto direttamente al browser. Il server deve verificare proprietà e autorizzazioni prima di decifrare.
5. Aggiungere controlli accessi a livello di record e colonna, audit minimo e privacy-safe; niente log contenenti note cliniche, prompt o token.
6. Verificare che ogni provider AI consenta e contrattualizzi l'uso dei dati secondo requisiti applicabili; minimizzare/inibire informazioni personali nei prompt. Il prototipo oggi avverte di **non inserirli**.
7. Consentire eliminazione/esportazione dati e gestire incident response, accesso/revoca, retention. Testare la revoca delle sessioni.
8. Threat modeling + test automatici: IDOR, bypass RLS, escalation role, input validation, XSS, rate limit, webhooks, CSRF pertinente al flusso.

## Test manuale indispensabile di isolamento

- Crea **Utente A** e **Utente B** con due email diverse nel Supabase di test.
- A crea l'assistito A1; B crea l'assistito B1. Ognuno visualizza soltanto i propri.
- Con la sessione di B, prova una `select` per ID A1 → deve risultare **nessuna riga**.
- Con la sessione di B prova ad aggiornare A1 → deve aggiornare **zero righe**.
- Con la sessione di B prova a inserire un `care_tasks` collegato all'ID A1 → deve fallire grazie a RLS / FK composta.
- Con B prova a aggiornare `profiles.role='admin'` → deve essere **negato** (grant a colonne).
- Verifica che il logout e login dell'altro account cancellino dalla UI i dati del precedente.

## Segreti

| Variabile | Dove | Visibile nel browser? |
|---|---|---|
| `VITE_SUPABASE_URL` | Vite/Vercel | sì |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Vite/Vercel | sì; RLS obbligatoria |
| `OPENAI_API_KEY` | Vercel Functions | **no** |
| `STRIPE_SECRET_KEY` | Vercel Functions | **no** |
| `SUPABASE_SERVICE_ROLE_KEY` | solo server, se futuro | **no**, mai in Git |
| `HEALTH_ENCRYPTION_KEY_BASE64` | solo server, se futuro | **no**, mai in Git |

## Fonti tecniche di riferimento

- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/auth
- https://www.garanteprivacy.it/
- https://eur-lex.europa.eu/eli/reg/2016/679/oj
