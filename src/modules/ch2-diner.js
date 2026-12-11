/**
 * The kitchen wash is Dish Rush: Squatch scrubs, Mops cooks. Gloop looks in from the orders window.
 * The piece's own SKIP is bottom left. When it ends, the story goes on (the jar, then the old next beat).
 */
export function createCh2Diner(bridge) {
  return {
    open(done) {
      return bridge.startPiece("dishrush", {
        onEnd: () => {
          if (typeof done === "function") done();
        },
      });
    },
  };
}
