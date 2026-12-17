import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { canAny } from "@/lib/rbac";
import { PRIVILEGES, ROLE_LABELS } from "@/lib/constants";
import { PageHeader, SectionHeader, Tag, Avatar, Button, ButtonLink, EmptyState } from "@/components/ui";
import { logoutAction } from "@/actions/auth";
import { ArticleRow } from "@/components/content/cards";
import { compactUsd, num, usd } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Desk",
  description: "Your saved intel, filed reports, orders, threads and consultation requests on BTCSCAM.COM.",
};

// ─── status → Tag tone maps (v4 chip tones) ───
const REPORT_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline" | "neutral"> = {
  pending: "outline",
  triaging: "warn",
  verified: "green",
  published: "black",
  rejected: "red",
  duplicate: "neutral",
};

const ORDER_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline" | "neutral"> = {
  pending_payment: "outline",
  paid: "warn",
  processing: "warn",
  shipped: "black",
  delivered: "green",
  cancelled: "red",
};

const CONSULT_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline" | "neutral"> = {
  new: "warn",
  scheduled: "black",
  in_progress: "warn",
  closed: "neutral",
};

const URGENCY_TONE: Record<string, "black" | "warn" | "red" | "green" | "outline" | "neutral"> = {
  low: "neutral",
  normal: "outline",
  high: "warn",
  critical: "red",
};

function pretty(s: string) {
  return s.replace(/_/g, " ").replace(/-/g, " ");
}

// "Dec 16, 2026": same day and month as before, in sentence case.
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const day = (d: Date) => shortDate.format(d);

const CARD = "border border-rule bg-card p-5 sm:p-6 scroll-mt-24";
const ROW = "border-b border-rule py-4 last:border-b-0 last:pb-0";
const ROW_TITLE = "font-display text-[18px] leading-[1.3] text-ink";
const ROW_META = "mt-1.5 text-[13px] leading-[1.5] text-meta";

// ─── Reputation tiers: RECRUIT → WATCHMAN → GUARDIAN → SENTINEL ───
const TIERS = [
  { name: "Recruit", min: 0 },
  { name: "Watchman", min: 100 },
  { name: "Guardian", min: 500 },
  { name: "Sentinel", min: 2000 },
] as const;

function tierInfo(rep: number) {
  let idx = 0;
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (rep >= TIERS[i].min) {
      idx = i;
      break;
    }
  }
  const current = TIERS[idx];
  const next = idx + 1 < TIERS.length ? TIERS[idx + 1] : null;
  const pct = next
    ? Math.min(100, Math.round(((rep - current.min) / (next.min - current.min)) * 100))
    : 100;
  return { current, next, pct };
}

