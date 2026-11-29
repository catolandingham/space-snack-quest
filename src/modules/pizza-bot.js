/**
 * The pizza bot (fix 50, the third late-night obstacle). On the night walk through the hallway, on the way to the
 * bay (evening step nightway), a robot stands behind a stack of boxes on the front of the floor. He leans out to the
 * left to peek, and his cone pops out on that side. No words. Seen, the one capture rule (the same path as the
 * sleepwalker). His cone is drawn only when Squatch is near. The door-to-door walk (hall door to bay door, along the
 * back of the floor) stays outside the cone.
 * Brian 2026-11-28: "some could be hallway, some could be in the main hall."
 */
import { drawRobot } from "./loading-bay-art.js";
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";

/** The numbers (one table): where he hides, the lean, the peek clock, and the boxes. */
export const PIZZA = Object.freeze({
  id: "pizza-bot",
  step: "nightway",
  x: 548, // his feet while he is tucked behind the stack
  y: 446,
  lean: -64, // how far he slides left, in pixels, at a full peek
  tilt: -0.38, // how far he leans (radians) at a full peek
  a: Math.PI / 2 + 0.62, // the cone, down and to the left: the side he leans out
  hidden: 3.4, // seconds behind the boxes, no cone
  peek: 1.6, // seconds he leans out and back
  out: 0.7, // the cone is on once the lean has reached this (0 to 1)
  boxes: Object.freeze([
    Object.freeze({ x: 504, y: 458, w: 92, h: 50 }), // the big one on the floor
    Object.freeze({ x: 518, y: 426, w: 66, h: 36 }),
    Object.freeze({ x: 528, y: 400, w: 46, h: 30 }),
  ]),
});

/** A fresh pizza bot (kept on the evening's own state, so ↺ and the chapter reset clear him). */
export function newPizza() {
  return { t: 0 };
}

/** How far he is leaned out (0 tucked, 1 fully out, then back to 0). */
export function pizzaPeek(p) {
  if (!p) return 0;
  const S = PIZZA,
    u = p.t % (S.hidden + S.peek);
  if (u < S.hidden) return 0;
  return Math.sin(((u - S.hidden) / S.peek) * Math.PI);
}

/** Where his feet are now. */
export function pizzaAt(p) {
  return { x: PIZZA.x + PIZZA.lean * pizzaPeek(p), y: PIZZA.y };
}

/** One step: his clock runs. The lean comes from the clock. */
export function pizzaTick(p, dt) {
  if (p) p.t += dt;
}

/** His cone once he has leaned out (coneFrom's shape, on the peek side), else null. */
export function pizzaCone(p, coneFrom, size) {
  if (!p || pizzaPeek(p) < PIZZA.out) return null;
  const at = pizzaAt(p);
  return { ...coneFrom(PIZZA.id, at.x, at.y, PIZZA.a, size), nearOnly: true };
}

/** One crate in the rooms' cardboard colours: a lid line and a strip of tape, no words. */
function oneBox(ctx, x, y, w, h) {
  const L = LOCKED_LOOK;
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

/** The stack, bottom box last so it sits in front of the two above it. */
export function drawPizzaBoxes(ctx) {
  const boxes = PIZZA.boxes;
  for (let i = boxes.length - 1; i >= 0; i--) oneBox(ctx, boxes[i].x, boxes[i].y, boxes[i].w, boxes[i].h);
}

/**
 * The game's delivery robot at `at`, leaned out by the peek. `k` is his size (the room's grown-up height / 47, as
 * the bay draws its robots).
 */
export function drawPizzaBot(ctx, p, at, k) {
  const peek = pizzaPeek(p);
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(PIZZA.tilt * peek);
  ctx.translate(-at.x, -at.y);
  drawRobot(ctx, at.x, at.y, -1, k, 0, 0);
  ctx.restore();
}
