// Shared helpers for the /pay page (pay zaka by M-Pesa prompt).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Which paybill each church uses. Credentials come from environment variables:
//   MPESA_<KEY>_CONSUMER_KEY / _CONSUMER_SECRET / _PASSKEY / _PAYBILL  (same names the admin app uses)
const CHURCHES = {
  parish: { name: 'St. Joseph, Kahawa Sukari', paybill: '527517', envKey: 'PARISH' },
  wendani: { name: 'St. John Paul II, Kahawa Wendani', paybill: '4748101', envKey: 'OUTSTATION' },
};

const MIN_PER_MONTH = 10;
const MAX_TOTAL = 250000; // M-Pesa limit for one transaction

/** Years the form offers. Other years need the 2-digit-year matching fix to be live: PAY_ALLOW_OTHER_YEARS=true. */
function allowedYears(nowYear) {
  return process.env.PAY_ALLOW_OTHER_YEARS === 'true' ? [nowYear, nowYear - 1] : [nowYear];
}

/** Current month/year in Kenya time (the server runs on UTC). */
function kenyaNow(date = new Date()) {
  const k = new Date(date.getTime() + 3 * 3600 * 1000);
  return { monthIndex: k.getUTCMonth(), year: k.getUTCFullYear() };
}

/** "004" / "04" / "4" / "0004" all find the same member. */
function zakaVariants(z) {
  const t = String(z).trim();
  const u = t.replace(/^0+/, '') || '0';
  return [...new Set([t, u, u.padStart(3, '0'), u.padStart(4, '0')])];
}

/** 0712345678, +254712345678, 712345678, 254112345678 -> 254712345678, or null. */
function normalizePhone(input) {
  const d = String(input || '').replace(/[^\d]/g, '');
  const m = /^(?:254|0)?([71]\d{8})$/.exec(d);
  return m ? `254${m[1]}` : null;
}

/** Name shown to confirm who is being paid for, without giving it away: "Ja*** K***". */
function maskName(fullName) {
  const words = String(fullName || '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/[^A-Za-z']+/)
    .filter((w) => w.length > 1 && !/^(mr|mrs|dr|and|fr|sr|rev|family)$/i.test(w));
  if (!words.length) return 'Zaka member';
  const cap = (w) => w[0].toUpperCase() + w.slice(1).toLowerCase();
  return words
    .slice(0, 3)
    .map((w, i) => (i === 0 ? cap(w).slice(0, 2) : cap(w).slice(0, 1)) + '***')
    .join(' ');
}

/**
 * The M-Pesa account reference (12 characters at most) that carries the zaka number and
 * months, in the form the automatic payment matching already understands:
 *   "0004 Dec", "3314 Oct-Dec", "3314 Jan,Mar", "0004 Dec 25" (year only when not this year).
 * Throws if it cannot fit - the person is asked to pay in two payments.
 */
function buildAccountReference(zakaNumber, monthNames, year, nowYear) {
  const idx = [...new Set(monthNames.map((m) => MONTHS.indexOf(m)))].sort((a, b) => a - b);
  if (!idx.length || idx.includes(-1)) throw new Error('Choose at least one month.');
  const runs = [];
  for (const i of idx) {
    const last = runs[runs.length - 1];
    if (last && i === last[1] + 1) last[1] = i; else runs.push([i, i]);
  }
  const part = runs.map(([a, b]) => (a === b ? ABBR[a] : `${ABBR[a]}-${ABBR[b]}`)).join(',');
  // Another year is a 2-digit year ("Dec 25"): the matching reads it after a month name.
  const ref = `${zakaNumber} ${part}${year !== nowYear ? ` ${String(year).slice(-2)}` : ''}`;
  if (ref.length > 12) throw new Error('Those months cannot be sent in one payment. Please pay them in two payments.');
  return ref;
}

/** Best-effort per-IP limiter for the lookup endpoints (resets when the server restarts). */
const hits = new Map();
function tooManyHits(key, max, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return list.length > max;
}
function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

module.exports = { MONTHS, ABBR, CHURCHES, MIN_PER_MONTH, MAX_TOTAL, allowedYears, kenyaNow, zakaVariants, normalizePhone, maskName, buildAccountReference, tooManyHits, clientIp };
