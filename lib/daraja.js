// M-Pesa Express (STK push) to a paybill, via Safaricom Daraja.
// Per church: MPESA_STK_<PARISH|WENDANI>_KEY, _SECRET, _PASSKEY, _SHORTCODE
// Shared:     MPESA_STK_ENV (sandbox|production), PAY_CALLBACK_BASE_URL, PAY_CALLBACK_SECRET
const { CHURCHES } = require('./payZaka');

const base = () => (process.env.MPESA_STK_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');

function credentialsFor(church) {
  const k = CHURCHES[church].envKey;
  const c = {
    key: process.env[`MPESA_STK_${k}_KEY`],
    secret: process.env[`MPESA_STK_${k}_SECRET`],
    passkey: process.env[`MPESA_STK_${k}_PASSKEY`],
    shortcode: process.env[`MPESA_STK_${k}_SHORTCODE`],
  };
  return c.key && c.secret && c.passkey && c.shortcode && process.env.PAY_CALLBACK_BASE_URL && process.env.PAY_CALLBACK_SECRET ? c : null;
}

async function accessToken(c) {
  const r = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: 'Basic ' + Buffer.from(`${c.key}:${c.secret}`).toString('base64') },
  });
  if (!r.ok) throw new Error(`Daraja token ${r.status}`);
  return (await r.json()).access_token;
}

/** Sends the prompt to the payer's phone. Returns { checkoutRequestId, merchantRequestId }. */
async function stkPush(church, { phone, amount, accountReference }) {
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
      CallBackURL: `${process.env.PAY_CALLBACK_BASE_URL.replace(/\/$/, '')}/api/pay/callback?s=${encodeURIComponent(process.env.PAY_CALLBACK_SECRET)}`,
      AccountReference: accountReference,
      TransactionDesc: 'Zaka',
    }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || body.ResponseCode !== '0') throw new Error(body.errorMessage || body.ResponseDescription || `Daraja ${r.status}`);
  return { checkoutRequestId: body.CheckoutRequestID, merchantRequestId: body.MerchantRequestID };
}

module.exports = { credentialsFor, stkPush };
