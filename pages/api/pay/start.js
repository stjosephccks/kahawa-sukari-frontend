// POST /api/pay/start  { church, zakaNumber, year, months:[...], amountPerMonth, phone }
//   or, for someone with no zaka number yet:  { church, noZaka: true, fullName, amountPerMonth (the amount), phone }
// Sends the M-Pesa prompt to `phone`. The payment itself is recorded by the existing paybill
// confirmation (the account reference carries the zaka number and months). Nothing is recorded here.
import mongooseConnect from "@/lib/mongoose";
import { Zaka } from "@/models/Zaka";
import PayRequest from "@/models/PayRequest";
import { CHURCHES, MONTHS, MIN_PER_MONTH, MAX_TOTAL, allowedYears, kenyaNow, zakaVariants, normalizePhone, buildAccountReference, tooManyHits, clientIp } from "@/lib/payZaka";
import { credentialsFor, stkPush, callbackBase } from "@/lib/daraja";

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  const ip = clientIp(req);
  try {
    const { church, zakaNumber, year, months, amountPerMonth, phone, noZaka, fullName } = req.body || {};
    const name = String(fullName || '').replace(/\s+/g, ' ').trim();
    if (noZaka && (name.length < 3 || name.length > 60)) return res.status(400).json({ error: 'Enter your full name.' });
    if (!CHURCHES[church]) return res.status(400).json({ error: 'Choose your church.' });
    const nowYear = kenyaNow().year;
    if (!noZaka && !allowedYears(nowYear).includes(parseInt(year, 10))) return res.status(400).json({ error: 'That year is not available for online payment.' });
    if (!noZaka && (!Array.isArray(months) || !months.length || months.some((m) => !MONTHS.includes(m)))) return res.status(400).json({ error: 'Choose at least one month.' });
    const perMonth = Number(amountPerMonth);
    if (!Number.isInteger(perMonth) || perMonth < MIN_PER_MONTH) return res.status(400).json({ error: `The amount for each month must be a whole number, at least KES ${MIN_PER_MONTH}.` });
    const total = noZaka ? perMonth : perMonth * new Set(months).size;
    if (total > MAX_TOTAL) return res.status(400).json({ error: `M-Pesa allows at most KES ${MAX_TOTAL.toLocaleString()} in one payment.` });
    const msisdn = normalizePhone(phone);
    if (!msisdn) return res.status(400).json({ error: 'Enter a valid M-Pesa number, for example 0712 345 678.' });

    const live = !!credentialsFor(church);
    const isProduction = process.env.VERCEL_ENV === 'production';
    if (!live && isProduction) return res.status(503).json({ error: 'Online payment is not switched on yet. Please pay by paybill for now.' });

    await mongooseConnect();
    const hourAgo = new Date(Date.now() - 3600 * 1000);
    if (await PayRequest.countDocuments({ phone: msisdn, createdAt: { $gt: hourAgo } }) >= 12 ||
        await PayRequest.countDocuments({ ip, createdAt: { $gt: hourAgo } }) >= 30) {
      return res.status(429).json({ error: 'Too many payment attempts. Please wait a while and try again.' });
    }

    let member = null, cleanMonths = [], accountReference;
    if (noZaka) {
      // No zaka number yet: the payment goes to the paybill as "NEW ZAKA" and shows in Unmatched M-Pesa for the office to sort out
      accountReference = 'NEW ZAKA';
    } else {
      const members = await Zaka.find({ zakaNumber: { $in: zakaVariants(String(zakaNumber || '')) } }).select('zakaNumber fullName').lean();
      if (members.length !== 1) return res.status(404).json({ error: 'We could not find that zaka number. Please check it.' });
      member = members[0];
      cleanMonths = [...new Set(months)];
      try { accountReference = buildAccountReference(member.zakaNumber, cleanMonths, parseInt(year, 10), nowYear); }
      catch (e) { return res.status(400).json({ error: e.message }); }
    }
    const who = noZaka ? { zakaNumber: 'NONE', memberName: name } : { zakaNumber: member.zakaNumber, memberName: member.fullName };

    // The same prompt twice in a row (double tap): hand back the first one
    const recent = await PayRequest.findOne({ ...who, phone: msisdn, status: 'pending', totalAmount: total, accountReference, createdAt: { $gt: new Date(Date.now() - 90 * 1000) } });
    if (recent) return res.json({ id: String(recent._id), mock: recent.mock, accountReference: recent.accountReference, total });

    const doc = await PayRequest.create({
      ...who, church, months: cleanMonths, year: noZaka ? nowYear : parseInt(year, 10),
      amountPerMonth: perMonth, totalAmount: total, phone: msisdn, accountReference, mock: !live, ip,
    });
    if (live) {
      try {
        const r = await stkPush(church, { phone: msisdn, amount: total, accountReference, baseUrl: callbackBase(req) });
        await PayRequest.updateOne({ _id: doc._id }, { checkoutRequestId: r.checkoutRequestId, merchantRequestId: r.merchantRequestId });
      } catch (e) {
        console.error('STK push failed:', e.message);
        await PayRequest.updateOne({ _id: doc._id }, { status: 'failed', resultDesc: String(e.message).slice(0, 200) });
        return res.status(502).json({ error: 'We could not send the M-Pesa prompt. Please try again, or pay by paybill.' });
      }
    }
    return res.json({ id: String(doc._id), mock: !live, accountReference, total });
  } catch (e) {
    console.error('pay/start error:', e);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
