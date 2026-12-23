// M-Pesa Express (STK push) to a paybill, via Safaricom Daraja.
// Uses the same variables as the admin app:
//   MPESA_ENVIRONMENT (sandbox|production), and per church (PARISH or OUTSTATION)
//   MPESA_<CHURCH>_CONSUMER_KEY, _CONSUMER_SECRET, _PASSKEY, _PAYBILL
// New: PAY_CALLBACK_SECRET (required). PAY_CALLBACK_BASE_URL is optional: by default the
// callback address is this site's own address.
const { CHURCHES } = require('./payZaka');

const base = () => (process.env.MPESA_ENVIRONMENT === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');

function credentialsFor(church) {
  const k = CHURCHES[church].envKey;
  const c = {
    key: process.env[`MPESA_${k}_CONSUMER_KEY`],
    secret: process.env[`MPESA_${k}_CONSUMER_SECRET`],
    passkey: process.env[`MPESA_${k}_PASSKEY`],
    shortcode: process.env[`MPESA_${k}_PAYBILL`],
  };
  const placeholder = (v) => /^your_.*_here$/.test(v || '');
  return c.key && c.secret && c.passkey && c.shortcode && process.env.PAY_CALLBACK_SECRET &&
    ![c.key, c.secret, c.passkey].some(placeholder) ? c : null;
}

async function accessToken(c) {
  const r = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: 'Basic ' + Buffer.from(`${c.key}:${c.secret}`).toString('base64') },
  });
  if (!r.ok) throw new Error(`Daraja token ${r.status}`);
  return (await r.json()).access_token;
}

/** Sends the prompt to the payer's phone. Returns { checkoutRequestId, merchantRequestId }. */
/** Where Safaricom sends the result: this site's own address (our domain or a Vercel preview), unless overridden. */
function callbackBase(req) {
  const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').split(',')[0].trim().toLowerCase();
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(vercel\.app|stjosephchurchkahawasukari\.org)$/.test(host) || host === 'stjosephchurchkahawasukari.org') return `https://${host}`;
  if (process.env.PAY_CALLBACK_BASE_URL) return process.env.PAY_CALLBACK_BASE_URL.replace(/\/$/, '');
  throw new Error('no callback address');
}

async function stkPush(church, { phone, amount, accountReference, baseUrl }) {
  const c = credentialsFor(church);
  if (!c) throw new Error('not configured');
  const token = await accessToken(c);
  const ts = new Date(Date.now() + 3 * 3600 * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14); // Kenya time
  const r = await fetch(`${base()}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: c.shortcode,
      Password: Buffer.from(`${c.shortcode}${c.passkey}${ts}`).toString('base64'),
      Timestamp: ts,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: phone,
      PartyB: c.shortcode,
      PhoneNumber: phone,
      CallBackURL: `${baseUrl}/api/pay/callback?s=${encodeURIComponent(process.env.PAY_CALLBACK_SECRET)}`,
      AccountReference: accountReference,
      TransactionDesc: 'Zaka',
    }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || body.ResponseCode !== '0') throw new Error(body.errorMessage || body.ResponseDescription || `Daraja ${r.status}`);
  return { checkoutRequestId: body.CheckoutRequestID, merchantRequestId: body.MerchantRequestID };
}

/**
 * Asks Safaricom what happened to a prompt, in case its result call never reaches us.
 * Returns { state: 'pending' } or { state: 'success'|'cancelled'|'timeout'|'failed', desc }.
 */
async function stkQuery(church, checkoutRequestId) {
  const c = credentialsFor(church);
  if (!c) throw new Error('not configured');
  const token = await accessToken(c);
  const ts = new Date(Date.now() + 3 * 3600 * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const r = await fetch(`${base()}/mpesa/stkpushquery/v1/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: c.shortcode,
      Password: Buffer.from(`${c.shortcode}${c.passkey}${ts}`).toString('base64'),
      Timestamp: ts,
      CheckoutRequestID: checkoutRequestId,
    }),
  });
  const body = await r.json().catch(() => ({}));
  if (body.ResultCode === undefined) return { state: 'pending' }; // "still being processed"
  const code = Number(body.ResultCode);
  const desc = String(body.ResultDesc || '').slice(0, 200);
  return { state: code === 0 ? 'success' : code === 1032 ? 'cancelled' : code === 1037 ? 'timeout' : 'failed', desc, code };
}

module.exports = { credentialsFor, stkPush, stkQuery, callbackBase };
