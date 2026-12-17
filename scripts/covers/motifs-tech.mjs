// Motifs for the technical stories: code, infrastructure, keys, vaults and hardware.
// Each returns SVG drawn around (0, 0) and stays inside x, y ∈ [-270, 270]. See kit.mjs.
import { C, MONO, bar, check, circle, coin, cross, g, panel, path, rect, shadow, text, warn, windowFrame } from "./kit.mjs";

// ── local helpers ─────────────────────────────────────────────────────────
const n = (v) => Math.round(v * 100) / 100;
const attrs = (o = {}) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join("");
const OUT = { stroke: C.line, "stroke-width": 3, "stroke-linejoin": "round" };
const ROUND = { "stroke-linecap": "round", "stroke-linejoin": "round" };

/** Move (and optionally turn and scale) a drawing. */
const at = (inner, x, y, rot = 0, s = 1) =>
  g(inner, { transform: `translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ""}${s !== 1 ? ` scale(${n(s)})` : ""}` });
const poly = (pts, o = {}) => path(`M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`, { ...OUT, ...o });
const ellipse = (cx, cy, rx, ry, o = {}) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"${attrs(o)}/>`;

// Sub-paths, all wound clockwise, so several can be joined into one outline (see `solid`).
const subCircle = (cx, cy, r, hole = false) =>
  `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 ${hole ? 0 : 1} ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 ${hole ? 0 : 1} ${n(-2 * r)} 0Z`;
