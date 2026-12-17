import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink, PageHeader, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Magazine — Investigations & Field Guides",
  description: "Long-form investigations, deep field guides and the reporting behind the headlines.",
};

const MAG_CATEGORIES = ["investigation", "magazine", "field-guide"];

const CURRENT_COVER =
  "https://commons.wikimedia.org/wiki/Special:FilePath/The_Triumph_of_Death_by_Pieter_Bruegel_the_Elder.jpg?width=1200";

const BACK_ISSUES = [
  {
    n: "Issue 02",
    season: "Spring 2026",
    title: "Exit Liquidity",
    dek: "Anatomy of five exchange collapses — and the 23-day warning window.",
    cover:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Rembrandt_Christ_in_the_Storm_on_the_Lake_of_Galilee.jpg?width=600",
  },
  {
    n: "Issue 01",
    season: "Winter 2026",
    title: "The First Rug",
    dek: "Launch issue: a natural history of crypto scams, 2011 to today.",
    cover:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Jheronimus_Bosch_011.jpg?width=600",
  },
];

export default async function MagazinePage() {
  const user = await getSession();

  const [pieces, savedRows] = await Promise.all([
    prisma.article.findMany({
      where: { status: "published", category: { in: MAG_CATEGORIES } },
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 24,
      include: { author: true },
    }),
    user
      ? prisma.savedArticle.findMany({ where: { userId: user.id }, select: { articleId: true } })
      : Promise.resolve([]),
  ]);

  const savedSet = new Set(savedRows.map((r) => r.articleId));
  const contents = pieces.slice(0, 6);

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Magazine"
        title="Ideas for a Bitcoin that doesn't eat its readers."
        lede="Long-form investigations, field guides and history from BTC Scam Press. Quarterly and ad-free: printed on paper, free online forever."
        aside={
          <ButtonLink href="/subscribe" variant="primary">
            Subscribe in print, $48/yr
          </ButtonLink>
        }
      />

      {/* ── Current issue ── */}
      <section id="current-issue" className="scroll-mt-24">
        <SectionHeader title="Current issue" />
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] md:items-start">
          <Link
            href="/news"
            aria-label="Issue 03 cover: Bruegel, The Triumph of Death — read online"
            className="group block w-full max-w-[360px] overflow-hidden border border-rule bg-surface-alt hover:border-ink"
          >
            <div
              className="zoom-img bg-cover bg-center"
              style={{ aspectRatio: "3/4", backgroundImage: `url(${CURRENT_COVER})` }}
              aria-hidden="true"
            />
          </Link>

          <div className="min-w-0">
            <div className="kicker text-accent">Issue 03 · Summer 2026</div>
            <h3
              className="mt-2 font-display text-ink"
              style={{ fontSize: "clamp(28px,3.4vw,40px)", lineHeight: 1.1 }}
            >
              The Drainer Economy
            </h3>
            <p className="mt-3 max-w-[52ch] text-[17px] leading-[1.6] text-body-2">
              Kits, affiliates and the $99-a-week subscription to crime. 128 pages, no ads.
            </p>

            {/* Issue contents: published magazine / investigation pieces */}
            {contents.length > 0 && (
              <div className="mt-8">
                <div className="kicker text-meta border-b border-ink pb-2.5">In this issue</div>
                {contents.map((a, i) => (
                  <Link
                    key={a.id}
                    href={`/article/${a.slug}`}
                    className="group flex items-baseline gap-4 border-b border-rule py-3.5 hover:no-underline"
                  >
                    <span className="w-6 flex-none text-[13px] font-semibold tabular-nums text-faint">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="font-display text-[18px] leading-[1.3] text-ink group-hover:underline underline-offset-4 decoration-1">
                        {a.title}
                      </span>
                      {savedSet.has(a.id) && <span className="eyebrow ml-2.5">Saved</span>}
                      {a.dek && (
                        <span className="mt-1 block text-[15px] leading-[1.5] text-meta line-clamp-2">
                          {a.dek}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            <ButtonLink href="/news" variant="ghost" className="mt-7">
              Read the digital edition →
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ── Back issues ── */}
      <section className="mt-16">
        <SectionHeader title="Back issues" />
        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {BACK_ISSUES.map((i) => (
            <Link key={i.n} href="/news" className="group block hover:no-underline">
              <div className="overflow-hidden border border-rule bg-surface-alt group-hover:border-ink">
                <div
                  className="zoom-img bg-cover bg-center"
                  style={{ aspectRatio: "3/4", backgroundImage: `url(${i.cover})` }}
                  role="img"
                  aria-label={`Cover: ${i.title}`}
                />
              </div>
              <div className="kicker mt-4 text-accent">
                {i.n} · {i.season}
              </div>
              <div className="mt-1.5 font-display text-[20px] leading-[1.28] text-ink group-hover:underline underline-offset-4 decoration-1">
                {i.title}
              </div>
              <p className="mt-2 max-w-[40ch] text-[15px] leading-[1.55] text-body-2">{i.dek}</p>
            </Link>
          ))}

          <div className="self-start border border-rule bg-surface-dim p-6">
            <div className="kicker text-accent">The catalog</div>
            <div className="mt-2 font-display text-[20px] leading-[1.28] text-ink">
              Every edition, free online forever
            </div>
            <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
              Print runs sell out. Every issue stays free online.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
