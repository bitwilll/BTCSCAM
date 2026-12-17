import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ReportForm } from "./_components/ReportForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report a Scam",
  description:
    "File a crypto-scam report with the community. Name the operation, share addresses and evidence — our triage team verifies and adds it to the public database.",
};

const NEXT_STEPS: { title: string; body: string }[] = [
  {
    title: "Triage",
    body: "An analyst reviews your report, checks the addresses on-chain, and matches it against known operations.",
  },
  {
    title: "Verification",
    body: "If it checks out, the community verifies it and the scam is logged in the public database.",
  },
  {
    title: "Follow-up",
    body: "We may email you for more detail. Confirmed reports feed alerts that warn the next potential victim.",
  },
];

const SAFETY_TIPS: string[] = [
  "Ignore anyone promising to recover your funds for an upfront fee. That is a second scam.",
  "Do not send more crypto to “unlock” or “release” money you were told is stuck.",
  "Screenshot everything: chats, transactions, and profiles, before they disappear.",
];

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ scam?: string | string[] }>;
}) {
  const [user, sp] = await Promise.all([getSession(), searchParams]);
  const initialScamName = typeof sp.scam === "string" ? sp.scam : "";

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Get help"
        title="Report a scam"
        lede={
          user ? (
            <>
              Welcome back, <span className="font-semibold text-ink">{user.displayName}</span>.
              Three minutes of your detail becomes the community&rsquo;s early warning. Every case
              you file sharpens the picture.
            </>
          ) : (
            <>
              Three minutes of your detail becomes the community&rsquo;s early warning. Anonymous
              by default; evidence beats adjectives.
            </>
          )
        }
      />

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* ── Form ── */}
        <div className="min-w-0">
          <ReportForm
            initialScamName={initialScamName}
            loggedIn={!!user}
            userName={user?.displayName}
            userEmail={user?.email}
          />
        </div>

        {/* ── What happens next, and staying safe ── */}
        <aside className="flex flex-col gap-6">
          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-accent">What happens next</h2>
            <ol className="mt-4 flex flex-col gap-4">
              {NEXT_STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3.5">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold text-ink">{s.title}</div>
                    <p className="mt-0.5 text-[14px] leading-[1.5] text-body-2">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-warn p-6 text-warn-fg">
            <h2 className="kicker">Never share your seed phrase</h2>
            <p className="mt-2 text-[15px] leading-[1.6]">
              No one legitimate (not us, not &ldquo;support&rdquo;, not a recovery agent) will ever
              ask for your seed phrase or private keys.
            </p>
          </div>

          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-meta">Stay safe</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {SAFETY_TIPS.map((tip, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-[1.5] text-body-2">
                  <span className="mt-[8px] inline-block h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-rule pt-4">
              <div className="kicker text-meta">Confidential</div>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-meta">
                Your email is never published. We use it only to follow up on your report.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
