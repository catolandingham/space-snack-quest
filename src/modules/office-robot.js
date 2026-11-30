/**
 * The office robot on the night he comes in (escape step duck). After "Robot! Duck!" he rolls in on his own.
 * His cone is the usual one (bay-watch.js SIGHT: 210 long, 48° wide) and it starts at the red light on his head,
 * aimed across the open floor at the desk. The filing cabinet blocks it: the wedge is not drawn through the cabinet,
 * and a body the cabinet stands in front of is not seen. Standing in that same wedge for SIGHT.register seconds
 * starts the one capture rule: security walks in from the door, there is time to hide, then the LOCKUP card or
 * "They lost you." A ball in the knee-hole is hidden, so the cone does not see him.
 * Brian 2026-11-29: yes to the cone from the red eye, the usual length, the cabinet stopping it, and the usual alarm.
 * Brian 2026-11-30: the drawn cone is the hall robot's own wedge (seenCone, 28 above his feet, 210 by 48°, the same yellow).
 * The filing cabinet still blocks it, because that wedge stops at the room's solids. His path stays off the chair.
 */
import { ROBOT_SIZE } from "./loading-bay-place.js";
import { SIGHT, GUARD, drawWatchMark } from "./bay-watch.js";
import { ROOM_FRAME } from "./room-frame.js";
import { adultPxFor } from "./room-sizes.js";
import { findPath } from "./tap-path.js";
import { freeNear } from "./room-model.js";
import { drawPerson, LOOKS } from "./party-art.js";

/** The red light on the robot's head, as a share of his body height (loading-bay-art.js drawRobot, the antenna light). */
export const RED_EYE = 1.1;
/** How much bigger the ball is drawn in the knee-hole, so it reads on a phone. */
export const KNEE_BALL = 1.4;

/**
 * Where the knee-hole ball is drawn, for feet `sq` at Squatch's office scale `sqK`.
 * The box is the ball itself (no extra finger margin). `head` is the top of the ball, where a thought points.
 */
export function kneeBallBox(sq, sqK) {
  const k = (sqK / 1.65) * KNEE_BALL,
    x = sq.x,
    y = sq.y - 16 * k,
    r = 22 * k;
  return { k, x, y, r, box: { x0: x - r, y0: y - r, x1: x + r, y1: y + r }, head: { x, y: y - r } };
}
/** Where the cone points: the open floor in front of the desk, where Squatch is standing. */
export const OFFICE_AIM = Object.freeze({ x: 660, y: 560 });
/**
 * The filing cabinet as it is drawn (the mug sits on its top, the feet solid is its base). The cone stops at this
 * box instead of painting through it.
 */
export const OFFICE_CABINET = Object.freeze({ x0: 36, y0: 318, x1: 196, y1: 528 });
const FLOOR = Object.freeze({ x0: 60, x1: 900, y0: 256, y1: 590 });

/** His drawn size in the office (a grown-up's height / 47, the same scale drawRobot uses). */
export function officeRobotK() {
  return adultPxFor("office") / 47;
}

/** The red light, in game positions, for a robot whose feet are `feet`. */
export function officeEye(feet, k) {
  return { x: feet.x, y: feet.y - ROBOT_SIZE.h * RED_EYE * (k || officeRobotK()) };
}

