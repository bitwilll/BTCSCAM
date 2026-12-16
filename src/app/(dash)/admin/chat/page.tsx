import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAnyPrivilege } from "@/lib/guards";
import { CHAT_PRIVILEGES, CHAT_WAITING, chatReach, chatVisitorLabel } from "@/lib/chat";
import { PageHeader, Tag, EmptyState } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import { AutoRefresh } from "./_components/AutoRefresh";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat Inbox · Staff",
  description: "Messages visitors send from the chat bubble on the public site.",
};

const VIEWS = {
  waiting: { label: "Waiting", where: CHAT_WAITING, empty: "Nobody is waiting on a reply." },
  answered: {
    label: "Answered",
    where: { status: "open", awaitingReply: false },
    empty: "No open conversations that staff answered last.",
  },
  closed: { label: "Closed", where: { status: "closed" }, empty: "No closed conversations." },
} as const;
type View = keyof typeof VIEWS;

const isView = (v: string | undefined): v is View => !!v && v in VIEWS;

export default async function ChatInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  await requireAnyPrivilege(CHAT_PRIVILEGES, "/admin/chat");
  const { show } = await searchParams;
  const view: View = isView(show) ? show : "waiting";

  const [conversations, waiting, answered, closed] = await Promise.all([
    prisma.chatConversation.findMany({
      where: VIEWS[view].where,
      // Whoever has waited longest comes first; elsewhere, the latest activity.
      orderBy: { lastMessageAt: view === "waiting" ? "asc" : "desc" },
      take: 100,
      include: {
        user: { select: { displayName: true, username: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { body: true, fromStaff: true },
        },
        _count: { select: { messages: true } },
      },
    }),
    prisma.chatConversation.count({ where: VIEWS.waiting.where }),
    prisma.chatConversation.count({ where: VIEWS.answered.where }),
    prisma.chatConversation.count({ where: VIEWS.closed.where }),
  ]);
  const counts: Record<View, number> = { waiting, answered, closed };

  return (
    <div>
      <AutoRefresh />
      <PageHeader
        kicker="Watchdesk"
        title="Chat Inbox"
        lede="Messages sent from the chat bubble on the public site. Visitors are told a reply can take hours, and they only see it on the site, so the ones waiting longest are listed first."
      />

      <div className="flex flex-wrap gap-2 mb-6 -mt-2">
        {(Object.keys(VIEWS) as View[]).map((v) => (
          <Link
            key={v}
            href={v === "waiting" ? "/admin/chat" : `/admin/chat?show=${v}`}
            aria-current={view === v ? "page" : undefined}
            className={`kicker px-3 py-1.5 border border-ink hover:no-underline ${
              view === v ? "bg-ink text-paper" : "bg-paper text-body-2 hover:text-ink"
            }`}
          >
            {VIEWS[v].label} ({counts[v]})
          </Link>
        ))}
      </div>

      {conversations.length === 0 ? (
        <EmptyState
          title={VIEWS[view].empty}
          hint="This page checks for new messages by itself every few seconds while it is open."
        />
      ) : (
        <ul className="border border-ink bg-card">
          {conversations.map((c) => {
            const lastLine = c.messages[0];
            const reach = chatReach(c);
            return (
              <li key={c.id} className="border-t border-rule first:border-t-0">
                <Link
                  href={`/admin/chat/${c.id}`}
                  className="block px-4 py-3.5 hover:bg-surface-dim hover:no-underline"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="font-bold text-[16px] text-ink [overflow-wrap:anywhere]">
                      {chatVisitorLabel(c)}
                    </span>
                    {c.status === "closed" ? (
                      <Tag tone="neutral">Closed</Tag>
                    ) : c.awaitingReply ? (
                      <Tag tone="red">Waiting {timeAgo(c.lastMessageAt).replace(" ago", "")}</Tag>
                    ) : (
                      <Tag tone="paper">Answered</Tag>
                    )}
                    {reach.online && <Tag tone="green">On the site now</Tag>}
                    {c.endedByVisitor && <Tag tone="outline">Visitor left</Tag>}
                  </div>
                  {lastLine && (
                    <p className="mt-1.5 text-[16px] leading-normal text-body-2 line-clamp-2 [overflow-wrap:anywhere]">
                      {lastLine.fromStaff && <span className="font-bold text-ink">Staff: </span>}
                      {lastLine.body}
                    </p>
                  )}
                  <p className="mt-1.5 text-[14px] text-meta [overflow-wrap:anywhere]">
                    {c._count.messages} {c._count.messages === 1 ? "message" : "messages"} · started{" "}
                    {timeAgo(c.createdAt)}
                    {c.startedOnPath ? ` on ${c.startedOnPath}` : ""}
                    {!reach.online && !c.endedByVisitor && c.status !== "closed" ? ` · ${reach.text}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
