/**
 * The potato Easter egg's zoom (egg-potato.js). Brian said yes on 2026-11-29.
 * The potato on the counter is small. This picture is that same potato, drawn large. Brian's reference,
 * brought closer (2026-11-29): a fuller golden oval, tilted, a thinner dark brown outline, a pale highlight,
 * a darker band on the lower right, a few short dashes, and one eye dimple. No sprouts, no face, no dish.
 * with Squatch (the game's own close-up drawing) beside it. He thinks "Hello, me!" in the game's thought cloud,
 * and the cloud sits over him. No glow, no ring, no extra words.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { EGG_LINES } from "./egg-lines.js";

/** The counter potato's width (egg-potato.js POTATO uses this). Height follows the picture. */
export const POTATO_SIZE = Object.freeze({ w: 24, h: 24 * (427 / 512) });
/** Brian's picture, flattened, used for the bar and the zoom. Do not recolor it. */
export const POTATO_SRC = "docs/approved-art/potato/brian-reference.png";
export const POTATO_SHA256 = "664a30b194885fa95d32bad9f8a05933bfd8a8617e5de3344a8225b79e9cc3fe";
const POTATO_IMAGE = Object.freeze({ w: 512, h: 427 });
const potatoImg = typeof Image !== "undefined" ? Object.assign(new Image(), { src: POTATO_SRC }) : null;
const THOUGHT_TEXT = Object.freeze({ size: 28, weight: 800, color: "#1e2430", pad: 10 });

/** True once Brian's picture can be drawn. */
export function potatoImageReady() {
  return !!(potatoImg && potatoImg.complete && potatoImg.naturalWidth);
}

/**
 * Brian's potato picture, centered at (x, y). `scale` 1 is the bar icon (POTATO_SIZE.w wide); the zoom uses the
 * same picture, larger. The picture's own aspect ratio is kept. Nothing is drawn on top of it.
 */
export function drawPotato(ctx, x, y, scale = 1) {
  if (!potatoImageReady()) return false;
  const w = POTATO_SIZE.w * scale,
    h = w * (POTATO_IMAGE.h / POTATO_IMAGE.w);
  ctx.drawImage(potatoImg, x - w / 2, y - h / 2, w, h);
  return true;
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
