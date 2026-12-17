// Motifs drawn on screens: app listings, video, addresses, chats, calls, SIMs and task
// apps. Each returns SVG drawn around (0, 0) and stays inside x, y ∈ [-270, 270]. See kit.mjs.
import { C, bar, check, circle, coin, cross, g, panel, path, phone, rect, shadow, text, warn, windowFrame } from "./kit.mjs";

const n = (v) => Math.round(v * 100) / 100;
const ROUND = { "stroke-linecap": "round", "stroke-linejoin": "round" };

// ── local helpers ─────────────────────────────────────────────────────────
/** Monospace text whose width is pinned (0.6 em a character), so highlights drawn
 *  around it line up whichever monospace font the reader's device has. */
const mono = (x, y, str, size, o = {}) => text(x, y, str, { size, textLength: n(str.length * size * 0.6), ...o });

/** Small spaced capitals: the quiet labels on screens. */
const label = (x, y, str, o = {}) => text(x, y, str, { size: 16, fill: C.mute, spacing: "0.14em", ...o });

/** Head-and-shoulders silhouette. (x, y) is the middle of its flat bottom edge; it is
 *  116k wide and 120k tall. */
const personShape = (k, o = {}) => circle(0, -94 * k, 26 * k, o) + path(`M${n(-58 * k)} 0A${n(58 * k)} ${n(56 * k)} 0 0 1 ${n(58 * k)} 0Z`, o);
const person = (x, y, k, o = {}) => g(personShape(k, o), { transform: `translate(${n(x)} ${n(y)})` });

/** The same silhouette as a glitching video: cut into horizontal slices, two of them
 *  knocked sideways with a red fringe, and scan lines across it. `glitchDefs(k)` must be
 *  drawn once alongside it (the slices are clip paths). */
const SLICES = [
  [0, 0.22, 0],
  [0.22, 0.38, 15],
  [0.38, 0.66, 0],
  [0.66, 0.82, -17],
  [0.82, 1, 0],
];
const glitchDefs = (k) => {
  const band = (id, a, b, inset) => `<clipPath id="${id}">${rect(-140 * k, -120 * k * (1 - a) + inset, 280 * k, 120 * k * (b - a) - inset * 2)}</clipPath>`;
  return `<defs>${SLICES.map(([a, b], i) => band(`slice${i}`, a, b, 0) + band(`fringe${i}`, a, b, 1)).join("")}<clipPath id="figure">${personShape(k)}</clipPath></defs>`;
};
const glitchPerson = (x, y, k, o = {}) => {
  const fill = o.fill ?? C.line;
  let out = "", lines = "";
  for (let yy = -120 * k + 8; yy < -4; yy += 12) lines += `M${n(-60 * k)} ${n(yy)}H${n(60 * k)}`;
  const scan = g(path(lines, { stroke: C.ink, "stroke-width": 2.5, opacity: 0.6 }), { "clip-path": "url(#figure)" });
  SLICES.forEach(([, , dx], i) => {
    const cut = (clip, shift, inner) => g(inner, { "clip-path": `url(#${clip}${i})`, transform: shift ? `translate(${shift} 0)` : undefined });
    out += (dx ? cut("fringe", dx * 1.55, personShape(k, { fill: C.red })) : "") + cut("slice", dx, personShape(k, { fill }) + scan);
  });
  return g(out, { transform: `translate(${n(x)} ${n(y)})` });
};

