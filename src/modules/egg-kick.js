/**
 * Easter egg, "the sleepy kick" (Brian 2026-11-29: "let's have the goat kick him when it happens ... It's a nod to me punching
 * people in my sleep"). Night one at home, Squatch up out of bed and Mops asleep on the floor by it (evening.js: step "out"
 * or "tobed", mops-asleep-art.js): a DOUBLE TAP on Mops's beard (the double-tap rule, egg-run.js; one tap does nothing) makes
 * Squatch tug it. A wordless close-up plays by itself (egg-kick-art.js, cutaway "eggkick"): Mops's leg shoots out in his
 * sleep and thumps Squatch, who slides back and sits; Mops stirs, one quiet sleepy bleat (sounds/goat-bleat.mp3), and
 * settles back to snoring with his eyes shut. Back in the room Squatch stands a step further from Mops. Mops never wakes.
 * It is a secret ("Sleepy kick"): markEggFound("kick") once. It changes nothing else in the game state (the egg-run rules).
 */
import { eggFree, eggOn, eggYields, startEgg, settleEgg, eggDoubleTap } from "./egg-run.js";
import { markEggFound } from "./egg-found.js";
import { cutawaySteps } from "./cutaway.js";

export const EGG_KICK_ID = "eggkick";
/** The bleat's level under the effects level (it is a sleepy one). */
export const KICK_BLEAT = 0.45;
/** How far from Mops's head Squatch is put back, in game pixels along the floor, and the floor line he stands on. */
export const KICK_BACK = Object.freeze({ dx: -120, y: 478 });

export function createEggKick(bridge) {
  const E = () => bridge.engine();
  let run = null;
  const sounds = []; // what it asked for (tests: sound may be off)
  const evening = () => bridge.beat("ch1-evening");
  bridge.addDepthSource(() => {
    const e = E();
    e && settleEgg(e, run);
    return [];
  });
  const egg = {
    id: "kick",
    tapAt(e, x, y) {
      const b = evening();
      const k = b && b.kickAt ? b.kickAt() : null;
      if (!k || (run && !run.ended) || !eggFree(e) || e.get("sqPose") !== "stand" || eggYields(e, x, y)) return false;
      if (!eggOn(k.box, x, y, 6)) return false;
      if (eggDoubleTap(e, "kick") !== "double") return false;
      run = startEgg(e, {}, null);
      e.set("ctrl", false);
      const r = run,
        [a, b2] = cutawaySteps(EGG_KICK_ID);
      r.play([
        a,
        e.run(() => (sounds.push("mops-bleat"), bridge.playSoundPick("mops-bleat", KICK_BLEAT))),
        b2,
        e.run(() => {
          markEggFound("kick");
          // a step further from Mops than he was, facing him
          e.place("sq", Math.max(110, k.head.x + KICK_BACK.dx), KICK_BACK.y);
          e.face("sq", 1);
          r.end(true);
        }),
      ]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: the sounds it asked for. */
    sounds: () => sounds.slice(),
  };
  bridge.addEgg(egg);
  return egg;
}
