/**
 * Secret 9, Ranger Pip: a toy junior space ranger in the toy box in Squatch's home room.
 *
 * Brian, 2026-12-08: "Okay, let's move forward with build if we can - cutaway like others once triggered." and "It shoudl be a space
 * ranger." He supplied Pip's picture himself (egg-pip-art.js) and picked where he is found: "Toy box in Squatch's room".
 *
 * Nothing points to it: no button, no ring, no chip, no yellow, no glow, no finger margin (the Easter egg rule, CLAUDE.md). A DOUBLE
 * TAP on the toy box (the double-tap rule, egg-run.js eggDoubleTap; DECISIONS "Hidden secrets need a double tap", 2026-11-29) opens
 * the cutaway: Pip rises out of the box and waves (a short wordless look under the picture), then Squatch says his line, over the
 * same picture, and it waits for NEXT. One tap gives the lid a small rattle and nothing else.
 *
 * It plays whenever home has free play by day: the home room in the Chapter 1 home scenes (as the crate's scratch: not during the
 * Day 1 morning), Squatch the one playing and standing, and nothing up (egg-run.js eggFree). Mops need not be there. Not at night:
 * at night at home Mops is asleep on the floor and Squatch is sneaking out, and a rhyme said out loud is not a quiet thing to do.
 * It is a secret: markEggFound("pip") counts it once and pays its 2 stars once (star-split.js). It changes nothing else.
 */
import { EGG_LINES } from "./egg-lines.js";
import { markEggFound } from "./egg-found.js";
import { splitLine } from "./line-split.js";
import { drawUnderNightTint } from "./night-look.js";
import { eggFree, eggOn, eggYields, startEgg, settleEgg, eggDoubleTap, eggWobbleStart, eggWobble } from "./egg-run.js";
import { TOY_BOX, EGG_PIP_ID, EGG_PIP_LOOK, EGG_PIP_HEADS, EGG_PIP_CLEAR, drawToyBox } from "./egg-pip-art.js";

export const EGG_PIP = "pip";

let pipBoxDrawn = 0;

export function createEggPip(bridge) {
  const E = () => bridge.engine();
  let run = null;
  bridge.addOverPlace && bridge.addOverPlace(EGG_PIP_ID, { heads: EGG_PIP_HEADS, clear: EGG_PIP_CLEAR });
  const morningOne = () => {
    const b = bridge.beat("ch1-morning");
    return !!(b && b.active && b.active());
  };
  // the home room in Chapter 1 (as egg-crate.js): the toy box is drawn there every time, morning one included
  const homeRoom = (e) => e.room() === "closet" && /^(Q|O1)/.test(e.get("scene") || "");
  // night at home: the story's night (night-look.js), or the evening beat's dark room with Mops asleep on the floor (evening.js
  // nightNow, and kickAt while Squatch is up and sneaking out: the head-butt secret's time)
  const night = () => {
    const ev = bridge.beat("ch1-evening");
    return bridge.nightNow() || !!(ev && ((ev.nightNow && ev.nightNow()) || (ev.kickAt && ev.kickAt())));
  };
  // home has free play by day, Squatch playing and standing, nothing up
  const freePlay = (e) => homeRoom(e) && !morningOne() && !night() && eggFree(e) && e.get("sqPose") === "stand" && (!e.playing || e.playing() === "sq");
  // The toy box stands on the floor against the back wall: in the room's back-to-front list at its floor line, so whoever stands
  // in front of it is drawn over it.
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    if (!homeRoom(e)) return [];
    return [
      {
        y: TOY_BOX.y1 + 0.01,
        d: () => {
          pipBoxDrawn++;
          const w = eggWobble(e, EGG_PIP);
          // (at night it is under the night tint, as the mop bucket is: night-look.js)
          drawUnderNightTint(ctx, bridge.nightNow(), (c) => drawToyBox(c, TOY_BOX, w ? w.w : 0), { x0: TOY_BOX.x0 - 12, y0: TOY_BOX.y0 - 12, x1: TOY_BOX.x1 + 12, y1: TOY_BOX.y1 + 4 });
        },
      },
    ];
  });
  const egg = {
    id: EGG_PIP,
    /** The tap at (x, y): true when it is on the toy box and the secret may play (a double tap plays it, one tap rattles the lid). */
    tapAt(e, x, y) {
      if (!eggOn(TOY_BOX, x, y, 0) || !freePlay(e) || eggYields(e, x, y) || (run && !run.ended)) return false;
      if (eggDoubleTap(e, EGG_PIP) !== "double") return (eggWobbleStart(e, EGG_PIP), true);
      // (Mops is not part of it: whatever he is doing in the room, the end leaves him to it)
      run = startEgg(e, {}, null, false);
      e.set("ctrl", false);
      markEggFound(EGG_PIP);
      // ONE picture all through (as the crate's zoom): the look plays by itself under it, then his line, in the bubbles the
      // line-split rule gives it (its words unchanged), over the same picture, each waiting for NEXT; then the room is back
      const pic = { k: "cutaway", id: EGG_PIP_ID, panel: 0, el: 0 };
      const look = e.until((dt) => (pic.el += dt || 0) >= EGG_PIP_LOOK);
      look.over = pic;
      const line = EGG_LINES.pip[0];
      const said = splitLine(line.text).map((text) => {
        const s = e.say(line.who, text, line.style);
        s.over = pic;
        return s;
      });
      const r = run;
      r.play([look, ...said, e.run(() => r.end(true))]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: how many times the toy box was drawn. */
    drawn: () => pipBoxDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
