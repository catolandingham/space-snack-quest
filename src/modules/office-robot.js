/**
 * The office robot (Chapter 1 escape, beat 51), built to Brian's goal spec of 2026-11-29. The player is in the manager's
 * office; Mops shouts "Robot! Duck!"; the robot comes in by himself (he does not wait for HIDE · desk), rolls round the
 * chair and the furniture, stops on the open floor facing the desk for a short patrol, and goes out. Squatch standing in
 * his sight cone starts the usual alarm (the one capture rule: "!", the FUR alarm, security, the caught card); rolled up
 * in the desk's knee-hole he is always safe.
 *
 *   - He is the Chapter 1 robot as it is already drawn (the bridge's drawRobot), at the office's grown-up size.
 *   - His cone is the shared watcher cone: SIGHT.half and SIGHT.len of bay-watch.js, the dashed edge and the pale fill
 *     of drawWatchCone, yellow while Squatch is in it, SIGHT.register seconds on him for the "!". Furniture blocks it
 *     (the spec: "Furniture like the filing cabinet blocks it"): the cone is a fan of rays cut short at the first piece
 *     of furniture, and the same fan is what is drawn and what sees him (fanSees), so they cannot differ.
 *   - The whole wedge sits inside the room's frame wherever he stands, so a phone shows all of it (coneFits).
 * Game positions are the 960 x 640 picture. Furniture boxes are measured from the locked office v3 picture
 * (1280 x 830: x * 0.75, y * 0.771). Speeds and holds are PLACEHOLDERS for Brian.
 */
import { SIGHT, coneOnBody, bodyPoints, drawWatchMark, BAY_ROOM } from "./bay-watch.js";
import { coneFrom, lookAt, EYE_ABOVE_FEET } from "./party-watch.js";
import { ROOM_FRAME, clipToRoomFrame } from "./room-frame.js";
import { findPath } from "./tap-path.js";
import { OFFICE } from "./escape-place.js";

export { SIGHT, bodyPoints, drawWatchMark };

/** What blocks sight in the office: the furniture as the locked picture draws it (the desk, its monitor, the chair, the filing cabinet). */
export const OFFICE_BLOCKERS = Object.freeze([
  Object.freeze({ id: "desk", x0: 585, y0: 432, x1: 887, y1: 552 }),
  Object.freeze({ id: "monitor", x0: 664, y0: 303, x1: 806, y1: 412 }),
  Object.freeze({ id: "chair", x0: 491, y0: 407, x1: 559, y1: 518 }),
  Object.freeze({ id: "cabinet", x0: 58, y0: 332, x1: 168, y1: 509 }),
]);

/** Where he faces: across the open floor toward the desk (the floor in front of it is the danger). */
export const BOT_FACE = Object.freeze({ x: 735, y: 560 });
/**
 * His visit, as feet positions: in through the door, down the left of the chair, along the floor to the desk's front,
 * a short hold there, and the same way out. `rollIn` and `rollOut` are speeds in pixels a second, `patrol` the slow
 * roll along the desk's front, `wait` the beat at the door after the line before he moves, `hold` the stop at the end.
 * PLACEHOLDERS.
 */
export const BOT = Object.freeze({
  way: Object.freeze([
    Object.freeze({ x: 480, y: 300 }), // the door
    Object.freeze({ x: 428, y: 420 }),
    Object.freeze({ x: 398, y: 560 }), // left of the chair (his arm and wheels clear its feet)
    Object.freeze({ x: 392, y: 580 }),
  ]),
  patrolTo: Object.freeze({ x: 500, y: 585 }), // the open floor in front of the desk
  rollIn: 95,
  patrol: 90,
  rollOut: 170,
  wait: 0.6,
  hold: 1.4,
  inside: 340, // his cone shows once his feet are below this (in the doorway it has none yet)
  half: 46, // his drawn body: feet boxes grown this much either side, to keep him off furniture
});
/** The office's walkable floor (room bounds of the older program) for the guard's walks. */
const FLOOR = Object.freeze({ x0: 60, x1: 900, y0: 270, y1: 590 });

