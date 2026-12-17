import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Container, PageHeader, SectionHeader, Tag, SeverityTag, ButtonLink } from "@/components/ui";
import { CopyButton } from "@/components/crypto/CopyButton";
import { compactUsd, num, byline, timeAgo, toStrArray } from "@/lib/format";
import { VerificationChip, isStale, StaleNote } from "../_components/verification";
import { VerdictButtons } from "../_components/VerdictButtons";
import { inlineMd } from "@/components/content/inline-md";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const entry = await prisma.scamEntry.findUnique({
    where: { slug },
    select: { name: true, summary: true },
  });
  if (!entry) return { title: "Entry not found" };
  return {
    title: `${entry.name} — Scam Database`,
    description: entry.summary,
  };
}

// Minimal, safe markdown-ish renderer for the details field (no raw HTML injection):
// headings, "- " lists, and inline **bold**, *italic* and [links](url).
function renderDetails(md: string) {
  return md
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, i) => {
      if (block.startsWith("### ")) return <h3 key={i}>{inlineMd(block.slice(4))}</h3>;
      if (block.startsWith("## ")) return <h2 key={i}>{inlineMd(block.slice(3))}</h2>;
      // A block may open with a lead-in line ("Sources:") and continue as a list.
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      const firstItem = lines.findIndex((l) => l.startsWith("- "));
      if (firstItem !== -1 && lines.slice(firstItem).every((l) => l.startsWith("- "))) {
        return (
          <div key={i}>
            {firstItem > 0 && <p>{inlineMd(lines.slice(0, firstItem).join(" "))}</p>}
            <ul className={firstItem > 0 ? "mt-3" : undefined}>
              {lines.slice(firstItem).map((l, j) => (
                <li key={j}>
                  <span>{inlineMd(l.slice(2))}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      }
      return <p key={i}>{inlineMd(block)}</p>;
    });
}

export default async function ScamDetailPage({ params }: { params: Params }) {
  const { slug } = await params;

  const entry = await prisma.scamEntry.findUnique({ where: { slug } });
  if (!entry) notFound();

  const user = await getSession();

  const [linkedReports, ownVerification] = await Promise.all([
    prisma.scamReport.count({ where: { linkedScamId: entry.id } }),
    user
      ? prisma.scamVerification.findUnique({
          where: { userId_scamId: { userId: user.id, scamId: entry.id } },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);

  const chains = toStrArray(entry.chains);
  const addresses = toStrArray(entry.addresses);
  const atRisk = entry.amountAtRiskUsd != null ? Number(entry.amountAtRiskUsd) : null;
  const lastSeen = timeAgo(entry.updatedAt);
  const stale = isStale(entry.status, lastSeen);
  const staffVerified = entry.status === "confirmed" || entry.status === "frozen";

  return (
    <Container className="py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "Scam Database", href: "/database" }, { label: entry.name }]}
        kicker={entry.type.replace(/-/g, " ")}
        title={entry.name}
        lede={entry.summary}
        aside={
          atRisk != null ? (
            <div className="lg:text-right">
              <div className="font-display text-[36px] leading-none text-ink">{compactUsd(atRisk)}</div>
              <div className="mt-2 text-[14px] text-meta">Amount at risk</div>
              <div className="text-[13px] text-meta">Reported exposure tied to this operation</div>
            </div>
          ) : undefined
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <SeverityTag severity={entry.severity} />
          <VerificationChip status={entry.status} />
          {chains.map((c) => (
            <Tag key={c} tone="paper">
              {c}
            </Tag>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-meta">
          <span>First seen {byline(entry.firstSeen)}</span>
          <span>Last seen {lastSeen}</span>
          <span>{num(entry.verifiedCount)} verified</span>
        </div>
        {stale && <StaleNote lastSeen={lastSeen} className="mt-5 max-w-[720px]" />}
      </PageHeader>

      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* ── Main column ── */}
        <div className="min-w-0">
          <SectionHeader title="Details" />
          {entry.details ? (
            <div className="prose-bs [overflow-wrap:anywhere]">{renderDetails(entry.details)}</div>
          ) : (
            <p className="max-w-[70ch] text-[16px] leading-[1.6] text-body-2">
              No extended write-up yet. Add evidence through{" "}
              <Link href={`/report?scam=${entry.slug}`} className="link">
                Report a scam
              </Link>
              .
            </p>
          )}

          <section className="mt-14">
            <SectionHeader title="Linked wallets" />
            {addresses.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {addresses.map((addr) => (
                  <li key={addr} className="flex items-center gap-2">
                    <code className="min-w-0 flex-1 border border-rule bg-card px-3.5 py-2.5 mono text-[15px] text-ink break-all">
                      {addr}
                    </code>
                    <CopyButton value={addr} label="Copy" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[15px] text-meta">No addresses recorded yet.</p>
            )}
            <p className="mt-3 text-[13px] text-meta">
              Verify every address independently before acting. Not financial advice.
            </p>
          </section>
        </div>

        {/* ── Sidebar ── */}
        <aside className="flex min-w-0 flex-col gap-6">
          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-accent">Community verdict</h2>
            <p className="mt-2 mb-4 text-[15px] leading-[1.55] text-body-2">
              {num(entry.verifiedCount)} community{" "}
              {entry.verifiedCount === 1 ? "member has" : "members have"} corroborated this entry.
            </p>
            <VerdictButtons
              scamId={entry.id}
              slug={entry.slug}
              initialCount={entry.verifiedCount}
              initialVerified={Boolean(ownVerification)}
            />
          </div>

          <div
            role="group"
            aria-label="Related reports"
            className="grid grid-cols-2 gap-px border border-rule bg-rule"
          >
            <div className="bg-card p-5">
              <div className="font-display text-[28px] leading-none text-ink">
                {num(entry.reportCount)}
              </div>
              <div className="mt-2 text-[14px] text-meta">Reports filed</div>
            </div>
            <div className="bg-card p-5">
              <div className="font-display text-[28px] leading-none text-ink">
                {num(linkedReports)}
              </div>
              <div className="mt-2 text-[14px] text-meta">Linked reports</div>
            </div>
          </div>

          {staffVerified && (
            <div className="border border-rule bg-card p-6">
              <h2 className="kicker text-accent">How it was verified</h2>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
                Two independent verifiers reproduced the indicators; staff review signed off.
                First seen {byline(entry.firstSeen)}.
              </p>
            </div>
          )}

          <div>
            <ButtonLink href={`/report?scam=${entry.slug}`} variant="ghost" size="md" full>
              Report a sighting
            </ButtonLink>
            <Link
              href="/database"
              className="mt-4 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
            >
              Open the full database →
            </Link>
          </div>
        </aside>
      </div>
    </Container>
  );
}
