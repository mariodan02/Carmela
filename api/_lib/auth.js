import { createClient } from '@supabase/supabase-js';

// TEAM 2 + TEAM 3 — Security boundary: verify the caller's JWT with Supabase Auth.
// Never trust a userId/role submitted by the browser or a decoded-but-unverified JWT.
export async function authenticateRequest(req) {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Object.assign(new Error('Autenticazione server non configurata'), { status: 503 });
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) throw Object.assign(new Error('Effettua il login per continuare'), { status: 401 });
  const token = match[1];
  const client = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error } = await client.auth.getUser(token);
  if (error || !user) throw Object.assign(new Error('Sessione non valida o scaduta'), { status: 401 });
  return { client, user };
}
