/**
 * The crate Easter egg's scratch and its zoom (egg-crate.js). Brian said yes on 2026-11-29.
 *
 * The scratched word POOP sits on the crate bed's front, on clear wood above the FRAGILE label and left of it,
 * off both cross braces (the locked picture's straps, measured in game pixels). The strokes are thick and dark
 * so the word can be spotted on a phone. A tap opens a zoom on that scratch: Mops, drawn by the engine, looks
 * at it and raises one eyebrow (one stroke in the engine face's own coordinates, above the eye it already
 * draws). Then Squatch's existing line is said over that picture, and the zoom goes away.
 * No glow, no ring, no highlight, no extra words.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { EGG_LINES } from "./egg-lines.js";

/** The word's place on the crate (game pixels). Left of FRAGILE, above its ink, clear of both straps. */
export const CRATE_POOP = Object.freeze({ x0: 106, y0: 458, x1: 140, y1: 482 });
/** Seconds the wordless zoom plays before the line (Brian 30a: 2 to 4). */
export const EGG_CRATE_LOOK = 2.4;
export const EGG_CRATE_ID = "eggcrate";
/** Brian approved the scratch (2026-11-29). */
export const EGG_CRATE_PENDING = false;

// The locked crate's two braces, in game pixels (home-room-empty-closed-v6.png, drawn at 960 x 640).
const STRAPS = Object.freeze([
  Object.freeze([Object.freeze({ x: 91.07, y: 417.49 }), Object.freeze({ x: 279.64, y: 518.83 })]),
  Object.freeze([Object.freeze({ x: 91.07, y: 518.83 }), Object.freeze({ x: 279.64, y: 417.49 })]),
]);
// P, O as nail scratches: points in a 5 x 8 cell, a bit uneven.
const LETTERS = Object.freeze({
  P: [[[0.3, 8], [0, 0.2], [4.2, 0], [4.7, 3.4], [0.6, 4.1]]],
  O: [[[1.4, 0.2], [4.3, 0.6], [4.8, 4], [4.2, 7.6], [0.9, 8], [0.1, 4.4], [1.1, 0.6]]],
});

function strapDistance(p) {
  let best = Infinity;
  for (const [a, b] of STRAPS) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      l2 = dx * dx + dy * dy;
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
  }
  return best;
}

/** How far the scratch's box stays from either strap (game pixels). Tests require this above the strap's thickness. */
export function scratchClearsStrap(box = CRATE_POOP) {
  let best = Infinity;
  for (let y = box.y0; y <= box.y1; y += 1) for (let x = box.x0; x <= box.x1; x += 1) best = Math.min(best, strapDistance({ x, y }));
  return best;
}

/**
 * The scratched word on `ctx`, filling `box` (the room's plank, or the zoom). A dark groove with a brown edge
 * under it. The edge is wood-coloured, not yellow.
 */
export function drawCrateScratch(ctx, box = CRATE_POOP, dim = 1) {
  const w = box.x1 - box.x0,
    h = box.y1 - box.y0;
  ctx.save();
  ctx.translate(box.x0, box.y0 + h * 0.04);
  ctx.rotate(-0.03);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const width = Math.max(3.2, h * 0.2);
  for (const [dx, dy, color, a] of [
    [width * 0.35, width * 0.28, "#5c3a22", 0.9],
    [0, 0, "#241409", 1],
  ]) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = a * dim;
    ctx.lineWidth = width;
    "POOP".split("").forEach((ch, i) => {
      for (const stroke of LETTERS[ch]) {
        ctx.beginPath();
        stroke.forEach(([x, y], j) => {
          const px = (i + 0.15) * (w / 4) + (x / 5) * (w / 4) * 0.92 + dx,
            py = (y / 8) * h * 0.92 + dy;
          (j ? ctx.lineTo : ctx.moveTo).call(ctx, px, py);
        });
        ctx.stroke();
      }
    });
  }
  ctx.restore();
}

/**
 * One eyebrow on the Mops the engine just drew at (x, y), scale `scale`, facing `f`.
 * The engine's eye is the arc from (17.5, -29) to (21, -29). This stroke sits above that arc and lifts as `k`
 * goes from 0 to 1. Same ink as his eye. Not a new Mops: one line in his own face coordinates.
 */
export function raiseMopsBrow(ctx, x, y, scale, f = 1, k = 1) {
  if (!ctx || k <= 0) return false;
  const lift = 0.4 + k * 2.4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (f || 1), scale);
  ctx.beginPath();
  ctx.moveTo(16.4, -31.1 - lift * 0.25);
  ctx.quadraticCurveTo(19.2, -31.6 - lift, 22.1, -30.4 - lift * 0.55);
  ctx.strokeStyle = "#1e2430";
  ctx.lineWidth = 1.15;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
  return true;
}

// The zoom: the plank fills the picture, the word large on it, Mops (the engine's) looking at it.
const ZOOM_WORD = Object.freeze({ x0: 430, y0: 150, x1: 900, y1: 400 });
const MOPS_AT = Object.freeze({ x: 210, y: 630, scale: 7.2 });
// Squatch, on the line picture only, standing where his room bubble will point (closet scale, feet at his spot).
const SQ_AT = Object.freeze({ x: 470, y: 470, scale: 3 });

function plank(ctx) {
  ctx.fillStyle = "#d4a36a";
  ctx.fillRect(0, 0, 960, 640);
  ctx.strokeStyle = "#a9743a";
  ctx.lineWidth = 5;
  for (const y of [210, 430]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(960, y);
    ctx.stroke();
  }
}

function mopsLooking(ctx, engine, brow) {
  if (!engine || !engine.drawMopsOn) return false;
  engine.drawMopsOn(ctx, MOPS_AT.x, MOPS_AT.y, MOPS_AT.scale, { f: 1, walk: 0, mop: false });
  raiseMopsBrow(ctx, MOPS_AT.x, MOPS_AT.y, MOPS_AT.scale, 1, brow);
  return true;
}

function lookPicture(ctx, t, engine) {
  const brow = Math.max(0, Math.min(1, (t || 0) / 1.1));
  plank(ctx);
  drawCrateScratch(ctx, ZOOM_WORD);
  const mops = mopsLooking(ctx, engine, brow);
  return { pic: "look", zoom: true, brow: +brow.toFixed(2), scratch: true, mops, line: "" };
}

function linePicture(ctx, t, engine) {
  plank(ctx);
  drawCrateScratch(ctx, ZOOM_WORD);
  const mops = mopsLooking(ctx, engine, 1);
  const sq = drawSquatchArt(ctx, SQ_AT.x, SQ_AT.y, SQ_AT.scale, { line: 4, shadow: true });
  return { pic: "line", zoom: true, brow: 1, scratch: true, mops, squatch: !!sq, line: EGG_LINES.crate[0].text };
}

/** The zoom's pictures (cutaway.js, id "eggcrate"): the look, then the same picture behind Squatch's line. */
export const EGG_CRATE_PANELS = Object.freeze([lookPicture, linePicture]);
/** The look plays by itself; the line picture is drawn behind the engine's bubble, so it does not wait on its own. */
export const EGG_CRATE_AUTOS = Object.freeze([EGG_CRATE_LOOK, 0]);