// ---------- his schedule ----------
const legs = (() => {
  const out = [];
  const pts = [...BOT.way, BOT.patrolTo];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1],
      len = Math.hypot(b.x - a.x, b.y - a.y);
    out.push({ a, b, len, speed: i === pts.length - 2 ? BOT.patrol : BOT.rollIn });
  }
  return out;
})();
const IN_TIME = legs.reduce((s, l) => s + l.len / l.speed, 0);
const OUT_LEGS = [...legs].reverse().map((l) => ({ a: l.b, b: l.a, len: l.len, speed: BOT.rollOut }));
const OUT_TIME = OUT_LEGS.reduce((s, l) => s + l.len / l.speed, 0);
/** Seconds from the line to his leaving through the door. */
export const VISIT = Object.freeze({ in: BOT.wait + IN_TIME, hold: BOT.hold, out: OUT_TIME, total: BOT.wait + IN_TIME + BOT.hold + OUT_TIME });
/** The corner points of his whole route (there and back), for tests. */
export const ROUTE = Object.freeze([...BOT.way, BOT.patrolTo, ...BOT.way.slice().reverse()].map((p) => Object.freeze({ ...p })));

function along(list, t) {
  for (const l of list) {
    const d = l.len / l.speed;
    if (t <= d) {
      const u = l.len ? (t * l.speed) / l.len : 1;
      return { x: l.a.x + (l.b.x - l.a.x) * u, y: l.a.y + (l.b.y - l.a.y) * u };
    }
    t -= d;
  }
  const e = list[list.length - 1];
  return { x: e.b.x, y: e.b.y };
}
/**
 * Where he is `t` seconds into his visit: { x, y, phase: "door" | "in" | "hold" | "out", moving }, or null once he has
 * gone out through the door.
 */
export function botAt(t) {
  if (t >= VISIT.total) return null;
  if (t < BOT.wait) return { ...BOT.way[0], phase: "door", moving: false };
  t -= BOT.wait;
  if (t < IN_TIME) return { ...along(legs, t), phase: "in", moving: true };
  t -= IN_TIME;
  if (t < BOT.hold) return { ...BOT.patrolTo, phase: "hold", moving: false };
  t -= BOT.hold;
  return { ...along(OUT_LEGS, t), phase: "out", moving: true };
}
/** True when his cone shows (he is in the room, not in the doorway). */
export const coneShows = (p) => !!p && p.phase !== "door" && p.y > BOT.inside;

// ---------- his cone ----------
const RAYS = 84;
/**
 * The shared watcher cone from his eye (feet minus EYE_ABOVE_FEET, as every standing cone in the game), pointing toward
 * the desk, turned up just enough that the whole wedge stays inside the room's frame (coneFits).
 */
