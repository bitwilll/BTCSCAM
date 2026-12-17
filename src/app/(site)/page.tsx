import Link from "next/link";
import { prisma } from "@/lib/db";
import { ButtonLink, SectionHeader, SeverityTag } from "@/components/ui";
import { ArticleRow, TopStoryItem, categoryMeta } from "@/components/content/cards";
import { NewsletterSignup } from "@/components/content/NewsletterSignup";
import { WalletCheckBar } from "./_components/WalletCheckBar";
import { NewsCarousel, type HeroSlide } from "@/components/site/NewsCarousel";
import { compactUsd, num, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

// Stories that stay in the hero however many newer ones are published. They sit straight
// after the lead. Matched by slug: one that is unpublished or deleted simply drops out.
const TOP_PINNED = [
  "how-gitcafe-closed-a-repository-hijack-exploit-with-gitvault-end-to-end-encrypti",
];

// Hero slides after the lead story.
const TOP_COUNT = 4;
const LATEST_COUNT = 6;

// The four ways into the site, for a visitor who did not come for the news.
const WAYS_IN = [
  {
    href: "/database",
    title: "Search the database",
    text: "Look up a project, domain or handle against every verified entry.",
  },
  {
    href: "/report",
    title: "Report a scam",
    text: "Seen something? File it. Staff triage every report.",
  },
  {
    href: "/official-wallet-sites",
    title: "Find the real wallet site",
    text: "The official address of each wallet maker, confirmed against two sources.",
  },
  {
    href: "/consultation",
    title: "Talk to the desk",
    text: "Unsure about a project, or already lost funds? Ask the community desk for free.",
  },
];

const STEPS = [
  ["Reported", "Anyone can file a report with evidence: addresses, domains, screenshots."],
  ["Verified", "Entries are checked twice by the community before they are listed."],
  ["On the record", "Listed entries stay searchable, with their status and history."],
];

export default async function HomePage() {
  const [featured, pinned, recent, mostRead, hotScams, dbAgg, dbCount, activeAlerts, storyCount] = await Promise.all([
    prisma.article.findFirst({
      where: { status: "published", isFeatured: true },
      orderBy: { publishedAt: "desc" },
      include: { author: true },
    }),
    prisma.article.findMany({
      where: { status: "published", slug: { in: TOP_PINNED } },
      include: { author: true },
    }),
    prisma.article.findMany({
      where: { status: "published" },
      orderBy: { publishedAt: "desc" },
      take: 1 + TOP_PINNED.length + TOP_COUNT + LATEST_COUNT,
      include: { author: true },
    }),
    prisma.article.findMany({
      where: { status: "published" },
      orderBy: { viewCount: "desc" },
      take: 5,
    }),
    prisma.scamEntry.findMany({
      where: { severity: { in: ["critical", "high"] } },
      orderBy: { updatedAt: "desc" },
      take: 3,
    }),
    prisma.scamEntry.aggregate({ _sum: { amountAtRiskUsd: true } }),
    prisma.scamEntry.count(),
    prisma.alert.count({ where: { isActive: true } }),
    prisma.article.count({ where: { status: { in: ["published", "archived"] } } }),
  ]);

  // Hero: the featured story (else the newest), then pinned stories, then the newest ones
  // that have a cover. The list below it carries on from there. No story appears twice.
  const lead = featured ?? recent[0] ?? null;
  const seen = new Set<string>(lead ? [lead.id] : []);
  const take = <T extends { id: string }>(list: T[], n: number) => {
    const out: T[] = [];
    for (const a of list) {
      if (out.length >= n) break;
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
    }
    return out;
  };
  const top = take([...pinned, ...recent.filter((a) => a.coverImageUrl)], TOP_COUNT);
  const latest = take(recent, LATEST_COUNT);

  const heroSlides: HeroSlide[] = [...(lead ? [lead] : []), ...top].map((a) => ({
    slug: a.slug,
    title: a.title,
    dek: a.dek,
    kicker: a.kicker || categoryMeta(a.category).label,
    severity: a.severity,
    image: a.coverImageUrl,
    byline: `By ${a.author?.displayName ?? "The Watchdesk"} · ${a.readMinutes} min read`,
  }));

  const stats = [
    { value: num(dbCount), label: "scams on the record" },
    { value: compactUsd(Number(dbAgg._sum.amountAtRiskUsd ?? 0)), label: "tracked at risk" },
    { value: num(activeAlerts), label: "active alerts" },
    { value: num(storyCount), label: "stories in the archive" },
  ];

  return (
    <div className="fade-up">
      {/* ── Hero: the top stories, rotating ── */}
      <NewsCarousel slides={heroSlides} />

      {/* ── Check before you send ── */}
      <section className="border-b border-rule bg-surface-dim" aria-labelledby="check-h">
        <div className="page py-12 sm:py-14">
          <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center">
            <div>
              <div className="kicker text-accent flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-2 w-2 bg-brand" />
                Free tool
              </div>
              <h2
                id="check-h"
                className="mt-2 font-display text-ink"
                style={{ fontSize: "clamp(28px,3.4vw,40px)", lineHeight: 1.12 }}
              >
                Check before you send.
              </h2>
              <p className="mt-3 max-w-[52ch] text-[17px] leading-[1.6] text-body-2">
                Paste a wallet address or a website. We check it against every verified scam on
                the record and tell you what we know.
              </p>
              <div className="mt-6 max-w-[620px]">
                <WalletCheckBar size="lg" />
              </div>
              <p className="mt-3 text-[14px] text-meta">
                Paste public addresses only. We will never ask for a seed phrase.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-px bg-rule border border-rule">
              {stats.map((s) => (
                <div key={s.label} className="bg-card p-5 sm:p-6">
                  <dd className="font-display text-[30px] sm:text-[36px] leading-none text-ink">{s.value}</dd>
                  <dt className="mt-2 text-[14px] text-meta">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ── Dangerous right now ── */}
      {hotScams.length > 0 && (
        <section className="page mt-14" aria-label="Dangerous right now">
          <SectionHeader title="Dangerous right now" action={{ label: "All alerts", href: "/alerts" }} />
          <div className="grid gap-5 md:grid-cols-3">
            {hotScams.map((s) => (
              <Link
                key={s.id}
                href={`/database/${s.slug}`}
                className="group flex flex-col border border-rule border-t-[3px] border-t-danger bg-card p-5 hover:border-ink hover:border-t-danger hover:no-underline"
              >
                <div className="flex items-center justify-between gap-3">
                  <SeverityTag severity={s.severity} />
                  <span className="text-[13px] text-meta">Updated {timeAgo(s.updatedAt)}</span>
                </div>
                <div className="mt-3 font-display text-[20px] leading-[1.28] text-ink group-hover:underline underline-offset-4 decoration-1">
                  {s.name}
                </div>
                <div className="mt-1.5 text-[14px] text-meta capitalize">{s.type.replace(/-/g, " ")}</div>
                <div className="mt-auto pt-4 text-[14px] font-semibold text-accent">Read the entry →</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Latest + most read ── */}
      <section className="page mt-16">
        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <SectionHeader title="Latest reporting" action={{ label: "All news", href: "/news" }} className="!mb-0" />
            {latest.map((a, i) => (
              <ArticleRow key={a.id} article={a} showDek={i < 3} />
            ))}
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/news" variant="primary">
                More news
              </ButtonLink>
              <ButtonLink href="/archive" variant="ghost">
                Browse the archive
              </ButtonLink>
            </div>
          </div>

          <aside className="flex flex-col gap-10">
            <div>
              <SectionHeader title="Most read" className="!mb-0" />
              {mostRead.map((a, i) => (
                <TopStoryItem key={a.id} article={a} rank={i + 1} />
              ))}
            </div>

            <div className="border border-rule bg-card p-6">
              <div className="kicker text-accent">How an entry is made</div>
              <ol className="mt-4 flex flex-col gap-4">
                {STEPS.map(([title, text], i) => (
                  <li key={title} className="flex gap-3.5">
                    <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">
                      {i + 1}
                    </span>
                    <div>
                      <div className="text-[15px] font-semibold text-ink">{title}</div>
                      <p className="mt-0.5 text-[14px] leading-[1.5] text-body-2">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href="/about"
                className="mt-5 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
              >
                About the project →
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* ── Ways in ── */}
      <section className="page mt-16" aria-label="What you can do here">
        <SectionHeader title="What you can do here" />
        <div className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {WAYS_IN.map((w) => (
            <Link key={w.href} href={w.href} className="group bg-card p-6 hover:bg-surface-dim hover:no-underline">
              <div className="font-display text-[20px] leading-[1.25] text-ink">{w.title}</div>
              <p className="mt-2 text-[15px] leading-[1.55] text-body-2">{w.text}</p>
              <div className="mt-4 text-[14px] font-semibold text-accent group-hover:underline underline-offset-4">
                Open →
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── The Rug Report ── */}
      <section className="page mt-16" aria-labelledby="rug-h">
        <div className="bg-dark px-6 py-12 sm:px-12 sm:py-14">
          <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="kicker text-brand">The Sunday newsletter</div>
              <h2
                id="rug-h"
                className="mt-2 font-display text-paper"
                style={{ fontSize: "clamp(30px,3.6vw,44px)", lineHeight: 1.1 }}
              >
                The Rug Report
              </h2>
              <p className="mt-3 max-w-[46ch] text-[17px] leading-[1.6] text-ticker">
                Every scam that mattered this week, and how not to be next. Read by people who
                would rather learn the easy way.
              </p>
            </div>
            <div>
              <NewsletterSignup list="rug-report" variant="dark" />
              <p className="mt-3 text-[14px] text-faint">Free. No spam. Unsubscribe anytime.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
