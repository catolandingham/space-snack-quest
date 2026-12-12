/**
 * Rope rescue. A miss with points retries. SKIP (no points) lets the story go on.
 * Decision 154: in the story, missing the catch tries again.
 */
export function createCh3Rope(bridge) {
  return {
    open(done) {
      const again = (res) => {
        if (res && res.won === false && res.points > 0) {
          bridge.startPiece("roperescue", { onEnd: again });
          return;
        }
        if (typeof done === "function") done();
      };
      return bridge.startPiece("roperescue", { onEnd: again });
    },
  };
}
