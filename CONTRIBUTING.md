# Contribuire a Carmela (regole per lavorare in 4)

1. Branch `feat/NN-scope` creato da `feat/carmela-mvp-base`. I PR puntano **sempre** al branch base fino all'integrazione della giornata.
2. **Una persona = un'area principale**. Se serve modificare un file dell'altra persona, avvisarla e concordare l'interfaccia.
3. Commit brevi e chiari: `feat(auth): sign in`, `feat(ai): retrieval sources`, `fix(ui): mobile menu`.
4. No segreti, file `.env.local`, credenziali, dump di pazienti, nomi sanitari reali o dati di produzione nel repository.
5. Non cambiare schema SQL o struttura JSON delle API senza aggiornare `docs/ARCHITECTURE.md` e informare il team.
6. Prima di aprire il PR: `npm test && npm run build`, controlla browser desktop/mobile, sessione e logout.
7. Minimo **una review** dal coordinatore. Per errori bloccanti fate pairing invece di scrivere fix concorrenti.
8. Nessun force push sui branch condivisi. Non fare merge diretto su `main` per accelerare.
9. Se usi AI: allega nel PR quali file ha modificato e che cosa hai testato manualmente. Non accettare codice che aggira RLS.

## PR: breve descrizione

- Cosa è cambiato? 
- Come l'hai testato? 
- Quali TODO rimangono? 
- Hai toccato dati sensibili, auth o permessi? 

## Piccoli problemi noti

- Navigazione interna non conserva l'URL; si può sostituire con React Router in un secondo momento.
- Il dialog base non ha ancora focus trap completo (TODO UI).
- Demo in memoria e UI dei professionisti non sono funzionalità live.
- `/api/chat` non va testato con dati sanitari/personali reali.
