/**
 * Mops takes his bucket to work (Brian 2026-11-29: "Shouldn't he take the bucket when he goes ... to work?" Then: "A but he
 * should butt it with his head like a goat."). At the goodbye he walks round to the bucket's left side, lowers his head
 * (his own drawing, the head dropped: no new pose), and butts it: the bucket rolls ahead a short way on its wheels, he
 * steps after it, lifts his head, and does it again, until both are out of the door. Until he is back (home alone, the
 * evening) the bucket is out of the room (mop-bucket.js setHomeBucketAway).
 * One state machine, ticked by the morning (morning.js "butt" step); it only says where Mops and the bucket are.
 */
import { HOME_BUCKET } from "./mop-bucket.js";

export const BUTT = Object.freeze({
  behind: 74, // how far left of the bucket's middle Mops stands to butt it (feet)
  stepPx: 76, // how far one butt rolls the bucket
  outAt: 862, // the bucket's middle once it is out of the door (game x)
  dip: 0.24, // seconds the head goes down before a butt
  roll: 0.5, // seconds the bucket rolls
  rest: 0.2, // seconds standing back up, a step back, before the next
  drop: 10, // how far his head drops (the engine's headDrop, his units)
  stepBack: 22,
  y: 566, // his feet's line while he butts (the bucket's floor, in front of its wheels' line)
});

/** A fresh butt: Mops to walk to the bucket's left first. */
export function newButt() {
  return { phase: "to", n: 0, t: 0, dx: 0, from: 0, drop: 0, mopsX: HOME_BUCKET.cx - BUTT.behind, done: false };
}
/** Where Mops walks to first. */
export function buttStart() {
  return { x: HOME_BUCKET.cx - BUTT.behind + BUTT.stepBack, y: BUTT.y }; // (where the first dip stands: no jump when he arrives)
}
const ease = (u) => u * u * (3 - 2 * u);
/**
 * One step of `dt` seconds. `arrived`: Mops has reached the place to stand (phase "to"). Returns the state with: `dx` (how far
 * the bucket has rolled from its place), `drop` (his head's drop), `mopsX` (where his feet should be: the head on the bucket),
 * `walking` (his legs step), `done` (the bucket is out of the room: he goes on out of the door).
 */
export function tickButt(b, dt, arrived) {
  if (b.done) return b;
  b.t += dt;
  switch (b.phase) {
    case "to":
      if (arrived) Object.assign(b, { phase: "dip", t: 0, mopsX: HOME_BUCKET.cx + b.dx - BUTT.behind + BUTT.stepBack });
      b.walking = !arrived;
      break;
    case "dip": {
      b.walking = false;
      b.drop = BUTT.drop * ease(Math.min(1, b.t / BUTT.dip));
      if (b.t >= BUTT.dip) Object.assign(b, { phase: "roll", t: 0, from: b.dx, fromX: b.mopsX });
      break;
    }
    case "roll": {
      const u = ease(Math.min(1, b.t / BUTT.roll));
      b.dx = b.from + BUTT.stepPx * u;
      b.mopsX = b.fromX + BUTT.stepPx * u + (BUTT.stepBack * 0 );
      b.walking = u < 1;
      if (b.t >= BUTT.roll) {
        b.n++;
        HOME_BUCKET.cx + b.dx >= BUTT.outAt - 40 ? Object.assign(b, { phase: "out", t: 0 }) : Object.assign(b, { phase: "rest", t: 0, fromX: b.mopsX });
      }
      break;
    }
    case "rest":
      b.drop = BUTT.drop * (1 - ease(Math.min(1, b.t / BUTT.rest)));
      b.mopsX = b.fromX - BUTT.stepBack * ease(Math.min(1, b.t / BUTT.rest));
      b.walking = false;
      if (b.t >= BUTT.rest) Object.assign(b, { phase: "dip", t: 0 });
      break;
    case "out":
      // the last butt sends it through the door: it rolls on, and is gone
      b.drop = BUTT.drop * (1 - ease(Math.min(1, b.t / 0.25)));
      b.dx += 260 * dt;
      b.walking = false;
      if (HOME_BUCKET.cx + b.dx >= BUTT.outAt + 30 || b.t > 1.2) b.done = true;
      break;
  }
  return b;
}
