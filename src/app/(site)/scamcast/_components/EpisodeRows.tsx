"use client";

import { useState } from "react";
import { SectionHeader } from "@/components/ui";

export type CastEpisode = {
  id: string;
  ep: string;
  title: string;
  kind: string;
  duration: string | null;
  description: string;
  imageUrl: string | null;
  date: string;
};

/** Play / stop toggle. The latest episode gets the one solid button; rows get outlines. */
function PlayButton({
  playing,
  onClick,
  label,
  solid = false,
}: {
  playing: boolean;
  onClick: () => void;
  label: string;
  solid?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={playing}
      aria-label={playing ? `Stop ${label}` : `Play ${label}`}
      className={`inline-flex flex-none min-h-11 min-w-[96px] items-center justify-center gap-2 px-5 py-2 font-sans text-[15px] font-semibold border border-ink cursor-pointer ${
        solid && !playing
          ? "bg-ink text-paper hover:bg-action-hover"
          : "bg-transparent text-ink hover:bg-ink hover:text-paper"
      }`}
    >
      <span aria-hidden="true" className="text-[11px]">
        {playing ? "■" : "▶"}
      </span>
      {playing ? "Stop" : "Play"}
    </button>
  );
}

function ProgressBar({ duration }: { duration: string | null }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="h-1 flex-1 bg-surface-alt" aria-hidden="true">
        <div className="h-full w-[34%] bg-ink" />
      </div>
      <span className="text-[13px] tabular-nums text-meta">16:24 / {duration ?? "—"}</span>
    </div>
  );
}

function EpisodeMeta({ kind, duration }: { kind: string; duration: string | null }) {
  return (
    <span className="capitalize">
      {kind}
      {duration ? ` · ${duration}` : ""}
    </span>
  );
}

export function EpisodeRows({ episodes }: { episodes: CastEpisode[] }) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const toggle = (id: string) => setPlayingId((cur) => (cur === id ? null : id));

  const [featured, ...rest] = episodes;
  if (!featured) return null;

  const featPlaying = playingId === featured.id;

  return (
    <>
      {/* ── Latest episode ── */}
      <article
        className={`grid items-stretch border border-rule bg-card ${
          featured.imageUrl ? "md:grid-cols-2" : ""
        }`}
      >
        {featured.imageUrl && (
          <div
            className="min-h-[220px] bg-surface-alt bg-cover bg-center dark:ring-1 dark:ring-white/10"
            style={{ backgroundImage: `url(${featured.imageUrl})` }}
            role="img"
            aria-label={`Cover art: ${featured.title}`}
          />
        )}
        <div className="flex flex-col justify-center p-6 lg:p-10">
          <div className="kicker text-accent">Latest episode</div>
          <h2
            className="mt-2.5 font-display text-ink"
            style={{ fontSize: "clamp(24px,2.6vw,32px)", lineHeight: 1.15, textWrap: "balance" }}
          >
            {featured.title}
          </h2>
          <div className="mt-2.5 text-[13px] text-meta">
            {featured.ep} · {featured.date} ·{" "}
            <EpisodeMeta kind={featured.kind} duration={featured.duration} />
          </div>
          <p
            className="mt-3 max-w-[60ch] text-[16px] leading-[1.6] text-body-2"
            style={{ textWrap: "pretty" }}
          >
            {featured.description}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <PlayButton
              solid
              playing={featPlaying}
              onClick={() => toggle(featured.id)}
              label={featured.title}
            />
            <span className="text-[13px] text-meta">Transcript available</span>
          </div>
          {featPlaying && <ProgressBar duration={featured.duration} />}
        </div>
      </article>

      {/* ── Earlier episodes ── */}
      {rest.length > 0 && (
        <section className="mt-14">
          <SectionHeader title="Earlier episodes" className="!mb-0" />
          {rest.map((e) => {
            const playing = playingId === e.id;
            return (
              <div
                key={e.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-3.5 border-b border-rule py-5"
              >
                <div className="min-w-0 flex-[1_1_300px]">
                  <div className="text-[13px] text-meta">
                    {e.ep} · {e.date}
                  </div>
                  <h3 className="mt-1 font-display text-[20px] leading-[1.28] text-ink">{e.title}</h3>
                  <div className="mt-1 text-[13px] text-meta">
                    <EpisodeMeta kind={e.kind} duration={e.duration} /> · Transcript available
                  </div>
                  {playing && <ProgressBar duration={e.duration} />}
                </div>
                <PlayButton playing={playing} onClick={() => toggle(e.id)} label={e.title} />
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
