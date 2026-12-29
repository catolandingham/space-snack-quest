import { watchCatches } from "./ch2-catches.js";

/**
 * Chapter 2's lot: they were put off at the gas stop, Squatch sneaks past Rusty, and the crate
 * goes on to Mars without them. The sneak is the Dodge Rusty piece (startPiece). Squatch and Mops
 * in it are the game's drawings. The old opening lines about troopers and chili are not said.
 */
export function createCh2Lot(bridge) {
  return {
    /** @param {() => void} done the old story after the crate (Gloop calls Rusty, then the diner). */
    open(done) {
      const e = bridge.engine();
      if (!e) return false;
      e.queue([
        e.card("ch2", "Chapter 2 · Gas Stop"),
        e.say("mops", "They put us off here. This is the gas stop."),
        e.run(() => {
          const watch = watchCatches(bridge, "dodgerusty");
          const started = watch.started(bridge.startPiece("dodgerusty", {
            onEnd: (res) => {
              watch.end();
              // (a won sneak ends with Mops's "To Mars. It goes on without us.": not said again)
              lotCrate(e, done, !!(res && res.won));
            },
          }));
          if (!started) lotCrate(e, done);
        }),
      ]);
      return true;
    },
  };
}

function lotCrate(e, done, said) {
  e.queue([
    ...(said ? [] : [e.say("mops", "It goes on without us.")]),
    e.run(() => {
      if (typeof done === "function") done();
    }),
  ]);
}
