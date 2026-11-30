/**
 * The potato Easter egg's zoom (egg-potato.js). Brian said yes on 2026-11-29.
 * The potato on the counter is small. This picture is that same potato, drawn large. Brian's reference,
 * brought closer (2026-11-29): a fuller golden oval, tilted, a thinner dark brown outline, a pale highlight,
 * a darker band on the lower right, a few short dashes, and one eye dimple. No sprouts, no face, no dish.
 * with Squatch (the game's own close-up drawing) beside it. He thinks "Hello, me?" in the game's thought cloud,
 * and the cloud sits over him. No glow, no ring, no extra words.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { EGG_LINES } from "./egg-lines.js";

/** The counter potato's size (egg-potato.js POTATO uses these). */
export const POTATO_SIZE = Object.freeze({ w: 24, h: 15 });
/** Brian's reference colors: golden top, middle, shaded underside, and the dark brown line. */
export const POTATO_COLORS = Object.freeze({ top: "#F2C24E", mid: "#E0A93A", shade: "#A8742A", line: "#3B2412", highlight: "#FFF4D4" });
/** Left end lower, about 25 degrees. */
const POTATO_TILT = (-25 * Math.PI) / 180;
/** Half the previous rim (1.7), so it no longer reads as a peanut shell. */
export const POTATO_LINE = 0.85;
// A fuller oval, a little wider at the right, edge only gently uneven. The same points every time.
const POTATO_OVAL = Object.freeze([
  [-10.4, 0.2],
  [-8.6, -4.8],
  [-3.4, -6.8],
  [2.4, -7],
  [8, -6.2],
  [12.4, -1.2],
  [11.6, 4.4],
  [6.2, 6.8],
  [0, 7],
  [-6.2, 5.4],
]);
// Six or seven short, mostly straight dashes. Two sit as a tiny pair.
const POTATO_MARKS = Object.freeze([
  [-2.2, -2.2, -0.4, -2.5],
  [-1.6, -0.8, 0.2, -1.1],
  [3.4, -1.6, 5.2, -2.2],
  [4.2, 0.2, 6, -0.2],
  [-4.6, 1.8, -2.8, 2.2],
  [1.4, 2.6, 3.2, 2.2],
  [7.2, 1.4, 8.8, 0.6],
]);
export const POTATO_MARK_COUNT = POTATO_MARKS.length;
const POTATO_SPECKS = Object.freeze([
  [2.2, 0.4],
  [5.6, 2.4],
  [-3.4, -0.6],
]);
const THOUGHT_TEXT = Object.freeze({ size: 28, weight: 800, color: "#1e2430", pad: 10 });

const tilt = (x, y) => ({ x: x * Math.cos(POTATO_TILT) - y * Math.sin(POTATO_TILT), y: x * Math.sin(POTATO_TILT) + y * Math.cos(POTATO_TILT) });

function potatoPath(ctx) {
  const r = POTATO_OVAL.map(([x, y]) => tilt(x, y)),
    n = r.length,
    mid = (i) => ({ x: (r[i].x + r[(i + 1) % n].x) / 2, y: (r[i].y + r[(i + 1) % n].y) / 2 }),
    m0 = mid(n - 1);
  ctx.beginPath();
  ctx.moveTo(m0.x, m0.y);
  for (let i = 0; i < n; i++) ctx.quadraticCurveTo(r[i].x, r[i].y, mid(i).x, mid(i).y);
  ctx.closePath();
}

/**
 * The potato, at `scale` (1 is the one on the counter; the zoom uses the same drawing, larger).
 * Fuller golden oval, thinner dark brown outline, pale highlight, a darker lower-right band,
 * a few short dashes, and one eye dimple. No sprouts, no face, no dish.
 */
export function drawPotato(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const shade = ctx.createLinearGradient(-10, -8, 11, 7);
  shade.addColorStop(0, POTATO_COLORS.top);
  shade.addColorStop(0.55, POTATO_COLORS.mid);
  shade.addColorStop(1, POTATO_COLORS.shade);
  potatoPath(ctx);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const hi = tilt(-4.2, -3.4);
  ctx.beginPath();
  ctx.ellipse(hi.x, hi.y, 4.6, 2.6, POTATO_TILT, 0, Math.PI * 2);
  ctx.fillStyle = POTATO_COLORS.highlight;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  const band = tilt(6.2, 3.2);
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(band.x, band.y, 7.2, 2.4, POTATO_TILT + 0.4, 0, Math.PI * 2);
  ctx.fillStyle = POTATO_COLORS.shade;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = POTATO_COLORS.line;
  ctx.lineWidth = POTATO_LINE;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  potatoPath(ctx);
  ctx.stroke();
  ctx.lineWidth = 0.36;
  for (const [x0, y0, x1, y1] of POTATO_MARKS) {
    const a = tilt(x0, y0),
      b = tilt(x1, y1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // One eye dimple near the left end: a small darker oval and a short curve. Not a face.
  const eye = tilt(-6.4, 0.6);
  ctx.beginPath();
  ctx.ellipse(eye.x, eye.y, 1.15, 0.7, POTATO_TILT, 0, Math.PI * 2);
  ctx.fillStyle = "#C48A32";
  ctx.fill();
  const e0 = tilt(-7.1, 0.15),
    e1 = tilt(-6.2, -0.15),
    e2 = tilt(-5.5, 0.55);
  ctx.beginPath();
  ctx.moveTo(e0.x, e0.y);
  ctx.quadraticCurveTo(e1.x, e1.y, e2.x, e2.y);
  ctx.stroke();
  ctx.fillStyle = POTATO_COLORS.line;
  for (const [sx, sy] of POTATO_SPECKS) {
    const p = tilt(sx, sy);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

let zoomThought = null;
/** Tests: the thought the zoom last drew, or null. */
export function potatoZoomThought() {
  return zoomThought;
}
/** The zoom is over: drop the thought it was showing. */
export function clearPotatoZoom() {
  zoomThought = null;
}

function potatoZoom(ctx, t, engine) {
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, 960, 640);
  drawPotato(ctx, 680, 300, 14);
  const sq = drawSquatchArt(ctx, 250, 560, 5.5, { line: 4, shadow: true });
  const line = EGG_LINES.potato[0];
  const head = sq && sq.box ? { x: (sq.box.x0 + sq.box.x1) / 2, y: sq.box.y0 } : { x: 250, y: 280 };
  let thought = null;
  if (engine && engine.text) {
    ctx.save();
    ctx.font = `${THOUGHT_TEXT.weight} ${THOUGHT_TEXT.size}px system-ui, -apple-system, sans-serif`;
    const w = Math.ceil(ctx.measureText(line.text).width) + THOUGHT_TEXT.pad * 2;
    ctx.restore();
    const th = drawThoughtCloud(ctx, head, 1, { w, h: THOUGHT_TEXT.size + THOUGHT_TEXT.pad }, (c, cx, cy) => engine.text(line.text, cx, cy, THOUGHT_TEXT.size, THOUGHT_TEXT.color, "center", THOUGHT_TEXT.weight));
    thought = { text: line.text, kind: "thought-cloud", tag: false, box: th.box, oval: th.oval, trail: th.trail, head: th.head };
  }
  zoomThought = thought;
  return { pic: "potato", zoom: true, squatch: !!sq, line: line.text, thought };
}

/** The one zoom picture (cutaway.js, id "eggpotato"). It has his thought, so it waits for NEXT. */
export const EGG_POTATO_PANELS = Object.freeze([potatoZoom]);