export default async function DeskPage() {
  const user = await requireUser("/desk");
  const isStaff = canAny(user, [PRIVILEGES.STAFF_ACCESS, PRIVILEGES.ADMIN_ACCESS]);

  const [saved, reports, orders, threads, consults, record] = await Promise.all([
    prisma.savedArticle.findMany({
      where: { userId: user.id },
      include: { article: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.scamReport.findMany({
      where: { submittedById: user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { userId: user.id },
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.forumThread.findMany({
      where: { authorId: user.id },
      include: { category: true, _count: { select: { comments: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.consultationRequest.findMany({
      where: { email: user.email },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findUnique({ where: { id: user.id }, select: { createdAt: true } }),
  ]);

  const { current, next, pct } = tierInfo(user.reputation);

  // The five lists on this page: each tile shows its count and jumps to its section.
  const sections = [
    { id: "saved", label: "Saved stories", count: saved.length },
    { id: "reports", label: "Reports filed", count: reports.length },
    { id: "orders", label: "Orders", count: orders.length },
    { id: "threads", label: "Threads", count: threads.length },
    { id: "consultations", label: "Consultations", count: consults.length },
  ];

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        title="My Desk"
        lede={`Welcome back, ${user.displayName}. Your saved stories, reports, orders, threads and consultation requests are all here.`}
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/desk/profile" variant="ghost" size="md">
              Edit profile
            </ButtonLink>
            {isStaff && (
              <ButtonLink href="/staff" variant="ghost" size="md">
                Staff console
              </ButtonLink>
            )}
            <form action={logoutAction}>
              <Button type="submit" variant="quiet" size="md">
                Log out
              </Button>
            </form>
          </div>
        }
      />

      {/* ── Who you are, and where you stand ── */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="flex items-center gap-5 border border-rule bg-card p-5 sm:p-6" aria-label="Your account">
          <Avatar name={user.displayName} size={64} />
          <div className="min-w-0">
            <div className="font-display text-[24px] leading-[1.2] text-ink [overflow-wrap:anywhere]">
              {user.displayName}
            </div>
            <div className="mt-1 text-[15px] text-body-2">
              {ROLE_LABELS[user.role]} · @{user.username}
            </div>
            {record?.createdAt && (
              <div className="mt-0.5 text-[14px] text-meta">Member since {day(record.createdAt)}</div>
            )}
          </div>
        </section>

        <section className="border border-rule bg-card p-5 sm:p-6" aria-label="Trust score">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="kicker text-meta">Trust score</div>
              <div className="mt-1.5 font-display text-[36px] leading-none text-ink">{num(user.reputation)}</div>
            </div>
            <Tag tone="outline">{current.name}</Tag>
          </div>
          <div aria-hidden="true" className="mt-4 h-1.5 bg-surface-alt">
            <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2.5 text-[13px] text-meta">
            {TIERS.map((t, i) => (
              <span key={t.name}>
                {i > 0 && <span className="text-faint"> → </span>}
                <span className={t.name === current.name ? "font-semibold text-ink" : ""}>{t.name}</span>
              </span>
            ))}
          </div>
          <p className="mt-1.5 text-[14px] leading-[1.5] text-body-2">
            {next
              ? `${num(next.min - user.reputation)} points to ${next.name}. Verify reports to climb.`
              : "Top tier. The Watch salutes you."}
          </p>
        </section>
      </div>

      {/* ── Counts, each a jump to its section ── */}
      <nav
        className="mt-6 grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-5"
        aria-label="Desk sections"
      >
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="group bg-card p-4 last:col-span-2 hover:bg-surface-dim hover:no-underline sm:p-5 sm:last:col-span-1"
          >
            <div className="font-display text-[28px] leading-none text-ink">{num(s.count)}</div>
            <div className="mt-2 text-[14px] text-meta group-hover:text-ink">{s.label}</div>
          </a>
        ))}
      </nav>

      <div className="mt-14 grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* ── Saved stories ── */}
        <section id="saved" className={`${CARD} lg:col-span-2`}>
          <SectionHeader
            title="Saved stories"
            action={{ label: "Front page", href: "/" }}
            className={saved.length > 0 ? "!mb-0" : ""}
          />
          {saved.length > 0 ? (
            <div className="[&>a:last-child]:border-b-0 [&>a:last-child]:pb-0">
              {saved.map((row) => (
                <ArticleRow key={row.id} article={row.article} showDek={false} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nothing saved yet"
              hint="Hit Save on any story to keep it on your desk."
              action={
                <ButtonLink href="/" variant="ghost" size="sm">
                  Read the front page
                </ButtonLink>
              }
            />
          )}
        </section>

        {/* ── My reports ── */}
        <section id="reports" className={CARD}>
          <SectionHeader
            title="My reports"
            action={{ label: "File a report", href: "/report" }}
            className={reports.length > 0 ? "!mb-1" : ""}
          />
          {reports.length > 0 ? (
            <>
              <ul>
                {reports.map((r) => (
                  <li key={r.id} className={ROW}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="kicker text-accent">{pretty(r.category)}</div>
                        <div className={`mt-1 ${ROW_TITLE} [overflow-wrap:anywhere]`}>{r.scamName}</div>
                      </div>
                      <Tag tone={REPORT_TONE[r.status] ?? "outline"} className="mt-0.5 flex-none">
                        {pretty(r.status)}
                      </Tag>
                    </div>
                    <div className={ROW_META}>
                      Filed {day(r.createdAt)}
                      {r.chain ? ` · ${r.chain}` : ""}
                      {r.amountLostUsd != null ? ` · ${compactUsd(Number(r.amountLostUsd))} lost` : ""}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                <ButtonLink href="/report" variant="primary" size="md">
                  File a new report
                </ButtonLink>
              </div>
            </>
          ) : (
            <EmptyState
              title="No reports filed"
              hint="Spotted a scam? File it and the newsroom will triage the evidence."
              action={
                <ButtonLink href="/report" variant="primary" size="sm">
                  Report a scam
                </ButtonLink>
              }
            />
          )}
        </section>

        {/* ── My orders ── */}
        <section id="orders" className={CARD}>
          <SectionHeader
            title="My orders"
            action={{ label: "Visit the store", href: "/store" }}
            className={orders.length > 0 ? "!mb-1" : ""}
          />
          {orders.length > 0 ? (
            <ul>
              {orders.map((o) => (
                <li key={o.id} className={ROW}>
                  <Link href={`/orders/${o.orderNumber}`} className="group block hover:no-underline">
                    <div className="flex items-center justify-between gap-3">
                      <span className="mono text-[15px] font-medium text-accent group-hover:underline underline-offset-4">
                        {o.orderNumber}
                      </span>
                      <Tag tone={ORDER_TONE[o.status] ?? "outline"} className="flex-none">
                        {pretty(o.status)}
                      </Tag>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-3 text-[13px] text-meta">
                      <span>
                        {num(o._count.items)} {o._count.items === 1 ? "item" : "items"} · {day(o.createdAt)}
                      </span>
                      <span className="mono text-[15px] font-medium text-ink">{usd(o.totalUsd)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No orders yet"
              hint="Merch and print funds independent investigations. Crypto checkout only."
              action={
                <ButtonLink href="/store" variant="ghost" size="sm">
                  Browse the store
                </ButtonLink>
              }
            />
          )}
        </section>

        {/* ── My threads ── */}
        <section id="threads" className={CARD}>
          <SectionHeader
            title="My threads"
            action={{ label: "Open the forum", href: "/forum" }}
            className={threads.length > 0 ? "!mb-1" : ""}
          />
          {threads.length > 0 ? (
            <ul>
              {threads.map((t) => (
                <li key={t.id} className={ROW}>
                  <Link href={`/forum/${t.slug}`} className="group block hover:no-underline">
                    <div className="kicker text-accent">{t.category.name}</div>
                    <div
                      className={`mt-1 ${ROW_TITLE} [overflow-wrap:anywhere] group-hover:underline underline-offset-4 decoration-1`}
                    >
                      {t.title}
                    </div>
                    <div className={ROW_META}>
                      {num(t.score)} pts · {num(t._count.comments)}{" "}
                      {t._count.comments === 1 ? "reply" : "replies"} · {day(t.createdAt)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No threads started"
              hint="Share a sighting or ask the community. Start your first thread."
              action={
                <ButtonLink href="/forum" variant="ghost" size="sm">
                  Go to the forum
                </ButtonLink>
              }
            />
          )}
        </section>

        {/* ── Consultations ── */}
        <section id="consultations" className={CARD}>
          <SectionHeader
            title="Consultations"
            action={{ label: "Request help", href: "/consultation" }}
            className={consults.length > 0 ? "!mb-1" : ""}
          />
          {consults.length > 0 ? (
            <ul>
              {consults.map((c) => (
                <li key={c.id} className={ROW}>
                  <div className="flex items-start justify-between gap-3">
                    <div className={`min-w-0 ${ROW_TITLE} [overflow-wrap:anywhere] first-letter:uppercase`}>
                      {pretty(c.topic)}
                    </div>
                    <div className="mt-0.5 flex flex-none flex-wrap justify-end gap-1.5">
                      <Tag tone={URGENCY_TONE[c.urgency] ?? "outline"}>{c.urgency}</Tag>
                      <Tag tone={CONSULT_TONE[c.status] ?? "outline"}>{pretty(c.status)}</Tag>
                    </div>
                  </div>
                  <div className={ROW_META}>
                    {c.amountUsd != null ? `${compactUsd(Number(c.amountUsd))} at stake · ` : ""}
                    {day(c.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No consultation requests"
              hint="Lost funds or need guidance? Request a confidential consultation with the team."
              action={
                <ButtonLink href="/consultation" variant="ghost" size="sm">
                  Request a consultation
                </ButtonLink>
              }
            />
          )}
          <p className="mt-5 text-[13px] leading-[1.5] text-meta [overflow-wrap:anywhere]">
            Consultation requests are matched to your account email, {user.email}.
          </p>
        </section>
      </div>
    </div>
  );
}
