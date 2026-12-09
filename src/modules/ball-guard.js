/**
 * The ball's pop-up: the first time a guard spots Squatch rolled up, the game stops on the game's own picture, dark but
 * a spotlight on the guard (his beam on the ball, the "!" over him) and the ball, with one line: "Guards can spot a ball
 * up close." It waits for NEXT; then the usual catch goes on. Once a play-through, like every teach card (the engine's
 * "taught" set, which the party's stare card uses too).
 * Brian 2026-12-04 (Squatch Pickup Chat): "This is when we teach him that hiding in a ball doesn't work with guards -
 * shoud just be a popup..."; the line: "Good, but let's maybe do a visual?"; 2026-12-08 he picked "Pop-up with the line".
 * The spotlight's ring is white: yellow means only "go here and act" (CLAUDE.md rule 4).
 */
import { eveningWords } from "./evening-lines.js";

export const BALL_GUARD_TEACH = "ball-guard";

/** Is the pop-up up now? (The rooms hold their guards still behind it, so nothing is decided until NEXT.) */
export const ballGuardCardUp = (e) => {
  const c = e && e.get && e.get("cur"); // (the story step itself: current() leaves out `teach`)
  return !!(c && c.k === "card" && c.teach === BALL_GUARD_TEACH);
};

/** An alarm's guards notice a ball only while they search (ring, search); calm, they are on their way out. */
export const guardsSearching = (a) => !!a && (a.phase === "ring" || a.phase === "search");

/**
 * Where the spotlight goes: round the guard (`g`, his feet; `tall` his drawn height, the "!" above it) and the ball at
 * Squatch's feet (`sq`), both inside it.
 */
export function ballGuardSpot(g, sq, tall) {
  const top = Math.min(g.y - tall * 1.35, sq.y - 40),
    bottom = Math.max(g.y, sq.y) + 10,
    x = (g.x + sq.x) / 2,
    y = (top + bottom) / 2;
  return { x: Math.round(x), y: Math.round(y), r: Math.round(Math.max(Math.abs(g.x - sq.x) / 2 + 60, (bottom - top) / 2 + 10)) };
}

/** The first time only: queue the pop-up (true when it was queued). */
export function teachBallGuard(e, g, sq, tall) {
  const taught = e.get("taught") || new Set();
  if (taught.has(BALL_GUARD_TEACH)) return false;
  taught.add(BALL_GUARD_TEACH);
  e.set("taught", taught);
  e.queue([{ k: "card", id: "focus", text: eveningWords("teach-ball-guard"), teach: BALL_GUARD_TEACH, ring: "#ffffff", ...ballGuardSpot(g, sq, tall) }]);
  return true;
}
