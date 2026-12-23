// Wording of the thank-you text to a website payer with no zaka number.
// The admin edits it under SMS Templates (type "Website payment - no zaka number").
// Same style and wording as the M-Pesa confirmation template, without the zaka number.
//
// Variables available in the template:
//   {firstName}  first word of the name typed on the page        (Jane)
//   {lastName}   last word of that name, empty if only one word   (Kamau)
//   {fullName}   the whole name                                   (Jane Wanjiru Kamau)
//   {month} {year}   the month and year they PAID in (Kenya time) (December 2026)
//   {amount} {receipt} {church}   only if the template asks for them
const { kenyaNow, MONTHS } = require("./payZaka");

const CHURCH = { parish: "St. Joseph Kahawa Sukari", wendani: "St. John Paul II Kahawa Wendani" };
const DEFAULT_TEMPLATE = "Dear {fullName}. We acknowledge with gratitude your tithe contribution for the month of {month} {year}. Your payment has been recorded successfully. May God bless the work of your hands.";

const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : "");

function renderNoZakaMessage(template, r) {
  const words = String(r.memberName || "").trim().split(/\s+/).filter(Boolean).map(cap);
  const paidAt = kenyaNow(r.createdAt ? new Date(r.createdAt) : new Date());
  const vars = {
    firstName: words[0] || "friend",
    lastName: words.length > 1 ? words[words.length - 1] : "",
    fullName: words.join(" ") || "friend",
    month: MONTHS[paidAt.monthIndex],
    year: String(paidAt.year),
    amount: Number(r.totalAmount).toLocaleString("en-KE"),
    receipt: r.mpesaReceipt || "",
    church: CHURCH[r.church] || "the parish",
  };
  let t = String(template || DEFAULT_TEMPLATE);
  // no receipt known yet: drop the sentence that mentions it rather than sending "Receipt ."
  if (!vars.receipt) t = t.split(/(?<=[.!?])\s+/).filter((s) => !s.includes("{receipt}")).join(" ");
  // a placeholder we do not know (a typo in the template) is removed, never sent as {text}
  return t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : "")).replace(/\s{2,}/g, " ").trim();
}

module.exports = { renderNoZakaMessage, DEFAULT_TEMPLATE };
