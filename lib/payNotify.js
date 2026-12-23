// Thank-you text to someone who paid on the website WITHOUT a zaka number.
// (Payments with a zaka number are texted by the admin system, to the registered phone of the
// member who was paid for - so someone paying for another person does not get a text from us.)
import mongoose from "mongoose";
import PayRequest from "@/models/PayRequest";
import smsService from "@/lib/smsService";

import { renderNoZakaMessage } from "@/lib/payMessage";

/** Sends the text once per payment, and only for real (not test) payments with no zaka number. */
export async function sendNoZakaThanks(payRequestId) {
  // claim it first, so the result call and the status check can never both send
  const r = await PayRequest.findOneAndUpdate(
    { _id: payRequestId, mock: false, status: "success", zakaNumber: "NONE", smsStatus: { $exists: false } },
    { smsStatus: "sending" },
    { new: true }
  );
  if (!r) return;
  // the wording is a template the admin can edit (SMS Templates); the built-in text is used until one exists
  let template = null;
  try { template = (await mongoose.connection.db.collection("smstemplates").findOne({ type: "payment_received_no_zaka", isActive: true }))?.template; } catch { /* use the default */ }
  const message = renderNoZakaMessage(template, r);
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
