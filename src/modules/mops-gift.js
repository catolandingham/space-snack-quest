/**
 * Play as Mops at the end of Day 1 (docs/BRIAN-ASKS-OPEN.md N1; docs/DECISIONS.md "Play as Mops at the end of Day 1"; Brian,
 * 2026-12-04: "Great, yes"). Squatch is asleep in his crate bed (the bedtime story, bedtime-story.js, hands over to this
 * beat right after Mops has tucked him in) and the player is Mops, who leaves the Guardians' gift. This is where the player
 * learns that Mops is the Guardians. What the player sees, step by step (every word is from mops-gift-lines.js):
 *   card    "You are MOPS now." (the switch, announced: the one switch rule, switchTo), NEXT.
 *   put     goal chip "Mops: leave a gift for Squatch". Mops stands by the sleeping Squatch with the toy rocket in his hoof (its
 *           note tied on). The floor at the foot of the bed, where the rocket will be set down, is outlined (the one dashed line); walk him up
 *           to it and PUT · rocket.
 *   down    wordless: he walks round to the foot of the bed, to where the morning finds the rocket, and sets it down.
 *   stamp   the same chip; the note tied to the rocket is outlined (the one dashed line, from its own drawing). STAMP · note.
 *   stamped wordless: the stamp comes out of his hoof, presses the note (a red mark stays on it, no words) and goes away;
 *           he walks back to where he falls asleep.
 *   then    the bedtime story goes on as it did (he nods off, tips over and snores, the fade to black), then the card
 *           "You are SQUATCH now." and Day 2 begins; the home morning shows the rocket with the stamped note, where it was left.
 * Nothing plays by itself that has a line or a button: the card waits for NEXT, PUT and STAMP wait for the player. Its
 * progress lives in the game-state field ch1MopsGift (and ch1Step, "mg-<step>"), so ↺ brings back the step the player is on,
 * and the chapter reset (ch1ResetState) clears it. The rocket is drawn here (a depth source: in his hoof, then on the floor)
 * until the home morning takes over drawing it. Squatch in bed and the blanket are drawn by the bedtime story, which stays
 * "showing" while this beat is active (bedtime-story.js).
 */
import { giftWords } from "./mops-gift-lines.js";
import { GIFT_PLACES, NOTE_AT, NOTE_TRACE, drawHeldRocket, hoofAt, drawStamp } from "./mops-gift-art.js";
import { drawRocket } from "./home-morning-art.js";
import { HOME_THINGS } from "./home-alone.js";
import { addDepthSource, HELD } from "./room-model.js";
import { MOPS_ASLEEP } from "./mops-asleep-art.js";

export const MOPS_GIFT_ID = "ch1-mops-gift";

/** Timing in seconds and speed in game pixels a second (placeholders). down: the rocket goes down; stamp: the stamp's trip. */
export const MOPS_GIFT_PACE = Object.freeze({ walk: 150, down: 0.8, stamp: 1.6, press: 0.55, mark: 0.7, lift: 1.1 });
/** Where he walks (game positions): from beside the bed to his place by the rocket, and from there back to where he falls asleep. */
export const MOPS_GIFT_WALKS = Object.freeze({
  down: Object.freeze({ who: "mops", via: Object.freeze([GIFT_PLACES.stand]) }),
  home: Object.freeze({ who: "mops", via: Object.freeze([Object.freeze({ x: MOPS_ASLEEP.x, y: MOPS_ASLEEP.floor })]) }),
});

const ease = (k) => {
  const q = Math.max(0, Math.min(1, k));
  return q * q * (3 - 2 * q);
};

