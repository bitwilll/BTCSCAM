import "server-only";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import type { ChatConversation } from "@prisma/client";
import { prisma } from "./db";
import { canAny, type SessionUser } from "./rbac";
import { PRIVILEGES, type Privilege } from "./constants";
import type { ChatThread } from "./chat-shared";

// The chat bubble on the public site (src/components/site/ChatWidget.tsx) and the staff
// inbox that answers it (/admin/chat). Messages are written by src/actions/chat.ts and
// read back by the visitor's browser through /api/chat.

/** Holding either of these opens the chat inbox. */
export const CHAT_PRIVILEGES: Privilege[] = [PRIVILEGES.CONSULT_HANDLE, PRIVILEGES.REPORT_TRIAGE];

export function canHandleChat(user: SessionUser | null): boolean {
  return canAny(user, CHAT_PRIVILEGES);
}

/** Conversations that are open and whose last word was the visitor's. */
export const CHAT_WAITING = { status: "open", awaitingReply: true } as const;

/** Names the browser that owns a conversation started without signing in. */
export const CHAT_COOKIE = "btcscam_chat";
export const CHAT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

/** A visitor's browser counts as "on the site" this long after it last asked for replies. */
export const CHAT_PRESENCE_MS = 100_000;

/** What is stored for a cookie token. The token is random, so a plain hash is enough. */
export function hashChatToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * The conversation the current visitor may read and continue, if there is one.
 *
 * One started while signed in belongs to the account, so it shows wherever that account
 * is signed in and disappears on sign-out. Any other belongs to the browser that holds
 * its cookie. A visitor who has both gets whichever was active last. A conversation the
 * visitor removed from their browser is never handed back.
 */
export async function currentConversation(user: SessionUser | null): Promise<ChatConversation | null> {
  const token = (await cookies()).get(CHAT_COOKIE)?.value;

  const [byCookie, byAccount] = await Promise.all([
    token
      ? prisma.chatConversation.findFirst({
          where: { tokenHash: hashChatToken(token), endedByVisitor: false },
        })
      : null,
    user
      ? prisma.chatConversation.findFirst({
          where: { userId: user.id, endedByVisitor: false },
          orderBy: { lastMessageAt: "desc" },
        })
      : null,
  ]);

  if (byCookie && byAccount) {
    return byCookie.lastMessageAt > byAccount.lastMessageAt ? byCookie : byAccount;
  }
  return byCookie ?? byAccount;
}

/** A conversation as the visitor's browser receives it: no staff names, no internals. */
export async function chatThread(conversation: ChatConversation): Promise<ChatThread> {
  const rows = await prisma.chatMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, fromStaff: true, body: true, createdAt: true },
  });
  return {
    status: conversation.status === "closed" ? "closed" : "open",
    messages: rows.reverse().map((m) => ({
      id: m.id,
      fromStaff: m.fromStaff,
      body: m.body,
      at: m.createdAt.toISOString(),
    })),
  };
}

/** How staff see who is on the other end. */
export function chatVisitorLabel(c: {
  id: string;
  user: { displayName: string; username: string } | null;
}): string {
  return c.user ? `${c.user.displayName} (@${c.user.username})` : `Visitor ${c.id.slice(-6).toUpperCase()}`;
}

/** Whether a reply written now would be seen, and how soon, in words for staff. */
export function chatReach(c: {
  userId: string | null;
  endedByVisitor: boolean;
  visitorSeenAt: Date | null;
}): { online: boolean; text: string } {
  if (c.endedByVisitor) {
    return { online: false, text: "Removed the chat from their browser. A reply cannot reach them." };
  }
  const seen = c.visitorSeenAt?.getTime() ?? 0;
  if (seen && Date.now() - seen < CHAT_PRESENCE_MS) {
    return { online: true, text: "On the site now" };
  }
  const where = c.userId
    ? "A reply shows when they are next signed in."
    : "A reply shows only if they come back in the same browser.";
  return { online: false, text: where };
}
