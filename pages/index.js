import Announcements from "@/components/Announcements";
import Hero from "@/components/Hero";
import Layout from "@/components/Layout";
import MassSchedule from "@/components/Mass_Schedule";
import Welcome from "@/components/Welcome";
import { useState } from "react";
import Link from "next/link";
import AnnouncementDoc from "@/components/AnnouncementDocs";
import LiturgicalResponse from "@/components/LiturgicalProgram";
import SEO from "@/components/SEO";
import ZakaSearchModal from "@/components/ZakaSearchModal";
import ZakaGiving from "@/components/ZakaGiving";

const quickLinks = [
  {
    title: "Mass Times",
    description: "Weekend and weekday Masses across the parish.",
    href: "#mass-times",
  },
  {
    title: "Events",
    description: "What is coming up in the life of the parish.",
    href: "/community",
  },
  {
    title: "Bulletin",
    description: "This week's bulletin and past editions.",
    href: "/welcome/bulletin",
  },
  {
    title: "Announcements",
    description: "Parish notices, mass animation and marriage banns.",
    href: "#notices",
  },
  {
    title: "Zaka",
    description: "Pay your zaka by M-Pesa to either parish paybill.",
    href: "#zaka",
  },
];

function SectionHeading({ eyebrow, title, lede }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-primary1">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-display text-3xl text-primary md:text-4xl">
        {title}
      </h2>
      {lede && (
        <p className="mt-3 text-[0.95rem] leading-relaxed text-gray-600">
          {lede}
        </p>
      )}
    </div>
  );
}

export default function Home() {
  const [isZakaModalOpen, setIsZakaModalOpen] = useState(false);

  return (
    <Layout>
      <SEO
        title="Home | St. Joseph Catholic Church Kahawa Sukari"
        description="Welcome to St. Joseph Catholic Church Kahawa Sukari - A vibrant faith community in Nairobi, Kenya. Join us for Mass, events, and spiritual growth."
        keywords="Catholic Church Nairobi, Kahawa Sukari Parish, Mass Times, Church Events, Catholic Community Kenya"
        url="https://stjosephchurchkahawasukari.org"
      />

      <Hero
        imageUrl="/images/church-exterior.jpg"
        eyebrow="St. Joseph Catholic Church · Kahawa Sukari"
        title="Living in Love"
        text="We are born to love, we live to love, and we will die to love still more."
        link="#mass-times"
        linkTitle="Mass Times"
        secondaryLink="/welcome/bulletin"
        secondaryLinkTitle="Parish Bulletin"
      />

      <div className="mx-auto max-w-6xl px-6">
        {/* Parish notices */}
        <section
          id="notices"
          className="grid gap-10 border-b border-gray-200 py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
        >
          <SectionHeading
            eyebrow="Parish notices"
            title="Latest announcements"
            lede="Schedules, meetings and everything the parish needs to know this week."
          />
          <Announcements maxItems={3} />
        </section>

        {/* Quick links */}
        <nav
          aria-label="Quick links"
          className="grid grid-cols-1 gap-x-10 gap-y-10 border-b border-gray-200 py-14 sm:grid-cols-2 lg:grid-cols-5"
        >
          {quickLinks.map((link, index) => (
            <Link key={link.title} href={link.href} className="group block">
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-secondary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2 className="mt-3 font-display text-2xl text-primary transition-colors group-hover:text-primary1">
                {link.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {link.description}
              </p>
            </Link>
          ))}
        </nav>

        {/* Zaka */}
        <div className="border-b border-gray-200">
          <ZakaGiving onFindZaka={() => setIsZakaModalOpen(true)} />
        </div>

        {/* Mass & prayer times */}
        <section id="mass-times" className="border-b border-gray-200 py-20">
          <SectionHeading
            eyebrow="The week"
            title="Mass & prayer times"
            lede="Weekday and Sunday Masses at both churches, with confessions, adoration and the rosary."
          />
          <div className="mt-6">
            <MassSchedule />
          </div>
        </section>

        {/* Liturgical programme */}
        <section id="liturgy" className="border-b border-gray-200 py-20">
          <SectionHeading
            eyebrow="This week"
            title="Liturgical programme"
            lede="Celebrations, readings and the order of service for each day."
          />
          <div className="mt-6">
            <LiturgicalResponse />
          </div>
        </section>

        {/* Weekly bulletin */}
        <section id="announcements" className="border-b border-gray-200 py-20">
          <SectionHeading
            eyebrow="Weekly bulletin"
            title="Mass animation & banns"
            lede="Which group is serving at each Mass, and the marriage banns being published."
          />
          <div className="mt-6">
            <AnnouncementDoc />
          </div>
        </section>
      </div>

      <Welcome />

      <div className="mx-auto max-w-6xl px-6">
        {/* Visit */}
        <section className="py-20">
          <div>
            <SectionHeading
              eyebrow="Visit"
              title="Come and see"
              lede="The church is open through the week for prayer, and the office is glad to help with any enquiry."
            />

            <dl className="mt-12 grid gap-x-10 gap-y-8 text-[0.95rem] sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                  Address
                </dt>
                <dd className="mt-2 leading-relaxed text-gray-700">
                  Baringo Road, Kahawa Sukari
                  <br />
                  P.O. Box 16652, 00620 Mobil Plaza, Nairobi
                </dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                  Office hours
                </dt>
                <dd className="mt-2 leading-relaxed text-gray-700">
                  Tuesday – Friday, 8:00 am – 5:00 pm
                  <br />
                  Saturday, 8:00 am – 12:00 pm
                </dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gray-500">
                  Contact
                </dt>
                <dd className="mt-2 leading-relaxed text-gray-700">
                  <a
                    href="tel:+254726145609"
                    className="underline decoration-secondary decoration-2 underline-offset-4 transition-colors hover:text-primary1"
                  >
                    0726 145 609
                  </a>
                  <br />
                  <a
                    href="mailto:stjosephccks@gmail.com"
                    className="underline decoration-secondary decoration-2 underline-offset-4 transition-colors hover:text-primary1"
                  >
                    stjosephccks@gmail.com
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      <ZakaSearchModal
        isOpen={isZakaModalOpen}
        onClose={() => setIsZakaModalOpen(false)}
      />
    </Layout>
  );
}
