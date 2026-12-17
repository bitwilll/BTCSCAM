// Motifs for the money, law-and-order and data stories: seizures, tracing, charts, ATMs,
// arrests, courts, banks, compounds, mixers and "recovery" bait. Each returns SVG drawn
// around (0, 0) and stays inside x, y ∈ [-270, 270]. See kit.mjs.
import { C, bar, circle, coin, g, panel, path, rect, shadow, text, windowFrame } from "./kit.mjs";

const n = (v) => Math.round(v * 100) / 100;
const ROUND = { "stroke-linecap": "round", "stroke-linejoin": "round" };
const OUTLINE = { stroke: C.line, "stroke-width": 3 };
const METAL = { fill: "url(#metal)", ...OUTLINE };

/** A record seizure: a pile of bitcoin held under a heavy padlock with a "SEIZED" tag. No args. */
export function seizure() {
  const r = 72;
  const pile = [
    [0, -140],
    [-76, -10],
    [76, -10],
    [-152, 120],
    [0, 120],
    [152, 120],
  ]
    // the coin behind the padlock is a plain disc, so no stray marks show through the shackle
    .map(([x, y]) => (x === 0 && y > 0 ? circle(x, y, r, { fill: C.orange }) : coin(x, y, r)))
    .join("");
  const shackle = "M-34 104V66a34 34 0 0 1 68 0V104";
  const padlock =
    path(shackle, { stroke: C.ink, "stroke-width": 30, ...ROUND }) +
    path(shackle, { stroke: "url(#steel)", "stroke-width": 22, ...ROUND }) +
    rect(-80, 96, 160, 130, { rx: 22, ...METAL }) +
    circle(0, 148, 16, { fill: C.dim }) +
    path("M-7 152L-11 190H11L7 152Z", { fill: C.dim, stroke: C.dim, "stroke-width": 4, "stroke-linejoin": "round" });
  const tag = g(
    rect(0, -28, 164, 56, { rx: 12, fill: C.paper, stroke: C.ink, "stroke-width": 3 }) +
      circle(20, 0, 7, { fill: C.ink }) +
      text(94, 9, "SEIZED", { size: 25, fill: C.ink, weight: 700, anchor: "middle", spacing: "0.1em" }),
    { transform: "translate(92 -104) rotate(-12)" },
  );
  const string = path("M34 62C30 10 34 -60 111 -108", { stroke: C.paper, "stroke-width": 3, "stroke-linecap": "round" });
  return shadow(pile) + shadow(padlock) + string + tag;
}

/** A transaction graph with one path picked out. kind: "trace" (followed to a node under
 *  a magnifier) | "target" (pinned on one node inside a red crosshair). */
