// Wording of the thank-you text to a website payer with no zaka number.
// The admin edits it under SMS Templates (type "Website payment - no zaka number");
// DEFAULT_TEMPLATE is used until one exists.
const CHURCH = { parish: "St. Joseph Kahawa Sukari", wendani: "St. John Paul II Kahawa Wendani" };
const DEFAULT_TEMPLATE = "Thank you {firstName}! We received KES {amount} for {church}. Receipt {receipt}. Please register at the parish office to get your zaka number.";

function renderNoZakaMessage(template, r) {
  const fullName = String(r.memberName || "").trim().replace(/\s+/g, " ");
  const first = fullName.split(" ")[0] || "";
  const vars = {
    fullName: fullName || "friend",
    firstName: first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : "friend",
    amount: Number(r.totalAmount).toLocaleString("en-KE"),
    receipt: r.mpesaReceipt || "",
    church: CHURCH[r.church] || "the parish",
  };
  let t = String(template || DEFAULT_TEMPLATE);
  // no receipt known yet: drop the sentence that mentions it rather than sending "Receipt ."
  if (!vars.receipt) t = t.split(/(?<=[.!?])\s+/).filter((s) => !s.includes("{receipt}")).join(" ");
  return t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)).replace(/\s{2,}/g, " ").trim();
}

module.exports = { renderNoZakaMessage, DEFAULT_TEMPLATE };
