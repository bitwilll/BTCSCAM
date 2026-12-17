import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Container, EmptyState, PageHeader, SectionHeader, SeverityTag, Tag } from "@/components/ui";
import { ArticleRow } from "@/components/content/cards";
import {
  PUBLIC_STATUSES,
  getArchiveMonths,
  monthHref,
  monthLabel,
  monthRange,
} from "@/lib/archive";
import { byline } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = Promise<{ year: string; month: string }>;

/** A real calendar month from the address, or null. */
function parseMonth(year: string, month: string): { year: number; month: number } | null {
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month)) return null;
  const y = Number(year);
  const m = Number(month);
  if (y < 2009 || y > 2100 || m < 1 || m > 12) return null;
  return { year: y, month: m };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { year, month } = await params;
  const ym = parseMonth(year, month);
  if (!ym) return { title: "Archive" };
  const label = monthLabel(ym.year, ym.month);
  return {
    title: `${label} — Archive`,
    description: `Every story published and every alert issued by BTCSCAM.COM in ${label}.`,
  };
}

export default async function ArchiveMonthPage({ params }: { params: Params }) {
  const { year, month } = await params;
  const ym = parseMonth(year, month);
  if (!ym) notFound();

  const range = monthRange(ym.year, ym.month);
  const [stories, alerts, months] = await Promise.all([
    prisma.article.findMany({
      where: { status: { in: PUBLIC_STATUSES }, publishedAt: range },
      orderBy: { publishedAt: "desc" },
      include: { author: true },
    }),
    prisma.alert.findMany({ where: { createdAt: range }, orderBy: { createdAt: "desc" } }),
    getArchiveMonths(),
  ]);

  // Newest first, so the month before this one in the list is the newer month.
  const at = months.findIndex((m) => m.year === ym.year && m.month === ym.month);
  const newer = at > 0 ? months[at - 1] : undefined;
  const older =
    at >= 0
      ? months[at + 1]
      : months.find((m) => m.year < ym.year || (m.year === ym.year && m.month < ym.month));

  const label = monthLabel(ym.year, ym.month);
  const stepLink = "inline-flex min-h-11 items-center px-4 text-[15px] font-semibold border border-rule bg-card text-ink hover:border-ink hover:no-underline";

  return (
    <Container className="py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Archive"
        title={label}
        lede={`${stories.length} ${stories.length === 1 ? "story" : "stories"} published and ${alerts.length} ${
          alerts.length === 1 ? "alert" : "alerts"
        } issued this month.`}
        crumbs={[
          { label: "Front page", href: "/" },
          { label: "Archive", href: "/archive" },
          { label },
        ]}
      />

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="Stories">
          <SectionHeader title="Stories" className="!mb-0" />
          {stories.length > 0 ? (
            stories.map((a) => <ArticleRow key={a.id} article={a} />)
          ) : (
            <div className="mt-6">
              <EmptyState title="No stories this month" hint="Try another month from the archive." />
            </div>
          )}
        </section>

        <aside aria-label="Alerts issued">
          <SectionHeader title="Alerts issued" className="!mb-0" />
          {alerts.length > 0 ? (
            <ul>
              {alerts.map((a) => (
                <li key={a.id} className="border-b border-rule py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityTag severity={a.severity} />
                    <Tag tone={a.isActive ? "outline" : "neutral"}>{a.isActive ? "Still active" : "Retired"}</Tag>
                    <span className="text-[13px] text-meta">{byline(a.createdAt)}</span>
                  </div>
                  <div className="mt-2 font-display text-[17px] leading-[1.35] text-ink [overflow-wrap:anywhere]">
                    {a.title}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-[15px] text-meta">No alerts were issued this month.</p>
          )}
        </aside>
      </div>

      <nav aria-label="Other months" className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-6">
        {newer ? (
          <Link href={monthHref(newer.year, newer.month)} className={stepLink}>
            ← {monthLabel(newer.year, newer.month)}
          </Link>
        ) : (
          <span />
        )}
        <Link href="/archive" className="text-[14px] font-semibold text-accent hover:underline underline-offset-4">
          All months
        </Link>
        {older ? (
          <Link href={monthHref(older.year, older.month)} className={stepLink}>
            {monthLabel(older.year, older.month)} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </Container>
  );
}