/** A SIM card, top-left at (x, y): a rounded card with one cut corner and a contact chip. */
const sim = (x, y, w, h, o = {}) => {
  const r = w * 0.1, cut = w * 0.26;
  const cw = w * 0.56, ch = h * 0.36, cx = w / 2, cy = h * 0.6;
  const x0 = cx - cw / 2, y0 = cy - ch / 2;
  const mark = o.mark ?? C.line;
  const body = path(
    `M${n(r)} 0H${n(w - cut)}L${n(w)} ${n(cut)}V${n(h - r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}H${n(r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}V${n(r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}Z`,
    { fill: o.fill ?? "url(#metal)", stroke: o.stroke ?? C.line, "stroke-width": o.sw ?? 3, "stroke-linejoin": "round", "stroke-dasharray": o.dash },
  );
  const chip =
    rect(x0, y0, cw, ch, { rx: cw * 0.14, fill: o.chip ?? "url(#steel)", opacity: o.chipOpacity }) +
    path(
      `M${n(x0)} ${n(y0 + ch / 3)}H${n(x0 + cw * 0.3)}M${n(x0)} ${n(y0 + (ch * 2) / 3)}H${n(x0 + cw * 0.3)}` +
        `M${n(x0 + cw * 0.7)} ${n(y0 + ch / 3)}H${n(x0 + cw)}M${n(x0 + cw * 0.7)} ${n(y0 + (ch * 2) / 3)}H${n(x0 + cw)}` +
        `M${n(cx)} ${n(y0)}V${n(y0 + ch * 0.22)}M${n(cx)} ${n(y0 + ch * 0.78)}V${n(y0 + ch)}`,
      { stroke: mark, "stroke-width": 2.5, opacity: o.chipOpacity },
    ) +
    rect(x0 + cw * 0.3, y0 + ch * 0.22, cw * 0.4, ch * 0.56, { rx: 5, fill: "none", stroke: mark, "stroke-width": 2.5, opacity: o.chipOpacity });
  return g(body + chip, { transform: `translate(${n(x)} ${n(y)})${o.rotate ? ` rotate(${o.rotate})` : ""}` });
};

/** Padlock centred on (x, y); s is the width of its body. */
const padlock = (x, y, s, fill) =>
  g(
    path(`M${n(-s * 0.28)} ${n(-s * 0.08)}v${n(-s * 0.2)}a${n(s * 0.28)} ${n(s * 0.28)} 0 0 1 ${n(s * 0.56)} 0v${n(s * 0.2)}`, {
      stroke: fill,
      "stroke-width": n(s * 0.15),
      "stroke-linecap": "round",
    }) + rect(-s / 2, -s * 0.1, s, s * 0.74, { rx: s * 0.14, fill }),
    { transform: `translate(${n(x)} ${n(y)})` },
  );

/** Heart centred on (x, y); s is half its width. */
const heart = (x, y, s, fill) =>
  path(
    `M0 ${n(s * 0.9)}C${n(-s * 1.4)} ${n(-s * 0.1)} ${n(-s * 0.7)} ${n(-s * 1.1)} 0 ${n(-s * 0.35)}C${n(s * 0.7)} ${n(-s * 1.1)} ${n(s * 1.4)} ${n(-s * 0.1)} 0 ${n(s * 0.9)}Z`,
    { fill, transform: `translate(${n(x)} ${n(y)})` },
  );

/** Puzzle piece (a browser extension), centred on (x, y) and scaled by k (64k across). */
const puzzle = (x, y, k, fill) =>
  path("M-30 -18H-14a10 10 0 1 1 16 0H18V-2a10 10 0 1 1 0 16V30H-30Z", {
    fill,
    stroke: fill,
    "stroke-width": 5,
    "stroke-linejoin": "round",
    transform: `translate(${n(x)} ${n(y)}) scale(${k}) translate(-2 2)`,
  });

/** Five-pointed star centred on (x, y), outer radius r. */
const star = (x, y, r, fill) => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.44 : r;
    d += `${i ? "L" : "M"}${n(x + rr * Math.cos(a))} ${n(y + rr * Math.sin(a))}`;
  }
  return path(`${d}Z`, { fill, stroke: fill, "stroke-width": 2, "stroke-linejoin": "round" });
};

// ── motifs ────────────────────────────────────────────────────────────────
/** A fake in a real store. kind: "app" (an app-store listing with a warning on its icon) |
 *  "extension" (a browser full of identical wallet extensions, all but one fake). */
