/**
 * Mops takes his bucket to work (Brian 2026-11-29: "Shouldn't he take the bucket when he goes ... to work?" Then: "A but he
 * should butt it with his head like a goat."). At the goodbye he walks round to the bucket's left side and head-butts it
 * along the floor to the door (Brian 2026-11-30: "when he butted the bucket out the door, it didn't actually go out the door.
 * And maybe we can have it read more of him actually head butting the bucket"). Each butt, in his own drawing with only the
 * engine's head drop (no new pose): a wind-up (he steps back and lowers his head), a quick lunge until his head is on the
 * bucket's side, the hit (a clonk, the bucket tips a little and rolls), his head on it as it rolls, then his head comes up a
 * little. The bucket rolls along a line from its place up to the door in the right wall (the locked picture's opening: x 925
 * to 931, y 362 to 462 in game units); three butts, then a big last one that sends it through the doorway, where the wall's
 * edge hides it (mop-bucket.js clips it there), and he walks out after it. Until he is back (home alone, the evening) the
 * bucket is out of the room (mop-bucket.js setHomeBucketAway). On Day 1 he brings it home the same way in reverse when he
 * comes home for the talk after the party (party-talk.js): one big butt from outside rolls it in through the doorway, he
 * comes in behind it, and three butts take it to its place.
 * One state machine each way (tickButt), ticked by the morning (morning.js "butt" step, home-morning.js) and the talk; it
 * only says where Mops and the bucket are, and asks for the clonk.
 */
import { HOME_BUCKET, setHomeBucketAway, setHomeBucketCarry } from "./mop-bucket.js";

// PLACEHOLDER timings for Brian. `reach`: from his feet to the bucket's middle when his head is on its side (his drawing at
// home with the head dropped `drop`: his face's front is 94 to the side of his feet; the bucket's side 33 from its middle,
// tests/bucket-butt.mjs checks the pixels touch); `back`: the wind-up's step back; `drop`/`rise`: his head at the hit and
// between butts (the engine's headDrop, his units); `jolt`: how far the bucket tips at the hit (radians) and for how long;
// `step`: one butt's roll along the floor; `butts`: the small butts before the big one; `big`: the big butt's roll (seconds).
export const BUTT = Object.freeze({
  reach: 124,
  back: 26,
  windup: 0.32,
  lunge: 0.2,
  roll: 0.5,
  rest: 0.2,
  drop: 20,
  rise: 7,
  jolt: 0.16,
  joltT: 0.3,
  step: 76,
  butts: 3,
  big: 1.15,
  clonk: 0.7,
  y: 566, // his feet's line at the bucket's place (the bucket's floor, in front of its wheels' line)
});
// The bucket's way out: from its place, along the floor to the door's opening in the right wall (its middle where its rim's right
// edge meets the wall, its wheels on the doorway's floor, inside the opening's bottom line at y 462), then on through the
// opening until the wall hides all of it (`clip`: the wall's inner edge, mop-bucket.js draws nothing right of it).
export const BUTT_WAY = Object.freeze({ from: Object.freeze({ x: HOME_BUCKET.cx, y: HOME_BUCKET.floor }), door: Object.freeze({ x: 887, y: 458 }), past: 82, clip: 925 });
const WAY_L = Math.hypot(BUTT_WAY.door.x - BUTT_WAY.from.x, BUTT_WAY.door.y - BUTT_WAY.from.y);
/** How far along the way the bucket is out of sight (past the wall). */
export const WAY_END = WAY_L + BUTT_WAY.past;
/** Where the bucket's middle and wheels are `s` along its way (0: its place). */
export function wayAt(s) {
  const F = BUTT_WAY.from,
    D = BUTT_WAY.door;
  if (s <= WAY_L) return { x: F.x + ((D.x - F.x) * s) / WAY_L, y: F.y + ((D.y - F.y) * s) / WAY_L };
  return { x: D.x + (s - WAY_L), y: D.y };
}
/** Where Mops's feet are with his head on the bucket `s` along its way: behind it (`dir` 1, going out: on its left; -1, coming in: on its right). */
export function buttContact(s, dir) {
  const w = wayAt(s);
  return { x: w.x - dir * BUTT.reach, y: w.y - 1.5 }; // (a hair in front of its floor line: he is never "behind" it, room-model.js homeDepthItems)
}
// Where Squatch's feet are in the bucket's way (a band round the line from its place to the door, Mops's room behind it
// included), and where he steps to to clear it: up toward the back wall, or forward when the back is too near.
const LANE = 46;
const wayYAt = (x) => BUTT_WAY.from.y + ((BUTT_WAY.door.y - BUTT_WAY.from.y) * (x - BUTT_WAY.from.x)) / (BUTT_WAY.door.x - BUTT_WAY.from.x);
/** True when Squatch's feet are in the way of the bucket (or of Mops behind it). */
export function squatchInButtPath(p) {
  if (!p || p.x < BUTT_WAY.from.x - BUTT.reach - 60 || p.x > BUTT_WAY.clip) return false;
  return Math.abs(p.y - wayYAt(Math.max(BUTT_WAY.from.x, p.x))) <= LANE;
}
/** Where Squatch at `p` steps to, straight up or down, to be clear of the way. */
export function buttClearSpot(p) {
  const y = wayYAt(Math.max(BUTT_WAY.from.x, p.x)),
    up = y - LANE - 40;
  return { x: p.x, y: up >= 372 ? up : Math.min(600, y + LANE + 14) };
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
    carry = null;
  if (m) {
    const b = m.step === "butt" && m.butt;
    b && !b.done ? (carry = b) : (away = m.step === "butt" || m.step === "leave" || m.step === "home");
  } else if (hm && e.get("ch1Day2") && hm.step !== "done" && hm.step !== "night") {
    const b = hm.out === "butt" && hm.butt;
    b && !b.done ? (carry = b) : (away = hm.out === "butt" || hm.out === "bye" || hm.out === "after" || hm.out === "gone");
  } else if (!e.get("ch1Day2") && pn) {
    // Day 1's evening (Brian 2026-11-30: "first evening the bucket is back but ganitor hasn't returned", then "the first night,
    // Mops doesn't bring back in the bucket, and then it magically appears the second morning"): Mops has it at work through the
    // party and his clean-up; it is home once he has butted it in through the door, coming home for the talk (party-talk.js), and
    // stays home once the party is over (the TV story, bedtime, and on into Day 2).
    const b = pn.bucketIn;
    b && !b.done ? (carry = b) : (away = !b && pn.scene !== "done");
  }
  setHomeBucketAway(away);
  setHomeBucketCarry(carry ? carry.dx || 0 : 0, carry ? carry.dy || 0 : 0, carry ? carry.rot || 0 : 0);
}
/** A fresh butt out of the door: Mops to walk to the bucket's left first. */
export function newButt() {
  const c = buttContact(0, 1);
  return { dir: 1, phase: "to", n: 0, t: 0, s: 0, from: 0, to: 0, dx: 0, dy: 0, rot: 0, drop: 0, mopsX: c.x, mopsY: c.y, walking: false, backs: 0, hits: 0, jt: -1, done: false };
}
/** Where Mops walks to first (his head on the bucket's side in its place). */
export function buttStart() {
  return buttContact(0, 1);
}
/** Where Mops stands after the big butt out (he walks out of the door from there). */
export function buttEndSpot() {
  return buttContact(BUTT.butts * BUTT.step, 1);
}
/**
 * Mops brings his bucket home (Brian 2026-11-30: "the first night, Mops doesn't bring back in the bucket, and then it magically
 * appears the second morning. We need to fix that."): the butt out in reverse. A big butt outside (the clonk is heard) rolls it
 * in through the doorway from behind the wall ("enter"); then he comes in behind it ("to", the caller walks him to
 * buttContact) and three butts take it to its place. `clearing`: Squatch is in its way and steps out of it first.
 */
