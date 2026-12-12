/**
 * Chapter 4 opens on the Mars dock (story pass 157 and 158), played as one piece: pieces/searchlight.html.
 * The card "Chapter 4 · Mars", then the piece: the old opening talk (Zip, Mops, Squatch, word for word), Mops wheels the
 * crate up to the gate and waits there, and Searchlight Sneak (three searchlights, trash cans, the Port Bot at the gate).
 * A catch is the game's one capture rule inside the piece; TRY AGAIN starts the same stretch again (Decision 154's rule).
 * done(result) tells the story what happened: { played, skipped, heard, catches }. heard is true once the opening talk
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
