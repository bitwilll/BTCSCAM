"use client";

import Link from "next/link";
import { useState } from "react";
import { SeverityTag } from "@/components/ui";

export type HeroSlide = {
  slug: string;
  title: string;
  dek: string | null;
  kicker: string;
  severity: string;
  image: string | null;
  byline: string;
};

const ROTATE_MS = 7000;

// The home page hero: the top stories, one at a time, on a near-black band.
// The orange bar under the active headline fills over ROTATE_MS and its end is what
// moves to the next story, so pausing the bar (hover, keyboard focus) pauses the
// rotation, and with reduced motion (no animation) the hero simply stays put.
// Every slide sits in the same grid cell, so the band is as tall as the tallest slide
// and never jumps; only the incoming slide fades, so two headlines are never on screen
// at once.
export function NewsCarousel({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  if (n === 0) return null;

  const go = (k: number) => setActive(((k % n) + n) % n);
  const arrow =
    "grid h-11 w-11 place-items-center border border-dark-line text-paper cursor-pointer bg-transparent hover:border-brand hover:text-brand";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Top stories"
      className="bg-dark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="page py-8 sm:py-12 lg:py-14">
        <div className="grid gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-center">
          {/* ── headline ── */}
          <div className="order-2 grid lg:order-1">
            {slides.map((s, i) => (
              <div
                key={s.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}`}
                aria-hidden={i !== active}
                className={`[grid-area:1/1] flex flex-col justify-center ${
                  i === active ? "opacity-100 transition-opacity duration-500" : "invisible opacity-0"
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="kicker text-brand">{s.kicker}</span>
                  <SeverityTag severity={s.severity} />
                </div>
                <h2
                  className="mt-4 font-display text-paper"
                  style={{ fontSize: "clamp(28px,3.2vw,42px)", lineHeight: 1.1, textWrap: "balance" }}
                >
                  <Link href={`/article/${s.slug}`} className="hover:underline underline-offset-[6px] decoration-1">
                    {s.title}
                  </Link>
                </h2>
                {s.dek && (
                  <p
                    className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-ticker line-clamp-3"
                    style={{ textWrap: "pretty" }}
                  >
                    {s.dek}
                  </p>
                )}
                <div className="mt-4 text-[14px] text-faint">{s.byline}</div>
                <div className="mt-7">
                  <Link
                    href={`/article/${s.slug}`}
                    className="inline-flex min-h-11 items-center bg-brand px-5 text-[15px] font-semibold text-ink hover:brightness-95 hover:no-underline"
                  >
                    Read the story
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* ── cover ── */}
          <div className="order-1 grid aspect-[16/10] overflow-hidden bg-dark-line lg:order-2">
            {slides.map((s, i) => (
              <Link
                key={s.slug}
                href={`/article/${s.slug}`}
                tabIndex={-1}
                aria-hidden="true"
                className={`[grid-area:1/1] bg-cover bg-center transition-opacity duration-700 ${
                  i === active ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
                style={s.image ? { backgroundImage: `url(${s.image})` } : undefined}
              />
            ))}
          </div>
        </div>

        {/* ── which story, and how long until the next ── */}
        {n > 1 && (
          <div className="mt-9 flex items-start gap-5 lg:mt-12">
            <div className="grid min-w-0 flex-1 gap-3 sm:gap-5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
              {slides.map((s, i) => (
                <button
                  key={s.slug}
                  type="button"
                  aria-label={`Story ${i + 1} of ${n}: ${s.title}`}
                  aria-current={i === active}
                  onClick={() => go(i)}
                  className="group block min-h-11 cursor-pointer border-0 bg-transparent p-0 text-left"
                >
                  <span className="block h-[3px] overflow-hidden bg-dark-line">
                    {i === active && (
                      <span
                        key={active}
                        className="hero-progress"
                        style={{
                          animationDuration: `${ROTATE_MS}ms`,
                          animationPlayState: paused ? "paused" : "running",
                        }}
                        onAnimationEnd={() => go(active + 1)}
                      />
                    )}
                  </span>
                  <span
                    className={`mt-3 hidden text-[14px] leading-[1.4] lg:line-clamp-2 ${
                      i === active ? "text-paper" : "text-faint group-hover:text-ticker"
                    }`}
                  >
                    {s.title}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex flex-none gap-2">
              <button type="button" aria-label="Previous story" onClick={() => go(active - 1)} className={arrow}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m14 6-6 6 6 6" />
                </svg>
              </button>
              <button type="button" aria-label="Next story" onClick={() => go(active + 1)} className={arrow}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m10 6 6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
