import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { setArticleStatus } from "@/actions/admin-ops";
import { PRIVILEGES as PV } from "@/lib/constants";
import { json, jsonError, mobileAuth, readBody } from "@/lib/mobile";

const PUBLIC = ["published", "archived"];

/**
 * Hide or unhide a post. `{hidden: true}` takes a public post (published or archived)
 * off the site; `{hidden: false}` puts it back as it was. Drafts and posts in review
 * were never public, so they are left alone.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await mobileAuth([PV.ARTICLE_PUBLISH]);
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody(request);
  if (typeof body.hidden !== "boolean") return jsonError("Nothing to change.", 400);

  const article = await prisma.article.findUnique({ where: { id }, select: { status: true, slug: true } });
  if (!article) return jsonError("Post not found.", 404);

  let next = "hidden";
  if (body.hidden) {
    if (!PUBLIC.includes(article.status)) return jsonError("Only a post that is on the site can be hidden.", 400);
  } else {
    if (article.status !== "hidden") return jsonError("This post is not hidden.", 400);
    // Back to what it was before it was hidden, which the audit log remembers.
    const hiddenAt = await prisma.auditLog.findFirst({
      where: { action: "article.status", targetId: id, meta: { path: ["status"], equals: "hidden" } },
      orderBy: { createdAt: "desc" },
    });
    const from = (hiddenAt?.meta as { from?: unknown } | null)?.from;
    next = typeof from === "string" && PUBLIC.includes(from) ? from : "published";
  }

  const r = await setArticleStatus(id, next);
  if (!r.ok) return jsonError(r.error ?? "Could not update the post.", 400);
  revalidatePath(`/article/${article.slug}`);
  revalidatePath("/archive");
  return json({ ok: true, hidden: body.hidden, status: next });
}
