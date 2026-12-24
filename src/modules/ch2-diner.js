import { watchCatches } from "./ch2-catches.js";

/**
 * The kitchen wash is Dish Rush: Squatch scrubs, Mops cooks. Gloop looks in from the orders window.
 * The piece's own SKIP is bottom left. When it ends, the story goes on (the jar, then the old next beat).
 * `done(lost)`: true after a lost round, so nobody praises the washing (finding 8, 2026-12-23).
 */
export function createCh2Diner(bridge) {
  return {
    open(done) {
      const watch = watchCatches(bridge, "dishrush");
      return watch.started(bridge.startPiece("dishrush", {
        onEnd: () => {
          const { result } = watch.end();
          // (lost: the round ended and was not won. SKIP ends it with no result, which is not a loss)
          if (typeof done === "function") done(!!result && !result.won);
        },
      }));
    },
  };
}
