import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { PageHeader } from "@/components/ui";
import { trustScore } from "../_components/trust";
import { HouseRules } from "../_components/ForumSidebar";
import { NewThreadForm } from "./_components/NewThreadForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New Thread · Forum",
  description: "Start a new forum thread — post a scam sighting, ask for help, or open an investigation.",
};

export default async function NewThreadPage() {
  const user = await requireUser("/forum/new");
  const categories = await prisma.forumCategory.findMany({
    orderBy: { order: "asc" },
    select: { id: true, name: true },
  });
  const ts = trustScore(user.reputation);

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        crumbs={[{ label: "Forum", href: "/forum" }, { label: "New thread" }]}
        kicker="Community"
        title="Start a thread"
        lede="Raise the alarm, request help, or crowdsource a trace. Keep it factual: the forum verifies everything."
      />

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="mb-6 text-[14px] text-meta">
            Posting as <span className="font-semibold text-ink">{user.displayName}</span> · TS {ts}
          </p>
          <NewThreadForm categories={categories} />
        </div>

        <aside className="flex flex-col gap-6">
          <HouseRules />
          <div className="border border-rule bg-surface-dim p-5">
            <div className="kicker text-meta">A good thread</div>
            <p className="mt-2 text-[15px] leading-[1.6] text-body-2">
              Say what happened and when, and add links and evidence. Specific beats loud: give
              the forum something to verify.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
