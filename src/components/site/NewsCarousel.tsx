"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type HeroSlide = {
  slug: string;
  title: string;
  dek: string | null;
  kicker: string;
  severity: string;
  image: string | null;
  byline: string;
  credit: string | null;
};

// Chip fills, each dark enough to carry the white 11px label at 4.5:1 or better.
const SEV_COLOR: Record<string, string> = {
  critical: "#D2322E",
  high: "#C8473F",
  elevated: "#8A6D00",
};

const ROTATE_MS = 6000;

// Full-bleed homepage hero that auto-advances through the latest headlines every 6s.
// Crossfades between slides; pauses on hover/focus and under reduced-motion.
export function NewsCarousel({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const go = useCallback((k: number) => setActive(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (paused || reduced.current || n <= 1) return;
    const t = setInterval(() => setActive((p) => (p + 1) % n), ROTATE_MS);
    return () => clearInterval(t);
  }, [paused, n]);

  if (n === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Latest headlines"
      className="hero on-dark relative block w-screen overflow-hidden"
      style={{ marginLeft: "calc(50% - 50vw)", backgroundColor: "#101010" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {slides.map((s, idx) => (
        <Link
          key={s.slug}
          href={`/article/${s.slug}`}
          aria-hidden={idx !== active}
          tabIndex={idx === active ? 0 : -1}
          className="absolute inset-0 flex items-end justify-center transition-opacity duration-700 ease-out hover:no-underline"
          style={{
            opacity: idx === active ? 1 : 0,
            pointerEvents: idx === active ? "auto" : "none",
            backgroundColor: "#101010",
          }}
        >
          {/* Artwork and scrim are separate layers so a phone can stack them (globals.css,
              .hero-*): full 16:9 art on top, copy on solid ink below. */}
          {s.image && (
            <span aria-hidden="true" className="hero-art" style={{ backgroundImage: `url(${s.image})` }} />
          )}
          <span aria-hidden="true" className="hero-scrim" />
          <div className="relative w-full max-w-[1140px] sm:px-6">
            <div className="pt-6 pb-14 sm:py-10" style={{ paddingInline: "clamp(24px,4vw,48px)" }}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="kicker text-brand">{s.kicker}</span>
                {s.severity && s.severity !== "none" && (
                  <span
                    className="text-[11px] font-bold uppercase tracking-[.08em] text-white px-2 py-[3px]"
                    style={{ background: SEV_COLOR[s.severity] ?? "#C8473F" }}
                  >
                    {s.severity}
                  </span>
                )}
              </div>
              <span
                className="block mt-3.5 font-display text-paper max-w-[22ch]"
                style={{
                  fontSize: "clamp(27px,4.5vw,54px)",
                  lineHeight: 1.12,
                  textWrap: "balance",
                  textShadow: "0 2px 20px rgba(0,0,0,.6)",
                }}
              >
                {s.title}
              </span>
              {s.dek && (
                <p
                  className="mt-3 sm:mt-4 text-[16px] sm:text-[18px] leading-[1.55] sm:leading-[1.6] max-w-[52ch] max-sm:line-clamp-3"
                  style={{
                    color: "rgba(252,251,249,.9)",
                    textWrap: "pretty",
                    textShadow: "0 1px 12px rgba(0,0,0,.55)",
                  }}
                >
                  {s.dek}
                </p>
              )}
              <div
                className="mt-4 text-[14px] tracking-[.05em] uppercase"
                style={{ color: "rgba(252,251,249,.65)" }}
              >
                {s.byline}
                {s.credit ? ` · ${s.credit}` : ""}
              </div>
            </div>
          </div>
        </Link>
      ))}

      {n > 1 && (
        <>
          {/* progress dots */}
          <div
            className="absolute z-10 flex gap-2"
            style={{ left: "clamp(24px,4vw,48px)", bottom: 9 }}
          >
            {slides.map((s, idx) => (
              <button
                key={s.slug}
                type="button"
                aria-label={`Show headline ${idx + 1} of ${n}`}
                aria-current={idx === active}
                onClick={() => go(idx)}
                className="group/dot grid h-8 place-items-center cursor-pointer"
              >
                <span
                  className="block h-[6px] rounded-full transition-all duration-300"
                  style={{
                    width: idx === active ? 30 : 12,
                    background: idx === active ? "#E8552D" : "rgba(252,251,249,.6)",
                  }}
                />
              </button>
            ))}
          </div>
          {/* prev / next */}
          <button
            type="button"
            aria-label="Previous headline"
            onClick={() => go(active - 1)}
            className="hero-arrow absolute z-10 -translate-y-1/2 left-1 sm:left-4 w-11 h-11 grid place-items-center text-[30px] leading-none text-paper/80 hover:text-paper cursor-pointer"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next headline"
            onClick={() => go(active + 1)}
            className="hero-arrow absolute z-10 -translate-y-1/2 right-1 sm:right-4 w-11 h-11 grid place-items-center text-[30px] leading-none text-paper/80 hover:text-paper cursor-pointer"
          >
            ›
          </button>
        </>
      )}
    </section>
  );
}
