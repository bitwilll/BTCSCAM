import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ButtonLink, EmptyState, PageHeader, SectionHeader, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gatherings",
  description:
    "Meetups, watch parties and workshops for the community of investigators tracking crypto scams — in person and virtual.",
};

type GatheringRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  isVirtual: boolean;
  startsAt: Date;
};

function GatheringLine({ g, past = false }: { g: GatheringRow; past?: boolean }) {
  const date = new Date(g.startsAt);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-b border-rule py-5">
      {/* Date block */}
      <div className="w-[68px] flex-none border border-rule bg-card py-2.5 text-center">
        <div className="kicker text-meta">{date.toLocaleString("en-US", { month: "short" })}</div>
        <div className="mt-0.5 font-display text-[24px] leading-none text-ink">{date.getDate()}</div>
      </div>
      {/* Title + meta */}
      <div className="min-w-0 flex-1 basis-[260px]">
        <div className="font-display text-[19px] leading-[1.3] text-ink">{g.title}</div>
        {!past && g.description && (
          <p className="mt-1.5 max-w-[60ch] text-[15px] leading-[1.55] text-body-2 line-clamp-2">
            {g.description}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <Tag tone="neutral">{g.isVirtual ? "Online" : "In person"}</Tag>
          <span className="text-[14px] text-meta">{g.location}</span>
        </div>
      </div>
      {past ? (
        <Link
          href="/scamcast"
          className="flex-none text-[14px] font-semibold text-accent hover:underline underline-offset-4"
        >
          Recording in the feed →
        </Link>
      ) : (
        <ButtonLink href="/register" variant="ghost" size="sm" className="flex-none">
          RSVP free
        </ButtonLink>
      )}
    </div>
  );
}

export default async function GatheringsPage() {
  const now = new Date();
  const [upcoming, past] = await Promise.all([
    prisma.gathering.findMany({ where: { startsAt: { gte: now } }, orderBy: { startsAt: "asc" } }),
    prisma.gathering.findMany({
      where: { startsAt: { lt: now } },
      orderBy: { startsAt: "desc" },
      take: 6,
    }),
  ]);

  return (
    <div className="page py-10 lg:py-14 fade-up">
      <PageHeader
        kicker="Online and in person"
        title="Gatherings"
        lede="Every workshop, meetup and exercise we host. All free, all recorded: sessions land in the ScamCast feed a week later."
      />

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {/* ── Upcoming ── */}
          <section>
            <SectionHeader title="Upcoming" className={upcoming.length ? "!mb-0" : ""} />
            {upcoming.length === 0 ? (
              <EmptyState
                title="No gatherings on the calendar"
                hint="Nothing scheduled right now. Want to change that? Pitch one in the forum and we'll help you promote it to the community."
                action={
                  <ButtonLink href="/forum" variant="ghost" size="sm">
                    Pitch it in the forum
                  </ButtonLink>
                }
              />
            ) : (
              upcoming.map((g) => <GatheringLine key={g.id} g={g} />)
            )}
          </section>

          {/* ── Recent (recordings) ── */}
          {past.length > 0 && (
            <section className="mt-14">
              <SectionHeader title="Recent gatherings" className="!mb-0" />
              {past.map((g) => (
                <GatheringLine key={g.id} g={g} past />
              ))}
            </section>
          )}
        </div>

        <aside className="border border-rule bg-card p-6">
          <div className="kicker text-accent">Host a gathering</div>
          <div className="mt-2 font-display text-[20px] leading-[1.25] text-ink">
            Want a gathering in your city?
          </div>
          <p className="mt-2 text-[15px] leading-[1.6] text-body-2">
            <Link href="/forum" className="link">
              Pitch it in the forum
            </Link>
            . We cover venues for verified hosts. Or{" "}
            <a href="mailto:community@btcscam.com?subject=Host%20a%20gathering" className="link">
              email the community team
            </a>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
