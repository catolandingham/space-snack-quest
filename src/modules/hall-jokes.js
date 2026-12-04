/**
 * The three old hall jokes, back (Brian 2026-12-01, "Let's try them all"; removed 2026-11-29 in commit 29e72eb5, with the
 * old Chapter 1 scoring). Every word is in hall-jokes-lines.js, the originals with their speakers.
 *   1. "What's a GANITOR?" / "Goat janitor. First and only. They had to invent a word." Early on Day 1: in the first
 *      morning (morning.js), right after the beard wash, with Mops standing in front of Squatch and his GANITOR name tag
 *      just seen big in the wash picture. Squatch asks, Mops answers, one bubble at a time; the name tag on Mops glows
 *      soft white while either line is up (CLAUDE.md rule 4: a thing a line names is visible and glows).
 *   2. "Why can YOUR hair be here?" / "Goat hair. Hypo-Alien-Genic." Right after the TV story's "Now" card on Day 1's
 *      evening (tv-story.js), in the room, before the bedtime story. Mops, whose hair it is, glows soft white while the
 *      lines are up. (The later "What's the difference between fur and hair?" / "Paperwork." on the walk home from the bay
 *      stays where it is: loading-bay.js.)
 *   3. The wanted poster and the plaque on the Day 2 hallway's back wall (hall-jokes-art.js: layers over the locked
 *      hallway picture, which does not change). Optional taps, as the old ones were optional: a tap on the poster, then
 *      "That's not even a good drawing."; every later tap "REWARD: 1 free air filter. Rude."; a tap on the plaque, then
 *      '"The Great Wookie Clog. Never forget."' and "It's a framed hairball. The size of a beanbag."; later "Still a
 *      framed hairball." The Easter egg rules (CLAUDE.md): no yellow anywhere, no finger margin round the thing, the goal's
 *      yellow thing is asked first (egg-run.js eggYields). The thing glows soft white while its line is up. They are only
 *      there, and only tappable, while Squatch and Mops are in the hallway for the lunch (beat 26: he arrives, gives the
 *      lunch, goes back), and only when he has control and nothing is up.
 */
import { drawNamedGlow } from "./named-glow.js";
import { startEgg, eggFree, eggYields, eggOn } from "./egg-run.js";
import { drawnBoxKept } from "./drawn-bounds.js";
import { GANITOR_TAG } from "./ganitor.js";
import { adultPxFor } from "./room-sizes.js";
import { FLOOR } from "./room-model.js";
import { hallJoke } from "./hall-jokes-lines.js";
import { POSTER, PLAQUE, drawWantedPoster, drawHallPlaque } from "./hall-jokes-art.js";

/** The lunch steps that are in the hallway (lunch-sneak.js). */
export const HALLWAY_STEPS = Object.freeze(["arrive", "give", "back"]);
/** The steps in which a tap on the poster or the plaque is taken: he has control in the hallway. */
export const LOOK_STEPS = Object.freeze(["give", "back"]);

// Which of Mops's things a line's bubble names (the glow while it is up): the step object each bubble is -> "tag" | "body" | "poster" | "plaque".
const named = new WeakMap();
function bubble(e, who, id, thing) {
  const step = e.say(who, hallJoke(id));
  named.set(step, thing);
  return step;
}

/** 1. The Ganitor question, the answer: the two bubbles (Mops's name tag glows while they are up). */
export function ganitorSteps(e) {
  return [bubble(e, "sq", "sq-whats-ganitor", "tag"), bubble(e, "mops", "mops-goat-janitor", "tag")];
}
/** 2. The hair question, the answer: the two bubbles (Mops glows while they are up). */
export function hypoSteps(e) {
  return [bubble(e, "sq", "sq-why-hair", "body"), bubble(e, "mops", "mops-hypo", "body")];
}

