/**
 * Chapter 4's reunion at the port (story pass 166 to 170), played as one piece: pieces/reunion.html.
 * "No more hiding.", a tap on Mops and Squatch walks over to him, the apology (the old lines, word for word), Mops's
 * hearts, Mom and Dad come in, "Harry to my family. Squatch to my goat.", then the Reunion Dance: four dances played the
 * way Chapter 1's party dance plays (tap the glowing spot on him; a miss is a stumble and the same spot again, so it can
 * never be lost), Mops joining the fourth, then the old song. Every line waits for NEXT.
 * done(result) tells the story what happened: { played, skipped, heard, danced, misses }. heard is how many of the
 * port's lines were seen; after a SKIP the story shows the rest, so nothing is lost.
 */
export function createCh4Reunion(bridge) {
  return {
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      const end = (res) => {
        if (typeof done === "function") done(res || { played: false, skipped: true, heard: 0, danced: 0, misses: 0 });
      };
      e.queue([
        e.run(() => {
          if (!bridge.startPiece("ch4-reunion", { onEnd: end })) end(null);
        }),
      ]);
      return true;
    },
  };
}
