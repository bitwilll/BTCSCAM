import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHeader, Tag } from "@/components/ui";
import { NewsletterSignup } from "@/components/content/NewsletterSignup";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Subscribe — The Rug Report & Scam Alerts",
  description:
    "Free email intelligence: The Rug Report (weekly debrief) and real-time Scam Alerts. No spam, unsubscribe anytime.",
};

const RUG_POINTS = [
  "Sent Sundays, about a 5 minute read",
  "The week's losses, ranked and sourced",
  "One field guide to a live technique",
];

const ALERT_POINTS = [
  "Sent only when a threat is confirmed",
  "Critical and high-severity items only",
  "What it is, who's targeted, what to do",
];

export default async function SubscribePage() {
  const [rugCount, alertCount, totalCount] = await Promise.all([
    prisma.subscriber.count({ where: { list: { in: ["rug-report", "all"] } } }),
    prisma.subscriber.count({ where: { list: { in: ["alerts", "all"] } } }),
    prisma.subscriber.count(),
  ]);

  const points = (items: string[]) => (
    <ul className="mt-5 mb-6 flex flex-col gap-3">
      {items.map((it) => (
        <li key={it} className="flex gap-3 text-[15px] leading-[1.5] text-ink">
          <span className="mt-2 h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );

  const PROMISES = [
    "No advertisers, no trackers in email",
    "We never sell or share your address",
    "One-click unsubscribe, always",
  ];

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Newsletters"
        title="Intelligence, in your inbox."
        lede="Two free lists, one mission: help you spot the next rug before you're in it. No advertisers, no data selling. Just what we've verified. Unsubscribe anytime."
      />

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {/* The Rug Report */}
        <section className="flex flex-col border border-rule bg-card p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Tag tone="black">Weekly</Tag>
            <span className="kicker text-accent">The Rug Report</span>
          </div>
          <h2 className="mt-3.5 font-display text-[24px] sm:text-[26px] leading-[1.2] text-ink">
            The Sunday debrief on every scam that mattered.
          </h2>
          <p className="mt-3 flex-1 text-[16px] leading-[1.6] text-body-2">
            One email every Sunday: the week&apos;s biggest rugs, drainers and impersonation
            campaigns, with the on-chain receipts, the losses, and exactly how not to be next.
            Charts, field guides, and the occasional dunk on a &quot;guaranteed 30% APY.&quot;
          </p>
          {points(RUG_POINTS)}
          <NewsletterSignup list="rug-report" variant="light" cta="Subscribe" />
          <p className="mt-3 text-[13px] text-meta">
            {rugCount > 0 ? `${num(rugCount)} ${rugCount === 1 ? "reader" : "readers"} · ` : ""}Free · Unsubscribe anytime
          </p>
        </section>

        {/* Scam Alerts */}
        <section className="flex flex-col border border-rule bg-card p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Tag tone="black">Real-time</Tag>
            <span className="kicker text-accent">Scam Alerts</span>
          </div>
          <h2 className="mt-3.5 font-display text-[24px] sm:text-[26px] leading-[1.2] text-ink">
            The fast lane for active threats.
          </h2>
          <p className="mt-3 flex-1 text-[16px] leading-[1.6] text-body-2">
            Time-sensitive warnings the moment our desk confirms them: a fake wallet app slipping
            past review, a fresh drainer kit, a trending giveaway deepfake. Only sent when it&apos;s
            urgent, so an alert always means something.
          </p>
          {points(ALERT_POINTS)}
          <NewsletterSignup list="alerts" variant="light" cta="Get alerts" />
          <p className="mt-3 text-[13px] text-meta">
            {alertCount > 0 ? `${num(alertCount)} ${alertCount === 1 ? "subscriber" : "subscribers"} · ` : ""}Free · Unsubscribe anytime
          </p>
        </section>
      </div>

      {/* Want both */}
      <section className="mt-6 border border-rule bg-surface-dim p-6 sm:p-8">
        <div className="kicker text-accent">Want both?</div>
        <p className="mt-2.5 max-w-[68ch] text-[16px] leading-[1.6] text-body-2">
          Subscribe to either list with the same email and we&apos;ll keep you on both. You can
          change your mind from any email&apos;s footer. We currently send to{" "}
          <strong className="text-ink">{num(totalCount)}</strong> people and we&apos;ve never sold a
          single address. We can&apos;t; we don&apos;t run ads either.
        </p>
        <ul className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-3">
          {PROMISES.map((p) => (
            <li key={p} className="border-t border-rule pt-3 text-[14px] font-medium text-ink">
              {p}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
