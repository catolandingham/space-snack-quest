/**
 * The temple (Chapter 3, story pass 147 and 150 to 152), played as one piece: pieces/temple.html.
 * Squatch hides in the echo spot and sings, the rovers roll over to listen, Mops turns the two mirrors, the sunlight opens
 * the door, Zip finds his star map, then the song talk ("Will you still sing our song there?") and out.
 * A shoo by a rover retries the mirror step inside the piece (Chapter 1's rule: a miss restarts the step, Decision 154).
 * done(result) tells the story what happened: { played, skipped, found: ["sign", "mural", "waltz"], catches }.
 * After SKIP (played false) the story plays the temple's lines itself, so the star map and the song talk are never lost.
 */
export function createCh3Temple(bridge) {
  return {
    open(done) {
      return bridge.startPiece("temple", {
        onEnd: (res) => {
          if (typeof done === "function") done(res || { played: false, skipped: true, found: [], catches: 0 });
        },
      });
    },
  };
}
