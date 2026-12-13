/**
 * Chapter 4's ship's hold (story pass 165 and 166), played as one piece: pieces/ch4-slip.html.
 * Mops mops the ship's floor (three taps), looks under the seat, finds Squatch's Guardian Box and the slip that fell out of
 * it (the old slip4 picture), reads it ("...That's his paw." / "He ordered them. To replace me."), and walks out, hurt,
 * with no words. Every line is the old one, word for word, and each waits for NEXT.
 * done(result) tells the story what happened: { played, skipped, heard, pine, slip }. heard is how many of the
 * steps (lines and the slip picture) were seen; after a SKIP the story shows the rest, so nothing is lost.
 */
export function createCh4Slip(bridge) {
  return {
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      const end = (res) => {
        if (typeof done === "function") done(res || { played: false, skipped: true, heard: 0, pine: false, slip: false });
      };
      e.queue([
        e.run(() => {
          if (!bridge.startPiece("ch4-slip", { onEnd: end })) end(null);
        }),
      ]);
      return true;
    },
  };
}
