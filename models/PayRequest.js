// One row per M-Pesa prompt sent from the /pay page.
const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const PayRequestSchema = new Schema({
  zakaNumber: { type: String, required: true }, // 'NONE' when the payer has no zaka number yet
  memberName: String,
  church: { type: String, enum: ['parish', 'wendani'], required: true },
  months: [String],
  year: Number,
  amountPerMonth: Number,
  totalAmount: Number,
  phone: String,
  accountReference: String,
  mock: { type: Boolean, default: false }, // test mode: no real prompt, no money
  status: { type: String, enum: ['pending', 'success', 'failed', 'cancelled', 'timeout'], default: 'pending' },
  checkoutRequestId: String,
  merchantRequestId: String,
  mpesaReceipt: String,
  resultDesc: String,
  smsStatus: { type: String, enum: ['sending', 'sent', 'failed'] }, // thank-you text to a payer with no zaka number
  smsError: String,
  smsSentAt: Date,
  lastQueriedAt: Date, // when we last asked Safaricom what happened to the prompt
  ip: String,
}, { timestamps: true });

PayRequestSchema.index({ checkoutRequestId: 1 });
PayRequestSchema.index({ phone: 1, createdAt: -1 });
PayRequestSchema.index({ ip: 1, createdAt: -1 });

let PayRequest;
try { PayRequest = mongoose.model('PayRequest'); } catch { PayRequest = model('PayRequest', PayRequestSchema, 'payrequests'); }
module.exports = PayRequest;
