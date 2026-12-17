import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui";
import { byline } from "@/lib/format";
import { EpisodeRows, type CastEpisode } from "./_components/EpisodeRows";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ScamCast — The BTCSCAM Podcast & Video",
  description: "Deep-dives, victim interviews and on-chain post-mortems. Anatomy of the scams that mattered.",
};

const PLATFORMS = ["Apple Podcasts", "Spotify", "YouTube", "RSS feed"];

export default async function ScamCastPage() {
  const episodes = await prisma.mediaItem.findMany({
    orderBy: { publishedAt: "desc" },
  });

  const rows: CastEpisode[] = episodes.map((e, i) => ({
    id: e.id,
    ep: `Episode ${episodes.length - i}`,
    title: e.title,
    kind: e.kind,
    duration: e.duration,
    description: e.description,
    imageUrl: e.imageUrl,
    date: byline(e.publishedAt),
  }));

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="The crypto podcast"
        title="ScamCast"
        lede="Investigators, victims and the occasional reformed scammer. One scam mechanic per episode, taken apart slowly. New episodes on Fridays."
        aside={
          rows.length > 0 ? (
            <div className="text-right">
              <div className="font-display text-[36px] leading-none text-ink">{rows.length}</div>
              <div className="mt-1.5 text-[14px] text-meta">
                {rows.length === 1 ? "episode" : "episodes"} so far
              </div>
            </div>
          ) : undefined
        }
      >
        <p className="text-[14px] text-meta">Available on {PLATFORMS.join(" · ")}</p>
      </PageHeader>

      {rows.length === 0 ? (
        <EmptyState
          title="No episodes published yet"
          hint="The feed is warming up. Subscribe on your platform of choice to catch the first drop."
        />
      ) : (
        <>
          <EpisodeRows episodes={rows} />
          <p className="mt-8 text-[14px] text-meta">
            Every episode ships with a full transcript and the database entries it references.
          </p>
        </>
      )}
    </div>
  );
}
