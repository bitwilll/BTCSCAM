"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { fingerprint, getSession } from "@/lib/auth";
import type { SessionUser } from "@/lib/rbac";
import {
  CHAT_COOKIE,
  CHAT_COOKIE_MAX_AGE,
  canHandleChat,
  chatThread,
  currentConversation,
  hashChatToken,
} from "@/lib/chat";
import { CHAT_MAX_LENGTH, type ChatThread } from "@/lib/chat-shared";

// The chat bubble on the public site, and the staff inbox that answers it.
//
// sendChatMessage and forgetChat are open to everyone, signed in or not: the only thing
// they trust is the conversation the caller's own cookie or account points to. replyChat
// and closeChat are for staff and check the privilege themselves.

// A public form that writes to the database gets a few plain limits, counted in the
// database so they hold across server instances.
const NEW_CHATS_PER_ADDRESS_PER_HOUR = 5;
const NEW_CHATS_SITEWIDE_PER_HOUR = 150;
const MESSAGES_PER_MINUTE = 6;
const MESSAGES_PER_CONVERSATION = 300;

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

const bodySchema = z
  .string()
  .trim()
  .min(1, "Write a message first.")
  .max(CHAT_MAX_LENGTH, `That is over ${CHAT_MAX_LENGTH.toLocaleString("en-US")} characters. Shorten it and send again.`);

const idSchema = z.string().min(1).max(64);

export type ChatSendResult = { ok: true; thread: ChatThread } | { ok: false; error: string };
export type ChatStaffResult = { ok: boolean; error?: string };

/** The visitor's address as the hosting platform reports it. Only ever stored fingerprinted. */
async function visitorAddress(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

/** The page the visitor was on, if the browser sent something that looks like one. */
function cleanPath(path: unknown): string | null {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return null;
  return path.slice(0, 200);
}

// ── Visitor ────────────────────────────────────────────────────────────────

/**
 * Store a visitor's message where staff will see it. Every error below says plainly that
 * the message was not sent, because the visitor may be waiting on it.
 */
export async function sendChatMessage(body: string, path?: string): Promise<ChatSendResult> {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const text = parsed.data;

  const user = await getSession();
  const now = new Date();
  let conversation = await currentConversation(user);
  // Staff have closed it: the next message starts a fresh conversation.
  if (conversation?.status === "closed") conversation = null;

  if (conversation) {
    const [lastMinute, total] = await Promise.all([
      prisma.chatMessage.count({
        where: {
          conversationId: conversation.id,
          fromStaff: false,
          createdAt: { gt: new Date(now.getTime() - MINUTE) },
        },
      }),
      prisma.chatMessage.count({ where: { conversationId: conversation.id } }),
    ]);
    if (lastMinute >= MESSAGES_PER_MINUTE) {
      return { ok: false, error: "Not sent: that is a lot of messages in one minute. Wait a moment and send it again." };
    }
    if (total >= MESSAGES_PER_CONVERSATION) {
      return {
        ok: false,
        error: "Not sent: this conversation has reached its limit. For anything further, use the Report a Scam form.",
      };
    }

    const [, updated] = await prisma.$transaction([
      prisma.chatMessage.create({
        data: { conversationId: conversation.id, authorId: user?.id ?? null, body: text },
      }),
      prisma.chatConversation.update({
        where: { id: conversation.id },
        data: { awaitingReply: true, lastMessageAt: now, visitorSeenAt: now },
      }),
    ]);
    return { ok: true, thread: await chatThread(updated) };
  }

  // A new conversation.
  const ipHash = fingerprint(await visitorAddress());
  const since = new Date(now.getTime() - HOUR);
  const [fromAddress, sitewide] = await Promise.all([
    prisma.chatConversation.count({ where: { ipHash, createdAt: { gt: since } } }),
    prisma.chatConversation.count({ where: { createdAt: { gt: since } } }),
  ]);
  if (fromAddress >= NEW_CHATS_PER_ADDRESS_PER_HOUR || sitewide >= NEW_CHATS_SITEWIDE_PER_HOUR) {
    return {
      ok: false,
      error:
        "Not sent: the chat cannot take a new conversation right now. Use the Report a Scam form instead.",
    };
  }

  // Signed in: the conversation belongs to the account. Otherwise it belongs to this
  // browser, which is handed a random token; only the token's hash is kept.
  const token = user ? null : randomBytes(32).toString("base64url");
  const created = await prisma.chatConversation.create({
    data: {
      tokenHash: token ? hashChatToken(token) : null,
      userId: user?.id ?? null,
      startedOnPath: cleanPath(path),
      ipHash,
      visitorSeenAt: now,
      lastMessageAt: now,
      messages: { create: { authorId: user?.id ?? null, body: text } },
    },
  });
  if (token) {
    (await cookies()).set(CHAT_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: CHAT_COOKIE_MAX_AGE,
    });
  }
  return { ok: true, thread: await chatThread(created) };
}

