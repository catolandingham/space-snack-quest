/**
 * Easter egg 1, the crate bed (Brian approved the idea and the line, 2026-11-28): the word POOP scratched small into
 * the crate bed in Squatch's home. Tap it: Mops raises an eyebrow; Squatch: "I don't know... maybe the Guardians did it!"
 *
 * An optional tap for curious players: no yellow outline, no glow, no chip. It plays only when Mops is standing in the
 * room (egg-run.js eggHomeReady) and the goal's yellow thing is not what was tapped.
 *
 * PENDING BRIAN'S YES: the scratched word is a new small prop (drawn here in the game's flat style, thin carved strokes
 * on the crate's front plank, over the locked picture, which is not changed).
 * STUBBED: "Mops raises an eyebrow". The game has no raised-eyebrow face for Mops (his face, Fe in 60-frame-draw.js, is
 * a smiling arc or a flat line for the eyes, and an "o" or smile for the mouth; no brows). Not invented. Mops turns to
 * look at the crate and holds a beat (his facing is the one thing moved, put back after) where the brow raise will go.
 * TODO(Brian): approve a Mops brow-raise face, then replace `lookBeat`.
 */
import { EGG_LINES } from "./egg-lines.js";
import { markEggFound } from "./egg-found.js";
import { eggHomeReady, eggOn, eggYields, startEgg, settleEgg, eggPause } from "./egg-run.js";

/** The scratched word's place on the crate's front, bottom plank, left of "FRAGILE" (game positions). */
export const CRATE_POOP = Object.freeze({ x0: 108, y0: 497, x1: 137, y1: 508 });
/** Pending Brian's yes (the new prop). */
export const EGG_CRATE_PENDING = true;
const CRATE_BASELINE = 526.02; // the crate bed's floor line (room-model.js HOME_BASELINES.bed.back 526) and a hair

// P, O, O, P as strokes: [x, y] points in a 5 x 8 cell, each a bit uneven, as a nail scratches
const CRATE_LETTERS = Object.freeze({
  P: [
    [[0.3, 8], [0, 0.2], [4.2, 0], [4.7, 3.4], [0.6, 4.1]],
  ],
  O: [[[1.4, 0.2], [4.3, 0.6], [4.8, 4], [4.2, 7.6], [0.9, 8], [0.1, 4.4], [1.1, 0.6]]],
});

/**
 * Draws the scratched word on `ctx`: a dark thin groove, with a pale edge below it (carved into the wood). `dim` at night.
 * The pale edge is a light wood colour, not a yellow (yellow means only "go here and act": tests/every-goal-has-target.mjs
 * reads a yellow stroke of a few straight lines as an arrow).
 */
export function drawCrateScratch(ctx, dim = 1) {
  const B = CRATE_POOP;
  ctx.save();
  ctx.translate(B.x0 + 0.5, B.y0 + 1);
  ctx.rotate(-0.035);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [dx, dy, color, a] of [[0.7, 0.8, "#f5dcb8", 0.75], [0, 0, "#6a3f14", 0.95]]) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = a * dim;
    ctx.lineWidth = 1.1;
    "POOP".split("").forEach((ch, i) => {
      for (const stroke of CRATE_LETTERS[ch]) {
        ctx.beginPath();
        stroke.forEach(([x, y], j) => (j ? ctx.lineTo : ctx.moveTo).call(ctx, i * 7.4 + x * 0.98 + dx, y * 1.02 + dy));
        ctx.stroke();
      }
    });
  }
  ctx.restore();
}

let drawn = 0;
/** Tests: how many times the scratch was drawn. */
export function eggCrateDrawn() {
  return drawn;
}

export function createEggCrate(bridge) {
  const E = () => bridge.engine();
  let run = null;
  const homeScene = (e) => e.room() === "closet" && /^(Q|O1)/.test(e.get("scene") || "");
  // The scratch is part of the crate bed: in the room's back-to-front list at the bed's floor line, so whoever stands
  // behind the bed has the bed (and the scratch) over him and whoever stands in front is drawn over it.
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    if (!homeScene(e)) return [];
    return [{ y: CRATE_BASELINE, d: () => (drawn++, drawCrateScratch(ctx, bridge.nightNow() ? 0.55 : 1)) }];
  });
  const lookBeat = (e) => eggPause(e, 0.9); // STUB: the eyebrow raise goes here (see the top of the file)
  const egg = {
    id: "crate",
    /** The tap at (x, y): plays the egg and returns true when it is on the scratched word and the egg may play. */
    tapAt(e, x, y) {
      if (!homeScene(e) || !eggOn(CRATE_POOP, x, y) || eggYields(e, x, y) || !eggHomeReady(e) || (run && !run.ended)) return false;
      const m = e.pos("mops");
      run = startEgg(e, { mf: m.f }, (r) => e.face("mops", r.saved.mf));
      e.set("ctrl", false);
      const line = EGG_LINES.crate[0];
      markEggFound("crate");
      run.play([e.run(() => e.face("mops", e.pos("mops").x > CRATE_POOP.x1 ? -1 : 1)), lookBeat(e), e.say(line.who, line.text, line.style), e.run(() => run.end(true))]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: what this egg last drew (a count, or what the bucket's duck and wiggle were). */
    drawn: eggCrateDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
