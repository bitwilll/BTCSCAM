import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { Container, EmptyState, FilterChip, PageHeader, Pagination, SectionHeader } from "@/components/ui";
import { ArticleRow, categoryMeta } from "@/components/content/cards";
import { MONTH_NAMES, PUBLIC_STATUSES, getArchiveMonths, monthHref } from "@/lib/archive";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Archive — Every Story and Alert",
  description:
    "Every story BTCSCAM.COM has published and every alert it has issued, kept on the record and browsable by month, section or search.",
};

const PER_PAGE = 20;

type SearchParams = Promise<{ q?: string; section?: string; page?: string }>;

export default async function ArchivePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [months, sections] = await Promise.all([
    getArchiveMonths(),
    prisma.article.groupBy({
      by: ["category"],
      where: { status: { in: PUBLIC_STATUSES } },
      _count: true,
      orderBy: { category: "asc" },
    }),
  ]);
  const section = sections.some((s) => s.category === sp.section) ? sp.section : undefined;
  const filtering = Boolean(q || section);

  const where = {
    status: { in: PUBLIC_STATUSES },
    ...(section ? { category: section } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { dek: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [results, total] = filtering
    ? await Promise.all([
        prisma.article.findMany({
          where,
          orderBy: { publishedAt: "desc" },
          skip: (page - 1) * PER_PAGE,
          take: PER_PAGE,
          include: { author: true },
        }),
        prisma.article.count({ where }),
      ])
    : [[], 0];

  const storyTotal = months.reduce((n, m) => n + m.stories, 0);
  const alertTotal = months.reduce((n, m) => n + m.alerts, 0);
  const years = [...new Set(months.map((m) => m.year))];
  const oldest = months[months.length - 1];

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (section) params.set("section", section);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/archive?${qs}` : "/archive";
  };
  const sectionHref = (cat?: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat) params.set("section", cat);
    const qs = params.toString();
    return qs ? `/archive?${qs}` : "/archive";
  };

  return (
    <Container className="py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Newsroom"
        title="The archive"
        lede="Nothing we publish is taken off the record. Every story and every alert stays here, by month, so a scam that resurfaces can be checked against what was known at the time."
        crumbs={[{ label: "Front page", href: "/" }, { label: "Archive" }]}
        aside={
          storyTotal > 0 ? (
            <dl className="grid grid-cols-2 gap-px border border-rule bg-rule text-left">
              <div className="bg-card px-5 py-4">
                <dd className="font-display text-[28px] leading-none text-ink">{num(storyTotal)}</dd>
                <dt className="mt-1.5 text-[13px] text-meta">stories</dt>
              </div>
              <div className="bg-card px-5 py-4">
                <dd className="font-display text-[28px] leading-none text-ink">{num(alertTotal)}</dd>
                <dt className="mt-1.5 text-[13px] text-meta">alerts issued</dt>
              </div>
            </dl>
          ) : undefined
        }
      >
        {/* Search the whole record by headline or standfirst. */}
        <form action="/archive" role="search" className="flex max-w-[620px] flex-col gap-2 sm:flex-row">
          {section && <input type="hidden" name="section" value={section} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search every headline"
            aria-label="Search the archive"
            className="min-w-0 flex-1 h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink"
          />
          <button
            type="submit"
            className="h-12 flex-none px-6 text-[15px] font-semibold bg-ink text-paper cursor-pointer hover:bg-action-hover"
          >
            Search
          </button>
        </form>
        <nav aria-label="Filter by section" className="mt-4 flex flex-wrap gap-2">
          <FilterChip href={sectionHref()} label="All sections" active={!section} />
          {sections.map((s) => (
            <FilterChip
              key={s.category}
              href={sectionHref(s.category)}
              label={categoryMeta(s.category).label}
              count={s._count}
              active={section === s.category}
            />
          ))}
        </nav>
      </PageHeader>

      {filtering ? (
        <section aria-label="Search results">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink pb-2.5">
            <h2 className="font-display text-[22px] sm:text-[24px] text-ink">
              {num(total)} {total === 1 ? "story" : "stories"}
              {q ? ` matching “${q}”` : ""}
              {section ? ` in ${categoryMeta(section).label}` : ""}
            </h2>
            <Link href="/archive" className="pb-0.5 text-[14px] font-semibold text-accent hover:underline underline-offset-4">
              Clear and browse by month
            </Link>
          </div>
          {results.length > 0 ? (
            <>
              {results.map((a) => (
                <ArticleRow key={a.id} article={a} />
              ))}
              <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} hrefFor={hrefFor} />
            </>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="Nothing on the record matches"
                hint="Try a shorter search, another section, or browse by month."
              />
            </div>
          )}
        </section>
      ) : months.length === 0 ? (
        <EmptyState title="The archive is empty" hint="Stories appear here as soon as they are published." />
      ) : (
        <div className="flex flex-col gap-12">
          {years.map((year) => {
            const inYear = months.filter((m) => m.year === year);
            return (
              <section key={year} aria-label={`${year}`}>
                <SectionHeader title={String(year)} />
                <ul className="grid border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
                  {inYear.map((m) => (
                    <li key={m.month} className="border-b border-r border-rule bg-card">
                      <Link
                        href={monthHref(m.year, m.month)}
                        className="group flex h-full flex-col p-5 hover:bg-surface-dim hover:no-underline"
                      >
                        <span className="font-display text-[20px] text-ink group-hover:underline underline-offset-4 decoration-1">
                          {MONTH_NAMES[m.month - 1]}
                        </span>
                        <span className="mt-1.5 text-[14px] text-meta">
                          {m.stories} {m.stories === 1 ? "story" : "stories"}
                          {m.alerts > 0 ? ` · ${m.alerts} ${m.alerts === 1 ? "alert" : "alerts"}` : ""}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {oldest && (
            <p className="text-[14px] text-meta">
              The record starts in {MONTH_NAMES[oldest.month - 1]} {oldest.year}. Spotted something
              that should be corrected?{" "}
              <Link href="/report" className="link">
                Tell the desk
              </Link>
              .
            </p>
          )}
        </div>
      )}
    </Container>
  );
}
