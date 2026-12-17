// Draws the site icon and writes every file a browser or phone asks for.
// Run: node scripts/build-icons.mjs
//
//   src/app/icon.svg          the icon itself (modern browsers use this at any size)
//   src/app/favicon.ico       16, 32 and 48 px, for older browsers and bookmarks
//   src/app/apple-icon.png    180 px, for an iPhone or iPad home screen
//   public/icons/icon-192.png, icon-512.png   for the web app manifest (Android home screen)
//
// The mark: a Bitcoin-orange shield carrying the Bitcoin B, on the site's charcoal.
// Protection first, Bitcoin second, in the two colours of the wordmark.
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const ORANGE = "#F7931A";
const CHARCOAL = "#131210";

// The Bitcoin B as one stroked path around (0, 0): two bowls, a spine, and the four ticks.
const B = `<path fill="none" stroke="${CHARCOAL}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round" d="M-7.2-13.7v27.4M-7.2-13.7H3a6.85 6.85 0 0 1 0 13.7H-7.2M-7.2 0H4.8a6.85 6.85 0 0 1 0 13.7H-7.2M-2.5-18.5v4.8M3-18.5v4.8M-2.5 13.7v4.8M3 13.7v4.8"/>`;
const SHIELD = `<path fill="${ORANGE}" d="M32 6.5 53.5 14v18.5c0 13-8.7 21.3-21.5 25.5C19.2 53.8 10.5 45.5 10.5 32.5V14Z"/>`;

/** rounded: the tile's own corners (browser tabs). Home-screen icons are cut to shape by the phone, so they are square. */
const icon = (rounded) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64"${rounded ? ' rx="14"' : ""} fill="${CHARCOAL}"/>${SHIELD}<g transform="translate(33 31.5)">${B}</g></svg>\n`;

function sharp() {
  const require = createRequire(import.meta.url);
  const dir = readdirSync(join(root, "node_modules", ".pnpm")).find((d) => d.startsWith("sharp@"));
  return require(join(root, "node_modules", ".pnpm", dir, "node_modules", "sharp"));
}
const S = sharp();
const png = (svg, size) => S(Buffer.from(svg), { density: (72 * size) / 64 }).resize(size, size).png().toBuffer();

/** An .ico file holding PNG images (every current browser reads these). */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at); // width
    head.writeUInt8(size, at + 1); // height
    head.writeUInt16LE(1, at + 4); // colour planes
    head.writeUInt16LE(32, at + 6); // bits per pixel
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.data)]);
}

const tab = icon(true);
const home = icon(false);
writeFileSync(join(root, "src/app/icon.svg"), tab);
writeFileSync(
  join(root, "src/app/favicon.ico"),
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tab, size) })))),
);
writeFileSync(join(root, "src/app/apple-icon.png"), await png(home, 180));
mkdirSync(join(root, "public/icons"), { recursive: true });
for (const size of [192, 512]) writeFileSync(join(root, `public/icons/icon-${size}.png`), await png(home, size));
console.log("build-icons: wrote icon.svg, favicon.ico, apple-icon.png and public/icons/icon-192.png, icon-512.png");
