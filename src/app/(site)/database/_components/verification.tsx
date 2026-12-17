// Verification chips and staleness helpers, shared by the database list and the entry page.
import { Tag } from "@/components/ui";

type Tone = "black" | "green" | "warn" | "neutral" | "paper";

const VER_CHIP: Record<string, { label: string; tone: Tone }> = {
  confirmed: { label: "Staff-verified", tone: "black" },
  monitoring: { label: "Under review", tone: "warn" },
  frozen: { label: "Verified · Frozen", tone: "green" },
  active: { label: "Active", tone: "paper" },
  dormant: { label: "Dormant", tone: "neutral" },
};

export function VerificationChip({ status }: { status: string }) {
  const v = VER_CHIP[status] ?? { label: "Unverified", tone: "paper" as Tone };
  return <Tag tone={v.tone}>{v.label}</Tag>;
}

// An entry goes stale when the last sighting is months (or years) old, or it went dormant.
export function isStale(status: string, lastSeenText: string): boolean {
  return status === "dormant" || /\d+(mo|y) ago/.test(lastSeenText);
}

// "Last seen … may be out of date" note.
export function StaleNote({ lastSeen, className = "" }: { lastSeen: string; className?: string }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 bg-warn px-4 py-3 text-[14px] leading-[1.5] font-medium text-warn-fg ${className}`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="mt-[2px] flex-none"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </svg>
      <span>Last seen {lastSeen}. This entry may be out of date: treat it as unconfirmed.</span>
    </div>
  );
}