export function traceGraph({ kind = "trace" } = {}) {
  const target = kind === "target";
  const S = [-228, 0];
  const c1 = [[-128, -130], [-128, 0], [-128, 130]];
  const c2 = [[-28, -195], [-28, -65], [-28, 65], [-28, 195]];
  const c3 = [[72, -130], [72, 0], [72, 130]];
  const F = target ? [168, 36] : [158, 42];
  const leaves = target
    ? [[c3[0], [172, -190]], [c3[0], [172, -100]], [c3[2], [172, 190]]]
    : [[c3[0], [172, -190]], [c3[0], [172, -100]], [c3[2], [150, 200]]];

  const edges = [];
  c1.forEach((p) => edges.push([S, p]));
  c1.forEach((p, i) => edges.push([p, c2[i]], [p, c2[i + 1]]));
  c3.forEach((p, i) => edges.push([c2[i], p], [c2[i + 1], p]));
  leaves.forEach((e) => edges.push(e));
  const line = (a, b) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  const grey = path(edges.map(([a, b]) => line(a, b)).join(""), { stroke: C.line, "stroke-width": 3, "stroke-linecap": "round" });
  const greyNodes = [...c1, ...c2, ...c3, ...leaves.map((l) => l[1])]
    .map(([x, y]) => circle(x, y, 15, { fill: C.soft, stroke: C.mute, "stroke-width": 3 }))
    .join("");

  const hot = [S, c1[0], c2[1], c3[1], F];
  const hotLine = path(`M${hot.map((p) => p.join(" ")).join("L")}`, { stroke: C.orange, "stroke-width": 8, ...ROUND });
  const hotNodes = hot
    .slice(1, -1)
    .map(([x, y]) => circle(x, y, 17, { fill: C.orange, stroke: C.ink, "stroke-width": 4 }))
    .join("");
  const source = circle(S[0], S[1], 27, { fill: C.paper, stroke: C.ink, "stroke-width": 4 }) + circle(S[0], S[1], 10, { fill: C.ink });

  let end;
  if (target) {
    const [x, y] = F;
    end =
      circle(x, y, 22, { fill: C.orange, stroke: C.ink, "stroke-width": 4 }) +
      circle(x, y, 60, { fill: "none", stroke: C.red, "stroke-width": 7 }) +
      path(`M${x - 92} ${y}H${x - 42}M${x + 42} ${y}H${x + 92}M${x} ${y - 92}V${y - 42}M${x} ${y + 42}V${y + 92}`, {
        stroke: C.red,
        "stroke-width": 7,
        "stroke-linecap": "round",
      });
  } else {
    const [x, y] = F;
    const handle = `M${x + 52} ${y + 52}L${x + 92} ${y + 92}`;
    end =
      shadow(
        path(handle, { stroke: C.line, "stroke-width": 30, "stroke-linecap": "round" }) +
          path(handle, { stroke: C.deep, "stroke-width": 24, "stroke-linecap": "round" }) +
          circle(x, y, 64, { fill: C.deep, stroke: C.ink, "stroke-width": 20 }) +
          circle(x, y, 64, { fill: "none", stroke: "url(#steel)", "stroke-width": 13 }),
      ) + circle(x, y, 27, { fill: C.orange, stroke: C.ink, "stroke-width": 4 });
  }
  // The highlighted path is drawn over the grey graph; the last hop runs under the lens rim.
  return shadow(grey + greyNodes) + hotLine + hotNodes + source + end;
}

/** A chart on a panel. kind: "bars" (five rising bars, the last one orange) | "funnel"
 *  (one text at the top, a coin out of the bottom) | "donut" (`share`, 0–1, of the ring in red). */
export function barChart({ kind = "bars", share = 0.986 } = {}) {
  if (kind === "funnel") return funnel();
  if (kind === "donut") return donut(share);
  const base = 164;
  const heights = [84, 132, 188, 250, 330];
  const w = 66, gap = 24;
  const x0 = -(heights.length * w + (heights.length - 1) * gap) / 2;
  const grid = [-170, -86, -2, 82]
    .map((y) => path(`M-222 ${y}H222`, { stroke: C.line, "stroke-width": 1.5, "stroke-dasharray": "4 10" }))
    .join("");
  const bars = heights
    .map((h, i) => {
      const last = i === heights.length - 1;
      return rect(x0 + i * (w + gap), base - h, w, h, { rx: 8, fill: last ? C.orange : C.mute, opacity: last ? 1 : 0.5 + i * 0.1 });
    })
    .join("");
  return (
    shadow(panel(-250, -220, 500, 440)) +
    grid +
    bars +
    path(`M-222 ${base}H222`, { stroke: C.dim, "stroke-width": 3, "stroke-linecap": "round" })
  );
}

// Four narrowing bands: a text message goes in at the top, a coin drops out of the bottom.
function funnel() {
  const top = -146, bandH = 60, gap = 10, bands = 4;
  const bottom = top + bands * bandH + (bands - 1) * gap;
  const hw = (y) => 228 - ((y - top) / (bottom - top)) * 176;
  let out = "";
  for (let i = 0; i < bands; i++) {
    const y0 = top + i * (bandH + gap), y1 = y0 + bandH;
    out +=
      path(`M${n(-hw(y0))} ${y0}H${n(hw(y0))}L${n(hw(y1))} ${y1}H${n(-hw(y1))}Z`, { ...METAL, "stroke-linejoin": "round" }) +
      bar(-hw(y1) * 0.5, y0 + bandH / 2 - 6, hw(y1), { opacity: 0.5 });
  }
  const bubble =
    path("M-66 -258h132a16 16 0 0 1 16 16v38a16 16 0 0 1 -16 16h-92l-24 20v-20h-16a16 16 0 0 1 -16 -16v-38a16 16 0 0 1 16 -16Z", {
      fill: C.paper,
      stroke: C.ink,
      "stroke-width": 3,
      "stroke-linejoin": "round",
    }) +
    [-30, 0, 30].map((x) => circle(x, -223, 8, { fill: C.ink })).join("");
  const drop = path(`M0 ${bottom + 12}V${bottom + 30}`, { stroke: C.orange, "stroke-width": 5, "stroke-dasharray": "2 12", "stroke-linecap": "round" });
  return shadow(out) + shadow(bubble) + drop + coin(0, bottom + 76, 40);
}

