import type { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { PRIVILEGES as PV, ROLE_LABELS, type Role } from "@/lib/constants";
import { json, mobileAuth } from "@/lib/mobile";

/**
 * Posts by the site's writers, newest first. `?show=visible|hidden` narrows to posts
 * that are live or that have been hidden; `?q=` searches titles.
 */
export async function GET(request: NextRequest) {
  const auth = await mobileAuth([PV.ARTICLE_PUBLISH]);
  if ("response" in auth) return auth.response;

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  const show = request.nextUrl.searchParams.get("show");

  const articles = await prisma.article.findMany({
    where: {
      status:
        show === "visible"
          ? { in: ["published", "archived"] }
          : show === "hidden"
            ? "hidden"
            : { in: ["published", "archived", "hidden"] },
      ...(q ? { title: { contains: q, mode: "insensitive" as const } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      status: true,
      publishedAt: true,
      author: { select: { displayName: true, role: true } },
    },
  });

  return json({
    ok: true,
    articles: articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      category: a.category,
      status: a.status,
      hidden: a.status === "hidden",
      publishedAt: a.publishedAt?.toISOString() ?? null,
      author: a.author?.displayName ?? null,
      authorRole: a.author ? (ROLE_LABELS[a.author.role as Role] ?? a.author.role) : null,
    })),
  });
}
