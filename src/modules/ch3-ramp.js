/**
 * Chapter 3's pad after the temple: the ramp, Mops's float, the rope rescue, and boarding (story pass 153 and 154).
 * Three pages in a row, each a piece opened through piece-host.js:
 *   1. pieces/ramp.html: Squatch hides in the barrel and sings the rover off the ramp, STOP, BOARD; then Mops's short sad
 *      walk to the edge, and he floats off. A catch (the rover reaches the barrel, or sees Squatch) plays the old catch lines
 *      and the same step starts again inside the piece. SKIP during the sneak goes straight to Mops's walk.
 *   2. pieces/roperescue.html, once: a miss that scored points tries again (piece-retry.js); SKIP goes on.
 *   3. pieces/ramp.html part "board": Zip calls the rovers in, the catch lines if the rescue was skipped, BOARD · ship.
 * done({ ramp, rope, board, played, catches, opened }) tells the story what happened. opened is false when the first page
 * would not load; then the story plays the lines itself.
 */
import { playPieceUntilPast } from "./piece-retry.js";

export function createCh3Ramp(bridge) {
  return {
    open(done) {
      const fin = (ramp, rope, board) => {
        if (typeof done !== "function") return;
        const opened = !!(ramp && "played" in ramp);
        done({ ramp, rope, board, opened, played: opened && !!ramp.played, catches: (ramp && ramp.catches) || 0 });
      };
      return bridge.startPiece("ramp", {
        onEnd: (ramp) => {
          if (!(ramp && "played" in ramp)) return fin(ramp, null, null); // the page did not load: the story plays the lines
          const afterRope = (rope) => {
            const won = !!(rope && rope.won);
            if (!bridge.startPiece("ramp", { part: "board", won, onEnd: (board) => fin(ramp, rope, board) })) fin(ramp, rope, null);
          };
          if (!playPieceUntilPast(bridge, "roperescue", afterRope)) afterRope(null);
        },
      });
    },
  };
}
