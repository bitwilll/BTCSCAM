import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "For Satoshi",
  description:
    "Free tools, techniques and open-source work. No license fees, no telemetry — a tithe to the protocol that started all of this.",
};

const SAT_TOOLS = [
  {
    n: "scamcheck-cli",
    d: "Domain age, TLS history and wallet-cluster lookups from your terminal.",
    meta: "v2.4 · MIT",
    href: "/database",
  },
  {
    n: "drainer-sig-db",
    d: "Machine-readable signatures of known drainer contracts. Nightly builds.",
    meta: "Dataset · CC0",
    href: "/database",
  },
  {
    n: "poison-guard",
    d: "Browser extension that flags lookalike addresses before you paste.",
    meta: "v1.1 · GPL-3",
    href: "/database",
  },
];

const SAT_TECHS = [
  {
    n: "Verifying a proof-of-reserves page",
    d: "The 20-minute method, no tools required",
    href: "/forum",
  },
  {
    n: "Reading a token contract for exit hatches",
    d: "The four functions that matter",
    href: "/forum",
  },
  {
    n: "Tracing a rug through a bridge",
    d: "A follow-the-funds walkthrough",
    href: "/forum",
  },
];

const SAT_OSS = [
  {
    n: "btcscam/database-exports",
    d: "The full scam database as JSON, refreshed hourly.",
    meta: "412 forks",
    href: "/database",
  },
  {
    n: "btcscam/indicator-feeds",
    d: "Blocklists for wallets, extensions and DNS filters.",
    meta: "96 contributors",
    href: "/forum",
  },
];

const CARD = "flex flex-col border border-rule bg-card p-6";
const CARD_LINK =
  "mt-auto pt-4 text-[14px] font-semibold text-accent hover:underline underline-offset-4";

export default function ForSatoshiPage() {
  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Given back to the commons"
        title="For Satoshi"
        lede="Free tools, techniques and open-source work. No license fees, no telemetry: a tithe to the protocol that started all of this."
      />

      {/* ── Tools ── */}
      <section>
        <SectionHeader title="Tools" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SAT_TOOLS.map((t) => (
            <div key={t.n} className={CARD}>
              <div className="kicker text-meta">{t.meta}</div>
              <h3 className="mt-2 font-display text-[20px] leading-[1.25] text-ink [overflow-wrap:anywhere]">
                {t.n}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">{t.d}</p>
              <Link href={t.href} className={CARD_LINK}>
                Get it free →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── Techniques ── */}
      <section className="mt-14">
        <SectionHeader title="Techniques" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SAT_TECHS.map((t) => (
            <div key={t.n} className={CARD}>
              <h3 className="font-display text-[20px] leading-[1.25] text-ink">{t.n}</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">{t.d}</p>
              <Link href={t.href} className={CARD_LINK}>
                Read the guide →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── Open source work ── */}
      <section className="mt-14">
        <SectionHeader title="Open source work" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SAT_OSS.map((t) => (
            <div key={t.n} className={CARD}>
              <div className="kicker text-meta">{t.meta}</div>
              <h3 className="mt-2 font-display text-[20px] leading-[1.25] text-ink [overflow-wrap:anywhere]">
                {t.n}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">{t.d}</p>
              <Link href={t.href} className={CARD_LINK}>
                Contribute →
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-5 max-w-[720px] text-[15px] leading-[1.6] text-meta">
          PRs welcome. First-timers get a review buddy from the forum.
        </p>
      </section>
    </div>
  );
}
