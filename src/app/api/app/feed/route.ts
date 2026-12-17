import { prisma } from "@/lib/db";

// What the BTCSCAM reader app and its home-screen widgets show: the latest published
// stories, the scam alerts in force and the newest ScamCast episodes. Everything here
// is already public on the site, so it needs no sign-in and may be cached briefly.

const CACHE = { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" };

export async function GET() {
  const [articles, alerts, scamcast] = await Promise.all([
    prisma.article.findMany({
      where: { status: "published" },
      orderBy: { publishedAt: "desc" },
      take: 40,
      select: {
        slug: true,
        title: true,
        dek: true,
        kicker: true,
        category: true,
        severity: true,
        coverImageUrl: true,
        readMinutes: true,
        publishedAt: true,
        author: { select: { displayName: true } },
      },
    }),
    prisma.alert.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, severity: true, title: true, body: true, chain: true, createdAt: true },
    }),
    prisma.mediaItem.findMany({
      orderBy: { publishedAt: "desc" },
      take: 20,
      select: { slug: true, title: true, kind: true, duration: true, description: true, mediaUrl: true, publishedAt: true },
    }),
  ]);

  return Response.json(
    {
      articles: articles.map((a) => ({
        ...a,
        author: a.author?.displayName ?? null,
        publishedAt: a.publishedAt?.toISOString() ?? null,
      })),
      alerts: alerts.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
      scamcast: scamcast.map((m) => ({ ...m, publishedAt: m.publishedAt.toISOString() })),
    },
    { headers: CACHE },
  );
}
