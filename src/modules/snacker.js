/**
 * The midnight snacker (fix 50, the second late-night obstacle). On the night walk through the main hall, on the way
 * to the bin (evening step backhall, the walk home through the main hall), a worker stands at the snack bar's counter,
 * by its front end, eating a snack from it as fast as he can (hand to mouth, chomp chomp chomp). His cone is on the
 * whole time (Brian 2026-11-29: "His cone should stay on when he's snacking, right? ... His cone isn't everywhere"):
 * while he eats it points still the way he faces, at the counter's front end and his snacks (`still`). A thunk is the
 * warning: he stops eating, and over the warning his cone swings down to the start of his sweep; then it sweeps along
 * the floor to his left; then it swings back to his snacks as he starts eating again (`back`). No words. Seen in any
 * of these, the one capture rule (the same path as the sleepwalker). His cone is drawn only when Squatch is near. He is
 * drawn at the hall's adult-guest height, so he stands taller than Squatch. The straight door-to-door walk stays
 * outside his cone in every phase; the floor just off that line (between it, the counter's front end and the bottom
 * wall) does not. The way past him stays open: the straight walk, and all the floor left of him and above the stools.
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
  quiet: 2.8, // seconds he eats, his cone still at `still` (after `back`, the swing back to it)
  warn: 0.7, // after the thunk: he stops eating, his cone swings from `still` down to a0
  sweep: 1.6, // the cone sweeps from a0 to a1
  still: 0.3, // while he eats: to his right and a little down, at the counter's front end and his snacks (radians)
  back: 0.5, // seconds at the start of eating for his cone to swing back from a1 to `still`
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

/** A smooth 0-to-1 ease (no pop at either end). */
function snackerEase(k) {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
}

/**
 * Which way his cone points: `still` while he eats (after swinging back from a1 over `back`), swinging from `still` down
 * to a0 over the warning, then from a0 to a1 in the sweep. The swings go through "down" (pi / 2), never across the
 * straight walk above him.
 */
export function snackerAngle(p) {
  const S = SNACKER,
    u = ((p && p.t) || 0) % CYCLE;
  // (the very first time he eats, at the start of the step, there is no sweep to swing back from)
  if (u < S.quiet) return u < S.back && p.t >= CYCLE ? S.a1 + (S.still - S.a1) * snackerEase(u / S.back) : S.still;
  if (u < S.quiet + S.warn) return S.still + (S.a0 - S.still) * snackerEase((u - S.quiet) / S.warn);
  return S.a0 + (S.a1 - S.a0) * Math.max(0, Math.min(1, (u - S.quiet - S.warn) / S.sweep));
}

/** One step. `onThunk` plays once each time the warning starts. He does not move. */
export function snackerTick(p, dt, onThunk) {
  if (!p) return;
  p.t += dt;
  const n = Math.floor(p.t / CYCLE),
    u = p.t - n * CYCLE;
  if (u >= SNACKER.quiet && p.thunk !== n) ((p.thunk = n), onThunk && onThunk());
}

/** His cone (coneFrom's shape), in every phase. `nearOnly`: drawn only when Squatch is near. */
export function snackerCone(p, coneFrom, size) {
  return { ...coneFrom(SNACKER.id, SNACKER.x, SNACKER.y, snackerAngle(p), size), nearOnly: true };
}

/** Which way he faces: toward his cone (to his right, the counter, while he eats; to his left once it swings past down). */
export function snackerFacing(p) {
  return Math.cos(snackerAngle(p)) < 0 ? -1 : 1;
}

/** How fast he eats while quiet (Brian 2026-11-29, "voraciously snacking"): one bite every `bite` seconds. */
export const SNACKER_EATING = Object.freeze({ bite: 0.8, up: 0.14, down: 0.14, chomps: 3 });

/**
 * While quiet (no thunk yet, no cone) he eats: how far his snack hand is up, 0 (down) to 1 (at his mouth), or null when
 * he is not eating (the thunk has played, or his cone sweeps: arms down, he looks). Each bite: the hand comes up fast,
 * three quick chomps at his mouth, and down again.
 */
export function snackerChomp(p) {
  if (snackerPhase(p) !== "quiet") return null;
  const E = SNACKER_EATING,
    v = (((p && p.t) || 0) % (SNACKER.quiet + SNACKER.warn + SNACKER.sweep)) % E.bite,
    held = E.bite - E.up - E.down;
  if (v < E.up) return v / E.up;
  if (v < E.up + held) return 0.86 + 0.14 * Math.abs(Math.cos(((v - E.up) / held) * Math.PI * E.chomps));
  return Math.max(0, 1 - (v - E.up - held) / E.down);
}

/** Draws him (Lou, the game's own worker drawing) at `at` ({ x, y }, his feet), `h` the room's grown-up height. While
 * quiet and not running to an alarm (`f` not given) he eats his snack; else his arms are down. */
export function drawSnacker(ctx, at, h, p, f) {
  const c = f ? null : snackerChomp(p);
  drawAlienWorker(ctx, SNACKER.who, at.x, at.y, h, c == null ? { f: f || snackerFacing(p) } : { f: snackerFacing(p), arms: "eat", chomp: c });
  return true;
}