export function newButtIn(clearing = false) {
  const s0 = BUTT.butts * BUTT.step,
    c = buttContact(s0, -1),
    w = wayAt(WAY_END);
  return { dir: -1, phase: "enter", n: 0, t: 0, s: WAY_END, from: WAY_END, to: s0, dx: w.x - BUTT_WAY.from.x, dy: w.y - BUTT_WAY.from.y, rot: 0, drop: 0, mopsX: c.x, mopsY: c.y, walking: false, backs: 0, hits: 0, jt: -1, done: false, clearing: !!clearing, home: true };
}
const buttEase = (u) => u * u * (3 - 2 * u);
const easeOut = (u) => 1 - (1 - u) * (1 - u);
// The clonk of the head on the bucket (music-picks.js SOUND_PICKS "clang": sounds/impactMetal_light_000.mp3, the pickup day lid's clang).
function buttClonk() {
  const S = typeof window !== "undefined" && window.SSQ;
  S && S.playSoundPick && S.playSoundPick("clang", BUTT.clonk);
}
function buttHit(b) {
  b.hits++;
  b.jt = 0;
  buttClonk();
}
/**
 * One step of `dt` seconds, either way (`b.dir`). `arrived`: Mops has reached his place behind the bucket (phase "to").
 * Phases: "enter" (coming home only: the bucket rolls in by itself), "to", then for each butt "windup" (a step back, the head
 * goes down), "lunge" (forward until his head is on its side; at the end the hit), "roll" (it rolls `step` along its way, his
 * head on it), "rest" (his head comes up a little); the big butt out rolls it past the wall while he stays. Sets `s` (how far
 * along its way), `dx`/`dy` (from its place), `rot` (its tip), `drop` (his head), `mopsX`/`mopsY` (his feet), `walking`,
 * `backs` and `hits` (counts), `done`.
 */
