/**
 * Chapter 3's three scenes on Zip's pad, played as one page: pieces/ch3-pad.html. Its parts are "found" (Zip finds them, the
 * way to the stand, his one drop first, the MISSING poster), "song" (loading up, SING, Mops floats off) and "board" (sunset,
 * the ramp). One page, so the place, the ship, the stand, the barrel and everybody's size are the same in all three.
 * done(result): { played, skipped, heard, part }. heard = how many of the part's lines and pictures were shown; after a SKIP
 * the story says the rest (ch3-game.js). A result with no `heard` means the page did not open.
 */
export function createCh3Pad(bridge, part) {
  return {
    open(done, won) {
      return bridge.startPiece("ch3-pad", {
        part,
        won: won !== false,
        onEnd: (res) => {
          if (typeof done === "function") done(res || {});
        },
      });
    },
  };
}