// A ring with `share` of it in red, starting at twelve o'clock, and a small coin in the middle.
function donut(share) {
  const s = Math.max(0, Math.min(1, Number(share) || 0));
  const R = 184, W = 70, c = 2 * Math.PI * R;
  const tick = (deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const cos = Math.cos(a), sin = Math.sin(a);
    return `M${n((R - W / 2 - 2) * cos)} ${n((R - W / 2 - 2) * sin)}L${n((R + W / 2 + 2) * cos)} ${n((R + W / 2 + 2) * sin)}`;
  };
  return (
    shadow(
      circle(0, 0, R, { fill: "none", stroke: C.dim, "stroke-width": W }) +
        circle(0, 0, R, { fill: "none", stroke: C.red, "stroke-width": W, "stroke-dasharray": `${n(s * c)} ${n(c)}`, transform: "rotate(-90)" }),
    ) +
    (s > 0 && s < 1 ? path(tick(0) + tick(s * 360), { stroke: C.ink, "stroke-width": 4 }) : "") +
    circle(0, 0, R - W / 2 - 22, { fill: "none", stroke: C.line, "stroke-width": 1.5, "stroke-dasharray": "4 10" }) +
    coin(0, 0, 54)
  );
}

/** A bitcoin ATM kiosk: banknotes going into the slot, a coin leaving from the top. No args. */
export function atm() {
  const cx = -44;
  // A stand-in QR code: three finder squares and a fixed scatter of modules.
  const cell = 14, q0x = cx - 63, q0y = -73;
  const rows = ["111010111", "101001101", "111010111", "000100000", "101011010", "010100101", "111001010", "101010011", "111011010"];
  let qr = rect(cx - 72, -82, 144, 144, { rx: 10, fill: C.paper });
  rows.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v === "1") qr += rect(q0x + i * cell, q0y + j * cell, cell, cell, { fill: C.ink });
    }),
  );
  [[0, 0], [6, 0], [0, 6]].forEach(([i, j]) => {
    qr += rect(q0x + i * cell, q0y + j * cell, 3 * cell, 3 * cell, { fill: C.ink }) + rect(q0x + (i + 1) * cell, q0y + (j + 1) * cell, cell, cell, { fill: C.paper });
  });
  const chevrons = (x) =>
    path(`M${x - 11} 158l11 -11l11 11M${x - 11} 182l11 -11l11 11`, { stroke: C.dim, "stroke-width": 4.5, ...ROUND });
  const kiosk =
    rect(cx - 92, -166, 184, 70, { rx: 14, fill: C.soft, ...OUTLINE }) +
    rect(cx - 140, -116, 280, 340, { rx: 22, ...METAL }) +
    rect(cx - 158, 216, 316, 36, { rx: 10, fill: C.soft, ...OUTLINE }) +
    text(cx, -132, "ATM", { size: 22, fill: C.dim, anchor: "middle", spacing: "0.2em" }) +
    rect(cx - 106, -96, 212, 172, { rx: 12, fill: C.ink, stroke: C.line, "stroke-width": 2 }) +
    qr +
    // the banknote, half fed into the slot
    rect(cx - 66, 116, 132, 82, { rx: 6, fill: C.dim, stroke: C.ink, "stroke-width": 3 }) +
    rect(cx - 54, 128, 108, 58, { rx: 3, fill: "none", stroke: C.ink, "stroke-width": 2, opacity: 0.45 }) +
    circle(cx, 160, 17, { fill: "none", stroke: C.ink, "stroke-width": 3, opacity: 0.6 }) +
    circle(cx - 38, 160, 4, { fill: C.ink, opacity: 0.5 }) +
    circle(cx + 38, 160, 4, { fill: C.ink, opacity: 0.5 }) +
    rect(cx - 96, 100, 192, 26, { rx: 13, fill: C.ink, stroke: C.line, "stroke-width": 3 }) +
    chevrons(cx - 100) +
    chevrons(cx + 100);
  const trail = path(`M${cx} -178C${cx + 20} -236 90 -206 254 -252`, {
    stroke: C.orange,
    "stroke-width": 4,
    "stroke-dasharray": "2 14",
    "stroke-linecap": "round",
    opacity: 0.8,
  });
  return trail + shadow(kiosk) + coin(104, -208, 40) + coin(196, -234, 27, { opacity: 0.8 }) + coin(250, -250, 16, { opacity: 0.55 });
}

