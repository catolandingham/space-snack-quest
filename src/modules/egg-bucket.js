/**
 * Easter egg 3, Mops's mop bucket (Brian approved the idea and the lines, 2026-11-28; the flashback, t189u to t195u).
 * In the home room the bucket is scenery. A tap on it gives it a slight wobble (the bucket prop only: no outline, no
 * glow, no chip; Brian t194u "slight wobble"). Three taps within about two seconds (Brian t192: "Tapping the bucket a
 * few times in a row starts the flashback") open a flashback to when Squatch was a baby (t190u), full screen in the
 * bedtime story's memory look, as its crate memory is shown (t191u): the baby in the bucket like a bath with a rubber
 * duck popping up; he wiggles; Mops: "Why are you wiggling?" then "No. No no no. OUT! Not in my bucket! Not AGAIN!"
 * (each waits for NEXT); then the bucket stands empty. Then back to the present. The pictures: egg-bucket-art.js.
 *
 * HARD RULE: Squatch and Mops are drawn only by the game's own drawing code (here, the bedtime story's baby and Mops).
 * Poses the baby does not have, so not drawn: climbing in (the first picture opens with him already in the bucket)
 * and scrambling out (the last picture shows the bucket empty). The wiggle is the beard picture's bounce and wave.
 * PENDING BRIAN'S YES: the rubber duck.
 *
 * It changes nothing in the game state: the flashback is story steps (the engine's cutaway pictures), and when they
 * end control comes back with everyone where they were. The wobble and the tap count live here, not in the game state
 * (they are only how the bucket looks for a moment, and how many taps were just made).
 */
import { eggFree, eggOn, eggYields, startEgg, settleEgg } from "./egg-run.js";
import { HOME_BUCKET, setHomeBucketWiggle, homeBucketAway } from "./mop-bucket.js";
import { cutawaySteps } from "./cutaway.js";

/**
 * The bucket's tap box (game positions): its body, rim and handle in the home room, as drawn (mop-bucket.js draws the
 * body 521 to 597 across, rim 508 to floor 568; the handle rises to 484). No finger margin: a tap on the floor beside the
 * bucket (walking up to Mops in the morning, say) is a walk, not the egg (tests/morning-order.mjs taps 600, 570).
 */
export const BUCKET_TAP = Object.freeze({ x0: 522, y0: 484, x1: 596, y1: 568 });
/** Taps in a row that open the flashback, and the seconds they must fall within. */
export const BUCKET_TAPS = Object.freeze({ count: 3, within: 2 });
/** The wobble a single tap gives: seconds, and how far it shifts (game px) and tips (radians) at most, dying away. */
export const BUCKET_WOBBLE = Object.freeze({ seconds: 0.45, dx: 1.6, rot: 0.03, speed: 30 });
/** Pending Brian's yes (the duck). */
export const EGG_BUCKET_PENDING = true;
export const EGG_BATH_ID = "eggbath";

let drawn = null;
/** Tests: what the egg last did to the bucket: { wobble (0 to 1), taps } or null. */
export function eggBucketDrawn() {
  return drawn;
}

export function createEggBucket(bridge) {
  const E = () => bridge.engine();
  let run = null,
    taps = [],
    wobbleAt = null;
  const homeScene = (e) => e.room() === "closet" && /^Q/.test(e.get("scene") || "");
  // the wobble, from its own start time (draw time), dying away; the bucket still otherwise
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    const k = wobbleAt == null || !homeScene(e) ? 0 : 1 - (e.time() - wobbleAt) / BUCKET_WOBBLE.seconds;
    if (k <= 0) {
      wobbleAt = null;
      setHomeBucketWiggle(0, 0);
      drawn = taps.length ? { wobble: 0, taps: taps.length } : null;
      return [];
    }
    const w = Math.sin((e.time() - wobbleAt) * BUCKET_WOBBLE.speed) * k;
    setHomeBucketWiggle(w * BUCKET_WOBBLE.dx, w * BUCKET_WOBBLE.rot);
    drawn = { wobble: k, taps: taps.length };
    return [];
  });
  const egg = {
    id: "bucket",
    tapAt(e, x, y) {
      // (Mops took the bucket to work: nothing there to tap until he is back, bucket-butt.js)
      if (homeBucketAway() || !homeScene(e) || !eggOn(BUCKET_TAP, x, y, 0) || eggYields(e, x, y) || !eggFree(e) || e.get("sqPose") !== "stand" || (run && !run.ended)) return false;
      const now = e.time();
      taps = taps.filter((t) => now - t <= BUCKET_TAPS.within);
      taps.push(now);
      wobbleAt = now;
      if (taps.length < BUCKET_TAPS.count) return true; // a wobble, nothing else
      taps = [];
      wobbleAt = null;
      setHomeBucketWiggle(0, 0);
      run = startEgg(e, {}, null);
      e.set("ctrl", false);
      const r = run;
      // the flashback (wordless pictures play by themselves, the two lines wait for NEXT), then control back
      r.play([...cutawaySteps(EGG_BATH_ID), e.run(() => r.end(true))]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: the wobble and the tap count. */
    drawn: eggBucketDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
