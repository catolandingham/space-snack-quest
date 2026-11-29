/**
 * What the three Easter eggs share (egg-crate.js, egg-potato.js, egg-bucket.js): when a tap may start one, and how one
 * plays without leaving anything behind.
 *
 *   - An egg is an optional tap on a small thing, with no yellow line. It never takes a tap that is on the goal's
 *     yellow thing (thing-tap.js tapGoalSpot): the goal comes first.
 *   - It starts only when the player has control and nothing is up: no bubble, card or story step waiting
 *     (the engine's `cur` and queue), and the people it needs are standing there.
 *   - It plays as story steps (the engine's queue): bubbles wait for a tap like every bubble, nothing auto-advances.
 *   - It changes nothing else: the poses, places and facing it moves are put back (`saved`), and control comes back.
 *     If the story steps are cleared from outside (↺, a restart, the chapter reset) while it plays, `settle` ends it:
 *     whatever it left (a hidden Squatch, a pose) goes back, as CLAUDE.md asks of anything a module keeps elsewhere.
 */
import { tapGoalSpot, tapThingBox } from "./thing-tap.js";

/** A finger counts a little off a small thing's box. */
export const EGG_FINGER = 12;

/** True when (x, y) is on `box` (x0, y0, x1, y1), a finger's width off allowed. */
export function eggOn(box, x, y, pad = EGG_FINGER) {
  return !!box && x >= box.x0 - pad && x <= box.x1 + pad && y >= box.y0 - pad && y <= box.y1 + pad;
}

/** True when the tap is on the goal's yellow thing: the goal takes it, not an egg. */
export function eggYields(e, x, y) {
  if (!e || !e.spotsQ) return false;
  const s = tapGoalSpot(e.spotsQ()),
    b = s && tapThingBox(e.room(), s);
  return !!b && eggOn(b, x, y, 6);
}

/** Nothing is up and the player has control (so a tap is a free tap). */
export function eggFree(e) {
  const q = e.get("q");
  return !!e.get("ctrl") && !e.get("cur") && Array.isArray(q) && q.length === 0 && !e.get("ch1Zoom");
}

/**
 * The home room with both of them in it and standing: Chapter 1's home is the room "closet" in the Q scenes. Mops must
 * be in the picture standing (not asleep, mopping, singing or gone), and Squatch standing.
 */
export function eggHomeReady(e) {
  if (!e || e.room() !== "closet" || !/^Q/.test(e.get("scene") || "") || !eggFree(e)) return false;
  const m = e.pos("mops");
  return e.get("sqPose") === "stand" && e.get("moPose") === "stand" && m.x > 60 && m.x < 900;
}

/**
 * A running egg: `steps` are the story steps it queued (tagged, so `alive` can tell if they are still there), `saved` what
 * to put back. `finish` puts it back and hands control back; `settle` does the same if the steps are gone.
 */
export function startEgg(e, saved, undo) {
  const items = new Set();
  const run = {
    items,
    saved,
    ended: false,
    /** Queues `steps` (the engine's story steps) after the ones up. */
    play(steps) {
      for (const s of steps) items.add(s);
      e.queue(steps);
    },
    /** True while one of its steps is up or waiting. */
    alive() {
      const q = e.get("q") || [];
      return items.has(e.get("cur")) || q.some((s) => items.has(s));
    },
    /** Puts everything back; control back, if nothing else took it. */
    end(giveControl) {
      if (run.ended) return;
      run.ended = true;
      undo && undo(run);
      e.still("sq");
      e.still("mops");
      e.moWalking(false);
      giveControl && e.set("ctrl", true);
    },
  };
  return run;
}

/** Called every frame the egg's picture is drawn: a run whose steps were cleared from outside ends itself. */
export function settleEgg(e, run) {
  if (!run || run.ended || run.alive()) return false;
  // (what is up now, if anything, took over control: give it back only if nothing is up and it was left off)
  run.end(!e.get("ctrl") && !e.get("cur") && (e.get("q") || []).length === 0);
  return true;
}

/** A pause of `seconds` that plays by itself (a wordless beat; the engine's `until`). */
export function eggPause(e, seconds) {
  let t = 0;
  return e.until((dt) => (t += dt) >= seconds);
}

/** A walk of `who` to (x, y) at `speed`, round the room's furniture (the engine's step). */
export function eggWalk(e, who, x, y, speed) {
  return e.until((dt) => e.step(who, x, y, speed, dt));
}
