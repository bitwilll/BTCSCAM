// Cover art kit: the palette, the shared frame and the small drawing helpers every story
// cover is built from. Covers are plain SVG, drawn by code, so they are original work
// with no licence to track, and one house style runs through all of them.
//
// A cover is 1600 × 900. The left third carries a caption and one big figure or phrase
// taken from the story; the right carries a "motif": a small illustration of what the
// story is about. Motifs are drawn in their own coordinates, centred on (0, 0), and must
// stay inside a 540 × 540 box (x and y from -270 to 270). The frame moves them into place.
//
// Text inside an SVG used as a picture can only use fonts already on the reader's
// device, so covers use system serif and monospace stacks, never the site's web fonts.

export const C = {
  paper: "#FCFBF9", // light text and light surfaces
  dim: "#B8B4AA", // secondary light
  mute: "#8A857C", // captions, quiet lines
  line: "#55504A", // outlines on dark objects
  soft: "#3B3631", // raised dark surface
  deep: "#211E1A", // object fill
  ink: "#101010",
  orange: "#F7931A", // Bitcoin orange: figures, coins, the thing to look at
  ember: "#E8552D", // warm accent, glow
  red: "#D2322E", // danger, loss
  green: "#3FBF6F", // safe, recovered
};

// The big figure: a plain bold sans with lining numerals, present on every system.
export const DISPLAY = "'Helvetica Neue', Helvetica, Arial, 'Liberation Sans', sans-serif";
export const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

const n = (v) => Math.round(v * 100) / 100;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Attributes object → string. Undefined values are skipped. */
const attrs = (o = {}) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join("");

// ── primitives ────────────────────────────────────────────────────────────
export const rect = (x, y, w, h, o = {}) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${attrs(o)}/>`;
export const circle = (cx, cy, r, o = {}) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"${attrs(o)}/>`;
export const path = (d, o = {}) => `<path d="${d}"${attrs({ fill: "none", ...o })}/>`;
export const g = (inner, o = {}) => `<g${attrs(o)}>${inner}</g>`;
/** Main objects cast the shared soft shadow. */
export const shadow = (inner, o = {}) => g(inner, { filter: "url(#sh)", ...o });

export const text = (x, y, str, o = {}) => {
  const { size = 28, font = MONO, fill = C.paper, weight = 600, anchor = "start", spacing, ...rest } = o;
  return `<text x="${n(x)}" y="${n(y)}" font-family="${font}" font-size="${n(size)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${
    spacing !== undefined ? ` letter-spacing="${spacing}"` : ""
  }${attrs(rest)}>${esc(str)}</text>`;
};

/** A dark panel: the body of a card, a window, a device. */
export const panel = (x, y, w, h, o = {}) =>
  rect(x, y, w, h, { rx: 14, fill: "url(#metal)", stroke: C.line, "stroke-width": 3, ...o });

/** A grey bar standing in for a line of text. */
export const bar = (x, y, w, o = {}) => rect(x, y, w, o.h ?? 12, { rx: (o.h ?? 12) / 2, fill: o.fill ?? C.mute, opacity: o.opacity ?? 0.7 });

/** Bitcoin coin, centred on (x, y). */
export const coin = (x, y, r, o = {}) => {
  const k = r / 54;
  const fill = o.fill ?? C.orange;
  const mark = o.mark ?? C.ink;
  return g(
    circle(0, 0, r, { fill }) +
      circle(0, 0, r * 0.72, { fill: "none", stroke: mark, "stroke-opacity": 0.3, "stroke-width": n(4.8 * k) }) +
      path(
        `M${n(-11.9 * k)} ${n(-22.7 * k)}v${n(45.4 * k)}M${n(-11.9 * k)} ${n(-22.7 * k)}h${n(18.4 * k)}a${n(10.8 * k)} ${n(10.8 * k)} 0 0 1 0 ${n(22.7 * k)}h${n(-18.4 * k)}M${n(-11.9 * k)} 0h${n(21.6 * k)}a${n(11.3 * k)} ${n(11.3 * k)} 0 0 1 0 ${n(22.7 * k)}h${n(-21.6 * k)}M${n(-4 * k)} ${n(-30 * k)}v${n(7.3 * k)}M${n(5 * k)} ${n(-30 * k)}v${n(7.3 * k)}M${n(-4 * k)} ${n(22.7 * k)}v${n(7.3 * k)}M${n(5 * k)} ${n(22.7 * k)}v${n(7.3 * k)}`,
        { stroke: mark, "stroke-opacity": 0.78, "stroke-width": n(6.6 * k), "stroke-linecap": "round", "stroke-linejoin": "round" },
      ),
    { transform: `translate(${n(x)} ${n(y)})`, opacity: o.opacity },
  );
};

/** Warning triangle with an exclamation mark, centred on (x, y); s is its height. */
export const warn = (x, y, s = 90, o = {}) => {
  const w = s * 1.12;
  return g(
    path(`M0 ${n(-s / 2)}L${n(w / 2)} ${n(s / 2)}H${n(-w / 2)}Z`, {
      fill: o.fill ?? C.red,
      stroke: C.paper,
      "stroke-width": n(s * 0.06),
      "stroke-linejoin": "round",
    }) +
      rect(-s * 0.05, -s * 0.2, s * 0.1, s * 0.36, { rx: s * 0.05, fill: C.paper }) +
      circle(0, s * 0.31, s * 0.065, { fill: C.paper }),
    { transform: `translate(${n(x)} ${n(y)})` },
  );
};

