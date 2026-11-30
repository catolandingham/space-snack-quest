/**
 * The hallway robot on the escape night, penned in the bottom-right corner (step sneak, and still there on the
 * way back, step tohall). The right wall and the front wall close two sides. Two crates, taller than his body,
 * close the other two. He turns at one steady pace and bounces back a little each time he faces a crate.
 * His cone comes from the red light on his antenna and is drawn over the crates. It covers part of the path
 * only while he faces the hall. No words. The bump is the game's existing "bleep".
 * The janitor (JANITOR) stands by the pen on the way back only. He is drawn with the guard drawing.
 */
import { drawRobot } from "./loading-bay-art.js";
import { ROBOT_SIZE } from "./loading-bay-place.js";
import { adultPxFor } from "./room-sizes.js";
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";

const LIGHT = ROBOT_SIZE.h * 1.1 * (adultPxFor("passage") / 47);

/** The corner pen. `spin` is one full turn: slow enough that a kid can see the cone leave the path and walk. */
export const PIZZA = Object.freeze({
  id: "pizza-bot",
  step: "sneak",
  back: "tohall",
  x: 848, // feet, in the bottom-right corner (walk floor ends at x 900, y 590)
  y: 570,
  spin: 9,
  bounce: 14,
  bumpWin: 0.32,
  light: LIGHT,
  // facing a crate: west (the left crate) and north (the crate toward the hall)
  bumps: Object.freeze([
    Object.freeze({ a: 2.34, dx: 1, dy: 0 }), // the west crate sits below his light, so this look is down-left
    Object.freeze({ a: -Math.PI / 2, dx: 0, dy: 1 }),
  ]),
  boxes: Object.freeze([
    Object.freeze({ x: 698, y: 478, w: 108, h: 100 }), // west, right edge 806, against his side (body at 810)
    Object.freeze({ x: 790, y: 430, w: 110, h: 100 }), // north, top just under the red light so the cone goes over it; bottom toward his feet
  ]),
});

/** The janitor on the return walk. He looks at the robot, then glances down the hall. Both times are long enough to read. */
export const JANITOR = Object.freeze({
  id: "janitor",
  step: "tohall",
  x: 640,
  y: 500,
  watch: 3.2,
  glance: 1.8,
  lean: 0.16, // a small lean toward the crates, on the guard drawing
  atRobot: 0.35, // down-right, at the penned robot, away from the walk
  glanceA: -1.4, // up the hall, toward the bay door and the path along the back wall
});

export function newPizza() {
  return { t: 0 };
}

export function newJanitor() {
  return { t: 0, said: false };
}

function pizzaAng(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** His facing. t 0 is east (the right wall). The angle grows at one steady rate. */
export function pizzaSpin(p) {
  const u = ((p && p.t) || 0) % PIZZA.spin;
  let a = (u / PIZZA.spin) * Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  return { a, u };
}

function pizzaBump(a) {
  let x = 0,
    y = 0;
  for (const b of PIZZA.bumps) {
    const d = Math.abs(pizzaAng(a, b.a));
    if (d < PIZZA.bumpWin) {
      const k = Math.cos((d / PIZZA.bumpWin) * Math.PI * 0.5);
      x += b.dx * PIZZA.bounce * k;
      y += b.dy * PIZZA.bounce * k;
    }
  }
  return { x, y };
}

/** Feet, plus the bounce back off a crate when he is facing one. */
export function pizzaAt(p) {
  const b = pizzaBump(pizzaSpin(p).a);
  return { x: PIZZA.x + b.x, y: PIZZA.y + b.y };
}

/** True when this facing puts the cone over the hallway path (the back lane near the bay door). */
export function pizzaFacesHall(a) {
  return Math.abs(pizzaAng(a, -Math.PI / 2)) < 0.55;
}

export function pizzaTick(p, dt, onBump) {
  if (!p) return;
  const was = pizzaSpin(p).a;
  p.t += dt || 0;
  const now = pizzaSpin(p).a;
  for (const b of PIZZA.bumps) {
    const before = Math.abs(pizzaAng(was, b.a)) < PIZZA.bumpWin;
    const after = Math.abs(pizzaAng(now, b.a)) < PIZZA.bumpWin;
    if (after && !before) onBump && onBump();
  }
}

/** The cone from the red light. Full length: the crates do not cut it. */
export function pizzaCone(p, coneFrom, size) {
  if (!p) return null;
  const at = pizzaAt(p),
    a = pizzaSpin(p).a,
    // long enough to clear the crates and cover the floor just beyond them, not the door lane along the back wall
    c = coneFrom(PIZZA.id, at.x, at.y, a, { half: size.half, len: Math.min(size.len, 62) });
  c.ox = at.x;
  c.oy = at.y - PIZZA.light;
  c.nearOnly = true;
  return c;
}

export function pizzaRobotF(a) {
  const dirs = [
    { a: 0, f: 1 },
    { a: Math.PI / 2, f: 0 },
    { a: Math.PI, f: -1 },
    { a: -Math.PI / 2, f: 2 },
  ];
  return dirs.reduce((best, d) => (Math.abs(pizzaAng(a, d.a)) < Math.abs(pizzaAng(a, best.a)) ? d : best)).f;
}

/** Glance rhythm. `glance` is true while he looks down the hall. */
export function janitorPhase(p) {
  const span = JANITOR.watch + JANITOR.glance,
    u = ((p && p.t) || 0) % span,
    glance = u >= JANITOR.watch;
  return { glance, a: glance ? JANITOR.glanceA : JANITOR.atRobot, u };
}

export function janitorTick(p, dt) {
  if (p) p.t += dt || 0;
}

/** His cone, from his eyes, the way he is looking. */
export function janitorCone(p, coneFrom, size) {
  if (!p) return null;
  const ph = janitorPhase(p),
    c = coneFrom(JANITOR.id, JANITOR.x, JANITOR.y, ph.a, size);
  c.oy = JANITOR.y - 78;
  c.nearOnly = true;
  return c;
}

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

export function drawPizzaCrate(ctx, i) {
  pizzaOneBox(ctx, PIZZA.boxes[i]);
}

export function drawPizzaBoxes(ctx) {
  const order = PIZZA.boxes.map((b, i) => i).sort((i, j) => PIZZA.boxes[i].y - PIZZA.boxes[j].y);
  for (const i of order) pizzaOneBox(ctx, PIZZA.boxes[i]);
}

export function drawPizzaBot(ctx, p, at, k) {
  drawRobot(ctx, at.x, at.y, pizzaRobotF(pizzaSpin(p).a), k, 0, 0);
}
