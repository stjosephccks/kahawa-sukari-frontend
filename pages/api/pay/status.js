// GET /api/pay/status?id=<id>  -> { status, mock, receipt?, message? }
import mongoose from "mongoose";
import mongooseConnect from "@/lib/mongoose";
import PayRequest from "@/models/PayRequest";
import { stkQuery } from "@/lib/daraja";
import { sendNoZakaThanks } from "@/lib/payNotify";

const TIMEOUT_MS = 120 * 1000;
const MOCK_PAYS_AFTER_MS = 6 * 1000;

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  try {
    const id = String(req.query.id || '');
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Not found' });
    await mongooseConnect();
    let r = await PayRequest.findById(id);
    if (!r) return res.status(404).json({ error: 'Not found' });
    const age = Date.now() - new Date(r.createdAt).getTime();
    if (r.status === 'pending') {
      if (r.mock && age > MOCK_PAYS_AFTER_MS) {
        r.status = 'success'; r.mpesaReceipt = `TEST${String(r._id).slice(-6).toUpperCase()}`; r.resultDesc = 'Test mode - no money moved';
        await r.save();
      } else if (!r.mock && r.checkoutRequestId && age > 15 * 1000 && (!r.lastQueriedAt || Date.now() - r.lastQueriedAt.getTime() > 8 * 1000)) {
        // The result call may never arrive: ask Safaricom directly
        await PayRequest.updateOne({ _id: r._id }, { lastQueriedAt: new Date() });
        try {
          const q = await stkQuery(r.church, r.checkoutRequestId);
          console.log(`[pay] query ${r.accountReference}: ${q.state} ${q.code ?? ''} ${q.desc || ''}`);
          if (q.state !== 'pending') {
            r = await PayRequest.findOneAndUpdate({ _id: r._id, status: { $in: ['pending', 'timeout'] } }, { status: q.state, resultDesc: q.desc }, { new: true }) || r;
            if (r.status === 'success') await sendNoZakaThanks(r._id);
          }
        } catch (e) { console.error('[pay] query failed:', e.message); }
      }
      if (r.status === 'pending' && !r.mock && age > TIMEOUT_MS) {
        r.status = 'timeout'; r.resultDesc = 'No answer from the phone';
        await r.updateOne({ status: 'timeout', resultDesc: r.resultDesc });
      }
    }
    const message = { cancelled: 'You cancelled the payment on your phone.', failed: r.resultDesc || 'The payment did not go through.', timeout: null }[r.status];
    return res.json({ status: r.status, mock: r.mock, receipt: r.mpesaReceipt || null, total: r.totalAmount, reference: r.accountReference, message: message || null });
  } catch (e) {
    console.error('pay/status error:', e);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
