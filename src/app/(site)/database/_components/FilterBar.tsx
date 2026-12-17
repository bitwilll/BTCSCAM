import type { ReactNode } from "react";
import Link from "next/link";
import { Button, FilterChip } from "@/components/ui";
import { SCAM_TYPES, SCAM_STATUSES } from "@/lib/constants";

export const DB_SEVERITIES = ["critical", "high", "elevated"] as const;

// Verification wording for our status values
export const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  monitoring: "Under review",
  confirmed: "Staff-verified",
  frozen: "Verified · Frozen",
  dormant: "Dormant",
};

export function qs(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `/database?${s}` : "/database";
}

type Filters = { type?: string; status?: string; severity?: string; q?: string };

// The search field. Submitting keeps whichever filters are already on.
export function DatabaseSearch({ type, status, severity, q }: Filters) {
  return (
    <form
      method="get"
      action="/database"
      role="search"
      className="flex max-w-[720px] flex-col gap-2 sm:flex-row"
    >
      {type && <input type="hidden" name="type" value={type} />}
      {status && <input type="hidden" name="status" value={status} />}
      {severity && <input type="hidden" name="severity" value={severity} />}
      <div className="relative min-w-0 flex-1">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          name="q"
          type="search"
          defaultValue={q ?? ""}
          placeholder="Search a project, domain or handle"
          aria-label="Search the database"
          className="w-full h-12 border border-line-strong bg-card pl-12 pr-4 text-[16px] text-ink outline-none focus:border-ink placeholder:text-faint"
        />
      </div>
      <Button type="submit" variant="primary" size="lg" className="flex-none">
        Search
      </Button>
    </form>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
      <span className="kicker text-meta sm:w-[104px] sm:flex-none sm:pt-2.5">{label}</span>
      <div className="flex min-w-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function FilterBar({ type, status, severity, q }: Filters) {
  return (
    <nav aria-label="Filter entries" className="flex flex-col gap-4 sm:gap-3">
      <FilterRow label="Type">
        <FilterChip href={qs({ status, severity, q })} label="All" active={!type} />
        {SCAM_TYPES.map((t) => (
          <FilterChip
            key={t}
            href={qs({ type: t, status, severity, q })}
            label={t.replace(/-/g, " ")}
            active={type === t}
          />
        ))}
      </FilterRow>
      <FilterRow label="Severity">
        <FilterChip href={qs({ type, status, q })} label="All" active={!severity} />
        {DB_SEVERITIES.map((s) => (
          <FilterChip
            key={s}
            href={qs({ type, status, severity: s, q })}
            label={s}
            active={severity === s}
          />
        ))}
      </FilterRow>
      <FilterRow label="Verification">
        <FilterChip href={qs({ type, severity, q })} label="All" active={!status} />
        {SCAM_STATUSES.map((s) => (
          <FilterChip
            key={s}
            href={qs({ type, status: s, severity, q })}
            label={STATUS_LABELS[s] ?? s}
            active={status === s}
          />
        ))}
      </FilterRow>
      {q && (
        <p className="text-[14px] text-meta">
          Showing matches for <span className="font-medium text-ink">“{q}”</span>
          {" · "}
          <Link
            href={qs({ type, status, severity })}
            className="font-semibold text-accent hover:underline underline-offset-4"
          >
            Clear search
          </Link>
        </p>
      )}
    </nav>
  );
}
