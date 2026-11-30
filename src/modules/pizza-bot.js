/**
 * The hallway robot on the escape night's walk from home to the bay (step sneak, the hallway only).
 * Someone has boxed him in with crates. He is fully visible in the pen. He bumps a crate, beeps, turns,
 * and bumps the next, round and round. His cone points the way he faces: short when a crate is in front
 * of it, full when he faces the gap toward the path. No words. The beep is the game's existing "bleep".
 * Seen, the one capture rule (the same path as the sleepwalker). His cone is drawn only when Squatch is near.
 * The pen sits on the open floor left of the office gap, clear of the gap, the closing line's travel, and the keypad.
 */
import { drawRobot } from "./loading-bay-art.js";
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";

/** The numbers (one table). Pause is inside Brian's 1.5 to 2 seconds: long enough to see which way he looks and choose. The turn is long enough to follow the swing, short enough that he is not spinning forever. */
export const PIZZA = Object.freeze({
  id: "pizza-bot",
  step: "sneak",
  x: 248, // his feet, inside the pen
  y: 468,
  pause: 1.7,
  turn: 0.55,
  // west crate, south crate, east crate, then the open gap toward the hallway path (no crate)
  stops: Object.freeze([
    Object.freeze({ a: Math.PI, crate: 0 }),
    Object.freeze({ a: Math.PI / 2, crate: 1 }),
    Object.freeze({ a: 0, crate: 2 }),
    Object.freeze({ a: -Math.PI / 2, crate: null }),
  ]),
  boxes: Object.freeze([
    // Taller than his body (the body is about 67 px) and tight against him, so the pen reads as a pen.
    // The open side is north, toward the hallway path (y about 340), which stays above these tops.
    Object.freeze({ x: 110, y: 370, w: 98, h: 104 }), // west, right edge at 208, against his side (body at 210)
    Object.freeze({ x: 190, y: 472, w: 116, h: 88 }), // south, top at his feet, in front of him
    Object.freeze({ x: 290, y: 370, w: 98, h: 104 }), // east, left edge at 290, against his side; right edge 388, left of the gap (431)
  ]),
});

/** A fresh robot (kept on the escape's own state, so ↺ and the chapter reset clear him). */
export function newPizza() {
  return { t: 0 };
}

function pizzaAng(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Which way he looks right now: the stop, whether he is holding still, and the angle. */
export function pizzaFace(p) {
  const S = PIZZA,
    span = S.pause + S.turn,
    u = ((p && p.t) || 0) % (span * S.stops.length),
    i = Math.floor(u / span),
    local = u - i * span,
    holding = local < S.pause,
    a0 = S.stops[i].a,
    a1 = S.stops[(i + 1) % S.stops.length].a;
  return {
    i,
    holding,
    a: holding ? a0 : a0 + pizzaAng(a0, a1) * ((local - S.pause) / S.turn),
    crate: holding ? S.stops[i].crate : null,
  };
}

/** How far the cone reaches at angle `a`: it stops at the first crate the wedge touches, else `full`. */
export function pizzaReach(a, half, full) {
  const eye = { x: PIZZA.x, y: PIZZA.y - 28 };
  let best = full;
  for (const ang of [a - half, a, a + half]) {
    const dx = Math.cos(ang),
      dy = Math.sin(ang);
    for (const box of PIZZA.boxes) {
      const hit = pizzaRayBox(eye.x, eye.y, dx, dy, box);
      if (hit != null && hit < best) best = hit;
    }
  }
  return best < full ? Math.max(12, best - 4) : full;
}

function pizzaRayBox(ox, oy, dx, dy, box) {
  let t0 = 0,
    t1 = 1e9;
  const slabs = [
    [dx, ox, box.x, box.x + box.w],
    [dy, oy, box.y, box.y + box.h],
  ];
  for (const [d, o, min, max] of slabs) {
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
      continue;
    }
    let ta = (min - o) / d,
      tb = (max - o) / d;
    if (ta > tb) {
      const s = ta;
      ta = tb;
      tb = s;
    }
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0 > 0 ? t0 : null;
}

/** The game's robot facing: 1 right, -1 left, 0 toward us, 2 away. The nearest of the four ways he looks. */
export function pizzaRobotF(a) {
  const dirs = [
    { a: 0, f: 1 },
    { a: Math.PI / 2, f: 0 },
    { a: Math.PI, f: -1 },
    { a: -Math.PI / 2, f: 2 },
  ];
  return dirs.reduce((best, d) => (Math.abs(pizzaAng(d.a, a)) < Math.abs(pizzaAng(best.a, a)) ? d : best)).f;
}

/** One step. He beeps once each time he arrives facing a crate (the bump). */
export function pizzaTick(p, dt, onBump) {
  if (!p) return;
  const was = pizzaFace(p);
  p.t += dt || 0;
  const now = pizzaFace(p);
  const arrived = now.holding && now.crate != null && (!was.holding || was.i !== now.i);
  const first = p.bumped == null && now.holding && now.crate != null;
  if ((arrived || first) && p.bumped !== now.i) {
    p.bumped = now.i;
    onBump && onBump();
  }
}

/** Where his feet are. He stays in the pen; only the way he looks changes. */
export function pizzaAt() {
  return { x: PIZZA.x, y: PIZZA.y };
}

/** His cone, short against a crate and full toward the gap. Null only when there is no robot. */
export function pizzaCone(p, coneFrom, size) {
  if (!p) return null;
  const face = pizzaFace(p),
    len = pizzaReach(face.a, size.half, size.len);
  return { ...coneFrom(PIZZA.id, PIZZA.x, PIZZA.y, face.a, { half: size.half, len }), nearOnly: true };
}

/** One crate in the rooms' cardboard colours: a lid line and a strip of tape, no words. */
function pizzaOneBox(ctx, box) {
  const L = LOCKED_LOOK,
    { x, y, w, h } = box;
  lookRound(ctx, x, y, w, h, 3);
  lookFill(ctx, L.crate, 2.5);
  ctx.fillStyle = L.crateDark;
  ctx.fillRect(x + 2, y + 2, w - 4, Math.min(7, h * 0.22));
  ctx.beginPath();
  ctx.moveTo(x + 2, y + Math.min(9, h * 0.24));
  ctx.lineTo(x + w - 2, y + Math.min(9, h * 0.24));
  ctx.lineWidth = 2;
  ctx.strokeStyle = L.ink;
  ctx.stroke();
  ctx.fillStyle = L.paper;
  ctx.fillRect(x + w / 2 - 4, y + 2, 8, h - 4);
}

/** One crate of the pen, by index. */
export function drawPizzaCrate(ctx, i) {
  pizzaOneBox(ctx, PIZZA.boxes[i]);
}

/** The pen, back crates first so the front one sits in front. */
export function drawPizzaBoxes(ctx) {
  const order = PIZZA.boxes.map((b, i) => i).sort((i, j) => PIZZA.boxes[i].y - PIZZA.boxes[j].y);
  for (const i of order) pizzaOneBox(ctx, PIZZA.boxes[i]);
}

/** The game's delivery robot at `at`, looking the way he faces. `k` is his size (the room's grown-up height / 47). */
export function drawPizzaBot(ctx, p, at, k) {
  drawRobot(ctx, at.x, at.y, pizzaRobotF(pizzaFace(p).a), k, 0, 0);
}
