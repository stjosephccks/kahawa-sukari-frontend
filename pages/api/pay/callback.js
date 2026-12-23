// Safaricom calls this with the result of the prompt (paid, cancelled, wrong PIN...).
// It only updates the status the page is showing. The payment record comes from the paybill confirmation.
import mongooseConnect from "@/lib/mongoose";
import PayRequest from "@/models/PayRequest";
import { sendNoZakaThanks } from "@/lib/payNotify";

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  // Safaricom cannot sign the call, so the URL we gave it carries a secret
  if (!process.env.PAY_CALLBACK_SECRET || req.query.s !== process.env.PAY_CALLBACK_SECRET) { console.warn('[pay] callback rejected: wrong or missing secret'); return res.status(403).end(); }
  try {
    await mongooseConnect();
    const cb = req.body?.Body?.stkCallback;
    if (!cb?.CheckoutRequestID) return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    console.log(`[pay] callback ${cb.CheckoutRequestID}: ${cb.ResultCode} ${cb.ResultDesc}`);
    const items = Object.fromEntries((cb.CallbackMetadata?.Item || []).map((i) => [i.Name, i.Value]));
    const status = cb.ResultCode === 0 ? 'success' : cb.ResultCode === 1032 ? 'cancelled' : 'failed';
    const updated = await PayRequest.findOneAndUpdate(
      { checkoutRequestId: cb.CheckoutRequestID, status: { $in: ['pending', 'timeout'] } }, // a late answer still counts
      { status, resultDesc: String(cb.ResultDesc || '').slice(0, 200), ...(items.MpesaReceiptNumber && { mpesaReceipt: String(items.MpesaReceiptNumber) }) },
      { new: true }
    );
    if (updated && status === 'success') await sendNoZakaThanks(updated._id);
  } catch (e) {
    console.error('pay/callback error:', e);
  }
  return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
}
