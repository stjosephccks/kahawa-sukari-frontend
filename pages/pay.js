import { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import Layout from "@/components/Layout";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CHURCHES = {
  parish: { name: "St. Joseph", place: "Kahawa Sukari" },
  wendani: { name: "St. John Paul II", place: "Kahawa Wendani" },
};

// Current month and year in Kenya time, whatever the phone's clock says
function kenyaNow() {
  const k = new Date(Date.now() + 3 * 3600 * 1000);
  return { monthIndex: k.getUTCMonth(), year: k.getUTCFullYear() };
}

const inputCls = "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base text-text1 outline-none focus:border-primary1 focus:ring-2 focus:ring-primary1/30";
const labelCls = "mb-1.5 block text-sm font-semibold text-primary";

export default function PayPage() {
  const now = useMemo(kenyaNow, []);
  const [church, setChurch] = useState("parish");
  const [zakaNumber, setZakaNumber] = useState("");
  const [member, setMember] = useState(null); // { zakaNumber, maskedName, paidMonths, years }
  const [lookupState, setLookupState] = useState("idle"); // idle | loading | found | notfound
  const [year, setYear] = useState(now.year);
  const [years, setYears] = useState([now.year]);
  const [months, setMonths] = useState([MONTHS[now.monthIndex]]);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneMatches, setPhoneMatches] = useState([]);
  const [phoneChecked, setPhoneChecked] = useState(false); // the phone lookup has finished for the number typed
  const [manual, setManual] = useState(false); // typing a zaka number by hand (someone else, or a phone we do not know)
  const autoFilled = useRef(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [job, setJob] = useState(null); // { id, mock, total, reference, status, receipt, message }
  const lookupSeq = useRef(0);

  // Look the zaka number up as it is typed
  useEffect(() => {
    setMember(null);
    if (!/^\d+$/.test(zakaNumber)) { setLookupState("idle"); return; }
    setLookupState("loading");
    const seq = ++lookupSeq.current;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/pay/lookup?zakaNumber=${encodeURIComponent(zakaNumber)}&year=${year}`);
        const d = await r.json();
        if (seq !== lookupSeq.current) return;
        if (d.found) { setMember(d); setYears(d.years || [now.year]); setLookupState("found"); }
        else { setLookupState("notfound"); if (d.years) setYears(d.years); }
      } catch { if (seq === lookupSeq.current) setLookupState("idle"); }
    }, 450);
    return () => clearTimeout(t);
  }, [zakaNumber, year, now.year]);

  // The phone number identifies the member: fill in the zaka number from it
  useEffect(() => {
    setPhoneChecked(false);
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 9) {
      setPhoneMatches([]);
      if (autoFilled.current) { autoFilled.current = false; setZakaNumber(""); }
      return;
    }
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/pay/lookup?phone=${encodeURIComponent(phone)}`);
        const list = (await r.json()).matches || [];
        if (stale) return;
        setPhoneMatches(list);
        setPhoneChecked(true);
        if (list.length === 1 && !manual) { autoFilled.current = true; setZakaNumber(list[0].zakaNumber.replace(/\D/g, "")); }
        else if (autoFilled.current) { autoFilled.current = false; setZakaNumber(""); }
      } catch { if (!stale) { setPhoneMatches([]); setPhoneChecked(true); } }
    }, 500);
    return () => { stale = true; clearTimeout(t); };
  }, [phone, manual]);

  // Follow the payment after the prompt is sent
  useEffect(() => {
    if (!job || job.status !== "pending") return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch(`/api/pay/status?id=${job.id}`);
        const d = await r.json();
        if (!stop && d.status && d.status !== "pending") setJob((j) => ({ ...j, ...d }));
      } catch { /* keep trying */ }
    };
    const iv = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(iv); };
  }, [job]);

  const paidSet = new Set(member?.paidMonths || []);
  const chosenPaid = months.filter((m) => paidSet.has(m));
  const perMonth = parseInt(amount, 10) || 0;
  const total = perMonth * months.length;
  const phoneOwner = phoneMatches.length > 0 && member && !phoneMatches.some((m) => m.zakaNumber === member.zakaNumber);
  const showZakaInput = manual || (phoneChecked && phoneMatches.length === 0);
  const pickMember = (num) => { autoFilled.current = false; setManual(false); setZakaNumber(num.replace(/\D/g, "")); };

  const toggleMonth = (m) => setMonths((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  async function submit(confirmPaidMonths = false) {
    setError("");
    if (lookupState !== "found") return setError("Choose who you are paying zaka for.");
    if (!months.length) return setError("Choose at least one month.");
    if (perMonth < 10) return setError("Enter the amount for each month (at least KES 10).");
    if (!phone.replace(/\D/g, "")) return setError("Enter your M-Pesa number.");
    setSending(true);
    try {
      const r = await fetch("/api/pay/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ church, zakaNumber, year, months, amountPerMonth: perMonth, phone, confirmPaidMonths }),
      });
      const d = await r.json();
      if (r.status === 409 && d.code === "MONTH_ALREADY_PAID") {
        if (window.confirm(`${d.error}\n\nDo you want to pay for it again?`)) return submit(true);
        return;
      }
      if (!r.ok) return setError(d.error || "Something went wrong. Please try again.");
      setJob({ id: d.id, mock: d.mock, total: d.total, reference: d.accountReference, status: "pending" });
    } catch {
      setError("Could not reach the server. Check your internet and try again.");
    } finally {
      setSending(false);
    }
  }

  const reset = () => { const again = job?.status !== "success"; setJob(null); setError(""); if (!again) { setAmount(""); setMonths([MONTHS[now.monthIndex]]); } };

  return (
    <Layout>
      <Head>
        <title>Pay Zaka - St. Joseph Catholic Church Kahawa Sukari</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main className="min-h-screen bg-gray-50 px-4 pb-16 pt-28">
        <div className="mx-auto max-w-md">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-primary1">Parish support</p>
          <h1 className="mt-2 font-display text-3xl text-primary">Pay your zaka</h1>

          {job?.mock && (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Test version.</strong> No M-Pesa prompt is sent and no money moves.
            </div>
          )}

          {!job && (
            <form onSubmit={(e) => { e.preventDefault(); submit(false); }} className="mt-6 space-y-6 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
              <div>
                <span className={labelCls}>Which church do you belong to?</span>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(CHURCHES).map(([key, c]) => (
                    <button type="button" key={key} onClick={() => setChurch(key)}
                      className={`rounded-lg border px-3 py-2.5 text-left text-sm transition ${church === key ? "border-primary bg-primary text-white" : "border-gray-300 bg-white text-primary hover:border-primary1"}`}>
                      <span className="block font-semibold">{c.name}</span>
                      <span className={church === key ? "text-white/70" : "text-gray-500"}>{c.place}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="phone" className={labelCls}>Your M-Pesa number</label>
                <input id="phone" type="tel" inputMode="tel" autoComplete="tel" className={inputCls} placeholder="0712 345 678"
                  value={phone} onChange={(e) => setPhone(e.target.value.slice(0, 16))} />
                <p className="mt-1.5 text-xs text-gray-500">The prompt to enter your PIN is sent to this number.</p>
              </div>

              <div>
                <span className={labelCls}>Paying zaka for</span>
                {!showZakaInput && phoneMatches.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {phoneMatches.map((m) => (
                      <button type="button" key={m.zakaNumber} onClick={() => pickMember(m.zakaNumber)}
                        className={`rounded-lg border px-3 py-2 text-left text-sm ${member?.zakaNumber === m.zakaNumber ? "border-primary bg-primary text-white" : "border-gray-300 text-primary hover:border-primary1"}`}>
                        <span className="block font-semibold">{m.maskedName}</span>
                        <span className={member?.zakaNumber === m.zakaNumber ? "text-white/70" : "text-gray-500"}>Zaka {m.zakaNumber}</span>
                      </button>
                    ))}
                  </div>
                )}
                {!showZakaInput && phoneMatches.length === 0 && (
                  <p className="text-sm text-gray-500">{phone.replace(/\D/g, "").length >= 9 ? "Checking…" : "Enter your M-Pesa number above."}</p>
                )}
                {showZakaInput && (
                  <div>
                    {!manual && <p className="mb-2 text-sm text-gray-600">We do not have this number on record. Enter the zaka number instead.</p>}
                    <input id="zaka" inputMode="numeric" autoComplete="off" className={inputCls} placeholder="Zaka number, e.g. 0004"
                      value={zakaNumber} onChange={(e) => setZakaNumber(e.target.value.replace(/\D/g, "").slice(0, 8))} />
                  </div>
                )}
                <p className="mt-1.5 min-h-[1.25rem] text-sm">
                  {lookupState === "loading" && <span className="text-gray-500">Checking…</span>}
                  {lookupState === "found" && showZakaInput && <span className="text-green-700">✓ {member.maskedName} <span className="text-gray-500">(zaka {member.zakaNumber})</span></span>}
                  {lookupState === "notfound" && <span className="text-red-600">We could not find that number. Please check it.</span>}
                </p>
                {(manual || phoneMatches.length > 0) && <button type="button" className="mt-1 text-sm font-medium text-primary1 underline"
                  onClick={() => { if (manual) { setManual(false); autoFilled.current = false; if (phoneMatches.length === 1) pickMember(phoneMatches[0].zakaNumber); else setZakaNumber(""); } else { autoFilled.current = false; setManual(true); setZakaNumber(""); } }}>
                  {manual ? "Back to my own zaka number" : "Paying for someone else?"}
                </button>}
                {manual && phoneOwner && (
                  <p className="mt-2 rounded-md bg-primary1/10 px-3 py-2 text-sm text-primary">You are paying for someone else. The prompt goes to your phone, and the payment is recorded for zaka {member.zakaNumber} ({member.maskedName}).</p>
                )}
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-sm font-semibold text-primary">Month(s)</span>
                  {years.length > 1 ? (
                    <select value={year} onChange={(e) => setYear(parseInt(e.target.value, 10))} className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm">
                      {years.map((y) => <option key={y}>{y}</option>)}
                    </select>
                  ) : <span className="text-sm text-gray-500">{year}</span>}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {MONTHS.map((m) => {
                    const on = months.includes(m);
                    const paid = paidSet.has(m);
                    return (
                      <button type="button" key={m} onClick={() => toggleMonth(m)} aria-pressed={on}
                        title={paid ? "Already has a payment" : undefined}
                        className={`rounded-lg border py-2.5 text-sm font-medium transition ${on ? (paid ? "border-amber-500 bg-amber-500 text-white" : "border-primary bg-primary text-white") : paid ? "border-gray-200 bg-gray-100 text-gray-400" : "border-gray-300 bg-white text-primary hover:border-primary1"}`}>
                        {m.slice(0, 3)}{paid ? " ✓" : ""}
                      </button>
                    );
                  })}
                </div>
                {chosenPaid.length > 0 && (
                  <p className="mt-2 text-sm text-amber-700">{chosenPaid.join(", ")} already {chosenPaid.length > 1 ? "have" : "has"} a payment. You will be asked to confirm.</p>
                )}
                {member && member.paidMonths.length > 0 && chosenPaid.length === 0 && (
                  <p className="mt-2 text-xs text-gray-500">✓ = a payment is already recorded for that month.</p>
                )}
              </div>

              <div>
                <label htmlFor="amount" className={labelCls}>Amount for each month (KES)</label>
                <input id="amount" inputMode="numeric" className={inputCls} placeholder="e.g. 500"
                  value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                {months.length > 1 && perMonth > 0 && (
                  <p className="mt-1.5 text-sm text-gray-600">{perMonth.toLocaleString()} × {months.length} months = <strong>KES {total.toLocaleString()}</strong></p>
                )}
              </div>

              {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

              <button type="submit" disabled={sending || lookupState !== "found"}
                className="w-full rounded-lg bg-primary px-4 py-3.5 text-base font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50">
                {sending ? "Sending…" : total > 0 ? `Pay KES ${total.toLocaleString()} with M-Pesa` : "Pay with M-Pesa"}
              </button>
              <p className="text-center text-xs text-gray-500">You will get a prompt on your phone. Enter your M-Pesa PIN to finish.</p>
            </form>
          )}

          {job && (
            <div className="mt-6 rounded-2xl border border-primary/10 bg-white p-6 text-center shadow-sm">
              {job.status === "pending" && (
                <>
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary1/30 border-t-primary1" />
                  <h2 className="mt-4 font-display text-xl text-primary">Check your phone</h2>
                  <p className="mt-2 text-sm text-gray-600">{job.mock ? "Waiting… (the test version completes by itself)" : <>Enter your M-Pesa PIN to pay <strong>KES {job.total.toLocaleString()}</strong>.</>}</p>
                </>
              )}
              {job.status === "success" && (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
                  <h2 className="mt-4 font-display text-xl text-primary">{job.mock ? "Test payment complete" : "Thank you"}</h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {job.mock ? "No money was charged and nothing was recorded." : <>KES {job.total.toLocaleString()} received. It will show on your zaka record shortly.</>}
                  </p>
                  {job.receipt && <p className="mt-3 font-mono text-sm tracking-wider text-primary">{job.receipt}</p>}
                </>
              )}
              {["failed", "cancelled", "timeout"].includes(job.status) && (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600">!</div>
                  <h2 className="mt-4 font-display text-xl text-primary">Payment not completed</h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {job.status === "timeout"
                      ? "We did not get an answer from your phone. If M-Pesa took the money, it will still be recorded. Check your M-Pesa messages before trying again."
                      : `${job.message || "The payment did not go through."} You have not been charged.`}
                  </p>
                </>
              )}
              {job.status !== "pending" && (
                <button onClick={reset} className="mt-6 rounded-lg border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white">
                  {job.status === "success" ? "Pay for someone else" : "Try again"}
                </button>
              )}
            </div>
          )}

          <p className="mt-8 text-center text-sm text-gray-500">
            Prefer the paybill? <a href="/#zaka" className="font-medium text-primary1 underline">See the paybill steps</a>
          </p>
        </div>
      </main>
    </Layout>
  );
}
