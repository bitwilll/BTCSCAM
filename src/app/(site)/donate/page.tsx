import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { Avatar, ButtonLink, PageHeader, SectionHeader, Tag } from "@/components/ui";
import { CryptoPay } from "@/components/crypto/CryptoPay";
import { CopyButton } from "@/components/crypto/CopyButton";
import { usd, compactUsd, num, timeAgo } from "@/lib/format";
import { isPlaceholderAddress } from "@/lib/constants";
import { addressQr, payableMethods } from "@/lib/wallets";
import { DonationPledgeForm } from "./_components/DonationPledgeForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donate — Fund the Watch",
  description:
    "Independent, community-funded, no advertisers. Support crypto-scam investigations with a crypto-only donation.",
};

const IMPACT_LINES: [string, string][] = [
  ["$100", "covers a month of database hosting"],
  ["$25", "funds one verified takedown request"],
  ["$10", "keeps the wallet checker free for a day"],
];

const WAYS = [
  {
    title: "Your art",
    text: "Hang in the Scam Art gallery. Auction proceeds split 70/30 with the watch.",
    href: "/scam-art",
    cta: "Submit to gallery",
  },
  {
    title: "Your time",
    text: "Verify reports, moderate threads, translate alerts. Two hours a week moves the queue.",
    href: "/forum",
    cta: "Join the roster",
  },
  {
    title: "Your share",
    text: "Forward the Rug Report, repost alerts. Reach is protection: every share is a reader who doesn't get drained.",
    href: "/rug-report",
    cta: "Copy the share kit",
  },
];