export function appTile({ kind = "app" } = {}) {
  if (kind === "extension") {
    const tw = 136, gap = 21, left = 25, top = 80;
    let tiles = "";
    for (let i = 0; i < 6; i++) {
      const x = left + (i % 3) * (tw + gap);
      const y = top + Math.floor(i / 3) * (tw + gap);
      const real = i === 0;
      tiles +=
        rect(x, y, tw, tw, { rx: 20, fill: C.deep, stroke: real ? C.line : C.red, "stroke-width": 3 }) +
        puzzle(x + tw / 2, y + tw / 2 + 4, 1.3, real ? C.orange : C.dim) +
        (real ? check(x + tw - 24, y + 24, 15) : cross(x + tw - 24, y + 24, 15));
    }
    const body =
      rect(112, 13, 362, 28, { rx: 14, fill: C.deep, stroke: C.line, "stroke-width": 2 }) +
      bar(130, 22, 150, { h: 10, opacity: 0.6 }) +
      tiles;
    return shadow(windowFrame(-250, -199, 500, 398, body));
  }

  // The listing: icon, name, GET, then the ratings block.
  const device = g(
    rect(-64, -22, 128, 44, { rx: 14, fill: "url(#steel)" }) +
      rect(-46, -11, 54, 22, { rx: 5, fill: C.ink }) +
      rect(-38, -3, 26, 6, { rx: 3, fill: C.orange }) +
      circle(24, 0, 7, { fill: C.line }) +
      circle(44, 0, 7, { fill: C.line }),
    { transform: "translate(-120 -95) rotate(-32) scale(1.12)" },
  );
  const rows = [200, 56, 22, 12, 8]
    .map((w, i) => rect(-36, 62 + i * 27, 240, 11, { rx: 5.5, fill: C.line }) + rect(-36, 62 + i * 27, w, 11, { rx: 5.5, fill: C.paper, opacity: 0.85 }))
    .join("");
  let stars = "";
  for (let i = 0; i < 5; i++) stars += star(-196 + i * 27, 160, 11, C.dim);
  return (
    shadow(
      panel(-240, -215, 480, 430, { rx: 24 }) +
        rect(-210, -185, 180, 180, { rx: 42, fill: "url(#screen)", stroke: C.line, "stroke-width": 3 }) +
        device,
    ) +
    bar(0, -172, 190, { h: 18, fill: C.paper, opacity: 0.9 }) +
    bar(0, -138, 124, { h: 12 }) +
    rect(0, -76, 136, 58, { rx: 29, fill: C.orange }) +
    text(68, -37, "GET", { size: 24, fill: C.ink, anchor: "middle", weight: 700, spacing: "0.12em" }) +
    path("M-210 28H210", { stroke: C.line, "stroke-width": 2 }) +
    text(-212, 128, "4.9", { size: 62, weight: 700 }) +
    stars +
    rows +
    warn(-206, -182, 86)
  );
}

/** A video that is not who it seems. kind: "live" (a livestream promising to double coins) |
 *  "call" (a four-way video call where only one person is real). */
