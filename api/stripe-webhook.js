import { send } from './_lib/http.js';

// TEAM 4 — DELIBERATELY NOT IMPLEMENTED. Do not enable paid features by trusting URL query params.
// TODO: verify Stripe-Signature using raw HTTP body and STRIPE_WEBHOOK_SECRET.
// TODO: handle checkout.session.completed, customer.subscription.updated/deleted and payment failure.
// TODO: idempotency, ledger reconciliation and restricted server-side DB writes.
export default function handler(_req, res) {
  return send(res, 501, { error: 'Webhook non implementato. MVP non abilitato alla vendita.' });
}
