import Stripe from 'stripe';
import { authenticateRequest } from './_lib/auth.js';
import { onlyPost, parseBody, send } from './_lib/http.js';

// TEAM 4 — TEST checkout ONLY. NO subscription is activated by redirect.
// Required before public launch: verified webhooks, entitlement tables, reconciliation.
export default async function handler(req,res) {
  if (!onlyPost(req,res)) return;
  try {
    const { user,client } = await authenticateRequest(req);
    if (parseBody(req).plan !== 'pro_monthly') return send(res,400,{error:'Piano sconosciuto.'});
    const {data:profile,error:dbError} = await client.from('profiles').select('role').eq('id',user.id).single();
    if (dbError || profile?.role !== 'professional') return send(res,403,{error:'Operazione riservata ai professionisti autorizzati.'});
    const key=process.env.STRIPE_SECRET_KEY;
    const price=process.env.STRIPE_PRICE_PRO_MONTHLY;
    const appUrl=process.env.PUBLIC_APP_URL;
    if (!key || !price || !appUrl) return send(res,503,{error:'Stripe non configurato. Vedi README.'});
    if (!key.startsWith('sk_test_')) return send(res,503,{error:'Questo MVP consente solo chiavi Stripe TEST.'});
    if (!/^https?:\/\//.test(appUrl)) return send(res,503,{error:'PUBLIC_APP_URL non valido.'});
    const stripe=new Stripe(key);
    const session=await stripe.checkout.sessions.create({
      mode:'subscription', line_items:[{price,quantity:1}],
      client_reference_id:user.id, customer_email:user.email,
      success_url:`${appUrl.replace(/\/$/,'')}/?checkout=success`,
      cancel_url:`${appUrl.replace(/\/$/,'')}/?checkout=cancel`,
      metadata:{carmela_user_id:user.id,plan:'pro_monthly'},
    });
    return send(res,200,{url:session.url});
  } catch (e) {return send(res,e.status || 500,{error:e.status?e.message:'Impossibile creare il checkout.'});}
}
