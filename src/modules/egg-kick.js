/**
 * Easter egg, "the sleepy head-butt" (Brian 2026-11-29: "Head butt instead of kick is fine, but let's have him stir a bit and more
 * clearly butt him"; a nod to him punching people in his sleep; the id stays "kick"). Night one at home, Squatch up out of bed and
 * Mops asleep on the floor by it (evening.js kickAt: all of the sneak-out, step "out" from its start in bed, and "tobed"; Brian
 * 2026-11-30: "When sneaking out when mops is sleeping is when I was hoping for head butt"; mops-asleep-art.js): a DOUBLE TAP on Mops's beard (the
 * double-tap rule, egg-run.js; one tap does nothing) makes Squatch tug it. A wordless close-up of about 3 s plays by itself, as ONE
 * picture (egg-kick-art.js, cutaway "eggkick"): Mops stirs, one quiet sleepy bleat (sounds/goat-bleat.mp3), then head-butts
 * Squatch, who is knocked back and lands sitting; Mops settles back to snoring with his eyes shut. Back in the room Squatch stands
 * a step further from Mops. Mops never wakes. It is a secret ("Sleepy head-butt"): markEggFound("kick") once. It changes nothing
 * else in the game state (the egg-run rules).
 */
import { eggFree, eggOn, eggYields, startEgg, settleEgg, eggDoubleTap, eggWobbleStart } from "./egg-run.js";
import { markEggFound } from "./egg-found.js";
import { cutawaySteps } from "./cutaway.js";
import { onKickBleat } from "./egg-kick-art.js";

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
      // (kickAt knows whether Squatch is up or in bed: at home in the dark the engine's own pose always reads "lie")
      if (!k || (run && !run.ended) || !eggFree(e) || eggYields(e, x, y)) return false;
      if (!eggOn(k.box, x, y)) return false;
      // a single tap: Mops twitches in his sleep, as a hint (the double-tap rule, egg-run.js)
      if (eggDoubleTap(e, "kick") !== "double") return (eggWobbleStart(e, "kick"), true);
      run = startEgg(e, {}, null);
      e.set("ctrl", false);
      const r = run,
        [pic] = cutawaySteps(EGG_KICK_ID);
      // one picture, so no frame of the room shows in the middle; the picture sets off the bleat once, when it reaches it
      onKickBleat(() => (sounds.push("mops-bleat"), bridge.playSoundPick("mops-bleat", KICK_BLEAT)));
      r.play([
        pic,
        e.run(() => {
          markEggFound("kick");
          // (from bed: the tug got him up; he lands standing, as his first step out of bed would leave him)
          k.bed && b.kickUp && b.kickUp();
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
