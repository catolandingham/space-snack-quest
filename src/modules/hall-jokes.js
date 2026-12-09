/**
 * Hall jokes, reworked to Brian's answers of 2026-12-04 (PR #165; BRIAN-ASKS-OPEN N3):
 *   - GANITOR is off Day 1 ("I don't like ganitor reveal on day 1 - let's keep the current flow."): no bubbles in the
 *     first morning.
 *   - The wanted poster is out ("Drop the wnated poster idea").
 *   - "Why can YOUR hair be here?" / "Goat hair. Hypo-Alien-Genic." stays, right after the TV story's "Now" card on
 *     Day 1's evening (tv-story.js); Mops, whose hair it is, glows soft white while the lines are up.
 *   - The memorial plaque is on the Day 2 hallway's back wall, drawn while Squatch and Mops are in the hallway for the
 *     lunch (beat 26). Not a secret: no star. Its LOOK · plaque and tap, and the line Squatch says after its card
 *     (Brian 2026-12-08, "1, 2, 13, 14, 16"), are hall-plaque-look.js.
 */
import { drawNamedGlow } from "./named-glow.js";
import { drawnBoxKept } from "./drawn-bounds.js";
import { adultPxFor } from "./room-sizes.js";
import { FLOOR } from "./room-model.js";
import { hallJoke } from "./hall-jokes-lines.js";
import { PLAQUE, drawHallPlaque } from "./hall-jokes-art.js";
import { createPlaqueLook } from "./hall-plaque-look.js";

/** The lunch steps that are in the hallway (lunch-sneak.js). */
export const HALLWAY_STEPS = Object.freeze(["arrive", "give", "back"]);

// Which of Mops's things a line's bubble names (the glow while it is up): the step object each bubble is -> "body".
const named = new WeakMap();
function hjBubble(e, who, id, thing) {
  const step = e.say(who, hallJoke(id));
  named.set(step, thing);
  return step;
}

/** The hair question, the answer: the two bubbles (Mops glows while they are up). */
export function hypoSteps(e) {
  return [hjBubble(e, "sq", "sq-why-hair", "body"), hjBubble(e, "mops", "mops-hypo", "body")];
}

const homeScale = (e) => (e.squatchScale && e.squatchScale()) || (adultPxFor("closet") * 0.8) / 45;
/** Mops as he is drawn now (the box of his painted pixels, measured once per size and facing: drawn-bounds.js), at his place. */
function bodyBox(e, mo, k) {
  const tall = adultPxFor("closet") * 1.6,
    at = { x: 480, y: 470 },
    f = mo.f === -1 ? -1 : 1;
  if (!e.drawMopsOn) return { x0: mo.x - 40, x1: mo.x + 40, y0: mo.y - adultPxFor("closet"), y1: mo.y + 4 };
  const b = drawnBoxKept(["hj-mops", k.toFixed(3), f].join(","), (c) => e.drawMopsOn(c, at.x, at.y, k, { f }), { x0: at.x - tall, x1: at.x + tall, y0: at.y - tall * 1.2, y1: at.y + 20 });
  return b ? { x0: b.x0 - at.x + mo.x, x1: b.x1 - at.x + mo.x, y0: b.y0 - at.y + mo.y, y1: b.y1 - at.y + mo.y } : { x0: mo.x - 40, x1: mo.x + 40, y0: mo.y - adultPxFor("closet"), y1: mo.y + 4 };
}

export function createHallJokes(bridge) {
  const E = () => bridge.engine();
  let glowDrawn = null; // tests: the glow drawn last frame ({ thing, box }), or null
  const lunchStep = (e) => {
    const l = e.get("ch1Lunch");
    return e.get("ch1Day2") && l && l.step ? l.step : "";
  };
  /** The hallway of the lunch (the plaque is on its wall). */
  const hallwayOn = (e) => e.room() === "passage" && !e.get("ch1Office") && HALLWAY_STEPS.includes(lunchStep(e));
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    glowDrawn = null;
    if (!e || !ctx) return [];
    const out = [],
      thing = named.get(e.get("cur"));
    // Mops glows while the line that names him is up (the home room)
    if (room === "closet" && thing === "body") {
      const mo = e.pos("mops"),
        box = bodyBox(e, mo, homeScale(e));
      out.push({ y: mo.y + 0.5, d: () => ((glowDrawn = { thing, box }), drawNamedGlow(ctx, box, e.time(), 4)) });
    }
    // the plaque on the hallway's wall (before anyone in the room)
    room === "passage" && hallwayOn(e) && out.push({ y: FLOOR, d: () => drawHallPlaque(ctx) });
    return out;
  });
  // LOOK · plaque and its tap: hall-plaque-look.js (the lunch beat offers its spot)
  const look = createPlaqueLook(bridge);
  bridge.addEgg({ id: "hall-jokes", tapAt: () => false, running: () => false, drawn: () => glowDrawn, plaqueGlow: () => look.glow() });
  return { glowDrawn: () => glowDrawn, plaque: PLAQUE, look };
}
