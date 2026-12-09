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

/**
 * THE DOUBLE-TAP RULE (Brian, 2026-11-29: "do we have it always require a double tap to show the secret? I think that
 * seems a good rule - bucket, cards, etc."): every secret that is a hidden tap with no button (the crate's POOP scratch,
 * the crooked photo's drawing (egg-drawing.js, 2026-11-30), the tape recorder on Mops's desk (pickup.js, Brian 2026-12-07), Mops's bucket, the card-night hand, the sleepy kick on Mops's beard, the toy box at home (egg-pip.js, Brian 2026-12-08)) shows itself only on a double tap: two taps on
 * the same thing within EGG_DOUBLE_TAP seconds of game time. A single tap gives at most a tiny reaction (a wobble, a
 * twitch) or nothing. Secrets with a button (the poster) and the potato (earned by
 * stealing every snack; it plays by itself) are not hidden taps and do not use this.
 */
export const EGG_DOUBLE_TAP = 0.4;
const lastTaps = new Map();
/** The tap on secret `id` just now: "double" when it follows another on the same secret within EGG_DOUBLE_TAP, else "single". */
export function eggDoubleTap(e, id) {
  const now = e.time(),
    was = lastTaps.get(id);
  if (was != null && now - was >= 0 && now - was <= EGG_DOUBLE_TAP) {
    lastTaps.delete(id);
    return "double";
  }
  lastTaps.set(id, now);
  return "single";
}
/** Forgets a secret's first tap (the chapter restarted, a play ended). */
export function eggTapForget(id) {
  id == null ? (lastTaps.clear(), wobbles.clear()) : (lastTaps.delete(id), wobbles.delete(id));
}

/**
 * The single-tap reaction (the rule above: one tap gives a small wobble or twitch, as the bucket does): a secret starts its wobble
 * with eggWobbleStart(e, id) and draws with eggWobble(e, id): { k: 1 to 0 as it dies away, w: the swing, -1 to 1 }, or null when
 * it is still. Game time, so it holds still while the game is paused.
 */
export const EGG_WOBBLE = Object.freeze({ seconds: 0.45, speed: 30 });
const wobbles = new Map();
export function eggWobbleStart(e, id) {
  wobbles.set(id, e.time());
}
export function eggWobble(e, id) {
  const t = wobbles.get(id);
  if (t == null) return null;
  const k = 1 - (e.time() - t) / EGG_WOBBLE.seconds;
  if (!(k > 0)) return (wobbles.delete(id), null);
  return { k, w: Math.sin((e.time() - t) * EGG_WOBBLE.speed) * k };
}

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
 * to put back. `finish` puts it back and hands control back; `settle` does the same if the steps are gone. With `mopsToo`
 * false the end leaves Mops alone (an egg that never moves him).
 */
export function startEgg(e, saved, undo, mopsToo = true) {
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
      // (an egg that never moves Mops, Ranger Pip, leaves him as he is: mopsToo false)
      mopsToo && (e.still("mops"), e.moWalking(false));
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
