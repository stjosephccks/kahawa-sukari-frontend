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
const FAILED = ["failed", "cancelled", "timeout"];

const who = (e) => (e.mode === "new" ? `${e.fullName} (no zaka number yet)` : `${e.maskedName} · zaka ${e.zakaNumber}`);
const what = (e) => (e.mode === "new" ? kes(e.total) : `${e.months.map((m) => m.slice(0, 3)).join(", ")} ${e.year} · ${kes(e.total)}`);

export default function PayPage() {
  const now = useMemo(kenyaNow, []);

  // Shared by every payment on the page
  const [church, setChurch] = useState("parish");
  const [phone, setPhone] = useState("");
  const [phoneMatches, setPhoneMatches] = useState([]);
  const [phoneChecked, setPhoneChecked] = useState(false);

  // People already added, and the one being filled in now
  const [entries, setEntries] = useState([]);
  const [mode, setMode] = useState("zaka"); // zaka | new (no zaka number yet)
  const [manual, setManual] = useState(false);
  const [zakaNumber, setZakaNumber] = useState("");
  const [member, setMember] = useState(null);
  const [lookupState, setLookupState] = useState("idle"); // idle | loading | found | notfound
  const [fullName, setFullName] = useState("");
  const [year, setYear] = useState(now.year);
  const [years, setYears] = useState([now.year]);
  const [months, setMonths] = useState([MONTHS[now.monthIndex]]);
  const [amount, setAmount] = useState("");

  const [error, setError] = useState("");
  const [run, setRun] = useState(null); // { id, items:[{...entry, status, payId, ...}], i }
  const lookupSeq = useRef(0);
  const autoFilled = useRef(false);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const sent = useRef(new Set());

  // Look the zaka number up as it is typed
  useEffect(() => {
    setMember(null);
    if (mode !== "zaka" || !/^\d+$/.test(zakaNumber)) { setLookupState("idle"); return; }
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
  }, [zakaNumber, year, mode, now.year]);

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
        if (list.length === 1 && !manual && entriesRef.current.length === 0 && mode === "zaka") { autoFilled.current = true; setZakaNumber(list[0].zakaNumber.replace(/\D/g, "")); }
        else if (autoFilled.current) { autoFilled.current = false; setZakaNumber(""); }
      } catch { if (!stale) { setPhoneMatches([]); setPhoneChecked(true); } }
    }, 500);
    return () => { stale = true; clearTimeout(t); };
  }, [phone, manual, mode]);

  // ---- sending the prompts one after another ----
  const setItem = (i, patch) => setRun((r) => (r ? { ...r, items: r.items.map((x, k) => (k === i ? { ...x, ...patch } : x)) } : r));
  const cur = run?.items[run.i];

  // send the current payment
  useEffect(() => {
    if (!run || !cur || cur.status !== "waiting") return;
    const key = `${run.id}-${run.i}-${cur.attempt || 0}`;
    if (sent.current.has(key)) return;
    sent.current.add(key);
    const i = run.i;
    setItem(i, { status: "sending" });
    (async () => {
      try {
        const body = cur.mode === "new"
          ? { church, phone, noZaka: true, fullName: cur.fullName, amountPerMonth: cur.total }
          : { church, phone, zakaNumber: cur.zakaNumber, year: cur.year, months: cur.months, amountPerMonth: cur.perMonth };
        const r = await fetch("/api/pay/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const d = await r.json();
        if (!r.ok) return setItem(i, { status: "failed", message: d.error || "Something went wrong. Please try again." });
        setItem(i, { status: "pending", payId: d.id, mock: d.mock, reference: d.accountReference });
      } catch {
        setItem(i, { status: "failed", message: "Could not reach the server. Check your internet and try again." });
      }
    })();
  }, [run, cur]); // eslint-disable-line react-hooks/exhaustive-deps

  // follow the prompt on the phone
  useEffect(() => {
    if (!run || !cur || cur.status !== "pending") return;
    const i = run.i, payId = cur.payId;
    let stop = false;
    const tick = async () => {
      try {
        const d = await (await fetch(`/api/pay/status?id=${payId}`)).json();
        if (!stop && d.status && d.status !== "pending") setItem(i, { status: d.status, receipt: d.receipt, message: d.message });
      } catch { /* keep trying */ }
    };
    const iv = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(iv); };
  }, [run?.i, cur?.status, cur?.payId]); // eslint-disable-line react-hooks/exhaustive-deps

  // after a payment succeeds, move on to the next person
  useEffect(() => {
    if (!run || !cur || cur.status !== "success" || run.i >= run.items.length - 1) return;
    const t = setTimeout(() => setRun((r) => ({ ...r, i: r.i + 1 })), 1500);
    return () => clearTimeout(t);
  }, [run?.i, cur?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- the form ----
  const paidSet = new Set(member?.paidMonths || []);
  const perMonth = parseInt(amount, 10) || 0;
  const draftTotal = mode === "new" ? perMonth : perMonth * months.length;
  const draftTouched = !!(zakaNumber || fullName || amount);
  const addedNumbers = new Set(entries.filter((e) => e.mode === "zaka").map((e) => e.zakaNumber));
  const chips = phoneMatches.filter((m) => !addedNumbers.has(m.zakaNumber));
  const showZakaInput = mode === "zaka" && (manual || entries.length > 0 || (phoneChecked && phoneMatches.length === 0));
  const grandTotal = entries.reduce((s, e) => s + e.total, 0) + (draftTouched ? draftTotal : 0);
  const peopleCount = entries.length + (draftTouched ? 1 : 0);

  const toggleMonth = (m) => setMonths((c) => (c.includes(m) ? c.filter((x) => x !== m) : [...c, m]));
  const pickMember = (num) => { autoFilled.current = false; setManual(false); setZakaNumber(num.replace(/\D/g, "")); };

  function draftEntry() {
    if (mode === "new") {
      if (fullName.trim().length < 3) { setError("Enter your full name."); return null; }
      if (perMonth < 10) { setError("Enter the amount (at least KES 10)."); return null; }
      return { key: `${Date.now()}`, mode: "new", fullName: fullName.trim(), months: [], total: perMonth, perMonth };
    }
    if (lookupState !== "found") { setError("Choose who you are paying zaka for."); return null; }
    if (!months.length) { setError("Choose at least one month."); return null; }
    if (perMonth < 10) { setError("Enter the amount for each month (at least KES 10)."); return null; }
    return { key: `${Date.now()}`, mode: "zaka", zakaNumber: member.zakaNumber, maskedName: member.maskedName, months: [...months], year, perMonth, total: perMonth * months.length };
  }

  function resetDraft() {
    autoFilled.current = false;
    setMode("zaka"); setManual(true); setZakaNumber(""); setMember(null); setLookupState("idle"); setFullName(""); setAmount(""); setMonths([MONTHS[now.monthIndex]]);
  }

  function addPerson() {
    setError("");
    if (!draftTouched) return setError("Fill in this person first, then add another.");
    const e = draftEntry();
    if (!e) return;
    setEntries((c) => [...c, e]);
    resetDraft();
  }

  function pay() {
    setError("");
    if (!phone.replace(/\D/g, "")) return setError("Enter your M-Pesa number.");
    let items = [...entries];
    if (draftTouched || !items.length) { const e = draftEntry(); if (!e) return; items = [...items, e]; }
    if (items.some((x) => x.total > 250000)) return setError("M-Pesa allows at most KES 250,000 in one payment.");
    setRun({ id: Date.now(), i: 0, items: items.map((x) => ({ ...x, status: "waiting", attempt: 0 })) });
  }

  const retry = () => setRun((r) => ({ ...r, items: r.items.map((x, k) => (k === r.i ? { ...x, status: "waiting", message: null, attempt: (x.attempt || 0) + 1 } : x)) }));
  const startOver = () => { setRun(null); setEntries([]); resetDraft(); setManual(false); setError(""); };

  const allDone = run && run.items.every((x) => x.status === "success");
  const stopped = run && cur && FAILED.includes(cur.status);
  const isMock = run?.items.some((x) => x.mock);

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

          {isMock && (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Test version.</strong> No M-Pesa prompt is sent and no money moves.
            </div>
          )}

          {!run && (
            <form onSubmit={(e) => { e.preventDefault(); pay(); }} className="mt-6 space-y-6 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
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

              {entries.length > 0 && (
                <div className="space-y-2">
                  <span className={labelCls}>Added so far</span>
                  {entries.map((e) => (
                    <div key={e.key} className="flex items-start justify-between gap-3 rounded-lg border border-primary1/40 bg-primary1/5 px-3 py-2.5 text-sm">
                      <div><p className="font-semibold text-primary">{who(e)}</p><p className="text-gray-600">{what(e)}</p></div>
                      <button type="button" aria-label="Remove" className="px-1 text-lg leading-none text-gray-400 hover:text-red-600" onClick={() => setEntries((c) => c.filter((x) => x.key !== e.key))}>×</button>
                    </div>
                  ))}
                </div>
              )}

              <div className={entries.length > 0 ? "space-y-6 border-t border-primary/10 pt-6" : "space-y-6"}>
                {entries.length > 0 && <p className="text-sm font-semibold text-primary">Add another person</p>}

                {mode === "zaka" && (
                  <div>
                    <span className={labelCls}>Paying zaka for</span>
                    {chips.length > 0 && !manual && (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {chips.map((m) => (
                          <button type="button" key={m.zakaNumber} onClick={() => pickMember(m.zakaNumber)}
                            className={`rounded-lg border px-3 py-2 text-left text-sm ${member?.zakaNumber === m.zakaNumber ? "border-primary bg-primary text-white" : "border-gray-300 text-primary hover:border-primary1"}`}>
                            <span className="block font-semibold">{m.maskedName}</span>
                            <span className={member?.zakaNumber === m.zakaNumber ? "text-white/70" : "text-gray-500"}>Zaka {m.zakaNumber}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {!showZakaInput && chips.length === 0 && (
                      <p className="text-sm text-gray-500">{phone.replace(/\D/g, "").length >= 9 ? "Checking…" : "Enter your M-Pesa number above."}</p>
                    )}
                    {showZakaInput && (
                      <>
                        {!manual && entries.length === 0 && <p className="mb-2 text-sm text-gray-600">We do not have this number on record. Enter the zaka number instead.</p>}
                        <input id="zaka" inputMode="numeric" autoComplete="off" className={inputCls} placeholder="Zaka number, e.g. 0004"
                          value={zakaNumber} onChange={(e) => setZakaNumber(e.target.value.replace(/\D/g, "").slice(0, 8))} />
                      </>
                    )}
                    <p className="mt-1.5 min-h-[1.25rem] text-sm">
                      {lookupState === "loading" && <span className="text-gray-500">Checking…</span>}
                      {lookupState === "found" && member && showZakaInput && <span className="text-green-700">✓ {member.maskedName} <span className="text-gray-500">(zaka {member.zakaNumber})</span></span>}
                      {lookupState === "notfound" && <span className="text-red-600">We could not find that number. Please check it.</span>}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-primary1">
                      {chips.length > 0 && entries.length === 0 && (
                        <button type="button" className="underline" onClick={() => { if (manual) { setManual(false); setZakaNumber(""); autoFilled.current = false; if (chips.length === 1) pickMember(chips[0].zakaNumber); } else { autoFilled.current = false; setManual(true); setZakaNumber(""); } }}>
                          {manual ? "Back to my own zaka number" : "Paying for someone else?"}
                        </button>
                      )}
                      <button type="button" className="underline" onClick={() => { autoFilled.current = false; setMode("new"); setZakaNumber(""); setMonths([]); }}>
                        I do not have a zaka number
                      </button>
                    </div>
                  </div>
                )}

                {mode === "new" && (
                  <div>
                    <label htmlFor="fullname" className={labelCls}>Your full name</label>
                    <input id="fullname" autoComplete="name" className={inputCls} placeholder="e.g. Jane Wanjiru Kamau"
                      value={fullName} onChange={(e) => setFullName(e.target.value.slice(0, 60))} />
                    <p className="mt-1.5 text-sm text-gray-600">You can pay without a zaka number. The parish office will link your payment to a number once you are registered.</p>
                    <button type="button" className="mt-1 text-sm font-medium text-primary1 underline" onClick={() => { setMode("zaka"); setManual(entries.length > 0); setMonths([MONTHS[now.monthIndex]]); }}>
                      I have a zaka number
                    </button>
                  </div>
                )}

                {mode === "zaka" && (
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
                            className={`rounded-lg border py-2.5 text-sm font-medium transition ${on ? "border-primary bg-primary text-white" : "border-gray-300 bg-white text-primary hover:border-primary1"}`}>
                            {m.slice(0, 3)}{paid ? " ✓" : ""}
                          </button>
                        );
                      })}
                    </div>
                    {member && member.paidMonths.length > 0 && <p className="mt-2 text-xs text-gray-500">✓ = a payment is already recorded for that month. You can still pay again.</p>}
                  </div>
                )}

                <div>
                  <label htmlFor="amount" className={labelCls}>{mode === "new" ? "Amount (KES)" : "Amount for each month (KES)"}</label>
                  <input id="amount" inputMode="numeric" className={inputCls} placeholder="e.g. 500"
                    value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                  {mode === "zaka" && months.length > 1 && perMonth > 0 && (
                    <p className="mt-1.5 text-sm text-gray-600">{perMonth.toLocaleString()} × {months.length} months = <strong>{kes(draftTotal)}</strong></p>
                  )}
                </div>

                <button type="button" onClick={addPerson}
                  className="w-full rounded-lg border border-dashed border-primary1 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary1/10">
                  + Add another person
                </button>
              </div>

              {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

              <div>
                <button type="submit"
                  className="w-full rounded-lg bg-primary px-4 py-3.5 text-base font-semibold text-white transition hover:bg-primary-dark">
                  {grandTotal > 0 ? `Pay ${kes(grandTotal)} with M-Pesa` : "Pay with M-Pesa"}
                </button>
                <p className="mt-2 text-center text-xs text-gray-500">
                  {peopleCount > 1 ? `You will get ${peopleCount} prompts, one after the other. Enter your M-Pesa PIN for each.` : "You will get a prompt on your phone. Enter your M-Pesa PIN to finish."}
                </p>
              </div>
            </form>
          )}

          {run && (
            <div className="mt-6 rounded-2xl border border-primary/10 bg-white p-6 shadow-sm">
              {!allDone && !stopped && cur && (
                <div className="text-center">
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary1/30 border-t-primary1" />
                  <h2 className="mt-4 font-display text-xl text-primary">Check your phone</h2>
                  {run.items.length > 1 && <p className="mt-1 text-sm text-gray-500">Payment {run.i + 1} of {run.items.length}</p>}
                  <p className="mt-2 text-sm text-gray-600">
                    {cur.mock ? "Waiting… (the test version completes by itself)" : <>Enter your M-Pesa PIN to pay <strong>{kes(cur.total)}</strong> for {who(cur)}.</>}
                  </p>
                </div>
              )}
              {allDone && (
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
                  <h2 className="mt-4 font-display text-xl text-primary">{isMock ? "Test payment complete" : "Thank you"}</h2>
                  <p className="mt-2 text-sm text-gray-600">{isMock ? "No money was charged and nothing was recorded." : "Your payment will show on the zaka record shortly."}</p>
                </div>
              )}
              {stopped && (
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600">!</div>
                  <h2 className="mt-4 font-display text-xl text-primary">Payment not completed</h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {cur.status === "timeout"
                      ? "We did not get an answer from your phone. If M-Pesa took the money, it will still be recorded. Check your M-Pesa messages before trying again."
                      : `${cur.message || "The payment did not go through."} You have not been charged.`}
                  </p>
                </div>
              )}

              {(run.items.length > 1 || allDone) && (
                <ul className="mt-5 divide-y divide-gray-100 text-sm">
                  {run.items.map((x, k) => (
                    <li key={x.key} className="flex items-start justify-between gap-3 py-2.5">
                      <div><p className="font-medium text-primary">{who(x)}</p><p className="text-gray-500">{what(x)}</p></div>
                      <span className={`shrink-0 text-xs font-semibold ${x.status === "success" ? "text-green-700" : FAILED.includes(x.status) ? "text-red-600" : k === run.i ? "text-primary1" : "text-gray-400"}`}>
                        {x.status === "success" ? `✓ Paid${x.receipt ? ` · ${x.receipt}` : ""}` : FAILED.includes(x.status) ? "Not paid" : k === run.i ? "In progress" : "Waiting"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {stopped && <button onClick={retry} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">Try again</button>}
                {(allDone || stopped) && (
                  <button onClick={startOver} className="rounded-lg border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white">
                    {allDone ? "Pay for someone else" : "Start over"}
                  </button>
                )}
              </div>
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
