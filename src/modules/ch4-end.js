/**
 * Chapter 4's ending (story pass 171 to 173), played as one piece: pieces/theend.html. Five wordless pictures (one for
 * each part of the old "Ever since" card), the Chapter 4 tally, THE END, the credits, the postcard and the final score,
 * each waiting for NEXT. `data` is the game's numbers: { rows, stars, rating, best, family } (40-ch4.js x2, C6, H.best).
 * done(result) when the last NEXT is tapped: { played, skipped, seen }.
 */
export function createCh4End(bridge) {
  return {
    open(done, data) {
      const e = bridge.engine();
      if (!e) return false;
      const end = (res) => {
        if (typeof done === "function") done(res || { played: false, skipped: true, seen: [] });
      };
      e.queue([
        e.run(() => {
          if (!bridge.startPiece("ch4-end", { onEnd: end, data: data || null })) end(null);
        }),
      ]);
      return true;
    },
  };
}
