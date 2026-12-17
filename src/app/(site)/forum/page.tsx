import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ButtonLink, EmptyState, PageHeader, SectionHeader } from "@/components/ui";
import { ThreadRow } from "./_components/ThreadRow";
import { CategoryNav, HouseRules } from "./_components/ForumSidebar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Community Forum",
  description:
    "Community-verified scam intelligence — fresh sightings, victim support, on-chain investigations and wallet-security discussion.",
};

export default async function ForumPage() {
  const user = await getSession();

  const [categories, hot] = await Promise.all([
    prisma.forumCategory.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { threads: true } } },
    }),
    prisma.forumThread.findMany({
      orderBy: { score: "desc" },
      take: 10,
      include: {
        author: true,
        category: true,
        _count: { select: { comments: true } },
      },
    }),
  ]);

  const newHref = user ? "/forum/new" : "/login?next=/forum/new";

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Community"
        title="Forum"
        lede="Watchmen comparing notes. Sourced claims rise; hype gets flagged."
        aside={
          <ButtonLink href={newHref} variant="primary">
            New thread
          </ButtonLink>
        }
      />

      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <CategoryNav categories={categories} className="lg:col-start-1 lg:row-start-1" />

        <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <SectionHeader title="Top threads" className="!mb-0" />
          {hot.length ? (
            hot.map((t) => <ThreadRow key={t.id} thread={t} />)
          ) : (
            <div className="mt-5">
              <EmptyState
                title="No threads yet"
                hint="Be the first to raise the alarm."
                action={
                  <ButtonLink href={newHref} variant="ghost" size="sm">
                    New thread
                  </ButtonLink>
                }
              />
            </div>
          )}

          <div className="mt-10 border border-rule bg-surface-dim p-5">
            <div className="kicker text-meta">New here?</div>
            <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.6] text-body-2">
              Trust Scores (TS 0–100) are earned: verified reports and confirmed replies move you
              up. Post evidence first: txids, domains, screenshots. Speculation is welcome when you
              label it.
            </p>
            <Link
              href="/report"
              className="mt-3 inline-block text-[14px] font-semibold text-accent hover:underline underline-offset-4"
            >
              File your first report →
            </Link>
          </div>
        </div>

        <HouseRules className="lg:col-start-1 lg:row-start-2" />
      </div>
    </div>
  );
}
