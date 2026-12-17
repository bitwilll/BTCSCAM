import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

// Gives stories that are already in the database two things they did not have when they
// were published:
//
//   • A TL;DR (prisma/tldr.json), written to a story only while it has none. A TL;DR
//     typed in the article editor is never overwritten.
//   • Its own illustrated cover (prisma/covers.json, drawn by scripts/build-covers.mjs),
//     written only while the story still shows one of the retired shared covers: the
//     old public-domain paintings, or no cover at all. A cover an editor chose is kept.
//
// Stories are matched by slug. One that is not in the database is skipped.
//
// Runs in the Vercel production build (see vercel.json) and by hand with
//   pnpm tsx scripts/sync-article-extras.ts            — honors DATABASE_URL.
//   pnpm tsx scripts/sync-article-extras.ts --dry-run  — say what would change, write nothing.
// A failure here is logged and never fails the build.

type TldrEntry = { gist: string; points: string[]; action?: string };

const COVER_LABEL = "Illustration: BTCSCAM";

/** A cover this script may replace: the old paintings, wherever they were served from. */
const isRetiredCover = (url: string | null) =>
  !url || /^\/covers\/[^/]+\.jpe?g$/i.test(url) || /wikimedia\.org/i.test(url);

const tldrText = (t: TldrEntry) =>
  [t.gist, ...t.points.map((p) => `- ${p}`), ...(t.action ? [`> ${t.action}`] : [])].join("\n");

const read = <T>(file: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "prisma", file), "utf8")) as Record<string, T>;

async function main() {
  const dry = process.argv.includes("--dry-run");
  const tldrs = read<TldrEntry>("tldr.json");
  const covers = read<string>("covers.json");

  if (!process.env.DATABASE_URL) {
    console.log("sync-article-extras: no DATABASE_URL, nothing to do.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    const rows = await prisma.article.findMany({
      where: { slug: { in: [...new Set([...Object.keys(tldrs), ...Object.keys(covers)])] } },
      select: { id: true, slug: true, tldr: true, coverImageUrl: true },
    });

    let tldrAdded = 0, coversSet = 0, coversKept = 0;
    for (const row of rows) {
      const data: { tldr?: string; coverImageUrl?: string; coverLabel?: string } = {};

      const t = tldrs[row.slug];
      if (t && !row.tldr?.trim()) {
        data.tldr = tldrText(t);
        tldrAdded++;
      }

      const cover = covers[row.slug];
      if (cover && row.coverImageUrl !== cover) {
        if (isRetiredCover(row.coverImageUrl)) {
          data.coverImageUrl = cover;
          data.coverLabel = COVER_LABEL;
          coversSet++;
        } else {
          coversKept++;
        }
      }

      if (Object.keys(data).length && !dry) await prisma.article.update({ where: { id: row.id }, data });
    }

    console.log(
      `sync-article-extras:${dry ? " (dry run)" : ""} ${tldrAdded} TL;DRs added, ${coversSet} covers replaced, ` +
        `${coversKept} covers left as set by an editor, ${rows.length} stories checked.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("sync-article-extras: failed, continuing the build.", e);
});
