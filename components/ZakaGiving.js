const churches = [
  {
    name: "St. Joseph Catholic Church",
    place: "Kahawa Sukari",
    paybill: "527517",
  },
  {
    name: "St. John Paul II",
    place: "Kahawa Wendani",
    paybill: "4748101",
  },
];

const steps = [
  "Open M-Pesa and choose Lipa na M-Pesa, then Pay Bill.",
  "Enter the paybill number of the church you belong to.",
  "For the account number, enter your zaka number and the month you are paying for, in that order.",
  "Enter the amount, confirm with your PIN, and keep the M-Pesa message as your receipt.",
];

export default function ZakaGiving({ onFindZaka, compact = false }) {
  return (
    <section
      id="zaka"
      className={compact ? "py-2" : "scroll-mt-24 py-20"}
    >
      <div className="max-w-2xl">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-primary1">
          Parish support
        </p>
        <h2
          className={`mt-3 font-display text-primary ${
            compact ? "text-2xl" : "text-3xl md:text-4xl"
          }`}
        >
          Paying your zaka
        </h2>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-gray-600">
          Zaka is paid by M-Pesa to the paybill of the church you belong to. Use
          the same account number every month so your contribution is recorded
          against your zaka number.
        </p>
      </div>

      <div
        className={
          compact ? "mt-6 divide-y divide-primary/10" : "mt-8 grid gap-6 sm:grid-cols-2"
        }
      >
        {churches.map((church) => (
          <div
            key={church.paybill}
            className={compact ? "py-5 first:pt-0 last:pb-0" : "border border-primary/15 bg-white p-6"}
          >
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
              Paybill
            </p>
            <p
              className={`mt-2 font-mono tracking-[0.12em] text-primary ${
                compact ? "text-2xl" : "mt-3 text-3xl"
              }`}
            >
              {church.paybill}
            </p>
            <div className={compact ? "mt-2" : "mt-4 border-t border-primary/10 pt-4"}>
              <p className={`font-display text-primary ${compact ? "text-base" : "text-lg"}`}>
                {church.name}
              </p>
              <p className="mt-1 text-sm text-gray-600">{church.place}</p>
            </div>
          </div>
        ))}
      </div>

      <div
        className={
          compact
            ? "mt-6 grid gap-8 border-t border-primary/15 pt-6 lg:grid-cols-2"
            : "mt-10 grid gap-10 border-t border-primary/15 pt-10 lg:grid-cols-2"
        }
      >
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
            Account number
          </p>
          <p className="mt-3 font-display text-2xl text-primary">
            Zaka number <span className="text-primary1">+</span> Month
          </p>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-gray-600">
            Give both parts when you pay, in that order:
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                Zaka number
              </dt>
              <dd className="mt-1 font-mono text-primary">1234</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                Month
              </dt>
              <dd className="mt-1 font-mono text-primary">November</dd>
            </div>
          </dl>
          {/* <p className="mt-3 text-sm leading-relaxed text-gray-500">
            If M-Pesa asks for the two as a single account number, ask the
            parish office to confirm how they should be written.
          </p> */}
          <p className="mt-3 text-sm leading-relaxed text-gray-500">
            Not sure of your zaka number? Search for it with the phone number
            the parish has on record.
          </p>
          {onFindZaka && (
            <button
              onClick={onFindZaka}
              className="mt-5 inline-flex items-center bg-primary px-6 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-primary-dark"
            >
              Find your zaka number
            </button>
          )}
        </div>

        <ol className="space-y-4">
          {steps.map((step, index) => (
            <li key={step} className="flex gap-4">
              <span className="font-mono text-sm text-secondary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-[0.95rem] leading-relaxed text-gray-700">
                {step}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
