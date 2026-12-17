import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { Container, EmptyState, FilterChip, PageHeader, Pagination } from "@/components/ui";
import { ArticleCard, ArticleRow, categoryMeta } from "@/components/content/cards";
import { getArchiveMonths, monthHref, monthLabel } from "@/lib/archive";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Latest Crypto Scam News",
  description: "Community-verified reporting on the scams, drainers and exchange failures moving right now.",
};

// The sections offered as filters.
const NEWS_FILTERS = [
  "news",
  "threat-intel",
  "exchange-watch",
  "field-guide",
  "data",
  "community-win",
  "investigation",
] as const;

const PER_PAGE = 15;

type SearchParams = Promise<{ category?: string; page?: string }>;

export default async function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;

  const active =
    sp.category && NEWS_FILTERS.includes(sp.category as (typeof NEWS_FILTERS)[number])
      ? sp.category
      : undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const where = { status: "published", ...(active ? { category: active } : {}) };

  const [articles, total, months] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { author: true },
    }),
    prisma.article.count({ where }),
    getArchiveMonths(),
  ]);

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (active) params.set("category", active);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/news?${qs}` : "/news";
  };

  // The first page opens on the newest story as a large card; later pages are plain lists.
  const [lead, ...rest] = page === 1 ? articles : [undefined, ...articles];
  const recentMonths = months.filter((m) => m.stories > 0).slice(0, 8);

  return (
    <Container className="py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Newsroom"
        title={active ? categoryMeta(active).label : "Latest news"}
        lede="Everything crossing the desk: scam alerts, threat intelligence, exchange watch and field guides, newest first."
      >
        <nav aria-label="Filter by section" className="flex flex-wrap gap-2">
          <FilterChip href="/news" label="All" active={!active} />
          {NEWS_FILTERS.map((cat) => (
            <FilterChip
              key={cat}
              href={`/news?category=${cat}`}
              label={categoryMeta(cat).label}
              active={active === cat}
            />
          ))}
        </nav>
      </PageHeader>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
        <div>
          {articles.length > 0 ? (
            <>
              {lead && (
                <div className="border-b border-rule pb-8">
                  <ArticleCard article={lead} size="lg" />
                </div>
              )}
              {rest.map((a) => a && <ArticleRow key={a.id} article={a} />)}
              <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} hrefFor={hrefFor} />
            </>
          ) : (
            <EmptyState
              title="Nothing filed here yet"
              hint={
                active
                  ? `No published stories under ${categoryMeta(active).label}. Try another section.`
                  : "Check back shortly. The desk files new reports daily."
              }
            />
          )}
        </div>

        <aside className="flex flex-col gap-8">
          <div className="border border-rule bg-card p-6">
            <div className="kicker text-accent">The archive</div>
            <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
              Older stories and past alerts stay on the record, month by month.
            </p>
            <ul className="mt-4 border-t border-rule">
              {recentMonths.map((m) => (
                <li key={`${m.year}-${m.month}`} className="border-b border-rule">
                  <Link
                    href={monthHref(m.year, m.month)}
                    className="group flex items-baseline justify-between gap-3 py-2.5 hover:no-underline"
                  >
                    <span className="text-[15px] font-medium text-ink group-hover:underline underline-offset-4">
                      {monthLabel(m.year, m.month)}
                    </span>
                    <span className="text-[13px] text-meta">{m.stories}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/archive"
              className="mt-4 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
            >
              Search the full archive →
            </Link>
          </div>

          <div className="border border-rule bg-surface-dim p-6">
            <div className="kicker text-meta">Seen something?</div>
            <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
              Something that should be on the record? Send the desk what you have.
            </p>
            <Link
              href="/report"
              className="mt-3 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
            >
              Report a scam →
            </Link>
          </div>
        </aside>
      </div>
    </Container>
  );
}
