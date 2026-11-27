import React, { useEffect, useState } from "react";

function Footer() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      window.scrollY > 500 ? setIsVisible(true) : setIsVisible(false);
    };
    window.addEventListener("scroll", toggleVisibility);

    return () => {
      window.removeEventListener("scroll", toggleVisibility);
    };
  }, []);

  const scrollToTop = () => {
    isVisible &&
      window.scrollTo({
        top: 0,
        behavior: "auto",
      });
  };

  return (
    <footer className="bg-primary">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-start justify-between gap-8 border-b border-white/15 pb-8">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-secondary">
              St. Joseph Catholic Church
            </p>
            <p className="mt-2 font-display text-2xl text-white">
              Kahawa Sukari, Nairobi
            </p>
          </div>

          <button
            onClick={scrollToTop}
            className={`flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-white/70 transition-opacity duration-200 hover:text-white ${
              isVisible ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.5 15.75l7.5-7.5 7.5 7.5"
              />
            </svg>
            Back to top
          </button>
        </div>

        <div className="grid gap-10 pt-8 text-sm text-white/70 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h4 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-white/50">
              Office hours
            </h4>
            <p className="mt-3 leading-relaxed">
              Tuesday – Friday
              <br />
              8:00 am – 5:00 pm
            </p>
            <p className="mt-2 leading-relaxed">
              Saturday
              <br />
              8:00 am – 12:00 pm
            </p>
          </div>

          <div>
            <h4 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-white/50">
              Contact
            </h4>
            <p className="mt-3 leading-relaxed">
              <a
                className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
                href="tel:+254726145609"
              >
                0726 145 609
              </a>
            </p>
            <p className="mt-2 leading-relaxed">
              <a
                className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
                href="mailto:stjosephccks@gmail.com"
              >
                stjosephccks@gmail.com
              </a>
            </p>
          </div>

          <div>
            <h4 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-white/50">
              Address
            </h4>
            <p className="mt-3 leading-relaxed">
              Baringo Road, Kahawa Sukari
              <br />
              P O Box 16652, 00620 Mobil Plaza
            </p>
          </div>

          <div>
            <h4 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-white/50">
              Parish
            </h4>
            <p className="mt-3 leading-relaxed">
              Under the pastoral care of the Priestly Fraternity of St. Charles
              Borromeo.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
