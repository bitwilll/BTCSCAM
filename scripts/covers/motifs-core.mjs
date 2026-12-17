// Motifs: one small illustration per kind of story. Each returns SVG drawn around
// (0, 0) and stays inside x, y ∈ [-270, 270]. See kit.mjs.
import { C, MONO, bar, check, circle, coin, cross, g, panel, path, phone, rect, shadow, text, warn } from "./kit.mjs";

/** Price or value chart. kind: "crash" | "cliff" | "spike" (up, then straight back down) | "rise". */
export function chart({ kind = "crash" } = {}) {
  const lines = {
    crash: "M-210 -120L-140 -150L-80 -100L-20 -135L30 -90L70 60L120 110L170 150L210 168",
    spike: "M-210 150L-150 140L-100 120L-55 40L-10 -150L20 -120L40 90L95 135L150 150L210 158",
    rise: "M-210 150L-150 120L-95 130L-40 70L15 85L70 10L125 -40L170 -110L210 -150",
    // "cliff": holds high, then falls almost straight down.
    cliff: "M-210 -110L-150 -150L-100 -128L-50 -160L0 -140L40 -150L62 120L110 150L160 160L210 166",
  };
  const d = lines[kind];
  const stroke = kind === "rise" ? C.orange : C.red;
  const grid = [-150, -50, 50, 150]
    .map((y) => path(`M-230 ${y}H230`, { stroke: C.line, "stroke-width": 1.5, "stroke-dasharray": "4 10" }))
    .join("");
  const end = d.match(/L(-?\d+) (-?\d+)$/);
  return (
    shadow(panel(-250, -220, 500, 440)) +
    grid +
    path(`${d}L210 200L-210 200Z`, { fill: stroke, opacity: 0.12, stroke: "none" }) +
    path(d, { stroke, "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round" }) +
    circle(Number(end[1]), Number(end[2]), 13, { fill: stroke, stroke: C.ink, "stroke-width": 4 }) +
    (kind === "spike" ? coin(-10, -150, 30) : "")
  );
}

/** A signing device. shows: "ok" (what you see is what you sign), "blind" (nothing
 *  readable to check), "lie" (the screen says one thing, the transaction another). */
export function signingDevice({ shows = "lie" } = {}) {
  const w = 300, h = 470, sw = w - 36;
  const row = (y, fill, wide) => rect(24, y, wide, 14, { rx: 7, fill, opacity: 0.85 });
  let screen = text(sw / 2, 66, "CONFIRM", { size: 20, fill: C.mute, anchor: "middle", spacing: "0.16em" });
  if (shows === "blind") {
    screen +=
      rect(24, 96, sw - 48, 150, { rx: 10, fill: C.deep, stroke: C.line, "stroke-width": 2, "stroke-dasharray": "8 8" }) +
      text(sw / 2, 164, "0x8f3a…", { size: 26, fill: C.mute, anchor: "middle" }) +
      text(sw / 2, 204, "data hidden", { size: 20, fill: C.mute, anchor: "middle" });
  } else {
    screen +=
      text(24, 124, "TO", { size: 16, fill: C.mute, spacing: "0.14em" }) +
      row(138, C.paper, sw - 90) +
      text(24, 196, "AMOUNT", { size: 16, fill: C.mute, spacing: "0.14em" }) +
      row(210, C.paper, sw - 150) +
      row(240, C.mute, sw - 110);
  }
  screen +=
    rect(24, h - 40 - 96, sw - 48, 56, { rx: 12, fill: C.orange }) +
    text(sw / 2, h - 40 - 60, "SIGN", { size: 22, fill: C.ink, anchor: "middle", spacing: "0.16em", weight: 700 });

  let aside = "";
  if (shows === "lie") {
    // What the transaction really does, drawn as a second slip behind the device.
    aside = shadow(
      g(
        rect(0, 0, 230, 190, { rx: 12, fill: C.deep, stroke: C.red, "stroke-width": 3 }) +
          text(22, 40, "ACTUALLY SENT", { size: 16, fill: C.red, spacing: "0.12em" }) +
          rect(22, 60, 150, 14, { rx: 7, fill: C.red, opacity: 0.9 }) +
          rect(22, 92, 186, 14, { rx: 7, fill: C.red, opacity: 0.6 }) +
          rect(22, 124, 120, 14, { rx: 7, fill: C.red, opacity: 0.6 }),
        { transform: "translate(40 -40) rotate(6)" },
      ),
    );
  }
  const badge = shows === "ok" ? check(150, -200, 40) : shows === "blind" ? warn(150, -196, 86, { fill: C.orange }) : warn(240, -110, 86);
  return aside + shadow(phone(shows === "lie" ? -90 : 0, 10, w, h, screen, { rotate: shows === "lie" ? -5 : 0 })) + badge;
}