export function botCone(p) {
  const c = coneFrom("office-robot", p.x, p.y, lookAt(p.x, p.y, BOT_FACE), { half: SIGHT.half, len: SIGHT.len });
  const room = Math.asin(Math.min(1, Math.max(-1, (ROOM_FRAME.y1 - 2 - c.oy) / c.len))) - c.half;
  return c.a > room ? { ...c, a: room } : c;
}
/** True when the whole unblocked wedge of `c` is inside the room's frame (a phone shows all of it). */
export function coneFits(c) {
  const pts = [{ x: c.ox, y: c.oy }];
  for (let i = 0; i <= RAYS; i++) {
    const a = c.a - c.half + (2 * c.half * i) / RAYS;
    pts.push({ x: c.ox + Math.cos(a) * c.len, y: c.oy + Math.sin(a) * c.len });
  }
  return pts.every((q) => q.x >= ROOM_FRAME.x0 && q.x <= ROOM_FRAME.x1 && q.y >= ROOM_FRAME.y0 && q.y <= ROOM_FRAME.y1);
}
// how far a ray from (ox, oy) at angle `a` gets before the first box (at most `len`)
function rayDist(ox, oy, a, len, boxes) {
  const dx = Math.cos(a),
    dy = Math.sin(a);
  let best = len;
  for (const b of boxes) {
    if (ox > b.x0 && ox < b.x1 && oy > b.y0 && oy < b.y1) continue; // (standing in one: it does not block him)
    let t0 = 0,
      t1 = best;
    for (const [o, d, lo, hi] of [[ox, dx, b.x0, b.x1], [oy, dy, b.y0, b.y1]]) {
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) t1 = -1;
      } else {
        const ta = (lo - o) / d,
          tb = (hi - o) / d;
        t0 = Math.max(t0, Math.min(ta, tb));
        t1 = Math.min(t1, Math.max(ta, tb));
      }
    }
    t1 >= t0 && t0 < best && (best = t0);
  }
  return best;
}
/** The corners of what the cone really covers: its wedge with each ray cut short at the first piece of furniture. */
export function visibleFan(c, boxes = OFFICE_BLOCKERS) {
  const pts = [{ x: c.ox, y: c.oy }];
  for (let i = 0; i <= RAYS; i++) {
    const a = c.a - c.half + (2 * c.half * i) / RAYS,
      d = rayDist(c.ox, c.oy, a, c.len, boxes);
    pts.push({ x: c.ox + Math.cos(a) * d, y: c.oy + Math.sin(a) * d });
  }
  return pts;
}
/** True when (x, y) is inside the fan (even-odd, the corners as drawn). */
export function fanHas(fan, x, y) {
  let inside = false;
  for (let i = 0, j = fan.length - 1; i < fan.length; j = i++) {
    const a = fan[i],
      b = fan[j];
    a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x && (inside = !inside);
  }
  return inside;
}
/** True when the cone's fan is on any point of him as he is drawn standing at feet `sq`, drawn at scale `k` (the shared catch rule's body). */
export function fanSees(fan, sq, k) {
  return bodyPoints(sq, k).some((p) => fanHas(fan, p.x, p.y));
}
/**
 * The cone drawn: the shared look (bay-watch.js drawWatchCone: dashed edge, pale fill, yellow while it is on him),
 * clipped to the room's frame, as the fan. Returns the corners it drew.
 */
export function drawBotCone(ctx, fan, inside) {
  ctx.save();
  clipToRoomFrame(ctx);
  ctx.beginPath();
  fan.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
  ctx.fillStyle = inside ? "rgba(255,214,60,.62)" : "rgba(255,240,170,.28)";
  ctx.fill();
  ctx.setLineDash([10, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = inside ? "rgba(170,110,10,.95)" : "rgba(120,100,60,.75)";
  ctx.stroke();
  ctx.restore();
  return fan;
}

// ---------- security in the office ----------
/** The way the one capture rule's guard works in the office: in at the door, round the furniture (bay-watch.js newGuard). */
export const OFFICE_ROOM = Object.freeze({
  door: Object.freeze({ out: Object.freeze({ x: 480, y: 288 }), in: Object.freeze({ x: 480, y: 318 }), round: Object.freeze({ x: 430, y: 420 }) }),
  path: (a, b) => findPath(a, b, FLOOR, OFFICE.solids) || [{ x: b.x, y: b.y }],
  size: "office",
});
export { BAY_ROOM };

/**
 * One frame of his sight: `st` = { seenT, mark } is his own count; `sq` Squatch's feet, `k` his scale, `hidden` true
 * rolled up. Returns the mark: "" (nothing), "?" (the cone is on him, filling in) or "!" (SIGHT.register reached).
 */
export function botWatch(st, fan, sq, k, hidden, dt) {
  st.seenT = !hidden && fanSees(fan, sq, k) ? (st.seenT || 0) + dt : 0;
  st.mark = st.seenT >= SIGHT.register ? "!" : st.seenT > 0 ? "?" : "";
  return st.mark;
}
/** Re-exported for tests: the shared test for a plain wedge with nothing in the way. */
export { coneOnBody };
