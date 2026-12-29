/**
 * Catches inside Chapter 2's side games count on the chapter card (review finding 5, 2026-12-23: the card said
 * "Never caught! +250" after Squatch was caught in Dodge Rusty and locked up in Dish Rush). The pieces hand back only
 * { won, passed, points }, and their files are not touched here, so the count each one keeps is read while it is up:
 * its canvas is on the page until it closes. PLAY AGAIN starts a piece's own count at 0; what was counted stays.
 */
const COUNT = {
  dodgerusty: (canvas) => canvas.__dr && canvas.__dr._S && canvas.__dr._S.catches,
  dishrush: (canvas) => canvas.__pieceApi && canvas.__pieceApi.state().lockups,
  pumpbell: (canvas) => canvas.__pb && canvas.__pb.S && canvas.__pb.S.stats.lockups,
};
const EVERY_MS = 150;

/** Adds up a count that only grows, and starts again at 0 on PLAY AGAIN. */
export function addUp() {
  let last = 0,
    total = 0;
  return (now) => {
    if (!(now >= 0)) return total;
    total += now >= last ? now - last : now;
    last = now;
    return total;
  };
}

/**
 * Watch side game `id`. Wrap startPiece's answer in started(); call end() in its onEnd: the catches are added to the
 * chapter's (engine.ch2().caught, what the card shows) and { caught, result } comes back (`result`: the piece's own
 * end of round, or null when it was skipped before one).
 */
export function watchCatches(bridge, id) {
  const add = addUp();
  let canvas = null,
    timer = 0,
    caught = 0,
    result = null;
  const read = () => {
    try {
      const frame = document.getElementById("ssq-piece"),
        doc = frame && frame.contentDocument;
      canvas = (doc && doc.querySelector("canvas")) || canvas;
      if (!canvas) return;
      caught = add(COUNT[id](canvas));
      const api = canvas.__pieceApi,
        s = api && typeof api.state === "function" ? api.state() : null;
      if (s) result = s.result || null;
    } catch (e) {
      // (the page is not ready yet, or already gone: the last reading stands)
    }
  };
  return {
    started(ok) {
      if (ok) timer = setInterval(read, EVERY_MS);
      return ok;
    },
    end() {
      clearInterval(timer);
      read(); // (once more: a catch since the last reading; the closed piece's canvas still has its count)
      const e = bridge.engine(),
        c = e && e.ch2 ? e.ch2() : null;
      if (c && caught > 0) c.caught = (c.caught || 0) + caught;
      return { caught, result };
    },
  };
}
