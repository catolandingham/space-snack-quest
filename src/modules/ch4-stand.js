/**
 * Chapter 4's stand (story pass 159 to 164), played as one piece: pieces/ch4-stand.html.
 * Squatch hides behind the pretzel crate, Mops reads the MISSING poster and knocks, Mom opens the door, Mops calls
 * Squatch out, Mom knows him, five hugs (each a tap; nothing hunts him after this), Dad's welcome and the goat rule,
 * and Squatch sends Mops to wait. Every line is the old stand's, word for word, and each waits for NEXT.
 * done(result) tells the story what happened: { played, skipped, heard, poster, menu, hugs }. heard is how many of the
 * stand's lines were read; after a SKIP the story says the rest, so nothing is lost.
 */
export function createCh4Stand(bridge) {
  return {
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      const end = (res) => {
        if (typeof done === "function") done(res || { played: false, skipped: true, heard: 0, poster: false, menu: false, hugs: 0 });
      };
      e.queue([
        e.run(() => {
          if (!bridge.startPiece("ch4-stand", { onEnd: end })) end(null);
        }),
      ]);
      return true;
    },
  };
}
