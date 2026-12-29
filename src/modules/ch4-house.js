/**
 * Chapter 4's house (story pass 162 and 167), played as one piece: pieces/ch4-house.html.
 * Inside the family's house Mom says "Eat up, Harry!" and he eats the family's cake on the table (one tap; it fizzes, no words;
 * Brian, 2026-12-13). Then a delivery ship's headlights pass the window (a scare only: it never notices him), Squatch rolls
 * into a ball out of habit, Dad says Sasquatches never hide, Rule #1, "...Then who were the Guardians?". Then out to the
 * ship's hold: Mops is gone, the Guardian Box is on the seat, the slip and the Guardian Box drawing (the old slip4 and gbox4
 * pictures), and Squatch works it out: "Big, furry... and a goat." Every line is the old one, word for word, on NEXT.
 * done(result) tells the story what happened: { played, skipped, heard, photo, box, ate }. After a SKIP the story shows the
 * steps not yet seen, so nothing is lost.
 */
export function createCh4House(bridge) {
  return {
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      const end = (res) => {
        if (typeof done === "function") done(res || { played: false, skipped: true, heard: 0, photo: false, box: false, ate: false });
      };
      e.queue([
        e.run(() => {
          if (!bridge.startPiece("ch4-house", { onEnd: end })) end(null);
        }),
      ]);
      return true;
    },
  };
}
