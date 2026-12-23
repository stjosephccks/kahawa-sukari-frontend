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
const kes = (n) => `KES ${Number(n).toLocaleString()}`;

export default function PayPage() {
  const now = useMemo(kenyaNow, []);
  const [church, setChurch] = useState("parish");
  const [phone, setPhone] = useState("");
  const [phoneMatches, setPhoneMatches] = useState([]);
  const [phoneChecked, setPhoneChecked] = useState(false);

  // Who the payment is for: me (found from the phone number), other (zaka number typed), new (no zaka number yet)
  const [pick, setPick] = useState("me"); // what the person chose: me | other | new
  const [haveNumber, setHaveNumber] = useState(false); // "I have a zaka number" on a phone we do not know
  const [zakaNumber, setZakaNumber] = useState("");
  const [member, setMember] = useState(null); // { zakaNumber, maskedName, paidMonths, years }
  const [lookupState, setLookupState] = useState("idle"); // idle | loading | found | notfound
  const [fullName, setFullName] = useState("");
  const [year, setYear] = useState(now.year);
  const [years, setYears] = useState([now.year]);
  const [months, setMonths] = useState([MONTHS[now.monthIndex]]);
  const [amount, setAmount] = useState("");

  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [job, setJob] = useState(null); // { id, mock, total, reference, status, receipt, message }
  const lookupSeq = useRef(0);
  const autoFilled = useRef(false);
  // "Someone else": their zaka number OR their phone number
  const [otherValue, setOtherValue] = useState("");
  const [otherMatches, setOtherMatches] = useState([]);
  const [otherChecked, setOtherChecked] = useState(false);

  // A phone that is not registered has no zaka number to find: go straight to paying, unless they say they have one
  const unknownPhone = pick === "me" && phoneChecked && phoneMatches.length === 0 && !haveNumber;
  const forWho = unknownPhone ? "new" : pick;

  // Look the zaka number up as it is typed or filled in
  useEffect(() => {
    setMember(null);
    if (forWho === "new" || !/^\d+$/.test(zakaNumber)) { setLookupState("idle"); return; }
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
  }, [zakaNumber, year, forWho, now.year]);

  // The phone number says who "me" is
  useEffect(() => {
    setPhoneChecked(false); setHaveNumber(false);
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 9) { setPhoneMatches([]); return; }
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/pay/lookup?phone=${encodeURIComponent(phone)}`);
        const list = (await r.json()).matches || [];
        if (stale) return;
        setPhoneMatches(list);
        setPhoneChecked(true);
      } catch { if (!stale) { setPhoneMatches([]); setPhoneChecked(true); } }
    }, 500);
    return () => { stale = true; clearTimeout(t); };
  }, [phone]);

  // "Myself": one registered member on this phone is filled in; several are offered to pick from
  useEffect(() => {
    if (forWho !== "me") return;
    if (phoneMatches.length === 1) { autoFilled.current = true; setZakaNumber(phoneMatches[0].zakaNumber.replace(/\D/g, "")); }
    else if (autoFilled.current) { autoFilled.current = false; setZakaNumber(""); }
  }, [phoneMatches, forWho]);

  // "Someone else": 9+ digits is a phone number (look the member up by it); anything shorter is a zaka number
  useEffect(() => {
    if (forWho !== "other") return;
    const digits = otherValue.replace(/\D/g, "");
    setOtherChecked(false);
    if (digits.length < 9) { setOtherMatches([]); setZakaNumber(digits.slice(0, 8)); return; }
    setZakaNumber("");
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const list = (await (await fetch(`/api/pay/lookup?phone=${encodeURIComponent(otherValue)}`)).json()).matches || [];
        if (stale) return;
        setOtherMatches(list); setOtherChecked(true);
        if (list.length === 1) setZakaNumber(list[0].zakaNumber.replace(/\D/g, ""));
      } catch { if (!stale) { setOtherMatches([]); setOtherChecked(true); } }
    }, 500);
    return () => { stale = true; clearTimeout(t); };
  }, [otherValue, forWho]);

  // Follow the payment after the prompt is sent
  useEffect(() => {
    if (!job || job.status !== "pending") return;
    let stop = false;
    const tick = async () => {
      try {
        const d = await (await fetch(`/api/pay/status?id=${job.id}`)).json();
        if (!stop && d.status && d.status !== "pending") setJob((j) => ({ ...j, ...d }));
      } catch { /* keep trying */ }
    };
    const iv = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(iv); };
  }, [job]);

  const paidSet = new Set(member?.paidMonths || []);
  const perMonth = parseInt(amount, 10) || 0;
  const total = forWho === "new" ? perMonth : perMonth * months.length;
  const needsNumberBox = forWho === "me" && phoneChecked && phoneMatches.length === 0;
  const otherIsPhone = otherValue.replace(/\D/g, "").length >= 9;

  const toggleMonth = (m) => setMonths((c) => (c.includes(m) ? c.filter((x) => x !== m) : [...c, m]));
  const choose = (who) => {
    setError(""); autoFilled.current = false;
    setPick(who);
    setZakaNumber(""); setOtherValue(""); setOtherMatches([]); setOtherChecked(false);
    setMonths(who === "new" ? [] : months.length ? months : [MONTHS[now.monthIndex]]);
  };

  async function submit() {
    setError("");
    if (!phone.replace(/\D/g, "")) return setError("Enter your M-Pesa number.");
    if (forWho === "new") {
      if (fullName.trim().length < 3) return setError("Enter your full name.");
    } else {
      if (lookupState !== "found") return setError(forWho === "me" ? "We could not match your number to a zaka number. Choose \"Someone else\" and enter the zaka number." : "Enter a zaka number we can find.");
      if (!months.length) return setError("Choose at least one month.");
    }
    if (perMonth < 10) return setError(forWho === "new" ? "Enter the amount (at least KES 10)." : "Enter the amount for each month (at least KES 10).");
    setSending(true);
    try {
      const body = forWho === "new"
        ? { church, phone, noZaka: true, fullName: fullName.trim(), amountPerMonth: perMonth }
        : { church, phone, zakaNumber, year, months, amountPerMonth: perMonth };
      const r = await fetch("/api/pay/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) return setError(d.error || "Something went wrong. Please try again.");
      setJob({ id: d.id, mock: d.mock, total: d.total, reference: d.accountReference, status: "pending", for: forWho === "new" ? fullName.trim() : `${member.maskedName} (zaka ${member.zakaNumber})` });
    } catch {
      setError("Could not reach the server. Check your internet and try again.");
    } finally {
      setSending(false);
    }
  }

  // After a payment: keep the phone and church, start fresh for the next one
  const retry = () => { setJob(null); setError(""); };
  const failed = job && ["failed", "cancelled", "timeout"].includes(job.status);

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
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-6 space-y-6 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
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
                <span className={labelCls}>Who is this payment for?</span>
                <div className="grid grid-cols-2 gap-2">
                  {[["me", "Myself"], ["other", "Someone else"]].map(([key, label]) => (
                    <button type="button" key={key} onClick={() => choose(key)} aria-pressed={pick === key}
                      className={`rounded-lg border py-2.5 text-sm font-semibold transition ${pick === key ? "border-primary bg-primary text-white" : "border-gray-300 bg-white text-primary hover:border-primary1"}`}>
                      {label}
                    </button>
                  ))}
                </div>

                {forWho === "me" && phoneMatches.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {phoneMatches.map((m) => (
                      <button type="button" key={m.zakaNumber} onClick={() => { autoFilled.current = false; setZakaNumber(m.zakaNumber.replace(/\D/g, "")); }}
                        className={`rounded-lg border px-3 py-2 text-left text-sm ${member?.zakaNumber === m.zakaNumber ? "border-primary bg-primary text-white" : "border-gray-300 text-primary hover:border-primary1"}`}>
                        <span className="block font-semibold">{m.maskedName}</span>
                        <span className={member?.zakaNumber === m.zakaNumber ? "text-white/70" : "text-gray-500"}>Zaka {m.zakaNumber}</span>
                      </button>
                    ))}
                  </div>
                )}
                {forWho === "me" && phone.replace(/\D/g, "").length < 9 && <p className="mt-2 text-sm text-gray-500">Enter your M-Pesa number above and we will find your zaka number.</p>}
                {forWho === "me" && phone.replace(/\D/g, "").length >= 9 && !phoneChecked && <p className="mt-2 text-sm text-gray-500">Checking…</p>}
                {forWho === "me" && phoneChecked && phoneMatches.length === 0 && <p className="mt-2 text-sm text-gray-600">We do not have this number on record. Enter your zaka number below.</p>}

                {needsNumberBox && (
                  <div className="mt-3">
                    <label htmlFor="zaka" className="sr-only">Zaka number</label>
                    <input id="zaka" inputMode="numeric" autoComplete="off" className={inputCls} placeholder="Your zaka number, e.g. 0004"
                      value={zakaNumber} onChange={(e) => setZakaNumber(e.target.value.replace(/\D/g, "").slice(0, 8))} />
                  </div>
                )}
                {forWho === "other" && (
                  <div className="mt-3">
                    <label htmlFor="zaka" className="sr-only">Their zaka number or phone number</label>
                    <input id="zaka" inputMode="tel" autoComplete="off" className={inputCls} placeholder="Their zaka number or phone number"
                      value={otherValue} onChange={(e) => setOtherValue(e.target.value.replace(/[^\d+\s]/g, "").slice(0, 16))} />
                    {otherIsPhone && otherMatches.length > 1 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {otherMatches.map((m) => (
                          <button type="button" key={m.zakaNumber} onClick={() => setZakaNumber(m.zakaNumber.replace(/\D/g, ""))}
                            className={`rounded-lg border px-3 py-2 text-left text-sm ${member?.zakaNumber === m.zakaNumber ? "border-primary bg-primary text-white" : "border-gray-300 text-primary hover:border-primary1"}`}>
                            <span className="block font-semibold">{m.maskedName}</span>
                            <span className={member?.zakaNumber === m.zakaNumber ? "text-white/70" : "text-gray-500"}>Zaka {m.zakaNumber}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {forWho !== "new" && (
                  <p className="mt-2 min-h-[1.25rem] text-sm">
                    {lookupState === "loading" && <span className="text-gray-500">Checking…</span>}
                    {lookupState === "found" && member && <span className="text-green-700">✓ Paying for {member.maskedName} <span className="text-gray-500">(zaka {member.zakaNumber})</span></span>}
                    {lookupState === "notfound" && <span className="text-red-600">We could not find that number. Please check it.</span>}
                    {forWho === "other" && otherIsPhone && !otherChecked && <span className="text-gray-500">Checking…</span>}
                    {forWho === "other" && otherIsPhone && otherChecked && otherMatches.length === 0 && <span className="text-red-600">No zaka member has this phone number. Try their zaka number.</span>}
                    {forWho === "other" && otherIsPhone && otherMatches.length > 1 && lookupState !== "found" && <span className="text-gray-600">This phone is linked to more than one member. Choose one.</span>}
                  </p>
                )}

                {forWho === "new" ? (
                  <div className="mt-3">
                    <label htmlFor="fullname" className={labelCls}>Your full name</label>
                    <input id="fullname" autoComplete="name" className={inputCls} placeholder="e.g. Jane Wanjiru Kamau"
                      value={fullName} onChange={(e) => setFullName(e.target.value.slice(0, 60))} />
                    <p className="mt-1.5 text-sm text-gray-600">
                      {unknownPhone
                        ? "This M-Pesa number is not registered for zaka yet, so there is no zaka number to enter. Just pay. We ask for your name so the parish office can tell who paid and link it to you once you are registered."
                        : "You can pay without a zaka number. We ask for your name so the parish office can tell who paid and link it to you once you are registered."}
                    </p>
                    <button type="button" className="mt-1 text-sm font-medium text-primary1 underline" onClick={() => (unknownPhone ? setHaveNumber(true) : choose("me"))}>I have a zaka number</button>
                  </div>
                ) : (
                  <button type="button" className="mt-1 text-sm font-medium text-primary1 underline" onClick={() => choose("new")}>I do not have a zaka number</button>
                )}
              </div>

              {forWho !== "new" && (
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
                      return (
                        <button type="button" key={m} onClick={() => toggleMonth(m)} aria-pressed={on}
                          className={`rounded-lg border py-2.5 text-sm font-medium transition ${on ? "border-primary bg-primary text-white" : "border-gray-300 bg-white text-primary hover:border-primary1"}`}>
                          {m.slice(0, 3)}{paidSet.has(m) ? " ✓" : ""}
                        </button>
                      );
                    })}
                  </div>
                  {member && member.paidMonths.length > 0 && <p className="mt-2 text-xs text-gray-500">✓ = a payment is already recorded for that month. You can still pay again.</p>}
                </div>
              )}

              <div>
                <label htmlFor="amount" className={labelCls}>{forWho === "new" ? "Amount (KES)" : "Amount for each month (KES)"}</label>
                <input id="amount" inputMode="numeric" className={inputCls} placeholder="e.g. 500"
                  value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                {forWho !== "new" && months.length > 1 && perMonth > 0 && (
                  <p className="mt-1.5 text-sm text-gray-600">{perMonth.toLocaleString()} × {months.length} months = <strong>{kes(total)}</strong></p>
                )}
              </div>

              {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

              <div>
                <button type="submit" disabled={sending}
                  className="w-full rounded-lg bg-primary px-4 py-3.5 text-base font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50">
                  {sending ? "Sending…" : total > 0 ? `Pay ${kes(total)} with M-Pesa` : "Pay with M-Pesa"}
                </button>
                <p className="mt-2 text-center text-xs text-gray-500">You will get a prompt on your phone. Enter your M-Pesa PIN to finish.</p>
              </div>
            </form>
          )}

          {job && (
            <div className="mt-6 rounded-2xl border border-primary/10 bg-white p-6 text-center shadow-sm">
              {job.status === "pending" && (
                <>
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary1/30 border-t-primary1" />
                  <h2 className="mt-4 font-display text-xl text-primary">Check your phone</h2>
                  <p className="mt-2 text-sm text-gray-600">{job.mock ? "Waiting… (the test version completes by itself)" : <>Enter your M-Pesa PIN to pay <strong>{kes(job.total)}</strong> for {job.for}.</>}</p>
                </>
              )}
              {job.status === "success" && (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
                  <h2 className="mt-4 font-display text-xl text-primary">{job.mock ? "Test payment complete" : "Thank you"}</h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {job.mock ? "No money was charged and nothing was recorded." : <>{kes(job.total)} received for {job.for}. It will show on the zaka record shortly.</>}
                  </p>
                  {job.receipt && <p className="mt-3 font-mono text-sm tracking-wider text-primary">{job.receipt}</p>}
                </>
              )}
              {failed && (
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
              {failed && (
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button onClick={retry} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">Try again</button>
                </div>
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
