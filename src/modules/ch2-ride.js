/**
 * The end of Chapter 2: they board Zip's pretzel ship, then Leg 2 starts.
 * The picture is a side piece so the game's own Squatch and Mops are drawn on it.
 */
export function createCh2Ride(bridge) {
  return {
    open(done) {
      return bridge.startPiece("zip-ride", {
        onEnd: () => {
          if (typeof done === "function") done();
        },
      });
    },
  };
}
