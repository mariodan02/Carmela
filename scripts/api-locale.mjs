// TEAM 3 — API in locale senza Vercel: esegue le funzioni di api/ come farebbe Vercel.
//
// Uso (in un secondo terminale, accanto a `npm run dev`):
//   npm run dev:api
// Legge .env.local (Supabase, LLM_*, EMBED_*). Vite inoltra /api qui (vite.config.js).
// Il login è quello vero: api/_lib/auth.js verifica il JWT su Supabase.
// Ascolta solo su 127.0.0.1: non è raggiungibile da altri dispositivi della rete.

import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PORTA = Number(process.env.API_PORT) || 3001;
const CARTELLA = join(process.cwd(), 'api');

// Solo nomi semplici ("chat", "health"): niente percorsi verso altri file, e niente
// moduli interni (api/_lib, api/_data), che come su Vercel non sono funzioni.
const NOME = /^[a-z0-9][a-z0-9-]*$/;

createServer(async (req, res) => {
  res.status = (codice) => { res.statusCode = codice; return res; };
  res.json = (oggetto) => {
    if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(oggetto));
    return res;
  };
  const nome = new URL(req.url, 'http://localhost').pathname.replace(/^\/api\//, '');
  const file = join(CARTELLA, `${nome}.js`);
  if (!NOME.test(nome) || !existsSync(file)) return res.status(404).json({ error: 'Funzione non trovata' });
  let corpo = '';
  for await (const pezzo of req) corpo += pezzo;
  req.body = corpo;
  try {
    const { default: handler } = await import(pathToFileURL(file).href);
    await handler(req, res);
  } catch (e) {
    console.error(`[api-locale] ${nome}:`, e);
    if (!res.writableEnded) res.status(500).json({ error: 'Errore del server locale.' });
  }
}).listen(PORTA, '127.0.0.1', () => {
  console.log(`API locali su http://127.0.0.1:${PORTA}/api/* (Vite le inoltra da /api)`);
  if (!process.env.VITE_SUPABASE_URL) console.warn('attenzione: VITE_SUPABASE_URL mancante in .env.local: /api/chat risponderà 503');
  if (!process.env.LLM_API_KEY) console.warn('attenzione: LLM_API_KEY mancante in .env.local: Carmelina risponderà 503');
});