/** A pair of handcuffs in front of a globe grid: an arrest sweep across many countries. No args. */
export function handcuffs() {
  const R = 222;
  const chord = (dy) => {
    const half = Math.sqrt(R * R - dy * dy);
    return `M${n(-half)} ${dy}H${n(half)}`;
  };
  const meridian = (rx) => `M0 ${-R}A${rx} ${R} 0 0 1 0 ${R}A${rx} ${R} 0 0 1 0 ${-R}`;
  const globe =
    circle(0, 0, R, { fill: C.deep, "fill-opacity": 0.55, stroke: C.line, "stroke-width": 3 }) +
    path(`M0 ${-R}V${R}` + meridian(86) + meridian(168) + [-150, -76, 0, 76, 150].map(chord).join(""), {
      stroke: C.line,
      "stroke-width": 2.5,
    });
  const cy = 34, top = cy - 84;
  const cuff = (cx) =>
    circle(cx, cy, 84, { fill: "none", stroke: C.ink, "stroke-width": 34 }) +
    circle(cx, cy, 84, { fill: "none", stroke: "url(#steel)", "stroke-width": 26 }) +
    circle(cx, cy, 84, { fill: "none", stroke: C.ink, "stroke-width": 2.5, opacity: 0.35 }) +
    rect(cx - 48, top - 34, 96, 68, { rx: 16, fill: "url(#steel)", stroke: C.ink, "stroke-width": 4 }) +
    circle(cx, top - 6, 9, { fill: C.ink }) +
    rect(cx - 3.5, top - 6, 7, 24, { rx: 3, fill: C.ink });
  const link = (x) =>
    rect(x - 33, top - 17, 66, 34, { rx: 17, fill: "none", stroke: C.ink, "stroke-width": 17 }) +
    rect(x - 33, top - 17, 66, 34, { rx: 17, fill: "none", stroke: "url(#steel)", "stroke-width": 10 });
  const chain =
    link(-52) +
    link(52) +
    rect(-36, top - 10, 72, 20, { rx: 10, fill: "url(#steel)", stroke: C.ink, "stroke-width": 3.5 });
  return globe + shadow(chain + cuff(-130) + cuff(130));
}

// A gavel: head centred on (x, y), handle running off to the right, then turned by `deg`.
function gavelShape(x, y, deg, s = 1, handle = 300) {
  const sw = 3 / s;
  const o = { stroke: C.line, "stroke-width": n(sw) };
  return g(
    rect(30, -13, handle - 60, 26, { fill: C.soft, ...o }) +
      rect(handle - 84, -17, 84, 34, { rx: 17, fill: "url(#metal)", ...o }) +
      rect(-50, -105, 100, 210, { rx: 16, fill: "url(#metal)", ...o }) +
      rect(-57, -105, 114, 36, { rx: 10, fill: "url(#steel)", stroke: C.ink, "stroke-width": n(sw) }) +
      rect(-57, 69, 114, 36, { rx: 10, fill: "url(#steel)", stroke: C.ink, "stroke-width": n(sw) }),
    { transform: `translate(${x} ${y}) rotate(${deg})${s === 1 ? "" : ` scale(${s})`}` },
  );
}

