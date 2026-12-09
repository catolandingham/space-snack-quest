/**
 * Easter egg 3, Mops's mop bucket (Brian approved the idea and the lines, 2026-11-28; the flashback, t189u to t195u).
 * In the home room the bucket is scenery. A tap on it gives it a slight wobble (the bucket prop only: no outline, no
 * glow, no chip; Brian t194u "slight wobble"). A double tap (Brian 2026-11-29, the double-tap rule in egg-run.js; was three taps)
 * opens a flashback to when Squatch was a baby (t190u), full screen in the
 * bedtime story's memory look, as its crate memory is shown (t191u): the baby in the bucket like a bath with a rubber
 * duck popping up; he wiggles; baby Squatch: "I go poop in the bucket"; then the janitor lifts him out and says "Oh no, not again."
 * (each waits for NEXT); then the bucket stands empty. Then back to the present: in the room, Squatch says "My baby bed! A mop
 * bucket. Still smells like lemons." (waits for NEXT; the bucket glows soft white while it is up, rule 4; Brian 2026-12-08,
 * "1, 2, 13, 14, 16": one of the removed hall jokes, egg-lines.js bucketAfter). The pictures: egg-bucket-art.js.
 * The line is the secret's last step: how the secret is found (the double tap), what it marks found, the wobble and the
 * flashback are as before.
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
import { eggFree, eggOn, eggYields, startEgg, settleEgg, eggDoubleTap, EGG_DOUBLE_TAP } from "./egg-run.js";
import { markEggFound } from "./egg-found.js";
import { HOME_BUCKET, setHomeBucketWiggle, homeBucketAway, homeBucketCarry } from "./mop-bucket.js";
import { cutawaySteps } from "./cutaway.js";
import { EGG_LINES } from "./egg-lines.js";
import { drawNamedGlow } from "./named-glow.js";

/**
 * The bucket's tap box (game positions): its body, rim and handle in the home room, as drawn (mop-bucket.js draws the
 * body 521 to 597 across, rim 508 to floor 568; the handle rises to 484). No finger margin: a tap on the floor beside the
 * bucket (walking up to Mops in the morning, say) is a walk, not the egg (tests/morning-order.mjs taps 600, 570).
 */
export const BUCKET_TAP = Object.freeze({ x0: 522, y0: 484, x1: 596, y1: 568 });
/** The wobble a single tap gives: seconds, and how far it shifts (game px) and tips (radians) at most, dying away. */
export const BUCKET_WOBBLE = Object.freeze({ seconds: 0.45, dx: 1.6, rot: 0.03, speed: 30 });
/** Pending Brian's yes (the duck). */
export const EGG_BUCKET_PENDING = true;
export const EGG_BATH_ID = "eggbath";

let drawn = null;
let glowDrawn = null; // the bucket's glow drawn last frame (only while Squatch's line after the flashback is up), or null
/** Tests: what the egg last did to the bucket: { wobble (0 to 1), taps, glow } or null. */
export function eggBucketDrawn() {
  return drawn || glowDrawn ? { ...(drawn || { wobble: 0, taps: 0 }), glow: glowDrawn } : null;
}

export function createEggBucket(bridge) {
  const E = () => bridge.engine();
  let run = null,
    taps = [],
    wobbleAt = null,
    after = null; // the bubble of Squatch's line after the flashback (the bucket glows while it is up)
  const homeScene = (e) => e.room() === "closet" && /^Q/.test(e.get("scene") || "");
  // the wobble, from its own start time (draw time), dying away; the bucket still otherwise
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    glowDrawn = null;
    if (!e || !ctx) return [];
    settleEgg(e, run);
    // his line after the flashback names the bucket: it glows soft white while the line is up (drawn after the bucket)
    const glow =
      room === "closet" && after && e.get("cur") === after && !homeBucketAway() && !homeBucketCarry()
        ? [{ y: HOME_BUCKET.floor + 0.01, d: () => ((glowDrawn = BUCKET_TAP), drawNamedGlow(ctx, BUCKET_TAP, e.time(), 4)) }]
        : [];
    const k = wobbleAt == null || !homeScene(e) ? 0 : 1 - (e.time() - wobbleAt) / BUCKET_WOBBLE.seconds;
    if (k <= 0) {
      wobbleAt = null;
      setHomeBucketWiggle(0, 0);
      drawn = taps.length ? { wobble: 0, taps: taps.length } : null;
      return glow;
    }
    const w = Math.sin((e.time() - wobbleAt) * BUCKET_WOBBLE.speed) * k;
    setHomeBucketWiggle(w * BUCKET_WOBBLE.dx, w * BUCKET_WOBBLE.rot);
    drawn = { wobble: k, taps: taps.length };
    return glow;
  });
  const egg = {
    id: "bucket",
    tapAt(e, x, y) {
      // (the secret is only there while the bucket stands in its spot: not while Mops butts it along, not while it is at work, bucket-butt.js)
      if (homeBucketAway() || homeBucketCarry() || !homeScene(e) || !eggOn(BUCKET_TAP, x, y, 0) || eggYields(e, x, y) || !eggFree(e) || e.get("sqPose") !== "stand" || (run && !run.ended)) return false;
      // one tap: the small wobble as a hint. A double tap (the rule, egg-run.js): the flashback.
      const now = e.time();
      taps = taps.filter((t) => now - t <= EGG_DOUBLE_TAP);
      taps.push(now);
      wobbleAt = now;
      if (eggDoubleTap(e, "bucket") !== "double") return true;
      taps = [];
      wobbleAt = null;
      setHomeBucketWiggle(0, 0);
      markEggFound("bucket");
      run = startEgg(e, {}, null);
      e.set("ctrl", false);
      const r = run;
      // the flashback (wordless pictures play by themselves, the two lines wait for NEXT), then, back in the room, his
      // line at the bucket (NEXT), then control back
      const line = EGG_LINES.bucketAfter[0];
      after = e.say(line.who, line.text);
      r.play([...cutawaySteps(EGG_BATH_ID), after, e.run(() => r.end(true))]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: the wobble and the tap count. */
    drawn: eggBucketDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