export function videoFrame({ kind = "live" } = {}) {
  if (kind === "call") {
    const tw = 238, th = 202, gap = 14, x0 = -245, y0 = -209;
    let tiles = "";
    for (let i = 0; i < 4; i++) {
      const x = x0 + (i % 2) * (tw + gap);
      const y = y0 + Math.floor(i / 2) * (th + gap);
      const real = i === 2;
      tiles +=
        rect(x, y, tw, th, { rx: 18, fill: "url(#screen)" }) +
        (real ? person(x + tw / 2, y + th, 1.28, { fill: C.dim }) : glitchPerson(x + tw / 2, y + th, 1.28)) +
        rect(x, y, tw, th, { rx: 18, fill: "none", stroke: real ? C.orange : C.line, "stroke-width": real ? 4 : 3 }) +
        (real ? "" : circle(x + tw - 26, y + 26, 9, { fill: C.red }));
    }
    return glitchDefs(1.28) + shadow(tiles);
  }

  const hx = -98, base = 121, k = 1.72;
  const hy = base - 94 * k, b = 62, c = 22;
  const brackets = path(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
      .map(([sx, sy]) => `M${n(hx + sx * b)} ${n(hy + sy * (b - c))}V${n(hy + sy * b)}H${n(hx + sx * (b - c))}`)
      .join(""),
    { stroke: C.red, "stroke-width": 4, ...ROUND },
  );
  return (
    shadow(rect(-250, -205, 500, 410, { rx: 22, fill: "url(#metal)", stroke: C.line, "stroke-width": 3 })) +
    rect(-232, -187, 464, 310, { rx: 12, fill: "url(#screen)" }) +
    person(hx, base, k, { fill: C.soft, stroke: C.line, "stroke-width": 3 }) +
    brackets +
    rect(-214, -169, 96, 38, { rx: 19, fill: C.red }) +
    circle(-194, -150, 6, { fill: C.paper }) +
    text(-180, -143, "LIVE", { size: 19, weight: 700, spacing: "0.08em" }) +
    coin(96, -62, 44) +
    coin(160, -62, 44) +
    text(128, 62, "×2", { size: 64, anchor: "middle", weight: 700 }) +
    path("M-216 148L-190 164L-216 180Z", { fill: C.paper, stroke: C.paper, "stroke-width": 4, "stroke-linejoin": "round" }) +
    rect(-162, 158, 300, 12, { rx: 6, fill: C.line }) +
    rect(-162, 158, 196, 12, { rx: 6, fill: C.paper, opacity: 0.85 }) +
    circle(34, 164, 11, { fill: C.paper }) +
    bar(162, 158, 62)
  );
}

/** Lookalike wallet addresses. kind: "pair" (two addresses that match at both ends and differ
 *  in the middle) | "history" (a transaction list with one planted lookalike row). */
export function addressRows({ kind = "pair" } = {}) {
  if (kind === "history") {
    const rows = [
      { addr: "bc1q…9f3k", out: true, amt: 112, fill: C.paper },
      { addr: "3Kx8…m2Lp", out: false, amt: 78, fill: C.dim },
      { addr: "bc1q…9f3k", out: false, amt: 22, fill: C.red, bad: true },
      { addr: "1Pz4…w7Tn", out: true, amt: 94, fill: C.dim },
    ];
    const list = rows
      .map((r, i) => {
        const y = -148 + i * 92;
        const arrow = r.out ? "M-8 8L8 -8M-4 -8H8V4" : "M8 -8L-8 8M4 8H-8V-4";
        return (
          rect(-208, y, 416, 78, { rx: 16, fill: C.deep, stroke: r.bad ? C.red : C.line, "stroke-width": r.bad ? 4 : 2 }) +
          circle(-166, y + 39, 22, { fill: C.soft }) +
          path(arrow, { stroke: r.bad ? C.red : C.dim, "stroke-width": 4, ...ROUND, transform: `translate(-166 ${y + 39})` }) +
          mono(-130, y + 48, r.addr, 26, { fill: r.fill }) +
          rect(66, y + 32, r.amt, 14, { rx: 7, fill: r.bad ? C.red : C.mute, opacity: r.bad ? 1 : 0.7 })
        );
      })
      .join("");
    return (
      shadow(panel(-236, -226, 472, 452, { rx: 22 })) +
      bar(-208, -196, 150, { h: 16, fill: C.paper, opacity: 0.9 }) +
      bar(128, -194, 80, { h: 12 }) +
      list +
      warn(214, 34, 64)
    );
  }

  const size = 44, cw = 4 * size * 0.6, pitch = 122, x0 = -222;
  const row = (top, mid, bad) =>
    shadow(panel(-250, top, 500, 170, { rx: 20, stroke: bad ? C.red : C.line })) +
    bar(x0, top + 26, 112, { h: 12 }) +
    (bad ? rect(x0 + pitch - 9, top + 72, cw + 18, 62, { rx: 12, fill: C.red, "fill-opacity": 0.18, stroke: C.red, "stroke-width": 2.5 }) : "") +
    mono(x0, top + 118, "bc1q", size) +
    mono(x0 + pitch, top + 118, mid, size, { fill: bad ? C.red : C.paper }) +
    mono(x0 + pitch * 2, top + 118, "9f3k", size) +
    (bad ? cross(194, top + 102, 32) : check(194, top + 102, 32));
  const sign = (i, s, fill) => text(x0 + pitch * i + cw / 2, 13, s, { size: 38, fill, anchor: "middle", weight: 700 });
  return row(-205, "4x7m", false) + row(35, "8d2w", true) + sign(0, "=", C.mute) + sign(1, "≠", C.red) + sign(2, "=", C.mute);
}

