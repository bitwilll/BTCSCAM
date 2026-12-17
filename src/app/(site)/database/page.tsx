import type { Metadata } from "next";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Button, ButtonLink, Container, EmptyState, PageHeader, SectionHeader } from "@/components/ui";
import { compactUsd, num, timeAgo } from "@/lib/format";
import { SCAM_TYPES, SCAM_STATUSES } from "@/lib/constants";
import { DatabaseSearch, FilterBar, DB_SEVERITIES, qs } from "./_components/FilterBar";
import { ScamEntryCard } from "./_components/ScamEntryCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scam Database",
  description:
    "Community-verified intelligence on active crypto scams: ponzis, drainers, impersonation kits, giveaway loops and more. Filter by type, status and chain.",
};

type SearchParams = Promise<{ type?: string; status?: string; severity?: string; q?: string }>;

// The three severity levels, each with the small square that marks it in the figures row.
const SEV_META: { key: string; label: string; dot: string }[] = [
  { key: "critical", label: "Critical", dot: "bg-danger" },
  { key: "high", label: "High", dot: "bg-down" },
  { key: "elevated", label: "Elevated", dot: "bg-gold" },
];

export default async function DatabasePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;

  const type =
    typeof sp.type === "string" && (SCAM_TYPES as readonly string[]).includes(sp.type)
      ? sp.type
      : undefined;
  const status =
    typeof sp.status === "string" && (SCAM_STATUSES as readonly string[]).includes(sp.status)
      ? sp.status
      : undefined;
  const severity =
    typeof sp.severity === "string" && (DB_SEVERITIES as readonly string[]).includes(sp.severity)
      ? sp.severity
      : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const where: Prisma.ScamEntryWhereInput = {};
  if (type) where.type = type;
  if (status) where.status = status;
  if (severity) where.severity = severity;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
    ];
  }

  const user = await getSession();

  const [entries, totalEntries, agg, sevGroups, topReported, verifiedRows] = await Promise.all([
    prisma.scamEntry.findMany({ where, orderBy: { verifiedCount: "desc" } }),
    prisma.scamEntry.count(),
    prisma.scamEntry.aggregate({
      _sum: { verifiedCount: true, amountAtRiskUsd: true },
      _max: { updatedAt: true },
    }),
    prisma.scamEntry.groupBy({ by: ["severity"], _count: { _all: true } }),
    prisma.scamEntry.findMany({
      orderBy: { reportCount: "desc" },
      take: 4,
      select: { id: true, slug: true, name: true, reportCount: true },
    }),
    user
      ? prisma.scamVerification.findMany({
          where: { userId: user.id },
          select: { scamId: true },
        })
      : Promise.resolve([] as { scamId: string }[]),
  ]);

  const verifiedSet = new Set(verifiedRows.map((r) => r.scamId));
  const totalVerified = agg._sum.verifiedCount ?? 0;
  const totalAtRisk =
    agg._sum.amountAtRiskUsd == null ? 0 : Number(agg._sum.amountAtRiskUsd);
  const lastUpdated = agg._max.updatedAt ? timeAgo(agg._max.updatedAt) : null;

  const sevCounts = new Map(sevGroups.map((g) => [g.severity, g._count._all]));
  const sevStats = SEV_META.map((m) => {
    const count = sevCounts.get(m.key) ?? 0;
    return {
      ...m,
      count,
      active: severity === m.key,
      // toggling filter, preserving the rest of the query
      href: qs({ type, status, q, severity: severity === m.key ? undefined : m.key }),
    };
  });

  const entriesLabel =
    entries.length === totalEntries
      ? `${num(totalEntries)} ${totalEntries === 1 ? "entry" : "entries"}`
      : `${num(entries.length)} of ${num(totalEntries)} entries`;

  return (
    <Container className="py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Community-verified registry"
        title="The scam database"
        lede="Every entry starts as a community report and survives two rounds of verification. Check before you send."
        aside={
          <ButtonLink href="/report" variant="ghost">
            Report a scam
          </ButtonLink>
        }
      >
        <DatabaseSearch type={type} status={status} severity={severity} q={q} />
      </PageHeader>

      {/* ── Figures: entries by severity (each one toggles that filter) and the total at risk ── */}
      <div
        role="group"
        aria-label="Database totals"
        className="grid grid-cols-2 gap-px border border-rule bg-rule lg:grid-cols-4"
      >
        {sevStats.map((sv) => (
          <Link
            key={sv.key}
            href={sv.href}
            aria-label={`Filter by ${sv.label}`}
            aria-current={sv.active ? "true" : undefined}
            className={`block p-5 hover:no-underline ${
              sv.active ? "bg-surface-dim ring-1 ring-inset ring-ink" : "bg-card hover:bg-surface-dim"
            }`}
          >
            <div className="font-display text-[30px] leading-none text-ink">{num(sv.count)}</div>
            <div className="mt-2 flex items-center gap-2 text-[14px] text-meta">
              <span className={`h-2 w-2 flex-none ${sv.dot}`} aria-hidden="true" />
              {sv.label}
            </div>
          </Link>
        ))}
        <div className="bg-card p-5">
          <div className="font-display text-[30px] leading-none text-ink">
            {compactUsd(totalAtRisk)}
          </div>
          <div className="mt-2 text-[14px] text-meta">Tracked at risk</div>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="mt-8">
        <FilterBar type={type} status={status} severity={severity} q={q} />
      </div>

      <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* ── Entries ── */}
        <section aria-label="Entries" className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-ink pb-2.5">
            <h2 className="font-display text-[22px] sm:text-[24px] text-ink">{entriesLabel}</h2>
            <span className="pb-0.5 text-[14px] text-meta">
              {num(totalVerified)} verifications logged
              {lastUpdated && ` · updated ${lastUpdated}`}
            </span>
          </div>
          {entries.length === 0 ? (
            <div role="status" className="mt-6">
              <EmptyState
                title="No tracked entry matches your search."
                hint="Unlisted does not mean safe: it may only mean unreported. If something feels wrong, file it and the desk will verify."
                action={
                  <ButtonLink href="/report" variant="ghost">
                    Be the first to report it
                  </ButtonLink>
                }
              />
            </div>
          ) : (
            entries.map((entry) => (
              <ScamEntryCard
                key={entry.id}
                entry={entry}
                initialVerified={verifiedSet.has(entry.id)}
              />
            ))
          )}
        </section>

        {/* ── Sidebar ── */}
        <aside className="flex min-w-0 flex-col gap-10">
          <div>
            <SectionHeader title="Most reported" className="!mb-0" />
            {topReported.map((tp) => (
              <div
                key={tp.id}
                className="flex items-baseline justify-between gap-4 border-b border-rule py-3.5 last:border-b-0"
              >
                <Link
                  href={`/database/${tp.slug}`}
                  className="min-w-0 truncate font-display text-[17px] text-ink hover:underline underline-offset-4 decoration-1"
                >
                  {tp.name}
                </Link>
                <span className="flex-none text-[13px] text-meta">
                  {num(tp.reportCount)} {tp.reportCount === 1 ? "report" : "reports"}
                </span>
              </div>
            ))}
          </div>

          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-accent">Check before you send</h2>
            <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
              Paste a wallet address or a website and we check it against the record.
            </p>
            <form action="/wallet-test" method="get" className="mt-4 flex flex-col gap-2">
              <input
                name="q"
                placeholder="Paste address or domain"
                aria-label="Wallet address or domain to check"
                className="w-full h-12 px-3.5 border border-line-strong bg-card mono text-[15px] text-ink outline-none focus:border-ink placeholder:font-sans placeholder:text-faint"
              />
              <Button type="submit" variant="ghost" full>
                Test it
              </Button>
            </form>
          </div>
        </aside>
      </div>
    </Container>
  );
}
