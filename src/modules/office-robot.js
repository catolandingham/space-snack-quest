/**
 * The office robot on the night he comes in (escape step duck). After "Robot! Duck!" he rolls in on his own.
 * His cone is the usual one (bay-watch.js SIGHT: 210 long, 48° wide) and it starts at the red light on his head,
 * aimed across the open floor at the desk. The filing cabinet blocks it: the wedge is not drawn through the cabinet,
 * and a body the cabinet stands in front of is not seen. Standing in that same wedge for SIGHT.register seconds
 * starts the one capture rule: security walks in from the door, there is time to hide, then the LOCKUP card or
 * "They lost you." A ball in the knee-hole is hidden, so the cone does not see him.
 * Brian 2026-11-29: yes to the cone from the red eye, the usual length, the cabinet stopping it, and the usual alarm.
 * Later that day (4:29 PM): the office beam is see-through. It is still this same wedge. Other watchers keep their own cone.
 */
import { ROBOT_SIZE } from "./loading-bay-place.js";
import { SIGHT, GUARD, bodyPoints, drawWatchMark } from "./bay-watch.js";
import { distToCone } from "./party-watch.js";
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

/** His cone from the red light toward the desk. The usual length and width (SIGHT). */
export function officeCone(feet, k) {
  const eye = officeEye(feet, k),
    a = Math.atan2(OFFICE_AIM.y - eye.y, OFFICE_AIM.x - eye.x);
  return { id: "office-robot", x: feet.x, y: feet.y, ox: eye.x, oy: eye.y, a, half: SIGHT.half, len: SIGHT.len };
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

/** True when the cone is on Squatch and the cabinet is not between the red light and that part of him. */
export function officeConeOnBody(cone, sq, k) {
  if (!cone) return false;
  return bodyPoints(sq, k).some((p) => distToCone(p.x, p.y, cone.ox, cone.oy, cone.a, cone.half, cone.len) <= 0 && !cabinetBlocks(cone.ox, cone.oy, p.x, p.y));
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

/**
 * How the office beam is painted (Brian 2026-11-29, 4:29 PM). A light see-through yellow, stronger once it is on him,
 * never solid, so the floor and the desk show through. The red light is the robot's own light, painted again on the
 * point so the beam starts exactly there.
 */
const OFFICE_LIGHT = "#e5533d";
const OFFICE_INK = "#1e2430";
export const OFFICE_BEAM = Object.freeze({
  fill: "rgba(255,230,120,0.16)",
  edge: "rgba(150,120,40,0.38)",
  found: "rgba(255,214,60,0.30)",
  foundEdge: "rgba(150,100,20,0.50)",
});

/** The same wedge as his sight, from the red light, see-through. `inside` is the stronger look, still see-through. */
export function drawOfficeCone(ctx, cone, inside) {
  ctx.save();
  clipOfficeCone(ctx);
  ctx.beginPath();
  ctx.moveTo(cone.ox, cone.oy);
  ctx.arc(cone.ox, cone.oy, cone.len, cone.a - cone.half, cone.a + cone.half);
  ctx.closePath();
  ctx.fillStyle = inside ? OFFICE_BEAM.found : OFFICE_BEAM.fill;
  ctx.fill();
  ctx.setLineDash([8, 7]);
  ctx.lineWidth = inside ? 2 : 1.5;
  ctx.strokeStyle = inside ? OFFICE_BEAM.foundEdge : OFFICE_BEAM.edge;
  ctx.stroke();
  const k = officeRobotK();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cone.ox, cone.oy, 3.4 * k, 0, Math.PI * 2);
  ctx.fillStyle = OFFICE_LIGHT;
  ctx.fill();
  ctx.lineWidth = 1.6 * k;
  ctx.strokeStyle = OFFICE_INK;
  ctx.stroke();
  ctx.restore();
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
export function officeWatchTick(w, dt, { cone, sq, k, hidden, solids, door }) {
  if (!w || w.caught || w.phase === "done") return "";
  if (!w.phase) {
    const see = !!(cone && !hidden && officeConeOnBody(cone, sq, k));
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
