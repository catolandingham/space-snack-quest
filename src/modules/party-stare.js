/**
 * The stare, at the party in costume (P6 and P7). Brian 2026-11-28: "it's also not clear why the fur alarm goes off
 * when he is in the cones too long." Once fur shows, a guest's look builds in three steps a kid can see (no meter:
 * DECISIONS S14, "No wobble meter"):
 *   1. first look: the cone stays dashed and a small "?" shows over the guest (party-question.js);
 *   2. still looking: the guest leans in and squints, the "?" grows, a small tuft of fur pokes out of his paw with a
 *      shine, and the cone's line turns solid and pulses fast;
 *   3. too long: the cone fills yellow, "?" turns to "!", the FUR alarm (party-free.js, the one capture rule).
 * Out of the cone at any step, the guest relaxes and the fur tucks back in. The time to "!" is the same as before
 * (party-watch.js SEEN_TOO_LONG_SECONDS); this table only splits it.
 */
import { SEEN_TOO_LONG_SECONDS } from "./party-watch.js";
import { furShows, anyWorn } from "./party-outfit.js";

// PLACEHOLDERS for Brian: `still` is the share of the time to "!" after which step 2 starts; `grow` how long (s) the
// lean and the tuft take to come out or tuck back; `lean` how far (radians) the guest tips toward him; `pulse` how
// fast the solid cone pulses (per second); `tuft` the tuft's size (in Squatch's units, small).
export const STARE = Object.freeze({ still: 0.4, grow: 0.15, lean: 0.12, pulse: 9, tuft: 9 });

/** Which step of the stare the party is at: 0 nobody looking (or not the costume rule), 1, 2 (step 3 is the alarm). */
export function stareStep(p) {
  if (!p || (p.scene !== "P6" && p.scene !== "P7") || p.alarm || !p.seenBy || !furShows(p)) return 0;
  return p.seenT >= STARE.still * SEEN_TOO_LONG_SECONDS ? 2 : 1;
}

/**
 * One frame: the lean and the tuft come out at step 2 and tuck back otherwise (`p.stare2` = { by, k }). Returns true
 * on the frame step 2 first starts for a new look (for the teach card).
 */
export function tickStare(p, dt) {
  const two = stareStep(p) === 2,
    s = p.stare2 || (p.stare2 = { by: "", k: 0 }),
    began = two && s.k === 0;
  two && (s.by = p.seenBy);
  s.k = Math.max(0, Math.min(1, s.k + (two ? 1 : -1) * (dt / STARE.grow)));
  s.k === 0 && !two && (s.by = "");
  return began;
}

/** The stare as the view draws it: { by, k, tuft (a piece still on, so the fur pokes out of it) } or null. */
export function stareNow(p) {
  const s = p && p.stare2;
  return s && s.k > 0 ? { by: s.by, k: s.k, tuft: anyWorn(p) } : null;
}
