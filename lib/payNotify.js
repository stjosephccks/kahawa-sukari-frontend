// Thank-you text to someone who paid on the website WITHOUT a zaka number.
// (Payments with a zaka number are texted by the admin system, to the registered phone of the
// member who was paid for - so someone paying for another person does not get a text from us.)
import mongoose from "mongoose";
import PayRequest from "@/models/PayRequest";
import smsService from "@/lib/smsService";

const CHURCH = { parish: "St. Joseph Kahawa Sukari", wendani: "St. John Paul II Kahawa Wendani" };

export function noZakaMessage(r) {
  const first = String(r.memberName || "").trim().split(/\s+/)[0] || "";
  const name = first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : "friend";
  return `Thank you ${name}! We received KES ${Number(r.totalAmount).toLocaleString("en-KE")} for ${CHURCH[r.church] || "the parish"}.` +
    `${r.mpesaReceipt ? ` Receipt ${r.mpesaReceipt}.` : ""} Please register at the parish office to get your zaka number.`;
}

/** Sends the text once per payment, and only for real (not test) payments with no zaka number. */
export async function sendNoZakaThanks(payRequestId) {
  // claim it first, so the result call and the status check can never both send
  const r = await PayRequest.findOneAndUpdate(
    { _id: payRequestId, mock: false, status: "success", zakaNumber: "NONE", smsStatus: { $exists: false } },
    { smsStatus: "sending" },
    { new: true }
  );
  if (!r) return;
  const message = noZakaMessage(r);
  let result;
  try { result = await smsService.sendSingleSMS(r.phone, message); }
  catch (e) { result = { success: false, error: e.message }; }
  const ok = !!result?.success;
  await PayRequest.updateOne({ _id: r._id }, { smsStatus: ok ? "sent" : "failed", smsSentAt: new Date(), smsError: ok ? undefined : String(result?.error || "SMS not accepted").slice(0, 200) });
  try {
    // same log the admin app reads (Sent Messages)
    await mongoose.connection.db.collection("smslogs").insertOne({
      recipient: r.phone, recipientName: r.memberName, message, templateType: "payment_confirmation",
      status: ok ? "sent" : "failed", apiResponse: result?.data ?? null, error: ok ? null : String(result?.error || ""),
      sentAt: new Date(), createdAt: new Date(), updatedAt: new Date(),
    });
  } catch (e) { console.error("[pay] could not write sms log:", e.message); }
}
