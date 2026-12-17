import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { Avatar, PageHeader, SectionHeader } from "@/components/ui";
import { roleRank } from "@/lib/rbac";
import { ROLE_LABELS, SITE, type Role } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "Who we are, how we verify scam intelligence, and why editorial independence matters. Community-verified scam intelligence — not financial advice.",
};

const NUMBERS: [string, string][] = [
  ["Founded", "2023"],
  ["Paid listings", "0"],
  ["Flagged at risk", "$43.2M"],
  ["Profit kept", "$0"],
];

const PRINCIPLES: [string, string][] = [
  ["Evidence first", "Screenshots, txids and domains, or it doesn't get published."],
  ["Names, not vibes", "We publish what we can prove and label the rest speculation."],
  ["Everything open", "CC-BY data, MIT tools, public methods. Copy us, please."],
];

const VERIFY_STEPS = [
  {
    title: "Intake",
    body: "Signals arrive from victims, watchmen on patrol, sting operations and exchange partners. Everything is logged — nothing is published on a single word.",
  },
  {
    title: "Corroborate",
    body: "An entry needs at least two independent signals: on-chain evidence, matching victim testimony, or a reproduction of the scam under controlled conditions.",
  },
  {
    title: "Community verify",
    body: "Members verify entries in the open. Verification counts are public, disputes are recorded, and anyone can challenge a claim with evidence.",
  },
  {
    title: "Publish and revise",
    body: "Verified entries go live in the Scam Database and are updated as the operator moves wallets, rebrands or resurfaces. Corrections are never silent.",
  },
];

export default async function AboutPage() {
  const team = await prisma.user.findMany({
    where: {
      role: { in: ["editor", "manager", "admin", "copywriter"] },
      isActive: true,
      isBanned: false,
    },
    select: { id: true, displayName: true, title: true, role: true, bio: true },
  });

  const sortedTeam = [...team].sort(
    (a, b) => roleRank(b.role) - roleRank(a.role) || a.displayName.localeCompare(b.displayName),
  );

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="About BTCSCAM.COM · Non-profit"
        title="We stop BTC and crypto scams, so the environment stays safe for everyone."
      />

      {/* ── Mission and numbers ── */}
      <section className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
        <div className="max-w-[720px] text-[18px] leading-[1.7] text-body-2">
          <p>
            BTCSCAM.COM is a non-profit newsroom, database and community. Reporters investigate,
            watchmen verify, and every confirmed entry becomes public infrastructure: feeds,
            blocklists and evidence packs anyone can use.
          </p>
          <p className="mt-5">
            Surpluses never sit in a treasury. We donate to open-source charities and fund the
            commons: Bitcoin education, crypto-centric apps and hardware, books and video
            production. The store, the film and your donations pay for it.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-px border border-rule bg-rule">
          {NUMBERS.map(([label, value]) => (
            <div key={label} className="bg-card p-6">
              <dd className="font-display text-[32px] leading-none text-ink sm:text-[36px]">{value}</dd>
              <dt className="mt-2 text-[14px] text-meta">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* ── How verification works ── */}
      <section className="mt-16">
        <SectionHeader title="How verification works" />
        <ol className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {VERIFY_STEPS.map((s, i) => (
            <li key={s.title} className="bg-card p-6">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">
                {i + 1}
              </span>
              <h3 className="mt-4 font-display text-[20px] leading-[1.25] text-ink">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Principles ── */}
      <section className="mt-16">
        <SectionHeader title="Principles" />
        <div className="grid gap-6 md:grid-cols-3">
          {PRINCIPLES.map(([h, b], i) => (
            <div key={h} className="border border-rule bg-card p-6">
              <div className="kicker text-accent">0{i + 1}</div>
              <h3 className="mt-2 font-display text-[20px] leading-[1.25] text-ink">{h}</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── The desk ── */}
      <section className="mt-16">
        <SectionHeader title="The desk" className="!mb-0" />
        {sortedTeam.length === 0 ? (
          <p className="py-4 text-[16px] text-meta">The masthead is being assembled.</p>
        ) : (
          sortedTeam.map((m) => (
            <div
              key={m.id}
              className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-0.5 border-b border-rule py-3.5 sm:flex sm:gap-x-5"
            >
              {/* Phone: avatar beside a two-line name / role block; from sm up, one row. */}
              <span className="max-sm:row-span-2">
                <Avatar name={m.displayName} size={36} />
              </span>
              <span className="min-w-0 font-display text-[18px] text-ink sm:flex-1">
                {m.displayName}
              </span>
              <span className="text-[14px] text-meta">
                {[m.title, ROLE_LABELS[m.role as Role] ?? m.role].filter(Boolean).join(" · ")}
              </span>
            </div>
          ))
        )}
      </section>

      {/* ── Mission and disclaimer ── */}
      <div className="mt-16 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-rule pt-5">
        <span className="kicker text-ink">{SITE.mission}</span>
        <span className="text-[14px] text-meta">{SITE.disclaimer}</span>
      </div>
    </div>
  );
}