const subRect = (x, y, w, h, r = 0) =>
  r
    ? `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
    : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;

/** One object made of overlapping sub-paths: a single 3px outline around the union, one fill. */
const solid = (d, fill, o = {}) =>
  path(d, { stroke: o.stroke ?? C.line, "stroke-width": 6, "stroke-linejoin": "round" }) + path(d, { fill, opacity: o.opacity });

/** The shared shadow, cast by a flat backing shape, with the object itself drawn on top of it
 *  unfiltered. Used for near-black screens: inside the shadow filter their gradient is
 *  worked out in linear light at 8 bits, which leaves a hard band across the screen. */
const lifted = (backing, inner) => shadow(backing) + inner;
const back = (x, y, w, h, rx) => rect(x, y, w, h, { rx, fill: C.ink });

/** A line of code: coloured bars. segs = [[width, fill, opacity], …]. */
const codeLine = (x, y, segs) => {
  let out = "";
  let cx = x;
  for (const [w, fill = C.mute, opacity = 0.75] of segs) {
    out += rect(cx, y, w, 14, { rx: 7, fill, opacity });
    cx += w + 12;
  }
  return out;
};

/** A key lying along +x: bow centred on (0, 0), tip at x = len. The ring hole sits at (-0.42R, 0). */
const keyShape = (len, R, fill, o = {}) => {
  const d =
    subCircle(0, 0, R) +
    subRect(R - 10, -11, len - R + 10, 22, 6) +
    subRect(len - 82, 6, 20, 28) +
    subRect(len - 54, 6, 14, 20) +
    subRect(len - 30, 6, 20, 32) +
    subCircle(-R * 0.42, 0, R * 0.3, true);
  return solid(d, fill, o);
};

/** A padlock; origin at the top-centre of its body, s is the body width. open: shackle lifted out. */
const padlock = (x, y, s, { open = false, fill = C.red } = {}) =>
  at(
    path(
      open
        ? `M${n(0.28 * s)} ${n(0.1 * s)}V${n(-0.42 * s)}a${n(0.28 * s)} ${n(0.28 * s)} 0 0 0 ${n(-0.56 * s)} 0V${n(-0.26 * s)}`
        : `M${n(-0.28 * s)} ${n(0.1 * s)}V${n(-0.2 * s)}a${n(0.28 * s)} ${n(0.28 * s)} 0 0 1 ${n(0.56 * s)} 0V${n(0.1 * s)}`,
      { stroke: fill, "stroke-width": n(0.14 * s), "stroke-linecap": "round" },
    ) +
      rect(-s / 2, 0, s, s * 0.76, { rx: s * 0.14, fill }) +
      circle(0, s * 0.3, s * 0.09, { fill: C.ink }) +
      rect(-s * 0.04, s * 0.3, s * 0.08, s * 0.24, { rx: s * 0.03, fill: C.ink }),
    x,
    y,
  );

/** A flame standing on (x, y); about 108 wide and 152 tall at s = 1. */
const flame = (x, y, s = 1) =>
  at(
    path("M0 0C-40 0 -58 -30 -52 -62C-48 -84 -34 -96 -30 -118C-12 -108 -6 -92 -4 -78C2 -104 2 -128 -8 -152C30 -136 56 -96 56 -56C56 -24 36 0 0 0Z", {
      fill: C.ember,
    }) + path("M2 -4C-20 -4 -30 -22 -26 -40C-22 -56 -10 -62 -6 -78C10 -66 30 -52 30 -30C30 -14 18 -4 2 -4Z", { fill: C.orange }),
    x,
    y,
    0,
    s,
  );

/** A steel plate with one debossed word slot per cell of a cols × rows grid. */
const steelGrid = (x, y, w, h, cols, rows, sw, sh, gx, gy) => {
  let out = rect(x, y, w, h, { rx: 18, fill: "url(#steel)", ...OUT });
  const x0 = x + (w - (cols * sw + (cols - 1) * gx)) / 2;
  const y0 = y + (h - (rows * sh + (rows - 1) * gy)) / 2;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const sx = x0 + c * (sw + gx);
      const sy = y0 + r * (sh + gy);
      // The stamped word: its length varies a little from slot to slot.
      const word = sw * (0.44 + 0.1 * ((r * 2 + c * 3) % 4));
      out +=
        rect(sx, sy, sw, sh, { rx: 8, fill: C.line, opacity: 0.3 }) +
        rect(sx + (sw - word) / 2, sy + sh / 2 - 5, word, 10, { rx: 5, fill: C.ink, opacity: 0.6 });
    }
  return out;
};

/** A screw head, centred on (x, y). */
const screw = (x, y, r = 10) =>
  circle(x, y, r, { fill: C.dim, stroke: C.line, "stroke-width": 2.5 }) +
  path(`M${n(x - r * 0.55)} ${n(y + r * 0.55)}L${n(x + r * 0.55)} ${n(y - r * 0.55)}`, { stroke: C.line, "stroke-width": 2.5, "stroke-linecap": "round" });

/** A hardware-wallet stick lying along x, centred on (x, y): a tiny screen and two buttons. */
const stick = (x, y, w, h) =>
  at(
    rect(-w / 2, -h / 2, w, h, { rx: h / 2, fill: "url(#metal)", ...OUT }) +
      rect(-w / 2 + h * 0.42, -h * 0.3, w * 0.4, h * 0.6, { rx: 8, fill: "url(#screen)", stroke: C.line, "stroke-width": 2 }) +
      rect(-w / 2 + h * 0.42 + 12, -5, w * 0.2, 10, { rx: 5, fill: C.orange }) +
      circle(w * 0.16, 0, h * 0.2, { fill: C.soft, stroke: C.line, "stroke-width": 2.5 }) +
      circle(w * 0.34, 0, h * 0.2, { fill: C.soft, stroke: C.line, "stroke-width": 2.5 }),
    x,
    y,
  );

// ── motifs ────────────────────────────────────────────────────────────────

/** A code window. kind: "missing-check" (a safety check that is not there), "job-test" (a
 *  coding test that carries malware), "rounding" (a fraction dropped by a calculation). */
export function codeWindow({ kind = "missing-check" } = {}) {
  const W = 500, H = 420;
  const gutter = (rows, y0, pitch) =>
    Array.from({ length: rows }, (_, i) => rect(26, y0 + i * pitch, 18, 14, { rx: 7, fill: C.line })).join("");

  if (kind === "rounding") {
    const size = 96, ch = size * 0.6;
    const sum =
      `<text x="0" y="-62" font-family="${MONO}" font-size="${size}" font-weight="700" text-anchor="middle">` +
      `<tspan fill="${C.paper}">1</tspan><tspan fill="${C.red}">.9999</tspan></text>`;
    return (
      shadow(panel(-230, -230, 460, 460, { rx: 22 })) +
      bar(-190, -196, 96, { opacity: 0.6 }) +
      bar(-82, -196, 52, { fill: C.line, opacity: 1 }) +
      sum +
      // The fraction the calculation throws away, struck out.
      path(`M${n(-2 * ch + 8)} -93H${n(3 * ch + 8)}`, { stroke: C.red, "stroke-width": 7, "stroke-linecap": "round" }) +
      path("M-190 -18H190", { stroke: C.line, "stroke-width": 2, "stroke-dasharray": "4 10" }) +
      path("M0 6V52M-18 36L0 56L18 36", { stroke: C.dim, "stroke-width": 6, ...ROUND }) +
      text(34, 44, "ROUND", { size: 20, fill: C.mute, spacing: "0.16em" }) +
      text(0, 196, "1", { size: 150, fill: C.paper, weight: 700, anchor: "middle" })
    );
  }

  if (kind === "job-test") {
    const y0 = 90, pitch = 46;
    const body =
      text(112, 34, "test.py", { size: 20, fill: C.dim }) +
      gutter(5, y0, pitch) +
      codeLine(64, y0, [[70, C.paper, 0.8], [130], [60, C.dim]]) +
      codeLine(92, y0 + pitch, [[110], [80, C.dim]]) +
      codeLine(92, y0 + 2 * pitch, [[60, C.red, 0.95], [120, C.red, 0.95]]) +
      codeLine(92, y0 + 3 * pitch, [[130], [50]]) +
      codeLine(64, y0 + 4 * pitch, [[50, C.dim]]) +
      rect(26, H - 86, 168, 58, { rx: 12, fill: C.orange }) +
      path(`M52 ${H - 71}v28l24 -14Z`, { fill: C.ink, stroke: C.ink, "stroke-width": 3, "stroke-linejoin": "round" }) +
      text(92, H - 47, "RUN", { size: 24, fill: C.ink, weight: 700, spacing: "0.14em" });
    // The bug crawls out of the red line, towards the edge of the window.
    const bug = at(
      path("M-24 -4L-50 -18M-26 12L-54 12M-24 28L-48 46M24 -4L50 -18M26 12L54 12M24 28L48 46M-8 -40L-20 -60M8 -40L20 -60", {
        stroke: C.red,
        "stroke-width": 7,
        ...ROUND,
      }) +
        circle(0, -28, 16, { fill: C.red }) +
        ellipse(0, 12, 28, 34, { fill: C.red }) +
        path("M0 -10V44M-26 8H26", { stroke: C.ink, "stroke-width": 3.5, "stroke-opacity": 0.55, "stroke-linecap": "round" }),
      146,
      -10,
      62,
      1.25,
    );
    return lifted(back(-W / 2, -H / 2, W, H, 16), windowFrame(-W / 2, -H / 2, W, H, body)) + bug;
  }

  // "missing-check": seven lines, the fourth an empty dashed slot.
  const y0 = 88, pitch = 46;
  const body =
    gutter(7, y0, pitch) +
    codeLine(64, y0, [[70, C.paper, 0.8], [130], [60, C.dim]]) +
    codeLine(92, y0 + pitch, [[90, C.dim], [150]]) +
    codeLine(92, y0 + 2 * pitch, [[60, C.paper, 0.8], [110], [70]]) +
    rect(84, y0 + 3 * pitch - 12, 290, 38, { rx: 10, fill: C.red, "fill-opacity": 0.12, stroke: C.red, "stroke-width": 3, "stroke-dasharray": "10 8" }) +
    codeLine(92, y0 + 4 * pitch, [[130], [80, C.dim]]) +
    codeLine(92, y0 + 5 * pitch, [[70, C.paper, 0.8], [160]]) +
    codeLine(64, y0 + 6 * pitch, [[40, C.dim]]);
  return lifted(back(-W / 2, -H / 2, W, H, 16), windowFrame(-W / 2, -H / 2, W, H, body)) + warn(W / 2 - 62, -H / 2 + y0 + 3 * pitch + 5, 84);
}

/** One poisoned package reaching three apps: an open box up top, red lines down to three windows. */
export function packageBox() {
  const mini = (x) =>
    g(
      rect(0, 0, 150, 160, { rx: 12, fill: "url(#screen)", stroke: C.red, "stroke-width": 3 }) +
        path("M0 34H150", { stroke: C.red, "stroke-width": 2, "stroke-opacity": 0.7 }) +
        circle(20, 17, 5, { fill: C.red }) +
        circle(38, 17, 5, { fill: C.red, opacity: 0.6 }) +
        rect(20, 56, 110, 12, { rx: 6, fill: C.red, opacity: 0.75 }) +
        rect(20, 84, 80, 12, { rx: 6, fill: C.mute, opacity: 0.6 }) +
        rect(20, 112, 96, 12, { rx: 6, fill: C.mute, opacity: 0.6 }),
      { transform: `translate(${x} 74)` },
    );
  const box =
    poly([[-88, -200], [88, -200], [98, -252], [-98, -252]], { fill: C.soft }) + // back flap
    poly([[-112, -152], [112, -152], [88, -200], [-88, -200]], { fill: C.ink }) + // inside
    poly([[-112, -152], [-88, -200], [-152, -232], [-178, -188]], { fill: C.soft }) +
    poly([[112, -152], [88, -200], [152, -232], [178, -188]], { fill: C.soft }) +
    rect(-112, -152, 224, 124, { rx: 6, fill: "url(#metal)", ...OUT }) +
    rect(-16, -152, 32, 124, { fill: C.line, opacity: 0.45 }) + // tape
    rect(-94, -124, 62, 68, { rx: 6, fill: C.paper, opacity: 0.12 }) +
    bar(-84, -108, 42, { h: 10, opacity: 0.7 }) +
    bar(-84, -88, 30, { h: 10, opacity: 0.7 });
  // The tag: the one thing that was stolen and reused.
  const tag =
    path("M112 -110C128 -104 136 -96 146 -84", { stroke: C.dim, "stroke-width": 2.5, "stroke-linecap": "round" }) +
    at(rect(0, -24, 92, 48, { rx: 10, fill: C.orange }) + circle(16, 0, 6, { fill: C.ink }) + rect(34, -5, 42, 10, { rx: 5, fill: C.ink, opacity: 0.6 }), 140, -84, 28);
  const lines =
    path("M0 -28V20M-170 74V40a20 20 0 0 1 20 -20H150a20 20 0 0 1 20 20V74M0 20V74", { stroke: C.red, "stroke-width": 4, ...ROUND }) +
    [-170, 0, 170].map((x) => path(`M${x - 10} 60L${x} 72L${x + 10} 60`, { stroke: C.red, "stroke-width": 4, ...ROUND })).join("");
  const backs = [-245, -75, 95].map((x) => back(x, 74, 150, 160, 12)).join("");
  return lines + shadow(box + backs) + tag + mini(-245) + mini(-75) + mini(95);
}

/** A cloud-hosted database breached: cloud above a three-disc cylinder, a red open padlock, a coin leaving. */
export function cloudDb() {
  const cloud = subCircle(-130, -130, 60) + subCircle(-30, -172, 78) + subCircle(92, -140, 68) + subRect(-190, -130, 350, 60, 30);
  const ry = 28, top = -70, h = 85;
  const disc = (y) => path(`M-120 ${y}A120 ${ry} 0 0 0 120 ${y}`, { stroke: C.line, "stroke-width": 3 });
  const cyl =
    path(`M-120 ${top}V${top + 3 * h}A120 ${ry} 0 0 0 120 ${top + 3 * h}V${top}Z`, { fill: "url(#metal)", ...OUT }) +
    ellipse(0, top, 120, ry, { fill: C.soft, ...OUT }) +
    disc(top + h) +
    disc(top + 2 * h) +
    [0, 1, 2].map((i) => circle(-92, top + 46 + i * h, 6, { fill: i === 1 ? C.red : C.mute })).join("");
  return at(
    shadow(solid(cloud, C.soft)) +
      shadow(cyl) +
      padlock(0, top + h + 22, 78, { open: true }) +
      path("M118 150C170 146 196 118 214 76", { stroke: C.orange, "stroke-width": 4, "stroke-dasharray": "2 14", "stroke-linecap": "round", opacity: 0.85 }) +
      coin(226, 30, 40) +
      coin(160, 152, 20, { opacity: 0.7 }),
    -22,
    16,
  );
}

/** A cross-chain bridge drained: a suspension bridge from A to B, the deck broken, coins falling through. */
export function bridge() {
  // Height of the cable above x: a curve between the towers (x = ±125, top at -196), a
  // straight back-stay from each tower top down to its anchor at (±265, 24).
  const cableY = (x) => {
    const t = (x + 125) / 250;
    return Math.abs(x) < 125 ? -196 + 2 * t * (1 - t) * 312 : -196 + ((Math.abs(x) - 125) / 140) * 220;
  };
  const hang = (x, to) => path(`M${x} ${n(cableY(x))}V${to}`, { stroke: C.mute, "stroke-width": 2.5, "stroke-linecap": "round" });
  // The two hangers over the gap have nothing left to hold.
  const hangers =
    [-230, -195, -160, -90, -55, 55, 90, 160, 195, 230].map((x) => hang(x, 38)).join("") + hang(-20, -8) + hang(20, 4);
  const cable = path("M-265 24L-125 -196Q0 116 125 -196L265 24", { stroke: C.dim, "stroke-width": 6, ...ROUND });
  const tower = (x) =>
    rect(x - 12, -206, 24, 436, { rx: 6, fill: "url(#metal)", ...OUT }) + rect(x - 20, -214, 40, 16, { rx: 6, fill: C.soft, ...OUT });
  const land = (x, label) =>
    rect(x, 58, 100, 172, { rx: 12, fill: "url(#metal)", ...OUT }) + text(x + 50, 164, label, { size: 48, fill: C.dim, anchor: "middle", weight: 700 });
  // Each half of the deck ends in a torn edge, and sags a little towards the gap.
  const half = (s) =>
    poly([[s * 265, 38], [s * 125, 38], [s * 50, 46], [s * 36, 56], [s * 52, 60], [s * 42, 70], [s * 125, 60], [s * 265, 60]], { fill: C.soft }) +
    path(`M${s * 50} 46L${s * 36} 56L${s * 52} 60L${s * 42} 70`, { stroke: C.red, "stroke-width": 5, ...ROUND });
  return at(
    hangers +
      cable +
      shadow(tower(-125) + tower(125) + land(-265, "A") + land(165, "B") + half(-1) + half(1)) +
      coin(0, 104, 32) +
      coin(-10, 178, 25, { opacity: 0.85 }) +
      coin(8, 236, 19, { opacity: 0.6 }),
    0,
    -14,
  );
}

/** Keys. kind: "mint" (a stolen key turning in a machine that stamps out tokens) or "ring"
 *  (a key ring where one leftover key was never taken back). */
export function keys({ kind = "mint" } = {}) {
  if (kind === "ring") {
    const cx = 0, cy = -132, R = 74, len = 252, bow = 46;
    const hung = (deg, fill, o) => {
      const a = (deg * Math.PI) / 180;
      const px = cx + R * Math.sin(a), py = cy + R * Math.cos(a);
      return g(keyShape(len, bow, fill, o), { transform: `translate(${n(px)} ${n(py)}) rotate(${90 - deg}) translate(${n(bow * 0.42)} 0)` });
    };
    const ring = circle(cx, cy, R, { fill: "none", stroke: C.line, "stroke-width": 17 }) + circle(cx, cy, R, { fill: "none", stroke: "url(#steel)", "stroke-width": 11 });
    const tag =
      path(`M${cx + R - 4} ${cy - 20}C${cx + R + 20} ${cy - 40} ${cx + R + 36} ${cy - 44} ${cx + R + 52} ${cy - 40}`, { stroke: C.dim, "stroke-width": 2.5, "stroke-linecap": "round" }) +
      at(
        rect(0, -27, 132, 54, { rx: 10, fill: C.paper }) + circle(16, 0, 6, { fill: C.ink }) + text(34, 8, "EX-DEV", { size: 22, fill: C.ink, weight: 700 }),
        cx + R + 42,
        cy - 42,
        10,
      );
    return shadow(hung(-40, C.soft) + hung(40, C.soft)) + shadow(hung(0, C.orange)) + ring + tag;
  }

  // "mint"
  const token = (x, y) =>
    circle(x, y, 26, { fill: C.mute, ...OUT }) + circle(x, y, 15, { fill: "none", stroke: C.soft, "stroke-width": 3 });
  const machine =
    panel(-40, -235, 290, 240, { rx: 18 }) +
    bar(128, -120, 98, { h: 10, fill: C.line, opacity: 1 }) +
    bar(128, -98, 98, { h: 10, fill: C.line, opacity: 1 }) +
    bar(128, -76, 98, { h: 10, fill: C.line, opacity: 1 }) +
    // The press: a ram and a die over the belt.
    rect(128, 5, 34, 26, { fill: C.soft, ...OUT }) +
    rect(104, 28, 82, 22, { rx: 6, fill: "url(#steel)", ...OUT });
  const belt =
    rect(-250, 106, 500, 30, { rx: 15, fill: C.deep, ...OUT }) +
    [-235, -141, -47, 47, 141, 235].map((x) => circle(x, 121, 7, { fill: C.line })).join("");
  const key = at(keyShape(236, 52, "url(#steel)"), -196, -110);
  const lock = circle(46, -110, 46, { fill: C.deep, ...OUT }) + circle(46, -110, 30, { fill: "none", stroke: C.line, "stroke-width": 3 }) + rect(34, -116, 26, 12, { rx: 4, fill: C.ink });
  const display = rect(128, -200, 98, 56, { rx: 8, fill: "url(#screen)", stroke: C.line, "stroke-width": 2 }) + rect(140, -177, 54, 10, { rx: 5, fill: C.orange });
  // The key is being turned: an arrow over its bow.
  const turn =
    path("M-253.3 -150.2A70 70 0 0 1 -138.7 -150.2", { stroke: C.orange, "stroke-width": 7, ...ROUND }) +
    path("M-164 -161L-138.7 -150.2L-140 -178", { stroke: C.orange, "stroke-width": 7, ...ROUND });
  const tokens = [145, 80, 15, -50, -115, -180].map((x) => token(x, 79)).join("");
  // One shadow for the lot: on their own the key and the belt are too flat for the filter's margin.
  return at(shadow(machine + key + belt + tokens) + display + lock + turn, 0, 48);
}

/** Stolen funds frozen: three coins caught inside a block of ice, a snowflake above. */
export function freeze() {
  const front = [[-230, -100], [150, -100], [150, 240], [-230, 240]];
  const top = [[-230, -100], [150, -100], [225, -165], [-155, -165]];
  const side = [[150, -100], [225, -165], [225, 175], [150, 240]];
  const hull = [[-230, -100], [-155, -165], [225, -165], [225, 175], [150, 240], [-230, 240]];
  const edge = { stroke: C.paper, "stroke-opacity": 0.8, "stroke-width": 3 };
  const facet = (pts, op) => poly(pts, { fill: C.paper, "fill-opacity": op, stroke: "none" });
  const arm = path("M0 0V-44M0 -24L-13 -37M0 -24L13 -37", { stroke: C.paper, "stroke-width": 5.5, ...ROUND });
  const flake = at([0, 60, 120, 180, 240, 300].map((d) => g(arm, { transform: `rotate(${d})` })).join(""), -3, -216);
  const block =
    shadow(poly(hull, { fill: C.deep, stroke: "none" })) +
    at(coin(0, 0, 56), -128, 18, -14) +
    at(coin(0, 0, 56), 46, 50, 12) +
    at(coin(0, 0, 56), -52, 154, 24) +
    // The ice: translucent faces over the coins, lighter on top, cut into facets like a
    // block that has been chipped square.
    poly(front, { fill: C.dim, "fill-opacity": 0.24, ...edge }) +
    poly(top, { fill: C.paper, "fill-opacity": 0.38, ...edge }) +
    poly(side, { fill: C.dim, "fill-opacity": 0.1, ...edge }) +
    facet([[-230, -100], [-96, -100], [-230, 50]], 0.16) +
    facet([[-230, 240], [-230, 150], [-150, 240]], 0.1) +
    facet([[150, 240], [150, 80], [10, 240]], 0.12) +
    facet([[150, -100], [150, -10], [70, -100]], 0.08) +
    facet([[150, -100], [225, -165], [225, -60]], 0.1) +
    // Bevel: the inner edges of a thick block.
    path("M-230 -100L-204 -74H124L150 -100M124 -74V214L150 240M124 214H-204L-230 240M-204 214V-74", {
      stroke: C.paper,
      "stroke-opacity": 0.3,
      "stroke-width": 2.5,
      "stroke-linejoin": "round",
    }) +
    path("M-192 -8L-148 -60M-192 34L-116 -58", { stroke: C.paper, "stroke-opacity": 0.65, "stroke-width": 7, "stroke-linecap": "round" }) +
    path("M84 196L110 166", { stroke: C.paper, "stroke-opacity": 0.5, "stroke-width": 6, "stroke-linecap": "round" });
  return at(block, 0, 10) + flake;
}

/** A vault. kind: "open" (door open, nothing inside, one coin rolling out) or "padlock"
 *  (a padlock hanging open: the lock that was never locked). */
export function vault({ kind = "open" } = {}) {
  if (kind === "padlock") {
    const shackle = "M76 30V-120A76 76 0 0 0 -76 -120V-52";
    const lock =
      path(shackle, { stroke: C.line, "stroke-width": 42, "stroke-linecap": "round" }) +
      path(shackle, { stroke: "url(#steel)", "stroke-width": 36, "stroke-linecap": "round" }) +
      rect(-128, 0, 256, 214, { rx: 28, fill: "url(#metal)", ...OUT }) +
      rect(-128, 0, 256, 34, { rx: 17, fill: C.soft, opacity: 0.7 }) +
      circle(0, 92, 24, { fill: C.ink }) +
      rect(-9, 96, 18, 58, { rx: 7, fill: C.ink });
    const hasp = rect(-64, -250, 128, 46, { rx: 12, fill: C.soft, ...OUT }) + screw(-40, -227) + screw(40, -227);
    const staple = path("M-22 -222V-186a22 22 0 0 0 44 0V-222", { stroke: C.dim, "stroke-width": 10, "stroke-linecap": "round" });
    // The tag hangs off the shackle and droops across the corner of the body.
    const tag =
      path("M96 -102C100 -90 110 -82 126 -78", { stroke: C.dim, "stroke-width": 2.5, "stroke-linecap": "round" }) +
      at(
        rect(0, -33, 176, 66, { rx: 12, fill: C.paper }) +
          circle(18, 0, 7, { fill: C.ink }) +
          text(38, 10, "LOCKED", { size: 28, fill: C.ink, weight: 700 }) +
          path("M32 14L162 -14", { stroke: C.red, "stroke-width": 6, "stroke-linecap": "round" }),
        108,
        -84,
        22,
      );
    return at(hasp + shadow(lock) + staple + tag, -28, 0);
  }

  // "open"
  const cx = 70, cy = -25;
  const wall =
    rect(-110, -225, 360, 400, { rx: 22, fill: "url(#metal)", ...OUT }) +
    circle(cx, cy, 150, { fill: C.soft, ...OUT }) +
    circle(cx, cy, 128, { fill: C.ink, ...OUT }) +
    circle(cx, cy, 84, { fill: "none", stroke: C.soft, "stroke-width": 3 }) +
    path(`M${cx - 119} ${cy - 46}H${cx + 119}M${cx - 119} ${cy + 46}H${cx + 119}`, { stroke: C.soft, "stroke-width": 3 });
  const door =
    ellipse(-186, cy, 72, 158, { fill: C.deep, ...OUT }) +
    ellipse(-170, cy, 72, 158, { fill: "url(#metal)", ...OUT }) +
    ellipse(-170, cy, 50, 120, { fill: C.soft, ...OUT }) +
    ellipse(-170, cy, 22, 48, { fill: "none", stroke: C.dim, "stroke-width": 5 }) +
    path(`M-170 ${cy - 48}V${cy + 48}M-192 ${cy}H-148`, { stroke: C.dim, "stroke-width": 5, "stroke-linecap": "round" }) +
    circle(-170, cy, 8, { fill: C.dim });
  const hinge = (y) => rect(-108, y, 44, 28, { rx: 7, fill: C.soft, ...OUT });
  return (
    shadow(wall) +
    shadow(door + hinge(cy - 92) + hinge(cy + 64)) +
    path("M-250 247H250", { stroke: C.line, "stroke-width": 2 }) +
    path("M46 190H84M30 207H76M46 224H84", { stroke: C.orange, "stroke-width": 5, "stroke-linecap": "round", opacity: 0.7 }) +
    coin(134, 207, 40)
  );
}

/** A metal seed-phrase backup. kind: "plate" (a steel plate that survives fire) or
 *  "extra-word" (24 word slots and a 25th, set apart: the passphrase). */
export function steelPlate({ kind = "plate" } = {}) {
  if (kind === "extra-word") {
    const extra =
      rect(-170, 126, 340, 110, { rx: 18, fill: C.deep, stroke: C.orange, "stroke-width": 4 }) +
      rect(-146, 150, 196, 62, { rx: 12, fill: C.orange }) +
      rect(-116, 174, 120, 14, { rx: 7, fill: C.ink, opacity: 0.6 }) +
      padlock(110, 162, 60, { fill: C.orange });
    return (
      shadow(steelGrid(-240, -240, 480, 300, 6, 4, 62, 44, 12, 16) + extra) +
      path("M0 76V112M-18 94H18", { stroke: C.dim, "stroke-width": 6, "stroke-linecap": "round" })
    );
  }
  return (
    flame(-118, 250, 0.72) +
    flame(118, 250, 0.72) +
    flame(0, 252, 1.05) +
    shadow(steelGrid(-225, -235, 450, 300, 4, 3, 84, 40, 16, 22) + screw(-203, -213) + screw(203, -213) + screw(-203, 43) + screw(203, 43)) +
    check(214, 60, 40)
  );
}

/** A hardware wallet in an opened retail box, its security seal cut: a device that arrived already opened. */
export function hardwareBox() {
  const lid =
    poly([[-205, -80], [205, -80], [188, -250], [-188, -250]], { fill: C.soft }) +
    poly([[-181, -98], [181, -98], [168, -232], [-168, -232]], { fill: C.deep, "stroke-width": 2 });
  const tray =
    poly([[-205, -80], [205, -80], [240, 40], [-240, 40]], { fill: C.ink }) +
    poly([[-186, -66], [186, -66], [212, 24], [-212, 24]], { fill: C.deep, "stroke-width": 2 }) +
    stick(0, -20, 290, 68) +
    rect(-240, 40, 480, 126, { rx: 8, fill: "url(#metal)", ...OUT }) +
    bar(-210, 124, 90, { opacity: 0.5 }) +
    bar(120, 124, 90, { opacity: 0.5 });
  // The seal, in two torn halves: one left on the lid, one on the front of the box.
  const seal =
    path("M-44 106V44l11 -12l11 9l11 -13l11 11l11 -9l11 12l11 -11l11 13V106a10 10 0 0 1 -10 10H-34a10 10 0 0 1 -10 -10Z", { fill: C.red }) +
    path("M-44 -250V-206l11 9l11 -10l11 11l11 -9l11 10l11 -11l11 9l11 -9V-250Z", { fill: C.red }) +
    // The two halves of the seal's ring no longer meet.
    path("M-18 56a18 18 0 0 0 36 0M-18 -214a18 18 0 0 1 36 0", { stroke: C.paper, "stroke-width": 4, "stroke-opacity": 0.85, "stroke-linecap": "round" });
  return at(shadow(lid) + shadow(tray) + seal + warn(204, -196, 92), 0, 38);
}

/** Trust the device screen: a laptop showing one address (red cross) beside a hardware wallet showing another (green check). */
export function deviceCompare() {
  const addr = (x, y, size, tail, tailFill) =>
    `<text x="${x}" y="${y}" font-family="${MONO}" font-size="${size}" font-weight="700" text-anchor="middle">` +
    `<tspan fill="${C.paper}">bc1q…</tspan><tspan fill="${tailFill}">${tail}</tspan></text>`;
  const laptop =
    rect(-262, -122, 262, 186, { rx: 14, fill: "url(#metal)", ...OUT }) +
    rect(-249, -109, 236, 160, { rx: 6, fill: "url(#screen)" }) +
    bar(-229, -84, 70, { h: 10, opacity: 0.6 }) +
    rect(-229, -52, 196, 52, { rx: 10, fill: C.red, "fill-opacity": 0.14, stroke: C.red, "stroke-width": 2.5 }) +
    addr(-131, -17, 25, "9d2k", C.red) +
    bar(-229, 20, 120, { h: 10, opacity: 0.45 }) +
    rect(-268, 64, 274, 22, { rx: 9, fill: C.soft, ...OUT }) +
    rect(-161, 64, 60, 8, { rx: 4, fill: C.line });
  const device =
    rect(56, -196, 172, 392, { rx: 40, fill: "url(#metal)", ...OUT }) +
    rect(74, -164, 136, 152, { rx: 12, fill: "url(#screen)", stroke: C.line, "stroke-width": 2 }) +
    bar(92, -138, 56, { h: 10, opacity: 0.6 }) +
    rect(84, -108, 116, 46, { rx: 10, fill: C.green, "fill-opacity": 0.14, stroke: C.green, "stroke-width": 2.5 }) +
    addr(142, -78, 19, "7x4f", C.green) +
    bar(92, -42, 80, { h: 10, opacity: 0.45 }) +
    circle(108, 50, 22, { fill: C.soft, ...OUT }) +
    circle(176, 50, 22, { fill: C.soft, ...OUT }) +
    bar(112, 140, 60, { h: 10, fill: C.line, opacity: 1 });
  // The cable between them: the device is plugged into the laptop it should not trust.
  const cable = path("M6 75H22a16 16 0 0 1 16 16V224a16 16 0 0 0 16 16H126a16 16 0 0 0 16 -16V196", { stroke: C.line, "stroke-width": 5, ...ROUND });
  return (
    cable +
    lifted(back(-262, -122, 262, 186, 14) + back(-268, 64, 274, 22, 9), laptop) +
    lifted(back(56, -196, 172, 392, 40), device) +
    cross(-8, -122, 32) +
    check(222, -190, 32)
  );
}

/** One signature empties the wallet: a permit with an orange signature, a pen, and coins slipping off the page. */
export function signature() {
  const page =
    panel(-205, -250, 340, 392, { rx: 16 }) +
    text(-177, -202, "PERMIT", { size: 22, fill: C.dim, spacing: "0.16em" }) +
    path("M-177 -182H107", { stroke: C.line, "stroke-width": 2 }) +
    bar(-177, -156, 284, { opacity: 0.55 }) +
    bar(-177, -130, 250, { opacity: 0.55 }) +
    bar(-177, -104, 284, { opacity: 0.55 }) +
    bar(-177, -78, 170, { opacity: 0.55 }) +
    // The line everything hangs on.
    path("M-177 66H107", { stroke: C.mute, "stroke-width": 2.5, "stroke-linecap": "round" }) +
    path("M-177 34l14 14M-163 34l-14 14", { stroke: C.mute, "stroke-width": 3, "stroke-linecap": "round" });
  const squiggle = path("M-140 44c14 -58 44 -62 36 -12c-6 34 -30 30 -12 -8c18 -38 44 -36 46 -2c2 18 14 16 28 -8c14 -22 28 -20 32 0c4 16 22 12 50 -14", {
    stroke: C.orange,
    "stroke-width": 7,
    ...ROUND,
  });
  // The pen: nib on the end of the signature, barrel up and to the right.
  const pen = at(
    rect(58, -19, 160, 38, { rx: 10, fill: "url(#metal)", ...OUT }) +
      rect(44, -19, 20, 38, { rx: 4, fill: C.soft, ...OUT }) +
      poly([[0, 0], [46, -17], [46, 17]], { fill: "url(#steel)" }) +
      path("M10 0H38", { stroke: C.line, "stroke-width": 2.5, "stroke-linecap": "round" }),
    40,
    0,
    -52,
  );
  return (
    shadow(page) +
    squiggle +
    shadow(pen) +
    coin(-140, 142, 32) +
    coin(-62, 162, 30, { opacity: 0.92 }) +
    coin(14, 196, 28, { opacity: 0.8 }) +
    coin(86, 238, 25, { opacity: 0.62 })
  );
}
