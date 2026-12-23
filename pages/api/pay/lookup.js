// GET /api/pay/lookup?zakaNumber=0004&year=2026  -> { found, maskedName, paidMonths:[...], years }
// GET /api/pay/lookup?phone=0712345678           -> { matches:[{ zakaNumber, maskedName }] }
// Only a partly hidden name is returned, enough for someone to confirm they typed the right number.
import mongooseConnect from "@/lib/mongoose";
import { Zaka } from "@/models/Zaka";
import ZakaPayment from "@/models/ZakaPayment";
import { zakaVariants, normalizePhone, maskName, allowedYears, kenyaNow, tooManyHits, clientIp } from "@/lib/payZaka";

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  if (tooManyHits(`lookup:${clientIp(req)}`, 60, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many lookups. Please try again later.' });
  }
  try {
    await mongooseConnect();
    const nowYear = kenyaNow().year;
    const years = allowedYears(nowYear);

    if (req.query.phone) {
      const phone = normalizePhone(req.query.phone);
      if (!phone) return res.json({ matches: [] });
      const last9 = phone.slice(-9);
      const candidates = await Zaka.find({
        $or: [{ mobileNumber: { $regex: last9 } }, { mobileNumber2: { $regex: last9 } }],
      }).select('zakaNumber fullName mobileNumber mobileNumber2').limit(20).lean();
      const same = (n) => String(n || '').replace(/\D/g, '').slice(-9) === last9;
      const matches = candidates
        .filter((z) => same(z.mobileNumber) || same(z.mobileNumber2))
        .slice(0, 5)
        .map((z) => ({ zakaNumber: z.zakaNumber, maskedName: maskName(z.fullName) }));
      return res.json({ matches });
    }

    const zakaNumber = String(req.query.zakaNumber || '').trim();
    if (!zakaNumber || zakaNumber.length > 8 || !/^\d+$/.test(zakaNumber)) return res.json({ found: false, years });
    const members = await Zaka.find({ zakaNumber: { $in: zakaVariants(zakaNumber) } }).select('zakaNumber fullName').lean();
    if (members.length !== 1) return res.json({ found: false, years });
    const member = members[0];
    const year = years.includes(parseInt(req.query.year, 10)) ? parseInt(req.query.year, 10) : nowYear;
    const paid = await ZakaPayment.find({
      $or: [{ zakaMember: member._id }, { zakaNumber: { $in: zakaVariants(zakaNumber) } }],
      year,
    }).select('month').lean();
    return res.json({
      found: true,
      zakaNumber: member.zakaNumber,
      maskedName: maskName(member.fullName),
      paidMonths: [...new Set(paid.map((p) => p.month))],
      year,
      years,
    });
  } catch (e) {
    console.error('pay/lookup error:', e);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
