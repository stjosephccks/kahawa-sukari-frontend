import React from "react";

function Block({ title, note, children }) {
  return (
    <div className="pt-8">
      <h3 className="font-display text-2xl text-primary">{title}</h3>
      {note && <p className="mt-1 text-sm text-gray-500">{note}</p>}
      <div className="mt-5 border-t border-gray-200">{children}</div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-gray-200 py-3">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-sm font-medium tabular-nums text-primary">{value}</p>
    </div>
  );
}

function TimeRow({ time, language }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-gray-200 py-2.5">
      <span className="text-sm font-medium tabular-nums text-primary">{time}</span>
      <span className="text-[0.65rem] uppercase tracking-[0.18em] text-gray-500">
        {language}
      </span>
    </div>
  );
}

function MassSchedule() {
  return (
    <div className="grid gap-x-16 gap-y-4 md:grid-cols-2">
      {/* Mass Times */}
      <Block title="Mass Times">
        <Row label="Tuesday – Friday" value="7:30 am & 6:00 pm" />
        <Row label="Monday & Saturday" value="7:30 am" />

        <div className="pt-8">
          <h4 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
            Sunday
          </h4>
          <div className="mt-4 grid gap-8 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-primary">
                St. Joseph Catholic Church, Kahawa Sukari
              </p>
              <div className="mt-3 border-t border-gray-200">
                <TimeRow time="8:00 am" language="Kiswahili" />
                <TimeRow time="10:00 am" language="English" />
                <TimeRow time="12:00 noon" language="English" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-primary">
                St. John Paul II, Kahawa Wendani
              </p>
              <div className="mt-3 border-t border-gray-200">
                <TimeRow time="8:30 am" language="Kiswahili" />
                <TimeRow time="10:30 am" language="English" />
              </div>
            </div>
          </div>
        </div>
      </Block>

      <div className="space-y-4">
        <Block title="Confessions">
          <Row label="Tuesday – Friday" value="5:30 pm" />
          <Row label="Sunday" value="20 minutes before each Mass" />
        </Block>

        <Block title="Holy Rosary">
          <Row label="Tuesday – Friday" value="5:30 pm" />
          <Row label="Sunday" value="7:00 am" />
        </Block>
      </div>

      <div className="md:col-span-2 md:pt-4">
        <Block
          title="Eucharistic Adoration & Morning Prayer"
          note="Quiet prayer in the church, open to all."
        >
          <Row
            label="St. Joseph Catholic Church — Monday to Saturday"
            value="6:45 am"
          />
          <Row label="Morning Prayer included" value="6:45 am" />
          <Row label="Adoration — 2nd Wednesday of the month" value="7:00 pm" />
        </Block>
      </div>
    </div>
  );
}

export default MassSchedule;
