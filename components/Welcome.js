import Image from "next/image";
import Link from "next/link";
import React from "react";

function Welcome() {
  return (
    <section id="welcome" className="border-b border-gray-200 py-20">
      <div className="mx-auto grid max-w-6xl items-start gap-12 px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <figure>
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-gray-100">
            <Image
              src="/images/st-joseph.jpg"
              alt="Saint Joseph holding the Christ Child, by Guido Reni"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
              quality={85}
            />
          </div>
          <figcaption className="mt-3 text-xs text-gray-500">
            Saint Joseph and the Christ Child — Guido Reni
          </figcaption>
        </figure>

        <div>
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-primary1">
            Who we are
          </p>
          <h2 className="mt-3 font-display text-3xl text-primary md:text-4xl">
            Welcome to St. Joseph Catholic Church
          </h2>
          <p className="mt-3 font-display text-lg italic text-gray-600">
            A vibrant community of faith in Kahawa Sukari
          </p>

          <div className="mt-6 space-y-4 text-[0.95rem] leading-relaxed text-gray-700">
            <p>
              St. Joseph Catholic Church is located along Baringo Road, Kahawa
              Sukari. The parish is under the pastoral care of the{" "}
              <Link
                href="https://sancarlo.org/en/who-we-are/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline decoration-secondary decoration-2 underline-offset-4 transition-colors hover:text-primary1"
              >
                Priestly fraternity of St. Charles Borromeo
              </Link>
              . Since 1998, St. Joseph Catholic Church has been a living
              testimony of faith.
            </p>
            <p>
              We invite you to learn more about our parish resources and to
              become actively involved in the life of our community. It is our
              sincere hope that we, as a united body of believers in the Risen
              Lord, continue to point one another to Him, and by our witness,
              continue to invite the world around us to know the One who gives
              us life.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/welcome"
              className="inline-flex items-center bg-primary px-7 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-primary-dark"
            >
              Learn more
            </Link>
            <Link
              href="/catechesis"
              className="inline-flex items-center border border-gray-300 px-7 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-primary transition-colors hover:border-primary"
            >
              Catechesis
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Welcome;
