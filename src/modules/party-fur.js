/**
 * How much of Squatch's fur his costume covers, and how much is "enough" to pass as a guest at the party.
 * Brian 2026-12-04: "What if it's percent of fur? make sense?", then "1A": the disguise meter is the share of his
 * fur covered, and no single piece is required ("shirt isn't required -but percent done is decided based on some
 * other factor"). Brian 2026-12-08, asked whether to build the percent version: "Yes, propose the number".
 *
 * Approved: Brian on PR #219, 2026-12-08, shown ENOUGH 70%, the default costume 88% and 68% once the hat is lost:
 * "seems fine". Both tables and ENOUGH are his (docs/DECISIONS.md); ENOUGH is pinned (docs/TUNING-PINS.json fur-enough).
 *
 * How the share is worked out:
 *   - Each body spot holds a share of his fur (FUR_AT_SPOT, adds up to 100).
 *   - Each piece hides part of the spot it sits on (PIECE_COVER, 0 to 1), whatever spot that is.
 *   - Pieces stacked on one spot add up, never past the whole spot.
 *   - The dress on the body or the legs covers both of those spots (shoulders to knees), as before.
 *   - A piece this table does not know (an old save) covers its whole spot, as it did before.
 */
import { pieceStack } from "./party-art.js";

// Approved (Brian 2026-12-08, "seems fine"). The share of his fur at each spot, in percent: the body (chest, belly, arms) is
// the most fur, the legs next, the head and face least.
export const FUR_AT_SPOT = Object.freeze({ head: 20, face: 20, body: 35, legs: 25 });

// Approved (Brian 2026-12-08, "seems fine"). How much of the spot one piece hides: 1 is all of it.
export const PIECE_COVER = Object.freeze({
  beanie: 1,
  tophat: 1,
  frog: 1,
  cone: 1,
  stache: 0.5,
  shades: 0.75,
  snorkel: 0.75,
  patch: 0.4,
  bow: 0.4,
  shirt: 1,
  dress: 1,
  cape: 0.8,
  pants: 1,
  boxers: 0.6,
  flippers: 0.75,
  slippers: 0.6,
  boots: 0.75,
});

// Pinned (Brian 2026-12-08, "seems fine"; TUNING-PINS fur-enough). Covered share, in percent, at or above which he is disguised enough.
export const ENOUGH = 70;

const SPOTS = Object.keys(FUR_AT_SPOT);
const coverOf = (id) => (id in PIECE_COVER ? PIECE_COVER[id] : 1);

/** The share of his fur that `outfit` (stacks per spot, what he has on now) covers, 0 to 100 (not rounded). */
export function furCovered(outfit) {
  const dress = ["body", "legs"].some((s) => pieceStack(outfit, s).includes("dress"));
  let pct = 0;
  for (const s of SPOTS) {
    const hid = dress && (s === "body" || s === "legs") ? 1 : Math.min(1, pieceStack(outfit, s).reduce((a, id) => a + coverOf(id), 0));
    pct += FUR_AT_SPOT[s] * hid;
  }
  return Math.min(100, pct);
}
/** The whole percent shown on the meter. Rounded down, so the number never reads ENOUGH before he is disguised. */
export function furPercent(outfit) {
  return Math.floor(furCovered(outfit) + 1e-9);
}
/** True when `outfit` covers ENOUGH of his fur. */
export function coveredEnough(outfit) {
  return furPercent(outfit) >= ENOUGH;
}
