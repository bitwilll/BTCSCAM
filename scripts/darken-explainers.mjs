// Builds the dark-theme twin of every article diagram in public/explainers.
//
//   node scripts/darken-explainers.mjs            — writes <name>-dark.svg beside each file
//   node scripts/darken-explainers.mjs --check    — fails if a twin is missing or out of date
//
// The diagrams are flat SVGs whose only colours are hex values in fill="…" and
// stroke="…". Each colour has its lightness flipped (paper becomes near-black, ink
// becomes near-white) while its hue is kept, so orange stays orange and red stays red.
// Text that was dark on a light panel comes out light on a dark panel with about the
// same contrast. A few colours are pinned by hand in PINNED where the flip alone is
// not good enough.
//
// The article page shows <name>.svg in the light theme and <name>-dark.svg in the dark
// theme (and the -m pair on phones), so every diagram needs all four files. Run this
// after adding or changing a diagram. The production build runs it too (vercel.json),
// so a twin that was forgotten is still made before the site goes out.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "explainers");

// Hand-picked results, keyed by the light colour (upper case).
const PINNED = {
  "#FCFBF9": "#1A1916", // canvas: one step above the page so the figure reads as a panel
  "#FFFFFF": "#24231F", // cards on the canvas
  "#F6EFE3": "#2A251C", // cream panels
  "#FBEDEA": "#35201D", // pink warning panels
  "#101010": "#F1EDE5", // ink
  // Accents are lifted rather than flipped: they sit on a dark canvas now, and the
  // numerals inside filled badges turn dark, so the fills must be bright.
  "#E8552D": "#F06A40", // orange accent and badge fill
  "#B8431F": "#EE8257", // orange text
  "#C62A26": "#F26D64", // red
  "#D2322E": "#F47A71", // red
  "#2F7A46": "#5CC98A", // green
  "#6B665E": "#A8A297", // muted text
  "#5A554D": "#B4AEA2", // muted text (phone diagrams)
};

// ── sRGB <-> OKLab ──────────────────────────────────────────────────────
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function hexToOklab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToHex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(255 * Math.min(1, Math.max(0, toGamma(v)))));
  return "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

// Lightness flip: ink (L≈0.17) lands near 0.95, white lands at 0.21.
const INK_L = 0.17, DARK_FLOOR = 0.21, LIGHT_CEIL = 0.95;
function flip(hex) {
  const [L, a, b] = hexToOklab(hex);
  const t = Math.min(1, Math.max(0, (1 - L) / (1 - INK_L)));
  const L2 = DARK_FLOOR + t * (LIGHT_CEIL - DARK_FLOOR);
  // Very light colours carry almost no chroma; keep what there is so warm stays warm.
  return oklabToHex([L2, a, b]);
}

const full = (hex) =>
  (hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex).toUpperCase();

export function darken(svg) {
  return svg.replace(/\b(fill|stroke)="(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})"/g, (_, attr, hex) => {
    const key = full(hex);
    return `${attr}="${PINNED[key] ?? flip(key)}"`;
  });
}

const check = process.argv.includes("--check");
let stale = 0;
try {
  const sources = readdirSync(DIR).filter((f) => f.endsWith(".svg") && !f.endsWith("-dark.svg"));
  for (const f of sources) {
    const out = join(DIR, f.replace(/\.svg$/, "-dark.svg"));
    const want = darken(readFileSync(join(DIR, f), "utf8"));
    let have = null;
    try {
      have = readFileSync(out, "utf8");
    } catch {}
    if (have === want) continue;
    stale++;
    if (check) console.error(`darken-explainers: ${f} has no up-to-date dark twin`);
    else writeFileSync(out, want);
  }
  console.log(
    `darken-explainers: ${sources.length} diagrams checked, ${stale} ${check ? "out of date" : "rewritten"}.`,
  );
} catch (e) {
  // Runs in the production build as a safety net; like the sync scripts, it logs and
  // never fails the build. --check is the mode that reports a problem by exit code.
  console.error("darken-explainers: failed, continuing.", e);
  if (check) process.exit(1);
}
if (check && stale) process.exit(1);
