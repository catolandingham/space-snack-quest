/**
 * The midnight snacker (fix 50, the second late-night obstacle). On the night walk through the main hall, on the way
 * to the bin (evening step backhall, the walk home through the main hall), a worker stands at the snack bar's counter,
 * by its front end, sneaking a snack from it. A thunk is the warning; then his cone sweeps. No words. Seen, the
 * one capture rule (the same path as the sleepwalker). His cone is drawn only when Squatch is near. He is drawn at the
 * hall's adult-guest height, so he stands taller than Squatch. The straight door-to-door walk stays outside the sweep;
 * the floor just off that line (between it, the counter's front end and the bottom wall) does not.
 * Brian 2026-11-28: "people out late night for a snack ... more cones that they always have to hide from."
 * He is Lou, the round orange janitor (alien-workers.js), not a guest: Brian 2026-11-29 picked H from the sheet of looks
 * ("it's H, go with H"; the teal guest was the night jogger's too). Lou was replaced that afternoon, so he is the replaced
 * janitor sneaking a snack. Caught, the card says "A worker" (loading-bay-lines.js lockup-worker).
 * Brian 2026-11-29 (phone shot of the walk home): "Having vending machine appear out of nowhere doesn't make sense -
 * also, we can walk over it ... Maybe move it to counter of bar?" So there is no vending machine any more (it was drawn
 * only on this step): he stands at the bar counter the hall already has, and nothing new is drawn.
 */
import { drawAlienWorker } from "./alien-workers.js";

/** The numbers (one table): where he stands, his clock, and the sweep. */
export const SNACKER = Object.freeze({
  id: "snacker",
  step: "backhall",
  who: "lou", // the alien janitor (alien-workers.js), drawn at the hall's adult-guest height
  // his feet: at the bar counter's left side (party-hall.js HALL_COUNTER, from x 806), by its front end (548) and the
  // snacks on it, below its lower stool (room-model.js stool-low, drawn down to 472, so it still shows over his head)
  x: 780,
  y: 550,
  quiet: 2.8, // seconds with no cone
  warn: 0.7, // after the thunk, before the cone
  sweep: 1.6, // the cone sweeps from a0 to a1
  a0: 1.8, // down along the counter's front end, toward the bottom wall
  a1: 2.4, // down and to his left, along the bottom wall (the straight walk to the home door stays outside this, about 36 px clear)
});

const CYCLE = SNACKER.quiet + SNACKER.warn + SNACKER.sweep;

/** A fresh snacker (kept on the evening's own state, so ↺ and the chapter reset clear him). */
export function newSnacker() {
  return { t: 0, thunk: -1 };
}

/** "quiet", "warn" (the thunk has played, the cone has not), or "sweep". */
export function snackerPhase(p) {
  if (!p) return "quiet";
  const u = p.t % CYCLE;
  if (u < SNACKER.quiet) return "quiet";
  if (u < SNACKER.quiet + SNACKER.warn) return "warn";
  return "sweep";
}

/** Which way his cone points during the sweep (a0 at the start, a1 at the end). */
export function snackerAngle(p) {
  const u = ((p && p.t) || 0) % CYCLE,
    k = Math.max(0, Math.min(1, (u - SNACKER.quiet - SNACKER.warn) / SNACKER.sweep));
  return SNACKER.a0 + (SNACKER.a1 - SNACKER.a0) * k;
}

/** One step. `onThunk` plays once each time the warning starts. He does not move. */
export function snackerTick(p, dt, onThunk) {
  if (!p) return;
  p.t += dt;
  const n = Math.floor(p.t / CYCLE),
    u = p.t - n * CYCLE;
  if (u >= SNACKER.quiet && p.thunk !== n) ((p.thunk = n), onThunk && onThunk());
}

/** His cone while it sweeps (coneFrom's shape), else null. `nearOnly`: drawn only when Squatch is near. */
export function snackerCone(p, coneFrom, size) {
  return snackerPhase(p) === "sweep" ? { ...coneFrom(SNACKER.id, SNACKER.x, SNACKER.y, snackerAngle(p), size), nearOnly: true } : null;
}

/** Which way he faces: toward his cone while it sweeps (to his left), else toward the counter (to his right). */
export function snackerFacing(p) {
  return snackerPhase(p) === "sweep" && Math.cos(snackerAngle(p)) < 0 ? -1 : 1;
}

/** Draws him (Lou, the game's own worker drawing) at `at` ({ x, y }, his feet), `h` the room's grown-up height. */
export function drawSnacker(ctx, at, h, p, f) {
  drawAlienWorker(ctx, SNACKER.who, at.x, at.y, h, { f: f || snackerFacing(p) });
  return true;
}
