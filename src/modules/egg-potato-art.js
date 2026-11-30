/**
 * The potato Easter egg's zoom (egg-potato.js). Brian said yes on 2026-11-29.
 * The potato on the counter is small. This picture is that same potato, drawn large. Brian's reference
 * (2026-11-29): a smooth golden bean, tilted, with a dark brown outline, a pale highlight, and short skin marks.
 * No sprouts, no dot eyes, no dish, no face.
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
// A smooth bean: one gentle dip on the top edge, no corners. The same points every time.
const POTATO_BEAN = Object.freeze([
  [-11, 1.1],
  [-7.2, -4.4],
  [-2.2, -6.2],
  [2.4, -4.6],
  [7.4, -6.3],
  [11.3, -0.6],
  [9.6, 4.5],
  [3.4, 6.3],
  [-3.2, 5.5],
  [-8.6, 4],
]);
// Short curved skin marks, in the bean's own space (before the tilt).
const POTATO_MARKS = Object.freeze([
  [-6.2, -1.6, -4.6, -2.6, -3.4, -1.2],
  [-1.2, -2.4, 0.2, -3.2, 1.4, -1.8],
  [3.2, -2.2, 4.6, -3.1, 5.8, -1.6],
  [-7.4, 0.8, -5.8, 0.1, -4.4, 1.2],
  [-2.6, 1.4, -1.2, 0.6, 0.2, 1.6],
  [2.2, 1.2, 3.6, 0.4, 5, 1.4],
  [6.2, 0.2, 7.4, -0.6, 8.2, 0.6],
  [-4.8, 2.6, -3.4, 2, -2, 2.8],
  [0.8, 3, 2.2, 2.3, 3.6, 3.2],
  [4.4, 2.4, 5.6, 1.8, 6.8, 2.6],
]);
const POTATO_SPECKS = Object.freeze([
  [-5.2, 1.6],
  [1.2, -0.4],
  [6.4, -1.2],
  [-0.6, 2.4],
]);
const THOUGHT_TEXT = Object.freeze({ size: 28, weight: 800, color: "#1e2430", pad: 10 });

const tilt = (x, y) => ({ x: x * Math.cos(POTATO_TILT) - y * Math.sin(POTATO_TILT), y: x * Math.sin(POTATO_TILT) + y * Math.cos(POTATO_TILT) });

function potatoPath(ctx) {
  const r = POTATO_BEAN.map(([x, y]) => tilt(x, y)),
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
 * Golden bean, thick dark brown outline, pale highlight, short skin marks. No sprouts, no eyes, no dish.
 */
export function drawPotato(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const shade = ctx.createLinearGradient(-8, -9, 10, 8);
  shade.addColorStop(0, POTATO_COLORS.top);
  shade.addColorStop(0.48, POTATO_COLORS.mid);
  shade.addColorStop(1, POTATO_COLORS.shade);
  potatoPath(ctx);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const hi = tilt(-5.5, -3.2);
  ctx.beginPath();
  ctx.ellipse(hi.x, hi.y, 3.4, 1.8, POTATO_TILT, 0, Math.PI * 2);
  ctx.fillStyle = POTATO_COLORS.highlight;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = POTATO_COLORS.line;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  potatoPath(ctx);
  ctx.stroke();
  ctx.lineWidth = 0.42;
  for (const [x0, y0, cx, cy, x1, y1] of POTATO_MARKS) {
    const a = tilt(x0, y0),
      b = tilt(cx, cy),
      c = tilt(x1, y1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(b.x, b.y, c.x, c.y);
    ctx.stroke();
  }
  ctx.fillStyle = POTATO_COLORS.line;
  for (const [sx, sy] of POTATO_SPECKS) {
    const p = tilt(sx, sy);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 0.2, 0, Math.PI * 2);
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
