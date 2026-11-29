/**
 * The pizza bot (fix 50, the third late-night obstacle). On the night walk through the hallway, on the way to the
 * bay (escape step sneak, the night walk from home to the bay), in the hallway, a robot stands behind a stack of boxes on the open floor left of the office
 * door. He leans out to the left to peek, and his cone pops out on that side. No words. Seen, the one capture rule (the same path as the
 * sleepwalker). His cone is drawn only when Squatch is near. The door-to-door walk (hall door to bay door, along the
 * back of the floor) stays outside the cone.
 * Brian 2026-11-28: "some could be hallway, some could be in the main hall."
 */
import { drawRobot } from "./loading-bay-art.js";
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";

/** The numbers (one table): where he hides, the lean, the peek clock, and the boxes. */
export const PIZZA = Object.freeze({
  id: "pizza-bot",
  step: "sneak",
  x: 250, // tucked feet: the stack covers him, and a full lean still ends left of the office gap (x 431)
  y: 505,
  lean: 90, // he slides right, toward the opening, without crossing it
  tilt: 0.18, // a small lean; his head stays left of the gap
  a: 0.45, // the cone, right and down, onto the floor in front of the opening
  hidden: 3.4, // seconds behind the boxes, no cone
  peek: 1.6, // seconds he leans out and back
  out: 0.7, // the cone is on once the lean has reached this (0 to 1)
  // taller and wider than the delivery robot (about 129 by 76 at this room's size), so a tucked bot is covered
  boxes: Object.freeze([
    Object.freeze({ x: 175, y: 420, w: 165, h: 120 }), // the big one on the floor (front edge at 540, right edge at 340)
    Object.freeze({ x: 195, y: 355, w: 125, h: 75 }),
    Object.freeze({ x: 215, y: 300, w: 90, h: 62 }),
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
  drawRobot(ctx, at.x, at.y, PIZZA.lean < 0 ? -1 : 1, k, 0, 0);
  ctx.restore();
}