/** Where he is, `u` from 0 to 1 along `way`. Null once the visit is over. */
export function officeAt(way, u) {
  if (!way || way.length < 2 || !(u >= 0) || u >= 1) return null;
  const k = u * (way.length - 1),
    i = Math.min(way.length - 2, Math.floor(k)),
    f = k - i,
    a = way[i],
    b = way[i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/**
 * The hall robot's cone, on this robot (12-ch1-redesign.js and 25-capture.js): 28 above his feet, 210 long, 48° wide,
 * pointing across the floor at the desk (where he faces).
 */
export const HALL_CONE = Object.freeze({
  eye: 28,
  half: 0.42,
  len: 210,
  feet: 70,
  fill: "rgba(255,234,120,.62)",
  edge: "rgba(160,100,10,.95)",
});

/** His cone from his head toward the desk. The hall robot's length and width. */
export function officeCone(feet) {
  const oy = feet.y - HALL_CONE.eye,
    a = Math.atan2(OFFICE_AIM.y - oy, OFFICE_AIM.x - feet.x);
  return { id: "office-robot", x: feet.x, y: feet.y, ox: feet.x, oy, a, half: HALL_CONE.half, len: HALL_CONE.len };
}

/**
 * The box his drawing fills, facing the desk (the arm reaches that way). Used to keep him off the chair.
 * `pad` grows it a little so a stroke does not sit on the chair.
 */
export function officeRobotBox(feet, pad = 4) {
  const k = officeRobotK(),
    w = ROBOT_SIZE.w,
    h = ROBOT_SIZE.h;
  return {
    x0: feet.x - w * 0.5 * k - pad,
    x1: feet.x + (w * 0.5 + 10) * k + pad,
    y0: feet.y - h * 1.1 * k - pad,
    y1: feet.y + pad,
  };
}

function officePointIn(x, y, b) {
  return x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
}
function officeCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (Math.abs(d) < 1e-8) return false;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d,
    u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}
/** True when the straight look from the eye to a point crosses the filing cabinet (or either end is inside it). */
export function cabinetBlocks(x0, y0, x1, y1, box = OFFICE_CABINET) {
  if (officePointIn(x0, y0, box) || officePointIn(x1, y1, box)) return true;
  const edges = [
    [box.x0, box.y0, box.x1, box.y0],
    [box.x1, box.y0, box.x1, box.y1],
    [box.x1, box.y1, box.x0, box.y1],
    [box.x0, box.y1, box.x0, box.y0],
  ];
  return edges.some(([ax, ay, bx, by]) => officeCross(x0, y0, x1, y1, ax, ay, bx, by));
}

/**
 * The hall robot's catch check (ch1InCone): his feet circle, or the one point on Squatch the hall cone uses.
 * `vt` is that check (20-ch2.js): the wedge, and it is false when a solid (the cabinet) stands in the way.
 */
export function officeConeOnBody(cone, sq, vt) {
  if (!cone || !sq) return false;
  if (Math.hypot(sq.x - cone.x, sq.y - cone.y) < HALL_CONE.feet) return true;
  return !!(vt && vt(sq.x, sq.y - 20, cone.ox, cone.oy, cone.a, cone.half, cone.len));
}

/** Clip to the room, with a hole where the filing cabinet is, so the wedge cannot paint through it. */
export function clipOfficeCone(ctx) {
  const f = ROOM_FRAME,
    b = OFFICE_CABINET;
  ctx.beginPath();
  ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
  ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  ctx.clip("evenodd");
}

/** The hall robot's cone, the same call (seenCone). `e` is the engine. The cabinet blocks it through that call. */
export function drawOfficeCone(e, cone) {
  e && e.seenCone && e.seenCone(cone.ox, cone.oy, cone.a, cone.half, cone.len, HALL_CONE.fill, HALL_CONE.edge);
}

export function newOfficeWatch() {
  return { seenT: 0, phase: "", guard: null, saw: null, caught: false, mark: "" };
}

function officeAlong(g, speed, dt) {
  const to = g.route && g.route[0];
  if (!to) return true;
  const d = Math.hypot(to.x - g.x, to.y - g.y);
  if (d > 0.5) g.a = Math.atan2(to.y - g.y, to.x - g.x);
  if (d <= speed * dt) ((g.x = to.x), (g.y = to.y), g.route.shift());
  else ((g.x += ((to.x - g.x) * speed * dt) / d), (g.y += ((to.y - g.y) * speed * dt) / d));
  return !g.route.length;
}
function officeRoute(from, to, solids) {
  const goal = freeNear(solids, FLOOR, to.x, to.y);
  const path = findPath({ x: from.x, y: from.y }, goal, FLOOR, solids);
  return (path && path.length ? path : [goal]).map((p) => ({ x: p.x, y: p.y }));
}

/**
 * One frame of his sight and, once he has seen Squatch, of security.
 * Returns "!" the frame the alarm starts, "caught" when security reaches him standing, "lost" when security
 * gives up, "?" while the cone is on him, else "".
 */
export function officeWatchTick(w, dt, { cone, sq, vt, hidden, solids, door }) {
  if (!w || w.caught || w.phase === "done") return "";
  if (!w.phase) {
    const see = !!(cone && !hidden && officeConeOnBody(cone, sq, vt));
    w.seenT = see ? (w.seenT || 0) + dt : 0;
    w.mark = see ? "?" : "";
    if (w.seenT >= SIGHT.register) {
      w.phase = "in";
      w.saw = { x: sq.x, y: sq.y };
      w.guard = { x: door.x, y: door.y, a: Math.PI / 2, t: 0, route: officeRoute(door, w.saw, solids) };
      w.mark = "!";
      return "!";
    }
    return see ? "?" : "";
  }
  const g = w.guard;
  if (!g) return "";
  g.t = (g.t || 0) + dt;
  const near = Math.hypot(sq.x - g.x, sq.y - g.y) <= GUARD.reach;
  if (w.phase === "in") {
    if (!hidden && near) return ((w.caught = true), (w.mark = "!"), "caught");
    if (officeAlong(g, GUARD.walk, dt)) {
      if (hidden || Math.hypot(sq.x - g.x, sq.y - g.y) > GUARD.reach) ((w.phase = "search"), (g.t = 0));
      else return ((w.caught = true), (w.mark = "!"), "caught");
    }
    return "";
  }
  if (w.phase === "search") {
    if (!hidden && near) return ((w.caught = true), (w.mark = "!"), "caught");
    g.a = Math.sin(g.t * 2.2) * 1.2;
    if (g.t >= GUARD.look) ((w.phase = "leave"), (g.route = officeRoute(g, door, solids)));
    return "";
  }
  if (w.phase === "leave" && officeAlong(g, GUARD.walk, dt)) {
    w.phase = "done";
    w.guard = null;
    w.mark = "";
    return "lost";
  }
  return "";
}

/** Security, the same guard as the rest of the game. */
export function drawOfficeGuard(ctx, g, t) {
  if (!g) return;
  drawPerson(ctx, g.x, g.y, adultPxFor("office"), LOOKS.guard, Math.cos(g.a || 0) < 0 ? -1 : 1, t || 0);
}

/** The "?" or "!" over the robot's head while the cone is finding him. */
export function drawOfficeMark(ctx, x, y, mark, seenT, t) {
  mark && drawWatchMark(ctx, x, y, mark, Math.min(1, (seenT || 0) / SIGHT.register), t || 0);
}
