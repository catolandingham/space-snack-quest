/**
 * Rope rescue. A miss with points retries. SKIP (no points) lets the story go on.
 * Decision 154: in the story, missing the catch tries again.
 * done(result) tells the story whether the catch was won (the piece plays Squatch's and Mops's catch lines itself).
 */
import { playPieceUntilPast } from "./piece-retry.js";

export function createCh3Rope(bridge) {
  return {
    open(done) {
      return playPieceUntilPast(bridge, "roperescue", done);
    },
  };
}