// The sound block a gavel lands on: a slab on a wider base, its top face centred on (cx, top).
const soundBlock = (cx, top, w) =>
  rect(cx - w / 2 - 20, top + 44, w + 40, 52, { rx: 12, fill: C.soft, ...OUTLINE }) + rect(cx - w / 2, top, w, 50, { rx: 12, ...METAL });

// Short strokes fanning out from where the gavel lands.
const impact = (x, y) =>
  path(`M${x - 62} ${y - 8}l-30 -14M${x - 50} ${y - 40}l-20 -26M${x + 74} ${y - 2}l30 -8`, {
    stroke: C.paper,
    "stroke-width": 5,
    "stroke-linecap": "round",
    opacity: 0.85,
  });

/** In court. kind: "gavel" (a gavel striking, a coin beside it: a plea or a fine) |
 *  "code" (the gavel beside a window of code) | "dismissed" (case folders stamped DISMISSED). */
export function gavel({ kind = "gavel" } = {}) {
  if (kind === "dismissed") {
    const folder = (x, y, fill) =>
      path(`M${x} ${y + 16}v-34a14 14 0 0 1 14 -14h112a14 14 0 0 1 12 7l14 25Z`, { fill, ...OUTLINE, "stroke-linejoin": "round" }) +
      rect(x, y, 400, 270, { rx: 16, fill, ...OUTLINE });
    const stamp = g(
      rect(-158, -46, 316, 92, { rx: 16, fill: C.deep, "fill-opacity": 0.6, stroke: C.orange, "stroke-width": 7 }) +
        rect(-145, -33, 290, 66, { rx: 8, fill: "none", stroke: C.orange, "stroke-width": 2.5 }) +
        text(0, 14, "DISMISSED", { size: 39, fill: C.orange, weight: 700, anchor: "middle", spacing: "0.06em" }),
      { transform: "translate(-20 62) rotate(-10)" },
    );
    return (
      shadow(folder(-170, -142, C.deep)) +
      shadow(folder(-195, -106, C.soft)) +
      shadow(folder(-220, -70, "url(#metal)")) +
      rect(-192, -40, 130, 18, { rx: 9, fill: C.dim, opacity: 0.8 }) +
      bar(-192, 150, 200, { opacity: 0.45 }) +
      bar(-192, 174, 130, { opacity: 0.45 }) +
      stamp
    );
  }
  if (kind === "code") {
    const row = (y, indent, w, fill = C.mute) => rect(34 + indent, y, w, 14, { rx: 7, fill, opacity: 0.8 });
    const brace = (x, y, ch) => text(x, y, ch, { size: 34, fill: C.orange, weight: 700 });
    const code =
      row(88, 0, 130, C.paper) +
      brace(180, 106, "{") +
      row(124, 40, 190) +
      row(158, 40, 130) +
      row(192, 40, 220) +
      row(226, 80, 110) +
      brace(30, 284, "}");
    return (
      // The shadow is cast by a plain slab, so the window's own dark gradient is not run through the filter.
      shadow(rect(-252, -232, 390, 320, { rx: 16, fill: C.ink })) +
      windowFrame(-252, -232, 390, 320, code) +
      shadow(soundBlock(24, 144, 190)) +
      impact(24, 144) +
      shadow(gavelShape(70, 30, 25, 0.74, 270))
    );
  }
  return shadow(soundBlock(-102, 98, 220)) + impact(-102, 98) + shadow(gavelShape(-54, -62, 25)) + coin(170, 136, 60);
}