/** Tick in a circle, centred on (x, y). */
export const check = (x, y, r = 34, o = {}) =>
  g(
    circle(0, 0, r, { fill: o.fill ?? C.green }) +
      path(`M${n(-r * 0.42)} ${n(r * 0.02)}l${n(r * 0.3)} ${n(r * 0.3)}l${n(r * 0.54)} ${n(-r * 0.6)}`, {
        stroke: C.ink,
        "stroke-width": n(r * 0.2),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    { transform: `translate(${n(x)} ${n(y)})` },
  );

/** Cross in a circle, centred on (x, y). */
export const cross = (x, y, r = 34, o = {}) =>
  g(
    circle(0, 0, r, { fill: o.fill ?? C.red }) +
      path(`M${n(-r * 0.36)} ${n(-r * 0.36)}L${n(r * 0.36)} ${n(r * 0.36)}M${n(r * 0.36)} ${n(-r * 0.36)}L${n(-r * 0.36)} ${n(r * 0.36)}`, {
        stroke: C.paper,
        "stroke-width": n(r * 0.2),
        "stroke-linecap": "round",
      }),
    { transform: `translate(${n(x)} ${n(y)})` },
  );

/** A phone, centred on (x, y), w × h, with `screen` drawn in screen coordinates
 *  (origin at the screen's top-left; the screen is w-36 wide and h-40 tall). */
export const phone = (x, y, w, h, screen = "", o = {}) =>
  g(
    rect(-w / 2, -h / 2, w, h, { rx: w * 0.14, fill: "url(#metal)", stroke: C.line, "stroke-width": 3 }) +
      rect(-w / 2 + 18, -h / 2 + 20, w - 36, h - 40, { rx: w * 0.09, fill: "url(#screen)" }) +
      rect(-w * 0.14, -h / 2 + 30, w * 0.28, 12, { rx: 6, fill: "#000" }) +
      g(screen, { transform: `translate(${n(-w / 2 + 18)} ${n(-h / 2 + 20)})` }),
    { transform: `translate(${n(x)} ${n(y)})${o.rotate ? ` rotate(${o.rotate})` : ""}` },
  );

/** A window (browser, app, terminal), top-left at (x, y). `body` is drawn from the
 *  window's own top-left; the title bar is 54 tall. */
export const windowFrame = (x, y, w, h, body = "", o = {}) =>
  g(
    rect(0, 0, w, h, { rx: 16, fill: "url(#screen)", stroke: C.line, "stroke-width": 3 }) +
      path(`M0 54H${n(w)}`, { stroke: C.line, "stroke-width": 2 }) +
      circle(30, 27, 8, { fill: o.dots ? C.red : C.line }) +
      circle(56, 27, 8, { fill: o.dots ? C.orange : C.line }) +
      circle(82, 27, 8, { fill: o.dots ? C.green : C.line }) +
      body,
    { transform: `translate(${n(x)} ${n(y)})` },
  );

// ── the frame ─────────────────────────────────────────────────────────────
const DEFS = `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1B1815"/><stop offset="1" stop-color="#0B0A09"/></linearGradient>
<radialGradient id="glow" cx="1062" cy="440" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.ember}" stop-opacity=".30"/><stop offset=".55" stop-color="${C.ember}" stop-opacity=".07"/><stop offset="1" stop-color="${C.ember}" stop-opacity="0"/></radialGradient>
<pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="${C.paper}" opacity=".09"/></pattern>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B3631"/><stop offset="1" stop-color="#171513"/></linearGradient>
<linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11100E"/><stop offset="1" stop-color="#050505"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9D5CC"/><stop offset="1" stop-color="#8E8A82"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="22"/><feOffset dy="22"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;

/** Caption + figure, set on the left. `lines` is one to three short lines. */
// Everything that matters sits between x = 215 and x = 1385, so a cover still reads when
// a card shows it cropped to 3:2 or 4:3.
const X = 232;

function figureBlock(caption, lines) {
  const longest = Math.max(...lines.map((l) => l.length));
  // Bold Helvetica/Arial runs about 0.6 em per character; keep the block inside 430px.
  const size = Math.min(136, Math.floor(430 / (0.6 * longest)), lines.length > 2 ? 92 : 136);
  const lead = size * 1.06;
  const blockH = 34 + 30 + lead * lines.length;
  let y = 450 - blockH / 2 + 26;
  let out = rect(X, y - 34, 56, 6, { fill: C.orange });
  y += 18;
  out += text(X, y, caption.toUpperCase(), { size: 23, fill: C.dim, spacing: "0.14em", weight: 600 });
  y += 30;
  lines.forEach((l, i) => {
    out += text(X - 2, y + lead * (i + 1) - size * 0.22, l, {
      size,
      font: DISPLAY,
      weight: 700,
      // One line: the figure itself, in Bitcoin orange. Two: the second line carries it.
      fill: lines.length === 1 || i > 0 ? C.orange : C.paper,
      spacing: "-0.025em",
    });
  });
  return out;
}

/** The whole cover. `motif` is the illustration, drawn around (0, 0). */
export function frame({ caption, figure, motif }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
${DEFS}
<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#dots)"/><rect width="1600" height="900" fill="url(#glow)"/>
${figureBlock(caption, figure)}
<g transform="translate(1062 450) scale(1.14)">
${motif}
</g>
</svg>
`;
}
