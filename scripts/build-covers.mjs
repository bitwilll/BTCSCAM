// Draws the story covers into public/covers/. Run: node scripts/build-covers.mjs
//
//   --preview <motif> [json args]   draw one motif on a test cover → scratch PNG, to look at it
//   --sheet                         also write a contact sheet of every cover (PNG)
//
// Output files are named after the story key, cut to 60 characters.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { frame } from "./covers/kit.mjs";
import { SPECS } from "./covers/specs.mjs";

const root = resolve(import.meta.dirname, "..");
const outDir = join(root, "public", "covers");
const scratch = process.env.COVER_SCRATCH ?? join(root, ".build", "covers");

// Every motifs-*.mjs module contributes its exported functions.
const MOTIFS = {};
for (const f of readdirSync(join(root, "scripts", "covers")).filter((f) => /^motifs-.*\.mjs$/.test(f))) {
  try {
    Object.assign(MOTIFS, await import(`./covers/${f}`));
  } catch (e) {
    // One broken motif file should not stop the others from being drawn or previewed.
    console.error(`build-covers: could not load ${f}: ${e.message}`);
    process.exitCode = 1;
  }
}

export const coverFile = (key) => `${key.slice(0, 60).replace(/-$/, "")}.svg`;

function sharp() {
  // sharp ships with Next.js; it is only needed for the PNG previews.
  const require = createRequire(import.meta.url);
  const dir = readdirSync(join(root, "node_modules", ".pnpm")).find((d) => d.startsWith("sharp@"));
  return require(join(root, "node_modules", ".pnpm", dir, "node_modules", "sharp"));
}

const draw = (spec) => {
  const fn = MOTIFS[spec.motif];
  if (typeof fn !== "function") throw new Error(`No motif called "${spec.motif}" (story ${spec.key})`);
  return frame({ caption: spec.caption, figure: spec.figure, motif: fn(spec.args ?? {}) });
};

const args = process.argv.slice(2);
if (args[0] === "--preview") {
  const [, motif, json] = args;
  mkdirSync(scratch, { recursive: true });
  const svg = draw({ key: "preview", caption: "Preview caption", figure: ["$12.3M"], motif, args: json ? JSON.parse(json) : {} });
  const png = join(scratch, `preview-${motif}.png`);
  writeFileSync(join(scratch, `preview-${motif}.svg`), svg);
  await sharp()(Buffer.from(svg)).resize(1200).png().toFile(png);
  console.log(png);
} else {
  mkdirSync(outDir, { recursive: true });
  const made = [];
  const missing = new Set();
  for (const spec of SPECS) {
    if (typeof MOTIFS[spec.motif] !== "function") {
      missing.add(spec.motif);
      continue;
    }
    const svg = draw(spec);
    writeFileSync(join(outDir, coverFile(spec.key)), svg);
    made.push({ spec, svg });
  }
  console.log(`build-covers: wrote ${made.length} of ${SPECS.length} covers to public/covers/`);

  // prisma/covers.json: each story's slug → its cover. The seed and
  // scripts/sync-article-extras.ts read it. The slug is made from the title the same way
  // the site makes it.
  const slug = (s) =>
    s.toLowerCase().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
  const stories = JSON.parse(readFileSync(join(root, "prisma", "authentic-data.json"), "utf8")).articles;
  const map = {};
  for (const { spec } of made) {
    const story = stories.find((s) => s.slug === spec.key);
    if (!story) throw new Error(`No story with key "${spec.key}" in prisma/authentic-data.json`);
    map[slug(story.title)] = `/covers/${coverFile(spec.key)}`;
  }
  writeFileSync(join(root, "prisma", "covers.json"), `${JSON.stringify(map, null, 2)}\n`);
  if (missing.size) {
    console.error(`build-covers: no motif yet for: ${[...missing].join(", ")}`);
    process.exitCode = 1;
  }

  if (args.includes("--sheet")) {
    mkdirSync(scratch, { recursive: true });
    const S = sharp();
    const cols = 4, w = 480, h = 270, gap = 10, per = 24;
    for (let page = 0; page * per < made.length; page++) {
      const chunk = made.slice(page * per, (page + 1) * per);
      const rows = Math.ceil(chunk.length / cols);
      const tiles = await Promise.all(
        chunk.map(async ({ svg }, i) => ({
          input: await S(Buffer.from(svg)).resize(w, h).png().toBuffer(),
          left: gap + (i % cols) * (w + gap),
          top: gap + Math.floor(i / cols) * (h + gap),
        })),
      );
      const file = join(scratch, `sheet-${page + 1}.png`);
      await S({ create: { width: cols * (w + gap) + gap, height: rows * (h + gap) + gap, channels: 3, background: "#444" } })
        .composite(tiles)
        .png()
        .toFile(file);
      console.log(file);
    }
  }
}