/** A bank facade with a crack down it and a "CLOSED" sign: a bank brought down. No args. */
export function bank() {
  const cols = [-156, -52, 52, 156];
  const column = (cx) =>
    rect(cx - 24, -46, 48, 168, { fill: "url(#steel)", stroke: C.ink, "stroke-width": 3 }) +
    path(`M${cx - 8} -40V116M${cx + 8} -40V116`, { stroke: C.ink, "stroke-width": 2.5, opacity: 0.3 }) +
    rect(cx - 33, -60, 66, 18, { rx: 5, fill: "url(#steel)", stroke: C.ink, "stroke-width": 3 }) +
    rect(cx - 33, 118, 66, 18, { rx: 5, fill: "url(#steel)", stroke: C.ink, "stroke-width": 3 });
  const building =
    rect(-204, -60, 408, 196, { fill: C.deep, ...OUTLINE }) +
    rect(-22, 26, 44, 110, { rx: 6, fill: C.ink, stroke: C.line, "stroke-width": 2 }) +
    path("M-236 -94L0 -214L236 -94Z", { ...METAL, "stroke-linejoin": "round" }) +
    path("M-140 -112L0 -182L140 -112Z", { stroke: C.line, "stroke-width": 2.5, "stroke-linejoin": "round" }) +
    circle(0, -134, 15, { fill: "none", stroke: C.line, "stroke-width": 2.5 }) +
    rect(-226, -94, 452, 36, { rx: 6, ...METAL }) +
    cols.map(column).join("") +
    rect(-236, 134, 472, 30, { rx: 6, ...METAL }) +
    rect(-256, 162, 512, 32, { rx: 8, fill: C.soft, ...OUTLINE });
  const crack = "M74 -176L54 -132L84 -96L58 -58L90 -8L62 44L94 92L70 134L98 164L82 194";
  const branch = "M90 -8L124 22M62 44L34 66";
  const sign =
    path("M-150 -58L-104 4L-58 -58", { stroke: C.paper, "stroke-width": 3, ...ROUND }) +
    rect(-180, 0, 152, 56, { rx: 10, fill: C.red, stroke: C.ink, "stroke-width": 3 }) +
    text(-104, 37, "CLOSED", { size: 25, fill: C.paper, weight: 700, anchor: "middle", spacing: "0.08em" });
  return (
    shadow(building) +
    path(crack + branch, { stroke: C.line, "stroke-width": 15, ...ROUND }) +
    path(crack + branch, { stroke: C.ink, "stroke-width": 9, ...ROUND }) +
    sign
  );
}

/** A walled scam compound: three blocks behind a wall with a gate, barbed wire and a watchtower. No args. */
export function compound() {
  // One block: a grid of small windows, the ones listed in `lit` (as "col,row") glowing.
  const block = (x, y, w, h, colsN, rowsN, fill, lit = []) => {
    const ww = 20, wh = 24;
    const gx = (w - colsN * ww) / (colsN + 1);
    let out = rect(x, y, w, h, { rx: 6, fill, ...OUTLINE });
    for (let r = 0; r < rowsN; r++)
      for (let c = 0; c < colsN; c++)
        out += rect(x + gx + c * (ww + gx), y + 24 + r * 44, ww, wh, { rx: 3, fill: lit.includes(`${c},${r}`) ? C.orange : C.line });
    return out;
  };
  const blocks =
    block(-236, -76, 116, 150, 3, 2, C.soft, ["1,1"]) +
    block(-100, -196, 124, 270, 3, 5, "url(#metal)", ["0,1", "2,3"]) +
    block(44, -128, 104, 200, 2, 3, C.soft, ["1,0"]);
  const tower =
    path("M178 70L190 -96M246 70L234 -96M188 -70L238 -14M236 -70L186 -14M186 -14L240 42M238 -14L184 42", {
      stroke: C.line,
      "stroke-width": 4,
      ...ROUND,
    }) +
    rect(170, -150, 84, 56, { rx: 6, fill: C.soft, ...OUTLINE }) +
    rect(184, -136, 56, 20, { rx: 3, fill: C.ink }) +
    path("M158 -150L212 -192L266 -150Z", { ...METAL, "stroke-linejoin": "round" });
  const wall =
    rect(-256, 60, 512, 134, { rx: 8, ...METAL }) +
    path("M-254 86H254", { stroke: C.line, "stroke-width": 2.5 }) +
    rect(-70, 96, 140, 98, { rx: 6, fill: C.ink, ...OUTLINE }) +
    path("M0 96V194" + [-52, -35, -18, 18, 35, 52].map((x) => `M${x} 108V186`).join(""), { stroke: C.line, "stroke-width": 3, "stroke-linecap": "round" });
  // Barbed wire: two strands on short posts, a barb every 30px.
  const posts = [-250, -150, -50, 50, 150, 250].map((x) => `M${x} 60V30`).join("");
  let barbs = "";
  for (let x = -235; x <= 235; x += 30) barbs += `M${x - 6} 31l12 12M${x + 6} 31l-12 12`;
  const wire =
    path(posts, { stroke: C.mute, "stroke-width": 4, "stroke-linecap": "round" }) +
    path("M-250 37H250", { stroke: C.dim, "stroke-width": 2.5 }) +
    path(barbs, { stroke: C.dim, "stroke-width": 2.5, "stroke-linecap": "round" });
  return shadow(blocks + tower) + shadow(wall) + wire;
}

