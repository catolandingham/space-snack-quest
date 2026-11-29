/**
 * The party hall's light night mess in 36b (round 9, fix 38; Brian 2026-11-28: "I don't know that that plays as well as
 * we thought it would, especially because there's not messiness on the floor like there was after the party. By the
 * way, it doesn't need to be as messy as the party."). A few crumbs, bits of confetti, a smudge and a cup lie on the
 * floor; the cleaning robots' lanes clean them in strips as they mop (one pass is enough: the lane's band, as far
 * along as a robot has rolled); the corners are never in a lane, so they stay dirty. At Mops's "You missed a corner."
 * the dirty corner nearest the robot he says it to gets the soft white glow (named-glow.js: a thing a line names).
 * A robot carries how far it has mopped along its lane (`swept`: [lo, hi]); the robots live in ch1Bay (36b) and then
 * ch1Evening (the cleaners), so nothing is kept here. Every place and size is a PLACEHOLDER for Brian.
 */
import { drawNamedGlow } from "./named-glow.js";

// The lanes' y (loading-bay-place.js HALL_SNEAK.lanes) and how far either side of it a robot's mop reaches.
export const MESS_BAND = 20;
// Game positions in the party hall (the locked hall picture: floor from y 300 to 590, the left wall at x 60, the stools
// and counter at the right). `corner`: a corner, never in a lane.
export const NIGHT_MESS = Object.freeze([
  Object.freeze({ x: 340, y: 395, kind: "crumbs" }),
  Object.freeze({ x: 520, y: 388, kind: "confetti" }),
  Object.freeze({ x: 236, y: 503, kind: "smudge" }),
  Object.freeze({ x: 610, y: 497, kind: "cup" }),
  Object.freeze({ x: 700, y: 502, kind: "crumbs" }),
  Object.freeze({ x: 262, y: 568, kind: "confetti" }),
  Object.freeze({ x: 560, y: 563, kind: "crumbs" }),
  Object.freeze({ x: 82, y: 322, kind: "corner", corner: true }),
  Object.freeze({ x: 82, y: 582, kind: "corner", corner: true }),
  Object.freeze({ x: 724, y: 326, kind: "corner", corner: true }),
]);

/** Notes how far along its lane robot `r` has mopped (call every frame it mops). */
export function noteSwept(r) {
  if (!r) return;
  const s = r.swept || (r.swept = [r.x, r.x]);
  s[0] = Math.min(s[0], r.x);
  s[1] = Math.max(s[1], r.x);
}
/** True once a robot's lane has passed over this bit of mess. `lanes`: HALL_SNEAK.lanes. */
export function messClean(m, robots, lanes) {
  if (m.corner) return false;
  return (robots || []).some((r) => {
    const L = lanes[r.lane];
    return !!L && !!r.swept && Math.abs(m.y - L.y) < MESS_BAND && m.x >= r.swept[0] - 12 && m.x <= r.swept[1] + 12;
  });
}
/** The bits still dirty. */
export function messLeft(robots, lanes) {
  return NIGHT_MESS.filter((m) => !messClean(m, robots, lanes));
}
/** The box round one bit of mess (for the glow). */
export function messBox(m) {
  const w = m.corner ? 30 : 16;
  return { x0: m.x - w, x1: m.x + w, y0: m.y - (m.corner ? 14 : 8), y1: m.y + (m.corner ? 10 : 6) };
}
/** The dirty corner nearest `p` (a robot, or Mops). */
export function nearestCorner(p) {
  let best = null;
  for (const m of NIGHT_MESS) if (m.corner && (!best || Math.hypot(m.x - p.x, m.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y))) best = m;
  return best;
}

// Small, light drawings: never as messy as the party.
function messCrumbs(ctx, x, y, n) {
  ctx.fillStyle = "#a87a4a";
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = 3 + (i % 4) * 3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, 1.6 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
}
function confetti(ctx, x, y, n) {
  const cols = ["#ff5fa8", "#ffcf33", "#4fc3f7", "#7ed957"];
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(x + ((i * 7) % 22) - 11, y + ((i * 5) % 9) - 4);
    ctx.rotate(i * 0.9);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-2.5, -1.2, 5, 2.4);
    ctx.restore();
  }
}
function messSmudge(ctx, x, y, rx, ry) {
  ctx.fillStyle = "rgba(120,96,70,.22)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
function cup(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#1e2430";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(8, -6);
  ctx.lineTo(7, 5);
  ctx.lineTo(-7, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e5533d";
  ctx.fillRect(-6, -1.5, 12, 2.5);
  ctx.restore();
}
/** Draws the dirt still on the floor (under the people). Returns how many bits it drew, for tests. */
export function drawNightMess(ctx, robots, lanes) {
  const left = messLeft(robots, lanes);
  ctx.save();
  for (const m of left) {
    if (m.kind === "crumbs") messCrumbs(ctx, m.x, m.y, 7);
    else if (m.kind === "confetti") confetti(ctx, m.x, m.y, 6);
    else if (m.kind === "smudge") messSmudge(ctx, m.x, m.y, 16, 6);
    else if (m.kind === "cup") cup(ctx, m.x, m.y);
    else (messSmudge(ctx, m.x, m.y, 26, 9), messCrumbs(ctx, m.x - 6, m.y - 2, 9), confetti(ctx, m.x + 8, m.y + 1, 4));
  }
  ctx.restore();
  return left.length;
}
/** The soft white glow on the dirty corner Mops names (while "You missed a corner." is up). */
export function drawCornerGlow(ctx, corner, t) {
  return corner ? drawNamedGlow(ctx, messBox(corner), t, 4) : null;
}