export function createMopsGift(bridge) {
  const E = () => bridge.engine();
  const G = () => {
    const e = E();
    return e ? e.get("ch1MopsGift") : null;
  };
  // The gift is being left now (the card is over and he has not yet walked back to bed): its step is not "done".
  const live = () => {
    const g = G(),
      e = E();
    return g && e && g.step !== "done" ? g : null;
  };
  let drew = null;
  const tail = (e) =>
    // what 14-ch1-day1.js ch1TvEvening does after the bedtime story: Day 2 begins
    e.run(() => {
      e.set("sqPose", "stand");
      e.set("moPose", "stand");
      e.day2Begin();
    });

  // The player has Mops: the chip for this step comes up. Only these steps set ch1Step ("mg-<step>"), so ↺ brings back the one
  // the player is on, with what was true then.
  const control = (step) => {
    const e = E(),
      g = G();
    g.step = step;
    g.t = 0;
    e.set("ch1Step", "mg-" + step);
    e.set("moPose", "stand");
    e.set("act", null);
    e.set("ch1Chip", giftWords("chip-gift"));
    e.set("ctrl", true);
    e.chipNow();
  };
  const busy = () => {
    const e = E();
    e.set("ctrl", false);
    e.set("act", null);
    e.set("ch1Chip", "");
    e.still("mops");
    e.chipNow();
  };
  // Walks Mops to `to`, true once he is there.
  const walkTo = (to, dt) => {
    const e = E(),
      done = e.step("mops", to.x, to.y, MOPS_GIFT_PACE.walk, dt || 0);
    if (!done) return false;
    e.still("mops");
    return true;
  };

  /** The queue steps: from the end of the tuck-in, the card and the player's two actions. Starts by taking over the rest of the queue. */
  function begin() {
    const e = E();
    // (the rest of the queue was the bedtime story's tail: we put the whole of it back, when the gift is left, with the sleep steps first)
    e.get("q").splice(0);
    e.set("ch1MopsGift", { step: "card", stamped: false, gift: "hoof", t: 0 });
    e.face("mops", -1);
    e.queue([
      e.run(() => e.switchTo("mops", giftWords("switch-mops"))),
      e.run(() => (control("put"), void 0)),
    ]);
  }

  // PUT · rocket: he walks round to the foot of the bed and sets it down, then the note is the goal.
  function put() {
    const e = E(),
      g = G();
    busy();
    g.step = "down";
    g.t = 0;
    e.queue([
      e.until((dt) => walkTo(GIFT_PLACES.stand, dt)),
      e.run(() => (e.face("mops", -1), (G().t = 0))),
      e.until((dt) => {
        const q = G();
        q.t += dt || 0;
        if (q.t < MOPS_GIFT_PACE.down) return false;
        q.gift = "floor";
        return true;
      }),
      e.run(() => control("stamp")),
    ]);
  }

  // STAMP · note: the stamp comes out of his hoof, presses the note and goes back; a red mark stays on the note. Then to bed.
  function stamp() {
    const e = E(),
      g = G();
    busy();
    g.step = "stamping";
    g.t = 0;
    const bed = bridge.beat("ch1-bedtime-story");
    e.queue([
      e.until((dt) => {
        const q = G();
        q.t += dt || 0;
        q.t >= MOPS_GIFT_PACE.press && (q.stamped = true);
        return q.t >= MOPS_GIFT_PACE.stamp;
      }),
      e.run(() => ((G().step = "home"), (G().t = 0))),
      e.until((dt) => walkTo(MOPS_GIFT_WALKS.home.via[0], dt)),
      e.run(() => ((G().step = "done"), e.face("mops", -1))),
      // the bedtime story goes on: he nods off beside the bed, the room fades; then Squatch is the player again (announced), and Day 2
      ...(bed && bed.sleepSteps ? bed.sleepSteps() : []),
      e.run(() => e.switchTo("sq", giftWords("switch-squatch"))),
      tail(e),
    ]);
  }

  // Where the stamp is in its trip, from his hoof to the note and back (game positions), or null when it is not out.
  function stampAt(g, m) {
    if (g.step !== "stamping") return null;
    const P = MOPS_GIFT_PACE,
      hoof = hoofAt(m),
      from = { x: hoof.x, y: hoof.y - 8 },
      onNote = { x: NOTE_AT.x, y: NOTE_AT.y + 4 },
      high = { x: NOTE_AT.x, y: NOTE_AT.y - 46 };
    let p, squash = 0;
    if (g.t < P.press) {
      // out of his hoof, up and over the note, down onto it
      const k = ease(g.t / P.press);
      p = { x: from.x + (high.x - from.x) * k, y: from.y + (high.y - from.y) * k };
      if (k > 0.55) {
        const d = ease((k - 0.55) / 0.45);
        p = { x: high.x, y: high.y + (onNote.y - high.y) * d };
      }
    } else if (g.t < P.press + P.mark) {
      p = onNote;
      squash = 1;
    } else {
      const k = ease((g.t - P.press - P.mark) / (P.stamp - P.press - P.mark));
      p = { x: onNote.x + (from.x - onNote.x) * k, y: onNote.y + (from.y - onNote.y) * k - Math.sin(k * Math.PI) * 30 };
    }
    return { ...p, squash };
  }

  // The things this beat draws, back to front by their floor lines (a depth source: the room's list of things and people).
  addDepthSource((room, ctx) => {
    drew = null;
    const e = E(),
      g = G();
    if (!g || !e || room !== "closet" || g.step === "card") return [];
    // (once Day 2 has begun the home morning draws the rocket where it is: home-morning.js floorThings)
    const hm = bridge.beat("ch1-home-morning");
    if (hm && hm.active()) return [];
    const m = e.pos("mops"),
      out = [];
    if (g.gift === "hoof")
      out.push({
        y: m.y + HELD,
        d: () => {
          const b = drawHeldRocket(ctx, m);
          drew = { ...(drew || {}), held: { x: Math.round(b.x0), y: Math.round(b.y0) }, hoof: hoofAt(m) };
        },
      });
    else
      out.push({
        y: GIFT_PLACES.rocket.y,
        d: () => {
          const b = drawRocket(ctx, GIFT_PLACES.rocket.x, GIFT_PLACES.rocket.y, { stamped: !!g.stamped });
          drew = { ...(drew || {}), floor: { x0: Math.round(b.x0), x1: Math.round(b.x1), y0: Math.round(b.y0), y1: Math.round(b.y1) }, stamped: !!g.stamped };
        },
      });
    const s = stampAt(g, m);
    s &&
      out.push({
        y: Math.max(m.y, GIFT_PLACES.rocket.y) + HELD,
        d: () => {
          const b = drawStamp(ctx, s.x, s.y, s.squash);
          drew = { ...(drew || {}), stamp: { x: Math.round(s.x), y: Math.round(s.y), squash: s.squash, box: b } };
        },
      });
    return out;
  });

  // One action spot: where it works (a circle on the floor), the thing it outlines and what the button does.
  const spotFor = (id, wordsId, place, thing, f) => {
    const [verb, cap] = giftWords(wordsId).split(" · ");
    return { id, verb, cap, who: "mo", ...place, at: [(thing.x0 + thing.x1) / 2, thing.y0], thing, avoid: Object.values(HOME_THINGS), f };
  };

  return {
    /**
     * The queue steps of the whole beat, from the end of the tuck-in (bedtime-story.js puts them there): one step that takes over the
     * rest of the queue and starts the card and the player's two actions. Everything after that is queued here.
     */
    steps() {
      return [E().run(begin)];
    },
    /**
     * ↺ while the switch card is up or waiting (no step start is saved before the player has control): the card and the first step
     * start again, so he is never left in control with no chip and no button. True when it did (home-morning.js restart, from 20-ch2.js reSec).
     */
    restart() {
      const g = live(),
        e = E();
      if (!g || g.step !== "card") return false;
      e.set("ctrl", false);
      begin();
      return true;
    },
    /** True from the switch card until he has stamped the note and walked back (game-state ch1MopsGift, not "done"). */
    active() {
      return !!live();
    },
    /** True once the gift is set down (the rocket is on the floor, in the morning's place), and whether its note has the stamp on. */
    stamped() {
      const g = G();
      return !!g && !!g.stamped;
    },
    /**
     * The spots for the step the player is on: one at a time, its thing outlined (goal-targets.js "closet:mg-put", "closet:mg-stamp").
     * Home looks and the like belong to Squatch and do not show while he is Mops.
     */
    spots() {
      const g = live(),
        e = E();
      if (!g || !e.get("ctrl")) return [];
      if (g.step === "put") return [spotFor("mg-put", "button-put", GIFT_PLACES.reach, GIFT_PLACES.floor, put)];
      if (g.step === "stamp") return [spotFor("mg-stamp", "button-stamp", { x: GIFT_PLACES.rocket.x, y: GIFT_PLACES.rocket.y, r: 160 }, noteBox(), stamp)];
      return [];
    },
    /** Tests: the state, what was drawn last frame, the places. */
    debug() {
      const g = G();
      return { state: g ? { ...g } : null, active: !!live(), drew, places: GIFT_PLACES, walks: MOPS_GIFT_WALKS, pace: MOPS_GIFT_PACE, noteAt: NOTE_AT, noteTrace: NOTE_TRACE };
    },
  };
}

// The note's box as the stamp goal's thing (the traced box in goal-targets.js is a little bigger; this is the note itself).
function noteBox() {
  return { x0: NOTE_AT.x - 12, x1: NOTE_AT.x + 12, y0: NOTE_AT.y - 10, y1: NOTE_AT.y + 10 };
}
