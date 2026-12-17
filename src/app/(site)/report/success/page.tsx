import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { SITE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report Received",
  description: "Your scam report has been received and queued for triage.",
};

const NEXT_STEPS: string[] = [
  "A moderator triages your case, usually within hours.",
  "Two independent verifiers check indicators and wallets.",
  "Confirmed entries go live in the database and the ticker.",
];

export default async function ReportSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const sp = await searchParams;
  const rawId = typeof sp.id === "string" ? sp.id.trim() : "";
  const caseId = rawId ? rawId.toUpperCase().slice(0, 24) : null;

  return (
    <div className="page py-14 lg:py-20 fade-up">
      <div className="mx-auto max-w-[560px] text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-safe-soft text-safe">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="kicker mt-5 text-safe">Case filed</div>
        <h1
          className="mt-2 font-display text-ink"
          style={{ fontSize: "clamp(30px,4vw,42px)", lineHeight: 1.12, textWrap: "balance" }}
        >
          Thank you, watchman.
        </h1>
        <p className="mt-3 text-[17px] leading-[1.6] text-body-2">
          Your report is in the triage queue.
        </p>

        {caseId && (
          <div className="mt-6 inline-block border border-rule bg-card px-5 py-3">
            <div className="kicker text-meta">Case reference</div>
            <div className="mono mt-1 text-[17px] font-medium text-ink break-all">{caseId}</div>
          </div>
        )}

        <div className="mt-8 border border-rule bg-card p-6 text-left">
          <h2 className="kicker text-accent">What happens next</h2>
          <ol className="mt-4 flex flex-col gap-3.5">
            {NEXT_STEPS.map((step, i) => (
              <li key={i} className="flex gap-3.5 text-[15px] leading-[1.5] text-body-2">
                <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 flex justify-center">
          <ButtonLink href="/database" variant="primary" size="lg">
            Open the database
          </ButtonLink>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[14px] font-semibold">
          <Link href="/forum" className="text-accent hover:underline underline-offset-4">
            Warn the forum →
          </Link>
          <Link href="/report" className="text-accent hover:underline underline-offset-4">
            Report another →
          </Link>
        </div>

        <p className="mt-10 text-[13px] text-meta">{SITE.disclaimer}</p>
      </div>
    </div>
  );
}