/** A wallet with coins leaving it. state: "drain" | "hot" (a hot wallet) | "off" (the kit has shut down).
 *  tag: a short word on a paper tag hanging from it. */
export function walletDrain({ state = "drain", tag } = {}) {
  const wallet =
    rect(-200, -60, 330, 250, { rx: 26, fill: "url(#metal)", stroke: C.line, "stroke-width": 3 }) +
    path("M-200 -10V-70a34 34 0 0 1 34 -34H70a34 34 0 0 1 34 34v10", { stroke: C.line, "stroke-width": 3, fill: C.soft }) +
    rect(40, 30, 110, 76, { rx: 16, fill: C.deep, stroke: C.line, "stroke-width": 3 }) +
    circle(78, 68, 13, { fill: state === "off" ? C.mute : C.orange });
  const coins =
    state === "off"
      ? coin(-70, 70, 44, { fill: C.line, mark: C.paper, opacity: 0.6 })
      : coin(60, -150, 40) + coin(150, -215, 30, { opacity: 0.8 }) + coin(215, -250, 20, { opacity: 0.55 });
  const flow =
    state === "off"
      ? ""
      : path("M-20 -100C0 -170 80 -210 230 -262", { stroke: C.orange, "stroke-width": 4, "stroke-dasharray": "2 14", "stroke-linecap": "round", opacity: 0.8 });
  // "hot": a hot wallet (one kept online). The flame marks it.
  const flame =
    state === "hot"
      ? path("M-70 60c-36 -34 -10 -66 6 -92c8 30 30 34 30 62c0 26 -20 40 -36 30Z", { fill: C.ember, stroke: "none" }) +
        path("M-66 62c-16 -16 -4 -32 4 -44c4 16 14 18 14 32c0 12 -10 18 -18 12Z", { fill: C.orange, stroke: "none" })
      : "";
  const badge = state === "off" ? cross(170, -150, 46, { fill: C.soft }) : warn(-190, -150, 84);
  // An optional paper tag on a string: what the kit is sold as ("FOR RENT", "30%").
  const label = tag
    ? path("M-196 -40C-232 -6 -246 40 -238 84", { stroke: C.dim, "stroke-width": 3, "stroke-linecap": "round" }) +
      circle(-196, -40, 7, { fill: C.dim }) +
      g(
        rect(-88, -32, 176, 64, { rx: 9, fill: C.paper }) +
          circle(-66, 0, 7, { fill: C.ink }) +
          text(12, 10, tag, { size: 28, fill: C.ink, anchor: "middle", weight: 700, spacing: "0.06em" }),
        { transform: "translate(-196 122) rotate(-7)" },
      )
    : "";
  return flow + shadow(wallet) + flame + label + coins + badge;
}

/** Bars standing in for lines of text inside a panel: a tiny document. */
export function note(x, y, w, rows = 3) {
  let out = "";
  for (let i = 0; i < rows; i++) out += bar(x, y + i * 26, i === rows - 1 ? w * 0.6 : w, { opacity: 0.55 });
  return out;
}

export { MONO };
