import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import {
  Container,
  PageHeader,
  SectionHeader,
  SeverityTag,
  Tag,
  ButtonLink,
  EmptyState,
} from "@/components/ui";
import { num, timeAgo } from "@/lib/format";
import { SITE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Crypto Scam Alerts",
  description:
    "Live warnings on active crypto scams as they are sighted: frozen ponzis, trojanized wallet apps, drainer kits, address-poisoning waves and deepfake giveaways.",
};

type AlertRow = {
  id: string;
  severity: string;
  title: string;
  body: string | null;
  chain: string | null;
  createdAt: Date;
};

// Urgency bands, most urgent first, each with what to do about it.
const SEVERITY_GROUPS: { key: string; label: string; note: string }[] = [
  { key: "critical", label: "Critical", note: "Do not interact. Warn others." },
  { key: "high", label: "High", note: "Assume compromised until verified." },
  { key: "elevated", label: "Elevated", note: "Verify before touching." },
];

function AlertItem({ alert }: { alert: AlertRow }) {
  return (
    <Link
      href="/database"
      className="group block border-b border-rule py-5 last:border-b-0 hover:no-underline"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <SeverityTag severity={alert.severity} />
        <Tag tone="paper">{alert.chain ?? "Global"}</Tag>
        <span className="ml-1 text-[13px] text-meta">{timeAgo(alert.createdAt)}</span>
      </div>
      <div className="mt-2.5 font-display text-[19px] leading-[1.32] text-ink group-hover:underline underline-offset-4 decoration-1 [overflow-wrap:anywhere]">
        {alert.title}
      </div>
      {alert.body && (
        <p className="mt-2 max-w-[64ch] text-[15px] leading-[1.55] text-body-2 [overflow-wrap:anywhere]">
          {alert.body}
        </p>
      )}
      <div className="mt-3 text-[14px] font-semibold text-accent">Search the database →</div>
    </Link>
  );
}

export default async function AlertsPage() {
  const [alerts, threatconSetting] = await Promise.all([
    prisma.alert.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.siteSetting.findUnique({ where: { key: "threatcon" } }),
  ]);

  const threatcon = threatconSetting?.value ?? "ELEVATED";
  // Stored in capitals ("ELEVATED"); shown in sentence case.
  const threatLevel = threatcon.charAt(0).toUpperCase() + threatcon.slice(1).toLowerCase();
  const criticalCount = alerts.filter((a) => a.severity === "critical").length;
  const updated = alerts[0] ? timeAgo(alerts[0].createdAt) : "—";
  const grouped = SEVERITY_GROUPS.map((g) => ({
    ...g,
    items: alerts.filter((a) => a.severity === g.key),
  })).filter((g) => g.items.length > 0);

  const figures: { value: string; label: string; alert?: boolean }[] = [
    { value: num(criticalCount), label: "Critical right now", alert: criticalCount > 0 },
    { value: num(alerts.length), label: "Active alerts" },
    { value: threatLevel, label: "Threat level" },
    { value: updated, label: "Latest alert" },
  ];

  return (
    <Container className="py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Live watchdesk"
        title="Scam alerts"
        lede="Active incidents and unsafe practices, grouped by how urgently you should act."
      />

      {/* ── Figures ── */}
      <dl className="grid grid-cols-2 gap-px border border-rule bg-rule lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="bg-card p-5">
            <dd
              className={`font-display text-[30px] leading-none ${f.alert ? "text-danger" : "text-ink"}`}
            >
              {f.value}
            </dd>
            <dt className="mt-2 text-[14px] text-meta">{f.label}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-meta">{SITE.disclaimer}</p>

      <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* ── Alert bands ── */}
        <div className="min-w-0">
          <SectionHeader title="Active alerts" className="!mb-0" />

          {alerts.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No active alerts right now"
                hint="The wire is quiet. Check the scam database for tracked entries, or file a report if you have spotted something new."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <ButtonLink href="/database" variant="ghost" size="md">
                      Open the scam database
                    </ButtonLink>
                    <ButtonLink href="/report" variant="primary" size="md">
                      Report a scam
                    </ButtonLink>
                  </div>
                }
              />
            </div>
          ) : (
            grouped.map((group) => (
              <section key={group.key} className="mt-8" aria-label={`${group.label} alerts`}>
                <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-rule pb-2.5">
                  <span className="kicker text-ink">{group.label}</span>
                  <span className="text-[14px] font-normal text-meta">{group.note}</span>
                </h3>
                {group.items.map((alert) => (
                  <AlertItem key={alert.id} alert={alert} />
                ))}
              </section>
            ))
          )}
        </div>

        {/* ── Not listed? ── */}
        <aside className="min-w-0">
          <div className="border border-rule bg-card p-6">
            <h2 className="kicker text-accent">Not in the database yet?</h2>
            <p className="mt-2 text-[15px] leading-[1.55] text-body-2">
              See what the community jury says in Scam or Fame.
            </p>
            <Link
              href="/forum"
              className="mt-4 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
            >
              Open Scam or Fame →
            </Link>
          </div>
        </aside>
      </div>
    </Container>
  );
}
