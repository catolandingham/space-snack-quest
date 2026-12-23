import { watchCatches } from "./ch2-catches.js";

/**
 * Mops writes the soup note. Later, the pump bell is the lure instead of a song.
 * Both are side pieces. Squatch and Mops in them are the game's drawings.
 */
export function createCh2Note(bridge) {
  return {
    open(done) {
      return bridge.startPiece("soupnote", {
        onEnd: () => {
          if (typeof done === "function") done();
        },
      });
    },
  };
}

export function createCh2Bell(bridge) {
  return {
    open(done) {
      const watch = watchCatches(bridge, "pumpbell");
      return watch.started(bridge.startPiece("pumpbell", {
        onEnd: (res) => {
          watch.end();
          if (typeof done === "function") done(res || { won: false, passed: true, points: 0 });
        },
      }));
    },
  };
}
