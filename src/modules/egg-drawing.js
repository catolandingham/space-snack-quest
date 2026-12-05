/**
 * Secret 6, "A little off": Squatch's drawing hidden behind the crooked photo (Brian, 2026-11-30: "The hidden photo is too easy to
 * find - has the big button to click on").
 *
 * Nothing points to it: no big button (it used to read LIFT · photo, now retired), no ring, no chip, no yellow, no glow. It is found
 * only by a double tap (egg-run.js eggDoubleTap) on the crooked photo itself, inside its real drawn bounds with no margin:
 *   - pickup day, on the push through the hallway (pickup.js photoBox: the photo's box on the locked hallway picture): the close-up of
 *     the drawing, with TAKE · drawing in it (the payoff, the tally and the 25 stars are pickup.js's, unchanged);
 *   - the evening's photo wall close-up (evening.js, photo #4): the frame swings up over the drawing. That is evening.js's own
 *     pointer, which asks eggDoubleTap with the same id, "drawing".
 * A single tap gives at most a tiny reaction (the frame in the wall close-up gives a small wobble; the locked hallway picture cannot
 * be redrawn, so a single tap there does nothing).
 */
import { eggFree, eggOn, eggYields, eggDoubleTap } from "./egg-run.js";

export const EGG_DRAWING_ID = "drawing";

export function createEggDrawing(bridge) {
  const E = () => bridge.engine();
  const egg = {
    id: EGG_DRAWING_ID,
    /** The tap at (x, y) in the hallway on the push: true when it is on the crooked photo (a double tap lifts it). */
    tapAt(e, x, y) {
      const b = bridge.beat("ch1-pickup"),
        box = b && b.photoBox ? b.photoBox() : null;
      if (!box || !eggFree(e) || !eggOn(box, x, y, 0) || eggYields(e, x, y)) return false;
      if (eggDoubleTap(e, EGG_DRAWING_ID) !== "double") return true;
      return b.liftPhoto();
    },
    running: () => false,
  };
  bridge.addEgg(egg);
  return egg;
}