/** A clipboard: the address copied at the top is not the one pasted at the bottom. */
export function clipboard() {
  const chip = (top, tag, addr, bad) =>
    rect(-140, top, 280, 104, { rx: 16, fill: C.soft, stroke: bad ? C.red : C.line, "stroke-width": bad ? 4 : 2 }) +
    label(-118, top + 34, tag, { size: 18, fill: bad ? C.red : C.dim }) +
    mono(-118, top + 80, addr, 30, { fill: bad ? C.red : C.paper }) +
    (bad ? cross(106, top + 28, 17) : check(106, top + 28, 17));
  const legs = [-1, 1]
    .map((s) => `M${s * 18} -10L${s * 34} -20M${s * 22} 2H${s * 38}M${s * 18} 14L${s * 34} 24`)
    .join("");
  const bug = g(
    path(`${legs}M-8 -22L-16 -36M8 -22L16 -36`, { stroke: C.red, "stroke-width": 5, "stroke-linecap": "round" }) +
      rect(-20, -24, 40, 52, { rx: 20, fill: C.red }) +
      path("M0 -6V26M-20 -6H20", { stroke: C.ink, "stroke-width": 3, opacity: 0.55 }),
    { transform: "translate(0 26)" },
  );
  return (
    shadow(
      rect(-195, -216, 390, 476, { rx: 26, fill: "url(#metal)", stroke: C.line, "stroke-width": 3 }) +
        rect(-166, -176, 332, 408, { rx: 12, fill: C.deep, stroke: C.line, "stroke-width": 2 }) +
        rect(-78, -256, 156, 70, { rx: 18, fill: "url(#steel)", stroke: C.line, "stroke-width": 3 }) +
        circle(0, -230, 10, { fill: C.ink }),
    ) +
    chip(-160, "COPY", "bc1q…9f3k", false) +
    path("M0 -44V-18", { stroke: C.dim, "stroke-width": 5, "stroke-linecap": "round" }) +
    bug +
    path("M0 66V94M-12 83L0 96L12 83", { stroke: C.red, "stroke-width": 5, ...ROUND }) +
    chip(108, "PASTE", "3J8k…t7xz", true)
  );
}

/** A search-results page whose top result is a paid ad: the trap sits above the real results. */
export function searchAd() {
  const organic = (y) =>
    bar(28, y, 210, { h: 14, fill: C.dim, opacity: 0.75 }) + bar(28, y + 26, 400, { h: 10, opacity: 0.5 }) + bar(28, y + 46, 300, { h: 10, opacity: 0.5 });
  const body =
    rect(28, 72, 444, 46, { rx: 23, fill: C.deep, stroke: C.line, "stroke-width": 2 }) +
    circle(56, 93, 9, { fill: "none", stroke: C.dim, "stroke-width": 3 }) +
    path("M63 100L70 107", { stroke: C.dim, "stroke-width": 3, "stroke-linecap": "round" }) +
    bar(84, 89, 150, { h: 12, fill: C.dim }) +
    rect(20, 138, 460, 138, { rx: 16, fill: C.orange, "fill-opacity": 0.12, stroke: C.orange, "stroke-width": 4 }) +
    label(40, 172, "Sponsored", { size: 18, fill: C.orange, spacing: "0.04em", weight: 700 }) +
    bar(40, 190, 250, { h: 18, fill: C.paper, opacity: 0.95 }) +
    bar(40, 222, 330, { h: 11, fill: C.dim, opacity: 0.7 }) +
    bar(40, 244, 220, { h: 11, fill: C.dim, opacity: 0.7 }) +
    organic(300) +
    organic(378);
  return shadow(windowFrame(-250, -226, 500, 452, body)) + warn(180, -60, 78);
}

