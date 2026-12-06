/**
 * Easter egg 1, the crate bed (Brian approved the idea and the line, 2026-11-28, and the scratch on 2026-11-29):
 * the word POOP scratched into the crate bed in Squatch's home. Tap it: a zoom on the scratch, Mops looks and
 * raises an eyebrow, then Squatch says "I don't know... maybe the Guardians did it!" and the zoom goes away.
 *
 * Not there on morning one (Brian 2026-11-30): it is drawn and tappable from the next time Squatch is home.
 * An optional tap for curious players: no yellow outline, no glow, no chip. It plays only when Mops is standing in the
 * room (egg-run.js eggHomeReady) and the goal's yellow thing is not what was tapped.
 * The scratch and the zoom are egg-crate-art.js. Mops is the engine's drawing, with one brow stroke. Squatch is the game's
 * own close-up drawing, in the same one picture from start to end. The line is the engine's own bubble, over that picture.
 */
import { EGG_LINES } from "./egg-lines.js";
import { markEggFound } from "./egg-found.js";
import { eggHomeReady, eggOn, eggYields, startEgg, settleEgg, eggDoubleTap, eggWobbleStart, eggWobble } from "./egg-run.js";
import { CRATE_POOP, EGG_CRATE_PENDING, EGG_CRATE_ID, EGG_CRATE_LOOK, EGG_CRATE_HEADS, EGG_CRATE_CLEAR, drawCrateScratch } from "./egg-crate-art.js";

export { CRATE_POOP, EGG_CRATE_PENDING, drawCrateScratch };
const CRATE_BASELINE = 526.02; // the crate bed's floor line (room-model.js HOME_BASELINES.bed.back 526) and a hair

let drawn = 0;
/** Tests: how many times the scratch was drawn. */
export function eggCrateDrawn() {
  return drawn;
}

export function createEggCrate(bridge) {
  const E = () => bridge.engine();
  let run = null;
  // the line's bubble sits over the Squatch drawn in the zoom, off the scratched word
  bridge.addOverPlace && bridge.addOverPlace(EGG_CRATE_ID, { heads: EGG_CRATE_HEADS, clear: EGG_CRATE_CLEAR });
  // Brian 2026-11-30: the scratch "shouldn't be there morning one": while the Day 1 morning runs (morning.js, through
  // Squatch home alone) it is not drawn and not tappable; it is there from the next time he is home
  const morningOne = () => {
    const b = bridge.beat("ch1-morning");
    return !!(b && b.active && b.active());
  };
  const homeScene = (e) => e.room() === "closet" && /^(Q|O1)/.test(e.get("scene") || "") && !morningOne();
  // The scratch is part of the crate bed: in the room's back-to-front list at the bed's floor line, so whoever stands
  // behind the bed has the bed (and the scratch) over him and whoever stands in front is drawn over it.
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    if (!homeScene(e)) return [];
    return [
      {
        y: CRATE_BASELINE,
        d: () => {
          drawn++;
          // a single tap: the scratch gives a small wobble, as a hint (the double-tap rule, egg-run.js)
          const w = eggWobble(e, "crate");
          ctx.save();
          w && ctx.translate((CRATE_POOP.x0 + CRATE_POOP.x1) / 2, CRATE_POOP.y1);
          w && ctx.rotate(w.w * 0.04);
          w && ctx.translate(-(CRATE_POOP.x0 + CRATE_POOP.x1) / 2, -CRATE_POOP.y1);
          drawCrateScratch(ctx, CRATE_POOP, bridge.nightNow() ? 0.55 : 1);
          ctx.restore();
        },
      },
    ];
  });
  const egg = {
    id: "crate",
    /** The tap at (x, y): plays the egg and returns true when it is on the scratched word and the egg may play. */
    tapAt(e, x, y) {
      if (!homeScene(e) || !eggOn(CRATE_POOP, x, y) || eggYields(e, x, y) || !eggHomeReady(e) || (run && !run.ended)) return false;
      // a hidden secret: a double tap shows it; one tap does nothing (the double-tap rule, egg-run.js)
      if (eggDoubleTap(e, "crate") !== "double") return (eggWobbleStart(e, "crate"), true);
      const m = e.pos("mops");
      run = startEgg(e, { mf: m.f }, (r) => e.face("mops", r.saved.mf));
      e.set("ctrl", false);
      const line = EGG_LINES.crate[0];
      // ONE picture all through (Brian 2026-11-30, "super glitchy and overlapping"): the look plays by itself under it (a story
      // step that draws the picture, so the step after it follows in the same frame: no frame of the room between), then his
      // line, over the same picture at the same time on, waits for NEXT; then the room is back
      markEggFound("crate");
      const pic = { k: "cutaway", id: EGG_CRATE_ID, panel: 0, el: 0 };
      const look = e.until((dt) => (pic.el += dt || 0) >= EGG_CRATE_LOOK);
      look.over = pic;
      const said = e.say(line.who, line.text, line.style);
      said.over = pic;
      run.play([e.run(() => e.face("mops", e.pos("mops").x > CRATE_POOP.x1 ? -1 : 1)), look, said, e.run(() => run.end(true))]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: what this egg last drew (a count, or what the bucket's duck and wiggle were). */
    drawn: eggCrateDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