export function tickButt(b, dt, arrived) {
  if (b.done) return b;
  b.t += dt;
  const dir = b.dir || 1,
    small = BUTT.butts * BUTT.step,
    at = (s) => buttContact(s, dir),
    put = (p) => ((b.mopsX = p.x), (b.mopsY = p.y));
  b.jt >= 0 && (b.jt += dt);
  switch (b.phase) {
    case "enter": {
      // (coming home: the big butt was outside, heard; it rolls in through the doorway and slows to a stop)
      b.jt < 0 && buttHit(b);
      const u = easeOut(Math.min(1, b.t / BUTT.big));
      b.s = b.from + (b.to - b.from) * u;
      if (b.t >= BUTT.big) Object.assign(b, { phase: "to", t: 0, s: b.to });
      put(at(b.s));
      b.walking = false;
      break;
    }
    case "to":
      b.walking = !arrived;
      if (arrived) Object.assign(b, { phase: "windup", t: 0 });
      break;
    case "windup": {
      // a step back from the bucket, the head going down
      const u = buttEase(Math.min(1, b.t / BUTT.windup)),
        c = at(b.s);
      b.backFor !== b.n && (b.backs++, (b.backFor = b.n));
      b.drop = BUTT.rise * (b.n ? 1 : 0) * (1 - u) + BUTT.drop * u;
      put({ x: c.x - dir * BUTT.back * u, y: c.y });
      b.walking = u > 0.1 && u < 0.9;
      if (b.t >= BUTT.windup) Object.assign(b, { phase: "lunge", t: 0 });
      break;
    }
    case "lunge": {
      // quick, forward: his head onto the bucket's side, then the hit
      const u = Math.min(1, b.t / BUTT.lunge),
        c = at(b.s);
      b.drop = BUTT.drop;
      put({ x: c.x - dir * BUTT.back * (1 - Math.pow(u, 1.5)), y: c.y }); // (speeding up into the hit; no faster than his walk can show smoothly)
      b.walking = true;
      if (b.t >= BUTT.lunge) {
        put(c);
        const big = dir === 1 && b.n >= BUTT.butts;
        Object.assign(b, { phase: "roll", t: 0, from: b.s, to: dir === 1 ? (big ? WAY_END : b.s + BUTT.step) : Math.max(0, b.s - BUTT.step), big });
        buttHit(b);
      }
      break;
    }
    case "roll": {
      if (b.big) {
        // the big butt: it rolls on through the doorway and out of sight; he stays, his head coming up
        const u = Math.min(1, b.t / BUTT.big);
        b.s = b.from + (b.to - b.from) * easeOut(u);
        b.drop = BUTT.drop * (1 - buttEase(Math.min(1, b.t / 0.5)));
        b.walking = false;
        if (b.t >= BUTT.big) Object.assign(b, { s: b.to, n: b.n + 1, done: true, drop: 0 });
        break;
      }
      const u = buttEase(Math.min(1, b.t / BUTT.roll));
      b.s = b.from + (b.to - b.from) * u;
      b.drop = BUTT.drop;
      put(at(b.s)); // (his head stays on it)
      b.walking = u < 1;
      if (b.t >= BUTT.roll) {
        b.s = b.to;
        b.n++;
        dir === -1 && b.s <= 0.001 ? Object.assign(b, { phase: "rest", t: 0, last: true }) : Object.assign(b, { phase: "rest", t: 0 });
      }
      break;
    }
    case "rest": {
      // his head comes up a little (all the way after the last)
      const u = buttEase(Math.min(1, b.t / BUTT.rest));
      b.drop = BUTT.drop + ((b.last ? 0 : BUTT.rise) - BUTT.drop) * u;
      b.walking = false;
      if (b.t >= BUTT.rest) b.last ? Object.assign(b, { s: 0, drop: 0, done: true }) : Object.assign(b, { phase: "windup", t: 0 });
      break;
    }
  }
  // where the bucket is (its tip: forward at the hit, then back, over `joltT`)
  const w = wayAt(b.s);
  b.dx = w.x - BUTT_WAY.from.x;
  b.dy = w.y - BUTT_WAY.from.y;
  b.rot = b.jt >= 0 && b.jt < BUTT.joltT ? dir * BUTT.jolt * Math.sin((Math.PI * b.jt) / BUTT.joltT) * (b.s > WAY_END - 1 ? 0 : 1) : 0;
  b.small = small;
  return b;
}
/** The butt home, one step (as tickButt; kept by its name for the talk). */
export function tickButtIn(b, dt, arrived) {
  return tickButt(b, dt, arrived);
}
