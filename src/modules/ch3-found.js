/**
 * Chapter 3 opens with Zip finding them in his hold.
 * Squatch and Mops are the game's drawings. Zip is a new raccoon, proposed art.
 */
export function createCh3Found(bridge) {
  return {
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      e.queue([
        e.card("ch3", "Chapter 3 · Phobos"),
        e.run(() => {
          const started = bridge.startPiece("ch3-found", {
            onEnd: () => {
              if (typeof done === "function") done();
            },
          });
          if (!started && typeof done === "function") done();
        }),
      ]);
      return true;
    },
  };
}
