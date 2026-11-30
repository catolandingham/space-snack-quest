/**
 * The potato Easter egg's zoom (egg-potato.js). Brian said yes on 2026-11-29.
 * The potato on the counter is small. This picture is that same potato, drawn large. Brian 2026-11-29: no dark dish;
 * a lumpy potato-brown oval, a few dark eyes, two tiny pale sprouts. It reads as a potato,
 * with Squatch (the game's own close-up drawing) beside it. He thinks "Hello, me?" in the game's thought cloud,
 * and the cloud sits over him. No glow, no ring, no extra words.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { EGG_LINES } from "./egg-lines.js";

/** The counter potato's size (egg-potato.js POTATO uses these). */
export const POTATO_SIZE = Object.freeze({ w: 24, h: 15 });
/** Potato brown, the eye spots, and the pale sprouts. No dark rim: that rim read as a dish (Brian 2026-11-29). */
export const POTATO_COLORS = Object.freeze({ brown: "#b56b32", eye: "#5c3318", sprout: "#d7e2c2" });
// Fixed lumps so the potato is the same shape every time it is drawn.
const POTATO_LUMPS = Object.freeze([1.06, 0.94, 1.08, 0.93, 1.1, 0.92, 1.05, 0.96, 1.09, 0.94, 1.07, 0.91]);
const THOUGHT_TEXT = Object.freeze({ size: 28, weight: 800, color: "#1e2430", pad: 10 });

/**
 * The potato, at `scale` (1 is the one on the counter; the zoom uses the same drawing, larger).
 * A lumpy oval, a few dark eyes, two tiny pale sprouts. No outline.
 */
export function drawPotato(ctx, x, y, scale = 1) {
  const P = POTATO_SIZE,
    rx = P.w / 2,
    ry = P.h / 2,
    n = POTATO_LUMPS.length;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.12);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      k = POTATO_LUMPS[i],
      px = Math.cos(a) * rx * k,
      py = Math.sin(a) * ry * (0.92 + 0.1 * POTATO_LUMPS[(i + 5) % n]);
    if (i === 0) ctx.moveTo(px, py);
    else {
      const a0 = ((i - 0.5) / n) * Math.PI * 2,
        k0 = (POTATO_LUMPS[i - 1] + k) / 2;
      ctx.quadraticCurveTo(Math.cos(a0) * rx * k0, Math.sin(a0) * ry * (0.92 + 0.1 * k0), px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = POTATO_COLORS.brown;
  ctx.fill();
  for (const [ex, ey, er] of [
    [2.2, 0.3, 0.65],
    [-1.8, 1.6, 0.5],
    [4.4, -1.3, 0.45],
  ]) {
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fillStyle = POTATO_COLORS.eye;
    ctx.fill();
  }
  for (const [sx, sy, lean] of [
    [-1.5, -6.2, -0.7],
    [1.1, -6.6, 0.6],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx - 0.45, sy);
    ctx.quadraticCurveTo(sx + lean * 0.3, sy - 1.4, sx + lean * 0.15, sy - 2.4);
    ctx.quadraticCurveTo(sx + lean * 0.8, sy - 0.8, sx + 0.45, sy);
    ctx.closePath();
    ctx.fillStyle = POTATO_COLORS.sprout;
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
