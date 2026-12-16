import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { chatThread, currentConversation } from "@/lib/chat";
import { NO_THREAD } from "@/lib/chat-shared";

// The chat bubble asks here for the visitor's own conversation: the one their cookie or
// account points to, never one named in the request. A browser with neither gets an
// empty answer without touching the database.

const NO_STORE = { "Cache-Control": "private, no-store" };

/** How often a waiting visitor's "still here" mark is refreshed. */
const HEARTBEAT_MS = 30_000;

export async function GET() {
  const user = await getSession();
  const conversation = await currentConversation(user);
  if (!conversation) return Response.json(NO_THREAD, { headers: NO_STORE });

  // Lets staff see whether a reply would be read now or only when the visitor returns.
  const seen = conversation.visitorSeenAt?.getTime() ?? 0;
  if (Date.now() - seen > HEARTBEAT_MS) {
    await prisma.chatConversation
      .update({ where: { id: conversation.id }, data: { visitorSeenAt: new Date() } })
      .catch(() => {});
  }

  return Response.json(await chatThread(conversation), { headers: NO_STORE });
}
