import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink, EmptyState, PageHeader, SectionHeader } from "@/components/ui";
import { byline } from "@/lib/format";
import { StatusTag } from "./_components/StatusTag";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sting Operations",
  description:
    "Community-run honeypots and undercover operations that document scam infrastructure and feed the Scam Database.",
};

const RULES = [
  {
    title: "Watch, don't touch",
    body: "No vigilante action, no doxxing, no contact off-script. Ever.",
  },
  {
    title: "Handlers only",
    body: "Evidence routes to law enforcement through moderators, chain-of-custody intact.",
  },
  {
    title: "No real funds",
    body: "Bait wallets carry traceable test dust. Your coins never enter an op.",
  },
];

export default async function StingOperationsPage() {
  const [operations, user] = await Promise.all([
    prisma.stingOperation.findMany({ orderBy: { createdAt: "desc" } }),
    getSession(),
  ]);

  const openOps = operations.filter((o) => o.status !== "closed");
  const closedOps = operations.filter((o) => o.status === "closed");
  const activeCount = operations.filter((o) => o.status === "active").length;
  const cleared = !!user && user.reputation >= 70;

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Community operations"
        title="Sting operations"
        lede="Coordinated, moderated counter-scam operations. We bait, document, and hand evidence to law enforcement. Watch, don't touch."
        aside={
          <div className="border border-rule bg-card p-5 sm:min-w-[260px]">
            <div className="kicker text-meta">Your clearance</div>
            <div className="mt-1.5 font-display text-[20px] text-ink">
              {user ? `TS ${user.reputation} · ${user.displayName}` : "Visitor, not enrolled"}
            </div>
            {user ? (
              cleared ? (
                <div className="mt-2 flex items-center gap-2 text-[14px] font-semibold text-safe">
                  <span className="h-2 w-2 rounded-full bg-safe" aria-hidden="true" />
                  Cleared for enrollment (TS 70 or higher)
                </div>
              ) : (
                <div className="mt-2 text-[14px] text-meta">Enrollment opens at TS 70</div>
              )
            ) : (
              <Link
                href="/login"
                className="mt-2 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
              >
                Sign in to enroll →
              </Link>
            )}
          </div>
        }
      />

      {/* ── Rules of engagement ── */}
      <section aria-label="Rules of engagement">
        <SectionHeader title="Rules of engagement" />
        <ol className="grid gap-px border border-rule bg-rule md:grid-cols-3">
          {RULES.map((r, i) => (
            <li key={r.title} className="flex gap-3.5 bg-card p-5 sm:p-6">
              <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">
                {i + 1}
              </span>
              <div>
                <div className="font-display text-[18px] leading-[1.3] text-ink">{r.title}</div>
                <p className="mt-1.5 text-[15px] leading-[1.55] text-body-2">{r.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {operations.length === 0 ? (
        <div className="mt-14">
          <EmptyState
            title="No operations on file yet"
            hint="Active operations are published here once the evidence has been secured and cleared for release."
            action={
              <ButtonLink href="/consultation" variant="ghost">
                Get involved
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <>
          {/* ── Active operations ── */}
          <section className="mt-14">
            <SectionHeader title="Active operations" className="!mb-3" />
            <p className="text-[14px] text-meta">
              {activeCount} running · {operations.length} total on file
            </p>
            <div className="mt-5 flex flex-col gap-5">
              {openOps.map((op) => (
                <article
                  key={op.id}
                  className="grid items-center gap-x-10 gap-y-6 border border-rule bg-card p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusTag status={op.status} />
                      <span className="text-[13px] text-meta">Filed {byline(op.createdAt)}</span>
                    </div>
                    <h3 className="mt-3 font-display text-[20px] leading-[1.28] text-ink">
                      <Link
                        href={`/sting-operations/${op.slug}`}
                        className="hover:underline underline-offset-4 decoration-1"
                      >
                        {op.title}
                      </Link>
                    </h3>
                    <p className="mt-2 max-w-[70ch] text-[16px] leading-[1.55] text-body-2">
                      {op.summary}
                    </p>
                    <Link
                      href={`/sting-operations/${op.slug}`}
                      className="mt-3 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
                    >
                      Open the operation file →
                    </Link>
                  </div>
                  <div className="min-w-0">
                    <ButtonLink href="/consultation" variant="ghost" size="md" full>
                      Enroll as watchman
                    </ButtonLink>
                    <div className="mt-2 text-center text-[13px] text-meta">
                      Handler-moderated · No real funds
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* ── Closed files ── */}
          {closedOps.length > 0 && (
            <section className="mt-14">
              <SectionHeader title="Closed files" className="!mb-0" />
              {closedOps.map((op) => (
                <Link
                  key={op.id}
                  href={`/sting-operations/${op.slug}`}
                  className="group flex flex-wrap items-baseline gap-x-6 gap-y-1.5 border-b border-rule py-4 hover:no-underline"
                >
                  <span className="min-w-0 flex-1 basis-[280px] font-display text-[18px] leading-[1.3] text-ink group-hover:underline underline-offset-4 decoration-1">
                    {op.title}
                  </span>
                  <StatusTag status={op.status} />
                  <span className="text-[13px] text-meta">Filed {byline(op.createdAt)}</span>
                </Link>
              ))}
            </section>
          )}
        </>
      )}

      <p className="mt-12 max-w-[80ch] text-[14px] leading-[1.6] text-meta">
        Stings are run with legal counsel and, where applicable, in coordination with law
        enforcement. Enrollment is logged. Breaking operation rules forfeits your Trust Score.
      </p>
    </div>
  );
}