// ---------- where Mops's things are (home room) ----------
const homeScale = (e) => (e.squatchScale && e.squatchScale()) || (adultPxFor("closet") * 0.8) / 45;
/** The GANITOR name tag on Mops, in game positions: his own units (ganitor.js GANITOR_TAG) at his size, mirrored when he faces left. */
export function tagBox(mo, k) {
  const T = GANITOR_TAG,
    f = mo.f === -1 ? -1 : 1,
    xa = mo.x + f * T.x0 * k,
    xb = mo.x + f * (T.x0 + T.w) * k;
  return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: mo.y + T.y0 * k, y1: mo.y + (T.y0 + T.h) * k };
}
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
  let run = null,
    glowDrawn = null; // tests: the glow drawn last frame ({ thing, box }), or null
  // what he has looked at, for this lunch (a new lunch state, a ↺ or the chapter reset, starts again)
  let seen = { owner: null, poster: 0, plaque: 0 };
  const seenNow = (e) => {
    const owner = e.get("ch1Lunch");
    if (seen.owner !== owner) seen = { owner, poster: 0, plaque: 0 };
    return seen;
  };
  const lunchStep = (e) => {
    const l = e.get("ch1Lunch");
    return e.get("ch1Day2") && l && l.step ? l.step : "";
  };
  /** The hallway of the lunch (the props are on its wall). */
  const hallwayOn = (e) => e.room() === "passage" && !e.get("ch1Office") && HALLWAY_STEPS.includes(lunchStep(e));
  const free = (e) => hallwayOn(e) && LOOK_STEPS.includes(lunchStep(e)) && eggFree(e) && !run;
  const boxes = { poster: POSTER, plaque: PLAQUE };
  function look(e, which) {
    const s = seenNow(e),
      first = s[which] === 0;
    s[which]++;
    e.set("walkTo", null);
    e.set("act", null);
    e.still("sq");
    e.set("ctrl", false);
    const b = boxes[which],
      at = e.pos("sq");
    (b.x0 + b.x1) / 2 !== at.x && e.face("sq", (b.x0 + b.x1) / 2 < at.x ? -1 : 1);
    run = startEgg(e, { which }, () => (run = null));
    const ids =
      which === "poster"
        ? [first ? "sq-poster-drawing" : "sq-poster-reward"]
        : first
          ? ["sq-plaque-1", "sq-plaque-2"]
          : ["sq-plaque-again"];
    const steps = ids.map((id) => bubble(e, "sq", id, which));
    steps.push(e.run(() => (run && run.end(true), e.chipNow && e.chipNow())));
    run.play(steps);
    return true;
  }
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    glowDrawn = null;
    if (!e || !ctx) return [];
    const out = [],
      thing = named.get(e.get("cur"));
    // 1 and 2: Mops's name tag, or Mops, glows while the line that names it is up (the home room)
    if (room === "closet" && (thing === "tag" || thing === "body")) {
      const mo = e.pos("mops"),
        k = homeScale(e),
        box = thing === "tag" ? tagBox(mo, k) : bodyBox(e, mo, k);
      out.push({ y: mo.y + 0.5, d: () => ((glowDrawn = { thing, box }), drawNamedGlow(ctx, box, e.time(), 4)) });
    }
    // 3: the poster and the plaque on the hallway's wall (before anyone in the room), their glow while their line is up
    if (room === "passage" && hallwayOn(e)) {
      out.push({
        y: FLOOR,
        d: () => {
          drawHallPlaque(ctx);
          drawWantedPoster(ctx);
          (thing === "poster" || thing === "plaque") && ((glowDrawn = { thing, box: boxes[thing] }), drawNamedGlow(ctx, boxes[thing], e.time(), 5));
        },
      });
    }
    return out;
  });
  bridge.addFrameHook((e) => {
    // ↺ or the chapter reset cleared its steps: it ends
    if (run && !run.ended && !run.alive()) run.end(!e.get("ctrl") && !e.get("cur") && (e.get("q") || []).length === 0);
    run && run.ended && (run = null);
  });
  bridge.addEgg({
    id: "hall-jokes",
    tapAt(e, x, y) {
      if (!free(e)) return false;
      const which = eggOn(POSTER, x, y, 0) ? "poster" : eggOn(PLAQUE, x, y, 0) ? "plaque" : "";
      // (the goal's yellow thing comes first: egg-run.js)
      if (!which || eggYields(e, x, y)) return false;
      return look(e, which);
    },
    running: () => !!run && !run.ended,
    drawn: () => glowDrawn,
    /** Tests: how many times each prop was looked at this lunch. */
    looks() {
      const e = E();
      return e ? { poster: seenNow(e).poster, plaque: seenNow(e).plaque } : null;
    },
  });
  return { glowDrawn: () => glowDrawn };
}
