/**
 * Plays a piece (a side game) until the player gets past it. A kid is never stuck, and a loss retries the same step
 * (Chapter 1's rule; Decision 154 for the rope). So:
 *   - a won round goes on,
 *   - a lost round that scored points opens the piece again (a new round),
 *   - SKIP, or a piece that would not load (no points, nothing played), goes on.
 * done(result) gets the last result, so the story can tell a win from a skip.
 */
export function playPieceUntilPast(bridge, id, done) {
  const again = (res) => {
    if (res && res.won === false && res.points > 0 && bridge.startPiece(id, { onEnd: again })) return;
    if (typeof done === "function") done(res);
  };
  return bridge.startPiece(id, { onEnd: again });
}
