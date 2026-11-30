/**
 * The potato Easter egg's zoom (egg-potato.js). Brian said yes on 2026-11-29.
 * The potato on the counter is small. This picture is that same potato, drawn large, so it reads as a potato,
 * with Squatch (the game's own close-up drawing) beside it. He thinks "Hello, me?" in the game's thought cloud,
 * and the cloud sits over him. No glow, no ring, no extra words.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { EGG_LINES } from "./egg-lines.js";

/** The counter potato's size (egg-potato.js POTATO uses these). */
export const POTATO_SIZE = Object.freeze({ w: 24, h: 15 });
const THOUGHT_TEXT = Object.freeze({ size: 28, weight: 800, color: "#1e2430", pad: 10 });

/** The potato, at `scale` (1 is the counter potato). Same oval, patch and dents. */
export function drawPotato(ctx, x, y, scale = 1) {
  const P = POTATO_SIZE;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, P.w / 2, P.h / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#c9945a";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#1e2430";
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-3, -2.5, 4.5, 2, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = "#dfb07c";
  ctx.fill();
  for (const [dx, dy] of [
    [3.5, 0.5],
    [-2, 2.6],
    [5.5, -2.2],
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 0.9, 0, Math.PI * 2);
    ctx.fillStyle = "#7a4a22";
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