/**
 * Take the conversation off the visitor's browser (a shared or public computer, say).
 * Staff keep what was sent, and are told that a reply can no longer reach the visitor.
 */
export async function forgetChat(): Promise<{ ok: boolean }> {
  const user = await getSession();
  const jar = await cookies();
  const token = jar.get(CHAT_COOKIE)?.value;

  const owners = [
    ...(token ? [{ tokenHash: hashChatToken(token) }] : []),
    ...(user ? [{ userId: user.id }] : []),
  ];
  if (owners.length > 0) {
    await prisma.chatConversation.updateMany({
      where: { OR: owners, endedByVisitor: false },
      data: { endedByVisitor: true },
    });
  }
  if (token) jar.delete(CHAT_COOKIE);
  return { ok: true };
}

// ── Staff ──────────────────────────────────────────────────────────────────

async function authorizeChat(): Promise<{ user: SessionUser } | { error: string }> {
  const user = await getSession();
  if (!user) return { error: "You need to sign in." };
  if (!canHandleChat(user)) return { error: "You do not have permission for this action." };
  return { user };
}

async function audit(actorId: string, action: string, conversationId: string): Promise<void> {
  await prisma.auditLog.create({
    data: { actorId, action, targetType: "ChatConversation", targetId: conversationId },
  });
}

function revalidateInbox(conversationId: string) {
  revalidatePath("/admin/chat");
  revalidatePath(`/admin/chat/${conversationId}`);
}

export async function replyChat(conversationId: string, body: string): Promise<ChatStaffResult> {
  const auth = await authorizeChat();
  if ("error" in auth) return { ok: false, error: auth.error };
  const id = idSchema.safeParse(conversationId);
  if (!id.success) return { ok: false, error: "Missing conversation." };
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const conversation = await prisma.chatConversation.findUnique({
    where: { id: id.data },
    select: { id: true, status: true, endedByVisitor: true },
  });
  if (!conversation) return { ok: false, error: "Conversation not found." };
  if (conversation.status === "closed") return { ok: false, error: "This conversation is closed." };
  if (conversation.endedByVisitor) {
    return {
      ok: false,
      error: "Not sent: the visitor removed this chat from their browser, so a reply cannot reach them.",
    };
  }

  await prisma.$transaction([
    prisma.chatMessage.create({
      data: { conversationId: conversation.id, authorId: auth.user.id, fromStaff: true, body: parsed.data },
    }),
    prisma.chatConversation.update({
      where: { id: conversation.id },
      data: { awaitingReply: false, lastMessageAt: new Date() },
    }),
  ]);
  await audit(auth.user.id, "chat.reply", conversation.id);
  revalidateInbox(conversation.id);
  return { ok: true };
}

/** Closing is final: the visitor is told, and their next message starts a new conversation. */
export async function closeChat(conversationId: string): Promise<ChatStaffResult> {
  const auth = await authorizeChat();
  if ("error" in auth) return { ok: false, error: auth.error };
  const id = idSchema.safeParse(conversationId);
  if (!id.success) return { ok: false, error: "Missing conversation." };

  const conversation = await prisma.chatConversation.findUnique({
    where: { id: id.data },
    select: { id: true, status: true },
  });
  if (!conversation) return { ok: false, error: "Conversation not found." };
  if (conversation.status === "closed") return { ok: true };

  await prisma.chatConversation.update({
    where: { id: conversation.id },
    data: { status: "closed", awaitingReply: false },
  });
  await audit(auth.user.id, "chat.close", conversation.id);
  revalidateInbox(conversation.id);
  return { ok: true };
}
