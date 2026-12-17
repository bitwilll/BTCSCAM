import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHeader, SectionHeader } from "@/components/ui";
import { NewsletterSignup } from "@/components/content/NewsletterSignup";
import { SITE } from "@/lib/constants";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Rug Report — The Sunday Scam Debrief",
  description: "The free Sunday newsletter on every scam that mattered this week — and how to not be next.",
};

// Static archive of recent issues (teasers).
const ARCHIVE = [
  {
    no: 112,
    date: "Jul 19, 2026",
    title: "The $47M pig-butchering ring, unwound",
    teaser: "Inside NovaTrade Pro's 61 cloned front-ends — and the four red flags every victim saw first.",
  },
  {
    no: 111,
    date: "Jul 12, 2026",
    title: "Drainer kits are now cheaper than lunch",
    teaser: "Inferno v4 rents for $99/week. What 'point-and-click theft' means for your allowances.",
  },
  {
    no: 110,
    date: "Jul 5, 2026",
    title: "The fake 'Ledger Live' that beat store review",
    teaser: "12,000 downloads before takedown. Why your seed phrase should never touch software.",
  },
  {
    no: 109,
    date: "Jun 28, 2026",
    title: "A court froze $9.8M because of a forum thread",
    teaser: "How a 214-page community dossier on BitVault Capital became Exhibit A.",
  },
  {
    no: 108,
    date: "Jun 21, 2026",
    title: "The 'recovery agent' who scams you twice",
    teaser: "After the rug comes the DM. The second-strike playbook, and how to shut it down.",
  },
  {
    no: 107,
    date: "Jun 14, 2026",
    title: "Q2 losses hit $2.1B: down 8%, kits doubled",
    teaser: "Fewer mega-ponzis, far more industrialized draining. The charts that matter.",
  },
];

const PERKS = [
  "One email, every Sunday morning. No more, no less.",
  "The week's confirmed scams, ranked by damage and reach.",
  "Plain-language field guides so you can spot the next one.",
  "On-chain post-mortems from the community's investigators.",
];

export default async function RugReportPage() {
  // The real number of people on the list, the same count /subscribe shows. If it cannot
  // be read, or nobody has signed up yet, the line simply leaves the figure out.
  const readers = await prisma.subscriber
    .count({ where: { list: { in: ["rug-report", "all"] } } })
    .catch(() => 0);

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="The Sunday debrief"
        title="The Rug Report"
        lede="Every scam that mattered this week and, more importantly, how to not be next. Free, forever."
      >
        <div className="max-w-[520px]">
          <NewsletterSignup list="rug-report" variant="light" cta="Subscribe" />
          <p className="mt-3 text-[13px] text-meta">{readers > 0 ? `${num(readers)} ${readers === 1 ? "reader" : "readers"} · ` : ""}Free · Unsubscribe anytime</p>
        </div>
      </PageHeader>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* ── Recent issues ── */}
        <section className="min-w-0">
          <SectionHeader title="Recent issues" className="!mb-0" />
          {ARCHIVE.map((issue) => (
            <article key={issue.no} className="border-b border-rule py-6">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="kicker text-accent">Issue {issue.no}</span>
                <span className="text-[13px] text-meta">{issue.date}</span>
              </div>
              <h3 className="mt-2 font-display text-[21px] sm:text-[23px] leading-[1.25] text-ink">
                {issue.title}
              </h3>
              <p className="mt-2 max-w-[60ch] text-[16px] leading-[1.55] text-body-2">{issue.teaser}</p>
            </article>
          ))}
          <p className="mt-5 text-[13px] text-meta">
            Subscribe to get the full archive in your inbox. {SITE.disclaimer}.
          </p>
        </section>

        {/* ── What you get ── */}
        <aside className="min-w-0">
          <div className="border border-rule bg-card p-6 lg:sticky lg:top-24">
            <div className="kicker text-accent">What you get</div>
            <ul className="mt-4 flex flex-col gap-3.5">
              {PERKS.map((perk) => (
                <li key={perk} className="flex gap-3 text-[15px] leading-[1.5] text-ink">
                  <span className="mt-2 h-1.5 w-1.5 flex-none bg-brand" aria-hidden="true" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