/** A phone chat: a text from an unknown number, a "wrong number" reply, and a friendly follow-up. */
export function chatBubbles() {
  const screen =
    circle(42, 70, 23, { fill: C.soft, stroke: C.line, "stroke-width": 2 }) +
    text(42, 79, "?", { size: 26, fill: C.dim, anchor: "middle" }) +
    bar(80, 56, 124, { h: 13, fill: C.paper, opacity: 0.85 }) +
    bar(80, 78, 72, { h: 10 }) +
    path("M0 110H284", { stroke: C.line, "stroke-width": 2 }) +
    rect(16, 130, 184, 86, { rx: 22, fill: C.soft }) +
    text(36, 165, "Hi, is this", { size: 20, weight: 500 }) +
    text(36, 195, "Anna?", { size: 20, weight: 500 }) +
    rect(84, 232, 184, 54, { rx: 22, fill: C.dim }) +
    text(176, 266, "Wrong number", { size: 20, fill: C.ink, anchor: "middle" }) +
    rect(16, 302, 208, 86, { rx: 22, fill: C.soft, stroke: C.orange, "stroke-width": 3 }) +
    bar(36, 326, 116, { h: 13, fill: C.paper, opacity: 0.85 }) +
    bar(36, 352, 76, { h: 13, fill: C.paper, opacity: 0.85 }) +
    heart(184, 346, 19, C.orange) +
    rect(16, 414, 252, 44, { rx: 22, fill: C.deep, stroke: C.line, "stroke-width": 2 }) +
    bar(36, 430, 96, { opacity: 0.5 });
  return shadow(phone(0, 0, 320, 520, screen));
}

/** A phone ringing with a call from "Grandson": the voice has a red copy behind it. */
export function phoneWave() {
  const heights = [18, 40, 72, 34, 98, 56, 112, 48, 88, 30, 64, 38, 16];
  const wave = (dx, dy, fill) =>
    heights.map((h, i) => rect(29 + i * 18 + dx, 300 - h / 2 + dy, 10, h, { rx: 5, fill })).join("");
  const handset = (x, y, rot) =>
    g(path("M-13 3a14 14 0 0 1 26 0", { stroke: C.ink, "stroke-width": 6 }) + rect(-19, 0, 12, 10, { rx: 4, fill: C.ink }) + rect(7, 0, 12, 10, { rx: 4, fill: C.ink }), {
      transform: `translate(${x} ${y}) rotate(${rot})`,
    });
  const screen =
    label(142, 62, "INCOMING", { anchor: "middle" }) +
    circle(142, 128, 48, { fill: C.soft, stroke: C.line, "stroke-width": 3 }) +
    person(142, 162, 0.54, { fill: C.dim }) +
    text(142, 220, "Grandson", { size: 30, anchor: "middle" }) +
    wave(8, 8, C.red) +
    wave(0, 0, C.orange) +
    circle(84, 416, 30, { fill: C.line }) +
    handset(84, 414, 0) +
    circle(200, 416, 30, { fill: C.green }) +
    handset(200, 417, 135);
  return shadow(phone(0, 0, 320, 520, screen));
}

