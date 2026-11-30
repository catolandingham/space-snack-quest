/**
 * While Squatch is rolled into a ball, nothing he is wearing is drawn on him. The ball is his fur
 * (the game's own ball drawing): glasses, a hat, horns, a beard, a mask, a jacket, a whole costume.
 * It all comes back when he stands. A picture of him standing (the dress-up, a photo, a tape, a
 * reflection) passes picture:true and still shows what he wears.
 * The older program calls drawBallWear from its Squatch drawing (60-frame-draw.js). Party clothes
 * call ballHidesWear from drawOutfit (party-art.js).
 */
import { drawSquatchJacket } from "./squatch-jacket.js";

const INK = "#1e2430";
const log = [];

function poseNow() {
  const eng = typeof window !== "undefined" && window.SSQ && window.SSQ.engine && window.SSQ.engine();
  return eng && eng.get ? eng.get("sqPose") : "stand";
}

/** True when this drawing of him should leave off everything he wears. */
export function ballHidesWear(picture) {
  return !picture && poseNow() === "ball";
}

function note(id, drew) {
  log.push({ id, drew });
}

/** A worn piece asked for by another drawer (the party outfit). `drew` is false while he is a ball. */
export function noteWorn(id, drew) {
  if (id) note(id, drew);
}

/** Tests: the worn pieces asked for since the last call, and whether each one was drawn. */
export function takeBallWearLog() {
  const out = log.slice();
  log.length = 0;
  return out;
}

function roundRect(ctx, x, y, w, h, rad) {
  const d = Math.max(0, Math.min(rad, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + d, y);
  ctx.arcTo(x + w, y, x + w, y + h, d);
  ctx.arcTo(x + w, y + h, x, y + h, d);
  ctx.arcTo(x, y + h, x, y, d);
  ctx.arcTo(x, y, x + w, y, d);
  ctx.closePath();
}

function paint(ctx, fill, lw) {
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (lw) ((ctx.strokeStyle = INK), (ctx.lineWidth = lw), (ctx.lineJoin = "round"), (ctx.lineCap = "round"), ctx.stroke());
}

function dot(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * The pieces the older program draws on Squatch (jacket, horns, goat beard, Hawaiian shirt, hat, shades),
 * in his own units, on a canvas already moved to his feet. `pose` is sqPose. Nothing is drawn when he is
 * a ball, unless `s.picture` (a tape or a reflection of him standing).
 */
export function drawBallWear(ctx, pose, s, q, T, R, shoulderY, headY, handX, handY) {
  const hidden = pose === "ball" && !(s && s.picture);
  const want = ["jacket", "horns", "goatBeard", "hawaiian", "hat", "shades"].filter((id) => s && s[id]);
  for (const id of want) note(id, !hidden);
  if (hidden) return false;
  const P = headY;
  if (s.jacket) drawSquatchJacket(ctx, q, T, R, shoulderY, handX, handY);
  if (s.horns) {
    ctx.strokeStyle = "#c9ad84";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-q.head * 0.28, P - q.head * 0.55);
    ctx.quadraticCurveTo(-q.head * 0.95, P - q.head * 1.35, -q.head * 0.15, P - q.head * 1.05);
    ctx.moveTo(q.head * 0.28, P - q.head * 0.55);
    ctx.quadraticCurveTo(q.head * 0.95, P - q.head * 1.35, q.head * 0.15, P - q.head * 1.05);
    ctx.stroke();
  }
  if (s.goatBeard) {
    ctx.beginPath();
    ctx.moveTo(-2, P + q.head * 0.55);
    ctx.quadraticCurveTo(-7, P + q.head * 1.15, 0, P + q.head * 1.35);
    ctx.quadraticCurveTo(7, P + q.head * 1.15, 2, P + q.head * 0.55);
    paint(ctx, "#f7f4ee", 1.2);
  }
  if (s.hawaiian) {
    roundRect(ctx, -q.bodyW * 0.95, -T - R * 0.35, q.bodyW * 1.9, R * 0.85, 5);
    paint(ctx, "#ff8a3d", 1.4);
    dot(ctx, -6, -T - R * 0.1, 2, "#2bc48a");
    dot(ctx, 5, -T + 2, 2, "#3478f6");
  }
  if (s.hat) {
    ctx.save();
    s.hatAskew && (ctx.translate(0, P), ctx.rotate(0.5), ctx.translate(0, -P));
    roundRect(ctx, -q.head * 0.7, P - q.head * 0.85, q.head * 1.4, q.head * 0.35, 3);
    paint(ctx, "#2b3a67", 1.2);
    ctx.restore();
  }
  if (s.shades) {
    roundRect(ctx, -q.head * 0.55, P + q.head * 0.02, q.head * 1.1, q.head * 0.22, 2);
    paint(ctx, INK, 1);
  }
  return true;
}
