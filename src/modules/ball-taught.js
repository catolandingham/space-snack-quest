/**
 * "Rolling has been taught": when ROLL · ball may show on the big button (Brian, 2026-11-29: "I'm good with C").
 * The game teaches rolling once, at the evening's hallway robot (beat 37, "Squatch: roll up!"). Until he presses ROLL · ball
 * there, no other ball is offered. The flag is the game-state field n.ch1Rolled (the chapter reset and ↺ only know ch1* fields).
 *
 * The rules, all here (the older program only calls ballTaughtJump and ballTaughtReset, bridge.js):
 *   - pressing a ROLL · ball spot sets it (flagBallSpot, used by bridge.js orderSpots);
 *   - the chapter reset clears it (ballTaughtReset);
 *   - a debug jump (?beat= links, linkEvening, ch1JumpBeat) to beat 37 or earlier clears it, and a jump to any later beat
 *     sets it, as if it had been taught (ballTaughtJump); the escape and pickup link jumps set it in their own jump();
 *   - DELIBERATE: a ↺ section restart and a catch restart do NOT touch it. Taught once stays taught. Only the chapter reset
 *     clears it (docs/DECISIONS.md, "ROLL · ball waits until rolling is taught").
 */
export const TEACHING_BEAT = 37;

/** The flag a debug jump to `beat` leaves: taught only when the jump lands after the teaching beat. */
export function taughtAfterJump(beat) {
  return (beat | 0) > TEACHING_BEAT;
}

/** Called by the older program's ch1JumpBeat(beat). */
export function ballTaughtJump(n, beat) {
  n.ch1Rolled = taughtAfterJump(beat);
}

/** Called by the older program's chapter reset. */
export function ballTaughtReset(n) {
  n.ch1Rolled = false;
}

/** A ROLL · ball spot whose press first sets the flag; any other spot, or once taught, comes back as it is. */
export function flagBallSpot(o, rolled, isBall, set) {
  return isBall(o) && !rolled ? { ...o, f: (...a) => (set("ch1Rolled", true), o.f && o.f(...a)) } : o;
}
