/**
 * Zip's riddles. Mops answers. Squatch and Mops in the piece are the game's drawings.
 * Losing the round does not move the story on: it opens the riddles again (the piece has 60 or more, so a new round asks
 * different ones). A win goes on. SKIP (no points) goes on.
 */
import { playPieceUntilPast } from "./piece-retry.js";

export function createCh3Riddles(bridge) {
  return {
    open(done) {
      return playPieceUntilPast(bridge, "zipriddles", done);
    },
  };
}
