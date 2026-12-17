import Link from "next/link";
import { SeverityTag } from "@/components/ui";
import { VerifyButton } from "@/components/content/VerifyButton";
import { compactUsd, num, timeAgo, toStrArray } from "@/lib/format";
import { VerificationChip, isStale, StaleNote } from "./verification";

export type ScamEntryRow = {
  id: string;
  slug: string;
  name: string;
  type: string;
  chains: unknown;
  status: string;
  severity: string;
  summary: string;
  verifiedCount: number;
  reportCount: number;
  amountAtRiskUsd: bigint | null;
  updatedAt: Date;
};

// One database row: severity and verification, name, what it is, then the figures and actions.
export function ScamEntryCard({
  entry,
  initialVerified,
}: {
  entry: ScamEntryRow;
  initialVerified: boolean;
}) {
  const chains = toStrArray(entry.chains);
  const lastSeen = timeAgo(entry.updatedAt);
  const stale = isStale(entry.status, lastSeen);

  return (
    <article data-dbrow="1" className="border-b border-rule py-5">
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <SeverityTag severity={entry.severity} />
            <VerificationChip status={entry.status} />
            <span className="ml-1 text-[13px] text-meta">Last seen {lastSeen}</span>
          </div>
          <h3 className="mt-2.5">
            <Link
              href={`/database/${entry.slug}`}
              className="font-display text-[20px] leading-[1.28] text-ink hover:underline underline-offset-4 decoration-1 [overflow-wrap:anywhere]"
            >
              {entry.name}
            </Link>
          </h3>
          <div className="mt-1 text-[14px] text-meta">
            <span className="capitalize">{entry.type.replace(/-/g, " ")}</span>
            {chains.length > 0 && <span> · {chains.join(" · ")}</span>}
          </div>
          {entry.summary && (
            <p className="mt-2 max-w-[62ch] text-[15px] leading-[1.55] text-body-2 line-clamp-2">
              {entry.summary}
            </p>
          )}
          <Link
            href={`/database/${entry.slug}`}
            aria-label={`Details: ${entry.name}`}
            className="mt-3 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
          >
            Details →
          </Link>
        </div>

        <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:justify-start sm:gap-3">
          <div className="sm:text-right">
            {entry.amountAtRiskUsd != null && (
              <div className="text-[14px] text-meta">
                <span className="font-display text-[22px] leading-none text-ink">
                  {compactUsd(Number(entry.amountAtRiskUsd))}
                </span>{" "}
                at risk
              </div>
            )}
            <div className="mt-1 text-[14px] text-meta">
              {num(entry.reportCount)} {entry.reportCount === 1 ? "report" : "reports"}
            </div>
          </div>
          <VerifyButton
            scamId={entry.id}
            initialCount={entry.verifiedCount}
            initialVerified={initialVerified}
          />
        </div>
      </div>

      {stale && <StaleNote lastSeen={lastSeen} className="mt-4" />}
    </article>
  );
}
