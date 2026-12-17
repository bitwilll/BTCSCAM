import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { ButtonLink, PageHeader, SectionHeader } from "@/components/ui";
import { CryptoPay } from "@/components/crypto/CryptoPay";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rugged — Feature Film Fundraiser",
  description:
    "Help fund 'Rugged', a documentary feature tracing one pig-butchering ring from first DM to courtroom. Crypto-only, community-funded, all-or-nothing.",
};

// Campaign goal and the community total raised toward the film to date. The
// on-record baseline (pledged in earlier community drives) is combined with the
// live sum of confirmed donations so the progress bar reflects real activity.
const GOAL_USD = 1_200_000;
const CAMPAIGN_BASELINE_USD = 487_000;

const TIERS = [
  {
    name: "Watchman",
    price: "$25",
    perks: ["Digital premiere stream", "Name in the thank-you crawl"],
  },
  {
    name: "Producer",
    price: "$250",
    perks: ["Premiere ticket + cast Q&A", "Numbered A2 poster", "Everything in Watchman"],
  },
  {
    name: "Executive",
    price: "$2,500",
    perks: ["Set visit + table read", "Executive thanks credit", "Everything in Producer"],
  },
];

export default async function FilmFundraiserPage() {
  const [confirmedAgg, backerCount] = await Promise.all([
    prisma.donation.aggregate({ _sum: { amountUsd: true }, where: { status: "confirmed" } }),
    prisma.donation.count(),
  ]);

  const liveConfirmedUsd = (confirmedAgg._sum.amountUsd ?? 0) / 100;
  const raisedUsd = CAMPAIGN_BASELINE_USD + liveConfirmedUsd;
  const pct = Math.min(100, Math.round((raisedUsd / GOAL_USD) * 100));

  const figures = [
    { value: `$${num(Math.round(raisedUsd))}`, label: "raised" },
    { value: `$${num(GOAL_USD)}`, label: "goal" },
    { value: num(backerCount), label: "backers" },
    { value: "23", label: "days left" },
  ];

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Feature film fundraiser"
        title="Rugged"
        lede="A documentary feature tracing one pig-butchering ring from first DM to courtroom, told by the victims who fought back."
        aside={
          <ButtonLink href="#back-the-film" variant="primary" size="lg">
            Back the film
          </ButtonLink>
        }
      />

      {/* ── Progress ── */}
      <section
        aria-label="Campaign progress"
        className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center"
      >
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <span className="text-[16px] text-body-2">
              Raised ${num(Math.round(raisedUsd))} · Goal ${num(GOAL_USD)}
            </span>
            <span className="text-[15px] font-semibold text-safe">{pct}% funded</span>
          </div>
          <div
            className="mt-3 h-2.5 bg-surface-alt"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Fundraising progress"
          >
            <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3 text-[14px] text-meta">
            {num(backerCount)} backers · 23 days left · All-or-nothing
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-px border border-rule bg-rule">
          {figures.map((f) => (
            <div key={f.label} className="bg-card p-6">
              <dd className="font-display text-[28px] leading-none text-ink sm:text-[32px]">{f.value}</dd>
              <dt className="mt-2 text-[14px] text-meta">{f.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Tiers ── */}
      <section className="mt-14">
        <SectionHeader title="Backer tiers" />
        <div className="grid gap-6 md:grid-cols-3">
          {TIERS.map((t) => (
            <div key={t.name} className="flex flex-col border border-rule bg-card p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-[20px] text-ink">{t.name}</h3>
                <span className="font-display text-[28px] leading-none text-ink">{t.price}</span>
              </div>
              <ul className="mt-5 flex flex-1 flex-col gap-2.5">
                {t.perks.map((perk) => (
                  <li key={perk} className="flex gap-3 text-[15px] leading-[1.5] text-body-2">
                    <span className="mt-[8px] h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
              <ButtonLink href="/donate" variant="ghost" size="md" full className="mt-6">
                Back this tier
              </ButtonLink>
            </div>
          ))}
        </div>
        <p className="mt-5 max-w-[720px] text-[14px] leading-[1.6] text-meta">
          Fiscally hosted by the BTCSCAM non-profit. If the goal isn&apos;t met, every pledge is
          returned. Overages fund victim support.
        </p>
      </section>

      {/* ── Send crypto ── */}
      <section id="back-the-film" className="mt-16 scroll-mt-24">
        <SectionHeader title="Back the film" />
        <p className="mb-5 max-w-[720px] text-[16px] leading-[1.6] text-body-2">
          Contributions are crypto-only: no studio, no card processor, no strings. Send any amount
          from your own wallet, then record your gift on the{" "}
          <Link href="/donate" className="link">
            donation page
          </Link>{" "}
          with your email and tier so we can reach you about credits and rewards.
        </p>
        <CryptoPay />
      </section>
    </div>
  );
}
