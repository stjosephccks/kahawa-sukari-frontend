import Link from "next/link";
import React from "react";
import Image from "next/image";

function Hero({
  imageUrl,
  eyebrow,
  title,
  text,
  link,
  linkTitle,
  secondaryLink,
  secondaryLinkTitle,
  alt = "St. Joseph Catholic Church, Kahawa Sukari",
}) {
  return (
    <section className="relative isolate flex min-h-[46vh] w-full items-end overflow-hidden bg-primary md:min-h-[52vh] lg:min-h-[60vh]">
      <Image
        src={imageUrl}
        alt={alt}
        fill
        priority
        quality={80}
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/70 to-primary/15" />

      <div className="relative mx-auto w-full max-w-6xl px-6 pb-14 pt-32 md:pb-20">
        {eyebrow && (
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-secondary">
            {eyebrow}
          </p>
        )}

        <h1 className="mt-4 max-w-3xl font-display text-4xl font-medium leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
          {title}
        </h1>

        {text && (
          <p className="mt-5 max-w-2xl font-display text-lg italic leading-relaxed text-white/80 md:text-xl">
            {text}
          </p>
        )}

        {(link || secondaryLink) && (
          <div className="mt-9 flex flex-wrap items-center gap-4">
            {link && (
              <Link
                href={link}
                className="inline-flex items-center bg-white px-7 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-primary transition-colors hover:bg-secondary"
              >
                {linkTitle}
              </Link>
            )}
            {secondaryLink && (
              <Link
                href={secondaryLink}
                className="inline-flex items-center border border-white/40 px-7 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white hover:bg-white/10"
              >
                {secondaryLinkTitle}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default Hero;
