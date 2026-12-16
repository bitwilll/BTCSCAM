import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// Newsroom sync for an existing database. It reads prisma/authentic-data.json and,
// for the articles that carry a `batch` tag:
//
//   • inserts the ones that are not in the database yet (matched by slug);
//   • corrects one that is already there ONLY when the row is still identical to a
//     version this file published earlier. Those earlier versions are listed, as
//     fingerprints, in the article's `revisions` array. A row that was edited in the
//     admin panel matches none of them and is left alone.
//
// It also makes sure the bylines listed under `contributors` exist as author
// profiles (created with a random password nobody knows; set one in the admin panel
// if that person should sign in). It never deletes anything, and running it twice
// changes nothing. Unlike `pnpm db:seed`, it is safe on production.
//
// Runs as part of the Vercel production build (see vercel.json), and by hand with
//   pnpm tsx scripts/sync-articles.ts                  — honors DATABASE_URL.
//   pnpm tsx scripts/sync-articles.ts --fingerprints   — no database needed.
//
// To correct an article that is already published: run --fingerprints BEFORE you
// edit, add the printed fingerprint to that article's `revisions`, then edit. Do not
// change the title: the slug is derived from it.
// A failure here is logged and never fails the build.
//
// Articles that are not in the data file (the original seed stories, and anything
// written in the admin panel) can still get a small wording correction: see
// WORDING_FIXES below.

type BatchArticle = {
  title: string; dek: string; kicker: string; category: string; severity: string;
  readMinutes: number; sourceName?: string; sourceUrl?: string; tags: string[];
  paras: string[]; date: string; author?: string; cover?: string; coverLabel?: string;
  batch?: string; featured?: boolean; revisions?: string[];
};
type Contributor = { username: string; displayName: string; role?: string; title?: string };

// Exact-phrase corrections for articles this file does not otherwise manage. Each one
// replaces `from` with `to` in a single field of a single article, and does nothing
// once the phrase is gone, so the rest of the row and any edit made on the site are
// left alone. Mirror the change in prisma/seed.ts when the story comes from the seed.
const WORDING_FIXES: { slug: string; field: "dek" | "body"; from: string; to: string }[] = [
  {
    slug: "how-gitcafe-closed-a-repository-hijack-exploit-with-gitvault-end-to-end-encrypti",
    field: "dek",
    from: "then demoed it at",
    to: "then demonstrated it at",
  },
];

const slug = (s: string) =>
  s.toLowerCase().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

// Author keys used in the data file → staff usernames.
const USERNAME: Record<string, string> = {
  dev: "dpatel", lena: "lvogt", mara: "mokafor", manager: "jmanager", contributor: "hexdiver",
};
const usernameOf = (a: BatchArticle) => (a.author ? (USERNAME[a.author] ?? a.author) : null);

// The editable part of an article, in the shape it has in the database.
const content = (a: BatchArticle) => ({
  dek: a.dek,
  body: a.paras.join("\n\n"),
  kicker: a.kicker,
  category: a.category,
  severity: a.severity,
  coverLabel: a.coverLabel ?? null,
  coverImageUrl: a.cover ?? null,
  sourceName: a.sourceName || null,
  sourceUrl: a.sourceUrl || null,
  readMinutes: a.readMinutes,
  tags: a.tags,
});
type Content = ReturnType<typeof content>;

const fingerprint = (c: Content, username: string | null) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        c.dek, c.body, c.kicker, c.category, c.severity, c.coverLabel, c.coverImageUrl,
        c.sourceName, c.sourceUrl, c.readMinutes, c.tags, username,
      ]),
    )
    .digest("hex")
    .slice(0, 32);

async function main() {
  const fileArg = process.argv.find((x) => x.endsWith(".json"));
  const data = JSON.parse(
    readFileSync(fileArg ?? join(process.cwd(), "prisma", "authentic-data.json"), "utf8"),
  ) as { articles: BatchArticle[]; contributors?: Contributor[] };
  const batch = data.articles.filter((a) => a.batch);

  if (process.argv.includes("--fingerprints")) {
    for (const a of batch) console.log(`${fingerprint(content(a), usernameOf(a))}  ${slug(a.title)}`);
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.log("sync-articles: no DATABASE_URL, skipping.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("sync-articles: not a production deployment, skipping.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    for (const c of data.contributors ?? []) {
      if (await prisma.user.findUnique({ where: { username: c.username }, select: { id: true } })) continue;
      await prisma.user.create({
        data: {
          username: c.username,
          displayName: c.displayName,
          email: `${c.username}@btcscam.com`,
          passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
          role: c.role ?? "contributor",
          title: c.title ?? null,
          bio: c.title ? `${c.title} at BTCSCAM.COM.` : null,
        },
      });
      console.log(`sync-articles: added author profile "${c.displayName}"`);
    }

    let added = 0, updated = 0, same = 0, kept = 0;
    for (const a of batch) {
      const s = slug(a.title);
      const want = content(a);
      const username = usernameOf(a);
      const author = username
        ? await prisma.user.findUnique({ where: { username }, select: { id: true } })
        : null;

      const row = await prisma.article.findUnique({
        where: { slug: s },
        select: {
          id: true, dek: true, body: true, kicker: true, category: true, severity: true,
          coverLabel: true, coverImageUrl: true, sourceName: true, sourceUrl: true,
          readMinutes: true, tags: true, author: { select: { username: true } },
        },
      });

      if (!row) {
        const when = new Date(Math.min(new Date(`${a.date}T14:00:00Z`).getTime(), Date.now()));
        await prisma.article.create({
          data: {
            ...want,
            slug: s,
            title: a.title,
            isFeatured: a.featured ?? false,
            status: "published",
            authorId: author?.id ?? null,
            publishedAt: when,
          },
        });
        added++;
        console.log(`sync-articles: added "${a.title}"`);
        continue;
      }

      const live = fingerprint(
        {
          dek: row.dek ?? "", body: row.body, kicker: row.kicker ?? "", category: row.category,
          severity: row.severity, coverLabel: row.coverLabel, coverImageUrl: row.coverImageUrl,
          sourceName: row.sourceName, sourceUrl: row.sourceUrl, readMinutes: row.readMinutes,
          tags: row.tags as string[],
        },
        row.author?.username ?? null,
      );
      if (live === fingerprint(want, username)) {
        same++;
      } else if ((a.revisions ?? []).includes(live) && (!username || author)) {
        await prisma.article.update({
          where: { id: row.id },
          data: { ...want, authorId: author?.id ?? null },
        });
        updated++;
        console.log(`sync-articles: corrected "${a.title}"`);
      } else {
        kept++;
        console.log(`sync-articles: left as edited on the site "${a.title}"`);
      }
    }
    console.log(
      `sync-articles: ${added} added, ${updated} corrected, ${same} unchanged, ${kept} left as edited on the site.`,
    );

    for (const f of WORDING_FIXES) {
      const row = await prisma.article.findUnique({
        where: { slug: f.slug },
        select: { id: true, dek: true, body: true },
      });
      const text = row?.[f.field];
      if (!row || !text || !text.includes(f.from)) continue;
      await prisma.article.update({
        where: { id: row.id },
        data: { [f.field]: text.split(f.from).join(f.to) },
      });
      console.log(`sync-articles: reworded "${f.from}" to "${f.to}" in ${f.slug}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("sync-articles: failed, continuing the build.", e);
});
