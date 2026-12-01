/**
 * Mops takes his bucket to work (Brian 2026-11-29: "Shouldn't he take the bucket when he goes ... to work?" Then: "A but he
 * should butt it with his head like a goat."). At the goodbye he walks round to the bucket's left side, lowers his head
 * (his own drawing, the head dropped: no new pose), and butts it: the bucket rolls ahead a short way on its wheels, he
 * steps after it, lifts his head, and does it again, until both are out of the door. Until he is back (home alone, the
 * evening) the bucket is out of the room (mop-bucket.js setHomeBucketAway). On Day 1 he brings it home the same way in reverse
 * when he comes home for the talk after the party (party-talk.js, newButtIn and tickButtIn below).
 * One state machine each way, ticked by the morning (morning.js "butt" step, home-morning.js) and the talk; it only says where
 * Mops and the bucket are.
 */
import { HOME_BUCKET, setHomeBucketAway, setHomeBucketCarry } from "./mop-bucket.js";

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

// Where Squatch's feet are in the bucket's way (the floor band from the bucket to the door), and where he steps up to to clear it.
const BUTT_PATH = Object.freeze({ x0: HOME_BUCKET.cx - 120, x1: BUTT.outAt + 60, y0: BUTT.y - 70, y1: BUTT.y + 40 });
export const BUTT_CLEAR_Y = BUTT.y - 105;
/** True when Squatch's feet are in the way of the bucket (or of Mops walking round to it). */
export function squatchInButtPath(p) {
  return !!p && p.x >= BUTT_PATH.x0 && p.x <= BUTT_PATH.x1 && p.y >= BUTT_PATH.y0 && p.y <= BUTT_PATH.y1;
}
/**
 * Where the home bucket is, from the game state alone, every frame (morning.js tick): out on the floor while Mops butts it
 * (Day 1's ch1Morning or Day 2's ch1HomeMorning, and Day 1's ch1PartyNow while he butts it home), out of the room from the last
 * butt until he is back with it (Day 1's home alone, evening and party until he butts it in through the door for the talk at
 * home; Day 2 until the morning is over), and in its place otherwise. So the chapter reset (ch1ResetState empties these fields)
 * and ↺ (the step restart brings back an earlier copy of them) put it back with nothing of their own to clear.
 */
export function syncHomeBucket(e) {
  const m = e.get("ch1Morning"),
    hm = e.get("ch1HomeMorning"),
    pn = e.get("ch1PartyNow");
  let away = false,
    carry = 0;
  if (m) {
    const b = m.step === "butt" && m.butt;
    b && !b.done ? (carry = b.dx || 0) : (away = m.step === "butt" || m.step === "leave" || m.step === "home");
  } else if (hm && e.get("ch1Day2") && hm.step !== "done" && hm.step !== "night") {
    const b = hm.out === "butt" && hm.butt;
    b && !b.done ? (carry = b.dx || 0) : (away = hm.out === "butt" || hm.out === "after" || hm.out === "gone");
  } else if (!e.get("ch1Day2") && pn) {
    // Day 1's evening (Brian 2026-11-30: "first evening the bucket is back but ganitor hasn't returned", then "the first night,
    // Mops doesn't bring back in the bucket, and then it magically appears the second morning"): Mops has it at work through the
    // party and his clean-up; it is home once he has butted it in through the door, coming home for the talk (party-talk.js), and
    // stays home once the party is over (the TV story, bedtime, and on into Day 2).
    const b = pn.bucketIn;
    b && !b.done ? (carry = b.dx || 0) : (away = !b && pn.scene !== "done");
  }
  setHomeBucketAway(away);
  setHomeBucketCarry(carry);
}
/** A fresh butt: Mops to walk to the bucket's left first. */
export function newButt() {
  return { phase: "to", n: 0, t: 0, dx: 0, from: 0, drop: 0, mopsX: HOME_BUCKET.cx - BUTT.behind, done: false };
}
/** Where Mops walks to first. */
export function buttStart() {
  return { x: HOME_BUCKET.cx - BUTT.behind + BUTT.stepBack, y: BUTT.y }; // (where the first dip stands: no jump when he arrives)
}
const buttEase = (u) => u * u * (3 - 2 * u);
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
      b.drop = BUTT.drop * buttEase(Math.min(1, b.t / BUTT.dip));
      if (b.t >= BUTT.dip) Object.assign(b, { phase: "roll", t: 0, from: b.dx, fromX: b.mopsX });
      break;
    }
    case "roll": {
      const u = buttEase(Math.min(1, b.t / BUTT.roll));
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
      b.drop = BUTT.drop * (1 - buttEase(Math.min(1, b.t / BUTT.rest)));
      b.mopsX = b.fromX - BUTT.stepBack * buttEase(Math.min(1, b.t / BUTT.rest));
      b.walking = false;
      if (b.t >= BUTT.rest) Object.assign(b, { phase: "dip", t: 0 });
      break;
    case "out":
      // the last butt sends it through the door: it rolls on, and is gone
      b.drop = BUTT.drop * (1 - buttEase(Math.min(1, b.t / 0.25)));
      b.dx += 260 * dt;
      b.walking = false;
      if (HOME_BUCKET.cx + b.dx >= BUTT.outAt + 30 || b.t > 1.2) b.done = true;
      break;
  }
  return b;
}

