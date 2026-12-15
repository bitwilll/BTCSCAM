import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

// Add-only newsroom sync. Inserts the articles in prisma/authentic-data.json that
// carry a `batch` tag and are not in the database yet (matched by slug). It never
// updates or deletes a row, so edits made in the admin panel are left alone, and
// running it twice changes nothing. Unlike `pnpm db:seed`, it is safe on production.
//
// Runs as part of the Vercel production build (see vercel.json), and by hand with
//   pnpm tsx scripts/sync-articles.ts        — honors DATABASE_URL.
// A failure here is logged and never fails the build.

type BatchArticle = {
  title: string; dek: string; kicker: string; category: string; severity: string;
  readMinutes: number; sourceName?: string; sourceUrl?: string; tags: string[];
  paras: string[]; date: string; author?: string; cover?: string; coverLabel?: string;
  batch?: string; featured?: boolean;
};

const slug = (s: string) =>
  s.toLowerCase().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

// Author keys used in the data file → staff usernames.
const USERNAME: Record<string, string> = {
  dev: "dpatel", lena: "lvogt", mara: "mokafor", manager: "jmanager", contributor: "hexdiver",
};

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("sync-articles: no DATABASE_URL, skipping.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("sync-articles: not a production deployment, skipping.");
    return;
  }

  const data = JSON.parse(
    readFileSync(join(process.cwd(), "prisma", "authentic-data.json"), "utf8"),
  ) as { articles: BatchArticle[] };
  const batch = data.articles.filter((a) => a.batch);

  const prisma = new PrismaClient();
  try {
    let added = 0;
    for (const a of batch) {
      const s = slug(a.title);
      if (await prisma.article.findUnique({ where: { slug: s }, select: { id: true } })) continue;
      const username = a.author ? (USERNAME[a.author] ?? a.author) : undefined;
      const author = username
        ? await prisma.user.findUnique({ where: { username }, select: { id: true } })
        : null;
      const when = new Date(Math.min(new Date(`${a.date}T14:00:00Z`).getTime(), Date.now()));
      await prisma.article.create({
        data: {
          slug: s,
          title: a.title,
          dek: a.dek,
          kicker: a.kicker,
          category: a.category,
          severity: a.severity,
          coverLabel: a.coverLabel ?? null,
          coverImageUrl: a.cover ?? null,
          sourceName: a.sourceName || null,
          sourceUrl: a.sourceUrl || null,
          readMinutes: a.readMinutes,
          isFeatured: a.featured ?? false,
          status: "published",
          authorId: author?.id ?? null,
          publishedAt: when,
          body: a.paras.join("\n\n"),
          tags: a.tags,
        },
      });
      added++;
      console.log(`sync-articles: added "${a.title}"`);
    }
    console.log(`sync-articles: ${added} added, ${batch.length - added} already present.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("sync-articles: failed, continuing the build.", e);
});
