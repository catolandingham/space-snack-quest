/** Zip's riddles. Mops answers. Squatch and Mops in the piece are the game's drawings. */
export function createCh3Riddles(bridge) {
  return {
    open(done) {
      return bridge.startPiece("zipriddles", {
        onEnd: () => {
          if (typeof done === "function") done();
        },
      });
    },
  };
}