/** A phone number in the wrong hands. kind: "swap" (the number moves from one SIM to another) |
 *  "post" (a fake post published through an account taken with a SIM swap). */
export function simCard({ kind = "swap" } = {}) {
  if (kind === "post") {
    return g(
      shadow(panel(-246, -214, 440, 344, { rx: 22 })) +
      circle(-190, -160, 30, { fill: C.soft, stroke: C.line, "stroke-width": 3 }) +
      person(-190, -139, 0.34, { fill: C.dim }) +
      bar(-144, -178, 150, { h: 16, fill: C.paper, opacity: 0.9 }) +
      check(30, -170, 14, { fill: C.dim }) +
      bar(-144, -150, 96, { h: 11 }) +
      bar(-216, -100, 380, { h: 14, fill: C.dim }) +
      bar(-216, -72, 270, { h: 14, fill: C.dim }) +
      path("M-216 96H24", { stroke: C.line, "stroke-width": 2, "stroke-dasharray": "4 10" }) +
      path("M-216 84L-170 80L-128 70L-96 -24L-66 56L-20 70L24 76", { stroke: C.orange, "stroke-width": 7, ...ROUND }) +
      g(
        rect(-92, -38, 184, 76, { rx: 12, fill: C.deep, "fill-opacity": 0.85, stroke: C.red, "stroke-width": 6 }) +
          text(0, 18, "FAKE", { size: 50, fill: C.red, anchor: "middle", weight: 700, spacing: "0.1em" }),
        { transform: "translate(82 -14) rotate(-10)" },
      ) +
        shadow(sim(118, 60, 124, 164, { rotate: 9, stroke: C.red, sw: 4 })),
      { transform: "translate(5 -12)" },
    );
  }

  const w = 184, h = 252, top = -66;
  return (
    shadow(sim(-242, top, w, h, { stroke: C.mute, dash: "10 8", chip: C.mute, chipOpacity: 0.6 }) + sim(58, top, w, h, { stroke: C.red, sw: 4 })) +
    path("M-150 -86C-150 -216 150 -216 150 -92", { stroke: C.orange, "stroke-width": 6, "stroke-linecap": "round", "stroke-dasharray": "2 14" }) +
    path("M132 -108L150 -84L168 -108", { stroke: C.orange, "stroke-width": 6, ...ROUND }) +
    rect(-92, -210, 184, 54, { rx: 27, fill: C.orange }) +
    text(0, -174, "555-0142", { size: 26, fill: C.ink, anchor: "middle", weight: 700 }) +
    warn(214, 172, 78)
  );
}

/** A task-scam app: three finished tasks, a fat balance, and a withdrawal locked behind a deposit. */
export function taskList() {
  const task = (y, w) =>
    rect(16, y, 252, 48, { rx: 14, fill: C.deep, stroke: C.line, "stroke-width": 2 }) + check(42, y + 24, 14) + bar(70, y + 18, w, { fill: C.dim });
  const screen =
    label(24, 66, "BALANCE") +
    text(22, 118, "$4,820", { size: 48, fill: C.orange, weight: 700 }) +
    task(148, 150) +
    task(210, 110) +
    task(272, 134) +
    rect(16, 372, 252, 68, { rx: 18, fill: C.soft, stroke: C.line, "stroke-width": 2 }) +
    padlock(52, 403, 26, C.dim) +
    text(80, 414, "WITHDRAW", { size: 22, fill: C.dim, spacing: "0.06em" });
  const tag = g(
    rect(-80, -38, 160, 76, { rx: 14, fill: C.red, stroke: C.paper, "stroke-width": 3 }) +
      text(0, -5, "DEPOSIT", { size: 20, anchor: "middle", weight: 700 }) +
      text(0, 21, "TO UNLOCK", { size: 20, anchor: "middle", weight: 700 }),
    { transform: "translate(132 214) rotate(-6)" },
  );
  return shadow(phone(-44, 0, 320, 520, screen)) + tag;
}
