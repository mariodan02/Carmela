import { send } from './_lib/http.js';

// TEAM 4 — Deployment smoke test, no personal data/secrets exposed.
export default function handler(req,res) {
  if (req.method !== 'GET') return send(res,405,{error:'Metodo non consentito'});
  return send(res,200,{status:'ok',service:'carmela-api',version:'0.1.0'});
}
