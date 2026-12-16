import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAnyPrivilege } from "@/lib/guards";
import { CHAT_PRIVILEGES, chatReach, chatVisitorLabel } from "@/lib/chat";
import { Tag } from "@/components/ui";
import { byline, timeAgo } from "@/lib/format";
import { AutoRefresh } from "../_components/AutoRefresh";
import { ChatReply } from "./_components/ChatReply";
import { ChatClose } from "./_components/ChatClose";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat Conversation · Staff",
  description: "A visitor's chat conversation and the staff replies to it.",
};

function clock(d: Date): string {
  return `${byline(d)}, ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
}

export default async function ChatConversationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAnyPrivilege(CHAT_PRIVILEGES, "/admin/chat");
  const { id } = await params;

  const conversation = await prisma.chatConversation.findUnique({
    where: { id },
    include: {
      user: { select: { displayName: true, username: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { displayName: true } } },
      },
    },
  });
  if (!conversation) notFound();

  const closed = conversation.status === "closed";
  const reach = chatReach(conversation);
  const canReply = !closed && !conversation.endedByVisitor;
  const visitor = chatVisitorLabel(conversation);

  return (
    <div className="max-w-3xl">
      <AutoRefresh />
      <Link href="/admin/chat" className="kicker text-meta hover:text-ink">
        ← Back to chat inbox
      </Link>

      <header className="border-b border-ink pb-5 mb-6 mt-3">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {closed ? (
            <Tag tone="neutral">Closed</Tag>
          ) : conversation.awaitingReply ? (
            <Tag tone="red">Waiting {timeAgo(conversation.lastMessageAt).replace(" ago", "")}</Tag>
          ) : (
            <Tag tone="paper">Answered</Tag>
          )}
          {reach.online && <Tag tone="green">On the site now</Tag>}
          {conversation.endedByVisitor && <Tag tone="outline">Visitor left</Tag>}
        </div>
        <h1
          className="font-display text-ink [overflow-wrap:anywhere]"
          style={{ fontSize: "clamp(28px,4vw,40px)", lineHeight: 1.12 }}
        >
          {visitor}
        </h1>
        <p className="mt-3 text-[14px] leading-normal text-meta [overflow-wrap:anywhere]">
          {conversation.user ? "Signed-in member" : "Not signed in"} · started {clock(conversation.createdAt)}
          {conversation.startedOnPath ? ` on ${conversation.startedOnPath}` : ""}
        </p>
        {!closed && !reach.online && <p className="mt-1 text-[14px] leading-normal text-body-2">{reach.text}</p>}
      </header>

      <ol className="space-y-4 mb-8">
        {conversation.messages.map((m) => (
          <li key={m.id} className={m.fromStaff ? "sm:pl-16" : "sm:pr-16"}>
            <div className="text-[14px] text-meta mb-1">
              <span className="font-bold text-ink">
                {m.fromStaff ? (m.author?.displayName ?? "Staff") : visitor}
              </span>
              {m.fromStaff && <span className="text-accent font-bold"> · Staff</span>} · {clock(m.createdAt)}
            </div>
            <div
              className={`px-4 py-3 text-[16px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] border ${
                m.fromStaff ? "border-ink bg-surface-dim text-ink" : "border-rule bg-card text-ink"
              }`}
            >
              {m.body}
            </div>
          </li>
        ))}
      </ol>

      <section className="border-t border-rule pt-6">
        {canReply ? (
          <ChatReply conversationId={conversation.id} />
        ) : (
          <p className="text-[16px] leading-normal text-body-2">
            {closed
              ? "This conversation is closed. If the visitor writes again, it arrives as a new conversation."
              : "The visitor removed this chat from their browser, so a reply cannot reach them. Read it, then close it."}
          </p>
        )}
        {!closed && (
          <div className="mt-6 pt-5 border-t border-rule">
            <ChatClose conversationId={conversation.id} />
          </div>
        )}
      </section>
    </div>
  );
}