/** A mixer: three orange coins go into a vortex on the left and come out grey on the right. No args. */
export function mixer() {
  const R = 162;
  const arm = (a0) => {
    let d = "";
    for (let t = 0; t <= 1.0001; t += 0.025) {
      const a = ((a0 + t * 250) * Math.PI) / 180;
      const r = 32 + t * 98;
      d += `${t === 0 ? "M" : "L"}${n(r * Math.cos(a))} ${n(r * Math.sin(a))}`;
    }
    return d;
  };
  const drum =
    circle(0, 0, R, { ...METAL }) +
    circle(0, 0, R - 16, { fill: C.ink, stroke: C.line, "stroke-width": 2 }) +
    path(arm(0) + arm(120) + arm(240), { stroke: C.dim, "stroke-width": 10, ...ROUND }) +
    circle(0, 0, 13, { fill: C.dim });
  const ys = [-124, 0, 124];
  const xs = [210, 230, 210];
  const dots = (d, stroke) => path(d, { stroke, "stroke-width": 5, "stroke-dasharray": "2 11", "stroke-linecap": "round", opacity: 0.85 });
  const edge = (y) => Math.sqrt(R * R - (y * 0.6) ** 2);
  let ins = "", outs = "", inTrail = "", outTrail = "";
  ys.forEach((y, i) => {
    ins += coin(-xs[i], y, 34);
    outs += coin(xs[i], y, 34, { fill: C.mute, mark: C.ink });
    inTrail += `M${-xs[i] + 44} ${n(y * 0.92)}L${n(-edge(y) - 8)} ${n(y * 0.6)}`;
    outTrail += `M${n(edge(y) + 8)} ${n(y * 0.6)}L${xs[i] - 44} ${n(y * 0.92)}`;
  });
  return dots(inTrail, C.orange) + dots(outTrail, C.mute) + shadow(drum) + ins + outs;
}

/** A lifebuoy with a fish hook hanging through it: a "rescue" that is really bait. No args. */
export function lifebuoy() {
  const cy = 36, R = 158, W = 84, c = 2 * Math.PI * R;
  const ring =
    circle(0, cy, R, { fill: "none", stroke: C.ink, "stroke-width": W + 8 }) +
    circle(0, cy, R, { fill: "none", stroke: C.paper, "stroke-width": W }) +
    circle(0, cy, R, {
      fill: "none",
      stroke: C.red,
      "stroke-width": W,
      "stroke-dasharray": `${n(c / 8)} ${n(c / 8)}`,
      transform: `rotate(-22.5 0 ${cy})`,
    }) +
    circle(0, cy, R + W / 2 - 12, { fill: "none", stroke: C.ink, "stroke-width": 2.5, opacity: 0.22 }) +
    circle(0, cy, R - W / 2 + 12, { fill: "none", stroke: C.ink, "stroke-width": 2.5, opacity: 0.22 });
  const hx = 38;
  const hook = `M${hx} ${cy - 70}V${cy + 30}a40 40 0 0 1 -80 0V${cy - 6}`;
  const barb = `M${hx - 80} ${cy - 6}l24 26`;
  const tackle =
    path(`M${hx} -262V${cy - 92}`, { stroke: C.dim, "stroke-width": 4, "stroke-linecap": "round" }) +
    circle(hx, cy - 81, 11, { fill: "none", stroke: C.ink, "stroke-width": 13 }) +
    path(hook + barb, { stroke: C.ink, "stroke-width": 24, ...ROUND }) +
    circle(hx, cy - 81, 11, { fill: "none", stroke: "url(#steel)", "stroke-width": 7 }) +
    path(hook + barb, { stroke: "url(#steel)", "stroke-width": 16, ...ROUND });
  return shadow(ring) + tackle;
}
