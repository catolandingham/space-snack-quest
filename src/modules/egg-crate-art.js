/**
 * The crate Easter egg's scratch and its zoom (egg-crate.js). Brian said yes on 2026-11-29.
 *
 * The scratched word POOP sits small in the lower left corner of the crate bed's front, under the logo and left of
 * the FRAGILE label, off both cross braces (the locked picture's straps, measured in game pixels). It looks cut
 * into the wood (Brian 2026-11-30: "think about what it would look like scratched in"; he approved the small
 * lower-left version): thin pale gouges the colour of fresh wood, a thin shadow on one edge, shaky letters.
 * It is easy to miss on purpose. A tap opens a zoom on that scratch: Mops, drawn by the engine, looks
 * at it and raises one eyebrow (one stroke in the engine face's own coordinates, above the eye it already
 * draws), Squatch beside him. Then Squatch's existing line is said over that same picture, and the zoom goes away.
 * No glow, no ring, no highlight, no extra words.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { EGG_LINES } from "./egg-lines.js";

/** The word's place on the crate (game pixels): the lower left corner, under the logo, left of FRAGILE, clear of both straps. */
export const CRATE_POOP = Object.freeze({ x0: 103, y0: 484, x1: 123, y1: 493 });
/** Seconds the wordless zoom plays before the line (Brian 30a: 2 to 4). */
export const EGG_CRATE_LOOK = 2.4;
export const EGG_CRATE_ID = "eggcrate";
/** Brian approved the scratch (2026-11-29), and its small scratched-in look and place (2026-11-30). */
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
 * The scratched word on `ctx`, filling `box` (the room's plank, or the zoom): a pale gouge (fresh wood), a brown
 * shadow on its lower edge and a second rough pass beside it; in the zoom, a few short skid marks too. No yellow.
 */
const SLIPS = Object.freeze([[0.03, 0.95, 0.14, -0.5], [0.27, 0.02, 0.1, 0.3], [0.52, 0.97, 0.12, 0.15], [0.97, 0.45, 0.16, 1.9], [0.74, 0.04, 0.08, -0.2]]);
export function drawCrateScratch(ctx, box = CRATE_POOP, dim = 1) {
  const w = box.x1 - box.x0,
    h = box.y1 - box.y0,
    lw = Math.max(0.9, Math.min(h * 0.1, 2 + h * 0.022));
  // fixed wobble (the same every frame): a claw does not draw a clean line
  let seed = 11;
  const wob = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5) * Math.min(h * 0.09, 1 + h * 0.025);
  const strokes = [];
  "POOP".split("").forEach((ch, i) =>
    LETTERS[ch].forEach((stroke) => strokes.push(stroke.map(([x, y]) => [(i + 0.1) * (w / 4) + (x / 5) * (w / 4) * 0.82 + wob(), (y / 8) * h * 0.9 + wob()]))),
  );
  ctx.save();
  ctx.translate(box.x0, box.y0);
  ctx.rotate(-0.06);
  ctx.lineCap = "round";
  ctx.lineJoin = "miter";
  // the groove's shadow (its lower edge), the pale fresh wood it cut, and a second rough pass beside it
  for (const [dx, dy, color, a, k] of [
    [lw * 0.35, lw * 0.6, "#7a4e26", 0.7, 0.9],
    [0, 0, "#f7e4c0", 0.95, 1],
    [lw * 0.55, -lw * 0.2, "#fff1d6", 0.55, 0.55],
  ]) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = a * dim;
    ctx.lineWidth = lw * k;
    for (const st of strokes) {
      ctx.beginPath();
      st.forEach(([x, y], n) => (n ? ctx.lineTo : ctx.moveTo).call(ctx, x + dx, y + dy));
      ctx.stroke();
    }
    // a few short slips where the claw skidded (only big enough to see in the zoom)
    if (h > 40)
      for (const [x, y, l, t] of SLIPS) {
        ctx.beginPath();
        ctx.moveTo(x * w + dx, y * h + dy);
        ctx.lineTo(x * w + Math.cos(t) * l * h + dx, y * h + Math.sin(t) * l * h + dy);
        ctx.stroke();
      }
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

// The zoom: ONE picture from the first frame to the last (Brian 2026-11-30: "Double click on poop leads to cut scene but it's
// super glitchy and overlapping"; the look and the line used to be two pictures, with a frame of the room between them and a
// smaller Squatch popping in under the bubble). The plank fills it, the word large across its top, Mops (the engine's) on the
// left looking at it, Squatch on the right, both there all along at one size each. Squatch's line comes over the same picture,
// above him and below the word (EGG_CRATE_HEADS, EGG_CRATE_CLEAR: the bubble keeps off the word).
const ZOOM_WORD = Object.freeze({ x0: 360, y0: 30, x1: 900, y1: 180 });
// Mops and Squatch at ONE scale, as the home room draws them (evening.js: at home Mops's scale is Squatch's), so neither
// crowds the other (egg-kick-art.js does the same).
export const EGG_CRATE_SCALE = 4;
const MOPS_AT = Object.freeze({ x: 230, y: 630, scale: EGG_CRATE_SCALE });
const SQ_AT = Object.freeze({ x: 740, y: 630, scale: EGG_CRATE_SCALE });
/** The speakers' heads in the picture (game pixels; the room's own head boxes, 60-frame-draw.js speakerHead), for the line's bubble (bridge addOverPlace). */
export const EGG_CRATE_HEADS = Object.freeze({
  sq: Object.freeze({ x0: SQ_AT.x - 20 * SQ_AT.scale, y0: SQ_AT.y - 78 * SQ_AT.scale, x1: SQ_AT.x + 20 * SQ_AT.scale, y1: SQ_AT.y - 42 * SQ_AT.scale }),
  mops: Object.freeze({ x0: MOPS_AT.x - 8 * MOPS_AT.scale, y0: MOPS_AT.y - 82 * MOPS_AT.scale, x1: MOPS_AT.x + 36 * MOPS_AT.scale, y1: MOPS_AT.y - 42 * MOPS_AT.scale }),
});
/** What the line's bubble keeps off: the scratched word. */
export const EGG_CRATE_CLEAR = Object.freeze([ZOOM_WORD]);
export { ZOOM_WORD as EGG_CRATE_WORD };

function plank(ctx) {
  ctx.fillStyle = "#d4a36a";
  ctx.fillRect(0, 0, 960, 640);
  ctx.strokeStyle = "#a9743a";
  ctx.lineWidth = 5;
  for (const y of [225, 470]) {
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

/** The one picture at `t` seconds: the brow lifts over the first 1.1 s and stays up; nothing else changes. */
function zoomPicture(ctx, t, engine) {
  const brow = Math.max(0, Math.min(1, (t || 0) / 1.1));
  plank(ctx);
  drawCrateScratch(ctx, ZOOM_WORD);
  const mops = mopsLooking(ctx, engine, brow);
  const sq = drawSquatchArt(ctx, SQ_AT.x, SQ_AT.y, SQ_AT.scale, { line: 4, shadow: true });
  return { pic: "zoom", zoom: true, brow: +brow.toFixed(2), scratch: true, mops, squatch: !!sq, mopsScale: MOPS_AT.scale, sqScale: SQ_AT.scale, word: ZOOM_WORD, line: t >= EGG_CRATE_LOOK ? EGG_LINES.crate[0].text : "" };
}

/** The zoom (cutaway.js, id "eggcrate"): one picture; the look runs EGG_CRATE_LOOK seconds, then the line is said over it. */
export const EGG_CRATE_PANELS = Object.freeze([zoomPicture]);
/** The picture is not a step of its own (egg-crate.js plays it under its look and its line): nothing auto here. */
export const EGG_CRATE_AUTOS = Object.freeze([0]);
