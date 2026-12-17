import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scam Art",
  description:
    "A community gallery of satire, warning posters and protest art about crypto scams. Turning the playbook into a punchline.",
};

export default async function ScamArtPage() {
  const pieces = await prisma.scamArt.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Community gallery"
        title="Scam art"
        lede="What losing everything to a promise looks like, made by the people it happened to. Physical work and NFTs, side by side."
        aside={
          <ButtonLink href="mailto:art@btcscam.com?subject=Scam%20Art%20submission" variant="primary">
            Submit your work
          </ButtonLink>
        }
      />

      {/* ── The wall ── */}
      {pieces.length === 0 ? (
        <EmptyState
          title="The gallery is being hung"
          hint="No pieces published yet. Send us your posters, memes and paintings. The sharpest work goes on the wall."
          action={
            <ButtonLink
              href="mailto:art@btcscam.com?subject=Scam%20Art%20submission"
              variant="ghost"
              size="sm"
            >
              Submit your art
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.map((art) => (
            <figure key={art.id} className="flex flex-col border border-rule bg-card">
              <div
                className="border-b border-rule bg-surface-alt bg-cover bg-center"
                style={{
                  aspectRatio: "4/5",
                  ...(art.imageUrl ? { backgroundImage: `url(${art.imageUrl})` } : {}),
                }}
                role="img"
                aria-label={`${art.title} by ${art.artist}`}
              />
              <figcaption className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-[19px] leading-[1.3] text-ink">{art.title}</h2>
                {art.description && (
                  <p
                    className="mt-2 text-[15px] leading-[1.55] text-body-2"
                    style={{ textWrap: "pretty" }}
                  >
                    {art.description}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap justify-between gap-x-3 gap-y-1 pt-4 text-[13px]">
                  <span className="font-semibold text-body-2">{art.artist}</span>
                  <span className="text-meta">{art.imageLabel}</span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* ── Open call ── */}
      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border border-rule bg-surface-dim p-6">
        <div>
          <div className="kicker text-accent">Open call</div>
          <div className="mt-1.5 font-display text-[20px] leading-[1.25] text-ink">Issue 04 cover</div>
        </div>
        <p className="text-[15px] leading-[1.6] text-body-2">
          Artists keep 70% of sales. 30% funds the watch.
        </p>
      </div>
    </div>
  );
}
