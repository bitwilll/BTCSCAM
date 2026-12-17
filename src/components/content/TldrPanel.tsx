import type { Tldr } from "@/lib/tldr";

// The TL;DR button on a story: one press opens the short version, in plain language.
// It is a native <details>, so it works without JavaScript, with a keyboard and with a
// screen reader, and the summary text is in the page for search engines either way.
export function TldrPanel({ tldr, minutes }: { tldr: Tldr; minutes: number }) {
  return (
    <details className="group mt-6 border border-rule bg-card open:border-ink">
      <summary className="flex cursor-pointer list-none items-center gap-3.5 px-4 py-3 select-none hover:bg-surface-dim sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="inline-flex h-8 flex-none items-center bg-brand px-2.5 text-[13px] font-bold tracking-[.06em] text-ink">
          TL;DR
        </span>
        <span className="min-w-0 flex-1 text-[15px] leading-snug text-ink">
          <span className="font-semibold">The short version</span>
          <span className="text-meta max-sm:hidden"> · plain language, instead of the {minutes}-minute read</span>
        </span>
        <span className="flex-none text-[14px] font-semibold text-accent">
          <span className="group-open:hidden">Show</span>
          <span className="hidden group-open:inline">Hide</span>
        </span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="flex-none text-accent transition-transform group-open:rotate-180"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>

      <div className="border-t border-rule px-4 pt-5 pb-6 sm:px-6">
        {tldr.gist && (
          <p className="font-display text-[21px] leading-[1.35] text-ink sm:text-[23px]" style={{ textWrap: "pretty" }}>
            {tldr.gist}
          </p>
        )}
        {tldr.points.length > 0 && (
          <ul className="mt-5 flex flex-col gap-3">
            {tldr.points.map((p) => (
              <li key={p} className="flex gap-3 text-[16px] leading-[1.55] text-body-2">
                <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 flex-none bg-brand" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        )}
        {tldr.action && (
          <div className="mt-5 border-l-[3px] border-brand bg-surface-dim px-4 py-3.5">
            <div className="kicker text-accent">What to do</div>
            <p className="mt-1 text-[16px] font-medium leading-[1.5] text-ink">{tldr.action}</p>
          </div>
        )}
        <p className="mt-4 text-[13px] text-meta">A summary of this story. The details and sources are in the full text below.</p>
      </div>
    </details>
  );
}
