/**
 * Chapter 4 opens on the Mars dock (story pass 157 and 158, rebuilt 2026-12-13), played as one piece: pieces/searchlight.html.
 * The card "Chapter 4 · Mars", then the piece: Zip's opener and Squatch's trash-can line, Mops wheels the crate up to the gate,
 * Squatch sneaks can to can under plain dock lights until a light lands on him (nothing bad happens: a dock worker points the
 * way), then Mops clears the fur-jammed gate with his beard and the worker cheers. Nothing in the piece can be failed.
 * done(result) tells the story what happened: { played, skipped, heard, catches: 0 }. heard is true once the opening talk
 * has been read; after a SKIP before that, the story plays the talk itself, so it is never lost.
 */
export function createCh4Dock(bridge) {
  return {
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      const end = (res) => {
        if (typeof done === "function") done(res || { played: false, skipped: true, heard: false, catches: 0 });
      };
      e.queue([
        e.card("ch4", "Chapter 4 · Mars"),
        e.run(() => {
          if (!bridge.startPiece("searchlight", { onEnd: end })) end(null);
        }),
      ]);
      return true;
    },
  };
}
