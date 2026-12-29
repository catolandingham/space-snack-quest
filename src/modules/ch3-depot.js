/**
 * The robot depot (Chapter 3, Zip's one drop), played as one piece: pieces/ch3-depot.html.
 * Mops walks the pretzels in, Squatch hides and sings his way across the test floor, one robot catches him and chokes on his
 * fur, and SHAKE · fur gets him to the door. What happens when a robot sees him is the piece's own business.
 * done(result): what the page passes to onEnd: { played, skipped, catches, seenEarly, stalls, ... }. After SKIP, or if the page cannot
 * open, the story says its lines (ch3-game.js), so none of them is lost.
 */
export function createCh3Depot(bridge) {
  return {
    open(done) {
      return bridge.startPiece("ch3-depot", {
        onEnd: (res) => {
          if (typeof done === "function") done(res || { played: false, skipped: true, catches: 0 });
        },
      });
    },
  };
}