export default async function DonatePage() {
  const [recent, confirmedAgg, supporterCount, confirmedCount, btcRow, methods] = await Promise.all([
    prisma.donation.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.donation.aggregate({ _sum: { amountUsd: true }, where: { status: "confirmed" } }),
    prisma.donation.count(),
    prisma.donation.count({ where: { status: "confirmed" } }),
    prisma.cryptoWallet.findFirst({ where: { method: "BTC", isActive: true } }),
    payableMethods(),
  ]);
  // Only ever show a real, published address here.
  const btcWallet = btcRow && !isPlaceholderAddress(btcRow.address) ? btcRow : null;
  const btcQr = btcWallet ? await addressQr(btcWallet.address) : null;

  const confirmedCents = confirmedAgg._sum.amountUsd ?? 0;

  const impact = [
    { value: "100%", label: "Community-funded", sub: "reader-supported, always" },
    { value: "0", label: "Advertisers", sub: "never any" },
    {
      value: compactUsd(confirmedCents / 100),
      label: "Confirmed raised",
      sub: `${num(confirmedCount)} confirmed gifts`,
    },
    { value: num(supporterCount), label: "Supporters", sub: "pledges on record" },
  ];

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Donate"
        title="Independent, community-funded, no advertisers."
        lede="No ads, no tokens, no VC. The watch runs on what the community puts in. Money is only one of the four currencies."
        aside={
          <ButtonLink href="#send-crypto" variant="primary" size="lg">
            Send crypto
          </ButtonLink>
        }
      />

      {/* ── What a gift pays for ── */}
      <dl className="grid gap-px border border-rule bg-rule sm:grid-cols-3">
        {IMPACT_LINES.map(([amount, what]) => (
          <div key={amount} className="bg-card p-6">
            <dt className="font-display text-[32px] leading-none text-ink">{amount}</dt>
            <dd className="mt-2 text-[15px] leading-[1.5] text-body-2">{what}</dd>
          </div>
        ))}
      </dl>

      {/* ── Four ways to give ── */}
      <section className="mt-14">
        <SectionHeader title="Four ways to give" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-px border border-rule bg-rule">
            {WAYS.map((w, i) => (
              <div key={w.title} className="flex gap-5 bg-card p-6">
                <span className="kicker flex-none pt-1 text-accent">0{i + 1}</span>
                <div className="min-w-0">
                  <h3 className="font-display text-[20px] leading-[1.25] text-ink">{w.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-[1.55] text-body-2">{w.text}</p>
                  <Link
                    href={w.href}
                    className="mt-3 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
                  >
                    {w.cta} →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-5 border border-rule bg-card p-6">
            <span className="kicker flex-none pt-1 text-accent">04</span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-[20px] leading-[1.25] text-ink">Your crypto</h3>
              <p className="mt-1.5 text-[15px] leading-[1.55] text-body-2">
                On-chain, transparent, auditable. The donation wallet is public and every outflow is
                published.
              </p>
              {btcWallet && btcQr ? (
                <>
                  <div className="mt-5 flex flex-wrap items-start gap-4">
                    <div
                      role="img"
                      aria-label="QR code for the BTCSCAM Bitcoin donation address"
                      className="h-[132px] w-[132px] flex-none border border-rule bg-white p-1.5 [&_svg]:h-full [&_svg]:w-full"
                      dangerouslySetInnerHTML={{ __html: btcQr }}
                    />
                    <div className="min-w-0 flex-1 basis-[180px]">
                      <div className="kicker text-meta">Bitcoin · {btcWallet.network}</div>
                      <code className="mono mt-2 block border border-rule bg-surface-dim px-3 py-2.5 text-[14px] leading-[1.5] text-ink [overflow-wrap:anywhere]">
                        {btcWallet.address}
                      </code>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <CopyButton value={btcWallet.address} label="Copy address" />
                    <a
                      href="#send-crypto"
                      className="text-[14px] font-semibold text-accent hover:underline underline-offset-4"
                    >
                      Other assets ↓
                    </a>
                  </div>
                </>
              ) : (
                <a
                  href="#send-crypto"
                  className="mt-3 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
                >
                  Send crypto ↓
                </a>
              )}
            </div>
          </div>
        </div>

        <p className="mt-5 max-w-[720px] text-[15px] leading-[1.6] text-meta">
          Donations fund open-source charities, BTC education, crypto-centric apps and hardware,
          books and video production.
        </p>
      </section>

      {/* ── Send + pledge + supporters wall ── */}
      <div className="mt-16 grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0">
          <section id="send-crypto" className="scroll-mt-24">
            <SectionHeader title="Send crypto directly" />
            <p className="mb-5 max-w-[720px] text-[16px] leading-[1.6] text-body-2">
              Pick an asset, scan the code or copy the address, and send any amount from your own
              wallet. Addresses are shown below. We never DM you one.
            </p>
            <CryptoPay />
          </section>

          <section className="mt-14">
            <SectionHeader title="Record your pledge" />
            <p className="mb-5 max-w-[720px] text-[16px] leading-[1.6] text-body-2">
              Optional, but it helps us match incoming transactions, send a receipt, and put your
              name on the supporters wall. All fields are optional. Give anonymously if you like.
            </p>
            <div className="border border-rule bg-card p-6 sm:p-8">
              <DonationPledgeForm methods={methods.length ? methods : undefined} />
            </div>
          </section>
        </div>

        <aside className="min-w-0">
          <SectionHeader title="Impact" />
          <div className="grid grid-cols-2 gap-px border border-rule bg-rule">
            {impact.map((s) => (
              <div key={s.label} className="bg-card p-5">
                <div className="font-display text-[30px] leading-none text-ink">{s.value}</div>
                <div className="mt-2 text-[14px] font-medium text-ink">{s.label}</div>
                <div className="mt-0.5 text-[13px] text-meta">{s.sub}</div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <SectionHeader title="Supporters wall" className="!mb-0" />
            {recent.length === 0 ? (
              <div className="mt-5 border border-dashed border-line-strong bg-surface-dim px-6 py-10 text-center">
                <p className="font-display text-[22px] text-ink">Be the first.</p>
                <p className="mt-2 text-[15px] text-meta">
                  Your name, or &ldquo;Anonymous&rdquo;, will appear here.
                </p>
              </div>
            ) : (
              <div>
                {recent.map((d) => {
                  const name = d.isAnonymous ? "Anonymous" : d.donorName?.trim() || "Anonymous";
                  return (
                    <div key={d.id} className="flex gap-3 border-b border-rule py-4 last:border-0">
                      <Avatar name={name} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[15px] font-semibold text-ink">{name}</span>
                          {d.amountUsd != null && (
                            <span className="mono text-[14px] text-ink">{usd(d.amountUsd)}</span>
                          )}
                          <Tag tone={d.status === "confirmed" ? "green" : "outline"}>{d.status}</Tag>
                        </div>
                        {d.message && (
                          <p className="mt-1 text-[14px] leading-[1.5] text-body-2">
                            &ldquo;{d.message}&rdquo;
                          </p>
                        )}
                        <p className="mt-1 text-[13px] text-meta">
                          {d.cryptoMethod} · {timeAgo(d.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