/**
 * Mops brings his bucket home (Brian 2026-11-30: "the first night, Mops doesn't bring back in the bucket, and then it magically
 * appears the second morning. We need to fix that."): the morning's butt in reverse. The bucket comes in through the door where
 * the morning's last butt sent it out (BUTT.outAt + 30), Mops behind it on its right, facing it; he lowers his head (his own
 * drawing, the head dropped), butts it, it rolls toward its place, he lifts his head and steps back, and again (as many butts as
 * the morning's, so each roll is about as long), until it stands in its place. Each butt starts with his head on the bucket (he
 * steps back in as his head goes down). `clearing`: Squatch is in its way and steps up out of it first.
 */
export const BUTT_IN = Object.freeze({ from: BUTT.outAt + 30 - HOME_BUCKET.cx, butts: Math.max(1, Math.round((BUTT.outAt + 30 - HOME_BUCKET.cx) / BUTT.stepPx)) });
/** A fresh butt home: the bucket at the door, Mops behind it, head up. */
export function newButtIn(clearing = false) {
  const dx = BUTT_IN.from;
  return { phase: "dip", n: 0, t: 0, dx, from: dx, drop: 0, mopsX: HOME_BUCKET.cx + dx + BUTT.behind - BUTT.stepBack, fromX: 0, dipFrom: null, walking: false, done: false, clearing: !!clearing, home: true };
}
/** One step of `dt` seconds of the butt home: as tickButt, toward the bucket's place (dx down to 0); `done` once it is there. */
export function tickButtIn(b, dt) {
  if (b.done) return b;
  b.t += dt;
  const step = BUTT_IN.from / BUTT_IN.butts;
  switch (b.phase) {
    case "dip": {
      // head down, and (after the first) the step back in, so his head is on the bucket for every butt
      const u = buttEase(Math.min(1, b.t / BUTT.dip)),
        at = HOME_BUCKET.cx + b.dx + BUTT.behind - BUTT.stepBack;
      b.dipFrom == null && (b.dipFrom = b.mopsX);
      b.walking = false;
      b.drop = BUTT.drop * u;
      b.mopsX = b.dipFrom + (at - b.dipFrom) * u;
      if (b.t >= BUTT.dip) Object.assign(b, { phase: "roll", t: 0, from: b.dx, fromX: at, mopsX: at, dipFrom: null });
      break;
    }
    case "roll": {
      const u = buttEase(Math.min(1, b.t / BUTT.roll)),
        to = Math.max(0, b.from - step);
      b.dx = b.from + (to - b.from) * u;
      b.mopsX = b.fromX + (b.dx - b.from);
      b.walking = u < 1;
      if (b.t >= BUTT.roll) {
        b.dx = to;
        b.n++;
        Object.assign(b, { phase: "rest", t: 0, fromX: b.mopsX });
      }
      break;
    }
    case "rest":
      // head up and a step back (to his right); in its place now, he is done
      b.drop = BUTT.drop * (1 - buttEase(Math.min(1, b.t / BUTT.rest)));
      b.mopsX = b.fromX + BUTT.stepBack * buttEase(Math.min(1, b.t / BUTT.rest));
      b.walking = false;
      if (b.t >= BUTT.rest) b.dx <= 0.001 ? Object.assign(b, { dx: 0, drop: 0, done: true }) : Object.assign(b, { phase: "dip", t: 0 });
      break;
  }
  return b;
}
