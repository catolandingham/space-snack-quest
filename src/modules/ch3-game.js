/**
 * Chapter 3, Phobos (outline version 2, approved by Brian 2026-12-13), moved out of src/game/25-capture.js. Its order:
 *   the card, then openFound   Zip finds them; the way to the stand; one drop first; the MISSING poster   (pieces/ch3-pad.html)
 *   openDepot                  the robot depot                                                            (pieces/ch3-depot.html)
 *   openSong                   loading up, SING · song, Mops floats off                                   (pieces/ch3-pad.html)
 *   openRope                   the rope rescue                                                            (pieces/roperescue.html)
 *   openBoard                  sunset, the ramp                                                           (pieces/ch3-pad.html)
 *   end                        the tally when it has anything to count (today it has not), then the ship ride (ship-trip.js) and Chapter 4
 * Every scene is a page. After a SKIP, or if a page cannot open, the lines not yet heard are said here over the old room
 * (ch3-rooms.js), so nothing is lost. LINES is those lists: tests/ch3-lines.mjs checks them against the pages, word for word.
 * The older program hands over what it needs once (`deps`, src/game/90-input-shell.js) and keeps its short names for the results.
 */

import { tallyHasRows } from "./chapter-tally.js";

/** Each part's lines and pictures in order. ["panel", id] is a full-screen picture. {family} is the snack's family name. */
export const LINES = Object.freeze({
  found: [
    ["zip", "Whoa! A Squatch! ...Pretzel?"],
    ["sq", "Which way to the {family} stand?"],
    ["panel", "brochure"],
    ["mops", "The address is under the coffee."],
    ["zip", "{family} stand? That's my Tuesday run. Three dozen."],
    ["zip", "One drop first. Rover garage. Two dozen."],
    ["panel", "poster"],
    ["zip", "They hang one at every stop. Years now."],
    ["mops", "..."],
  ],
  depot: [
    ["mops", "...Those are for my job."],
    ["sq", "...I did that.", "whisper"],
    ["sq", "Fur clogs them."],
  ],
  song: [
    ["sq", "A whole family. Like ME. Singing out loud!"],
    ["mops", "Will you still sing our song there?"],
    ["sq", "Maybe. They'll have their own songs."],
    ["mops", "..."],
    ["mops", "Go on. Sing it. ...It's still our song. For now."],
    ["mops", "I'll... get some air."],
    ["mops", "Whoa. Low gravity."],
    ["mops", "I'm goating in space."],
    ["sq", "MOPS?!"],
  ],
  caught: [
    ["sq", "I'll always come get you."],
    ["mops", "...I know, kiddo."],
  ],
  board: [["zip", "Ship leaves at sunset."]],
});

/** Where the old room puts everyone while it says a part's lines (its own 960 by 640 picture). */
const PLACES = {
  found: { sq: [344, 540, 1], mo: [470, 540, 1], zip: true },
  depot: { sq: [330, 590, 1], mo: [560, 590, -1], zip: false },
  song: { sq: [554, 540, -1], mo: [420, 540, 1], zip: false },
  board: { sq: [404, 540, 1], mo: [505, 540, 1], zip: true },
};

/**
 * Does he get "Never caught! +250"? No (2026-12-23, awaiting Brian's veto): nobody can be caught in the depot, a robot that reaches
 * him chokes on his fur, and the scene cannot be played without one reaching him. Q.reached keeps what the page counted: `all`
 * the robots that reached him, and `after` the first one. To make the bonus a prize for keeping clear of the rest, this is the
 * one line to change: (reached) => !!reached && reached.after === 0. (reached is null after a SKIP.)
 */
const NEVER_CAUGHT_EARNED = () => false;

export function createCh3Game(deps) {
  const { B, J, Ml, N, NEVER_CAUGHT, NEVER_CAUGHT_WHY, ch2, n, pa, switchTo, toChapter4, v, x } = deps;
  const Q = { phase: "", caught: 0, reached: null, start: 0, zip: !1 };
  const beat = (id) => window.SSQ.beat(id);
  const family = () => window.SSQ.snack("family");
  function say(list) {
    return list.map(([who, text, style]) => (who === "panel" ? { k: "panel", id: text === "poster" ? "poster3" : text } : v(who, text.replace("{family}", family()), style)));
  }
  /** The part's lines the page did not show: all of them when it never opened, none when it was played to its end. */
  function unheard(list, res) {
    return res && res.played ? [] : list.slice((res && res.heard) || 0);
  }
  /** Sets the old room for a part, and opens its page; `next` gets the page's result and the lines still to say. */
  function open(part, phase, id, list, next, won) {
    const p = PLACES[part];
    ((n.ctrl = !1), (n.act = null), n.pulse.clear(), (n.room = "pad"), (Q.phase = phase), (Q.zip = p.zip), (x.sing = !1), (x.spot = -1), switchTo("squatch"));
    (Object.assign(n.sq, { x: p.sq[0], y: p.sq[1], f: p.sq[2], moving: !1 }), Object.assign(n.mo, { x: p.mo[0], y: p.mo[1], f: p.mo[2], moving: !1 }));
    ((n.sqPose = "stand"), (n.moPose = "stand"));
    let gone = !1;
    const after = (res) => gone || ((gone = !0), next(res || {}, say(unheard(list, res))));
    beat(id).open(after, won) || after({});
  }
  function start() {
    (Ml(3),
      Object.assign(Q, { phase: "", caught: 0, reached: null, start: n.stars, zip: !1 }),
      (ch2.bots = []),
      (pa.bot = "Security"),
      (n.fbPic = ""),
      (n.scene = "P1"),
      (n.room = "pad"),
      (n.live = []),
      switchTo("squatch"),
      (x.spot = -1),
      (x.sing = !1),
      (x.costume = !1),
      n.pulse.clear(),
      (n.ctrl = !1),
      (B.nextBeat = "Ch4"),
      (n.sq = { x: -200, y: 560, f: 1, walk: 0, moving: !1 }),
      (n.mo = { x: -200, y: 560, f: 1, walk: 0, moving: !1 }),
      (n.sqPose = "hidden"),
      (n.moPose = "hidden"));
    J([{ k: "card", id: "ch3", text: "Chapter 3 \xB7 Phobos" }, N(openFound)]);
  }
  function openFound() {
    n.scene = "P1";
    open("found", "p1", "ch3-found", LINES.found, (res, rest) => J([...rest, N(openDepot)]));
  }
  function openDepot() {
    n.scene = "P3";
    open("depot", "p3", "ch3-depot", LINES.depot, (res, rest) => {
      Q.reached = res.played ? { all: res.chokes || 0, after: res.chokesAfter || 0 } : null;
      J([...rest, N(openSong)]);
    });
  }
  function openSong() {
    n.scene = "P4";
    open("song", "p4", "ch3-song", LINES.song, (res, rest) => J([...rest, N(openRope)]));
  }
  // The rescue says its two lines itself when he is caught; skipped, they are said on the pad before boarding.
  function openRope() {
    const on = (res) => openBoard(!!(res && res.won));
    beat("ch3-rope").open(on) || on(null);
  }
  function openBoard(won) {
    n.scene = "P5";
    open("board", "p5", "ch3-board", won ? LINES.board : [...LINES.caught, ...LINES.board], (res, rest) => J([...rest, N(end)]), won);
  }
  function end() {
    ((n.sqPose = "hidden"), (n.moPose = "hidden"), (Q.zip = !1));
    NEVER_CAUGHT_EARNED(Q.reached) && !n.found.has("ghost3") && (n.found.add("ghost3"), (n.stars += 250));
    B.nextBeat = "Ch4";
    // A score card with nothing to count is not shown: the pad at sunset, then straight to Zip's ship. The Total carries on.
    tallyHasRows(tally()) ? J([{ k: "panel", id: "tally3" }, N(toChapter4)]) : window.SSQ.shipRide ? window.SSQ.shipRide(3, toChapter4) : toChapter4();
  }
  /** The tally's rows: only what is true. Nobody sneaks past or is caught by anybody here, so there are no rows for that. */
  function tally() {
    return [
      ...(NEVER_CAUGHT_EARNED(Q.reached) ? [NEVER_CAUGHT, NEVER_CAUGHT_WHY] : []),
      "Chapter score \u2605 " + (n.stars - Q.start),
      "Total \u2605 " + n.stars,
    ];
  }
  // A restart opens the scene's page again (while a page is up it has its own).
  const again = (f) => () => (window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : f());
  const checkpoints = { p1: again(openFound), p3: again(openDepot), p4: again(openSong), p5: again(() => openBoard(!0)) };
  return { Q, start, openFound, openDepot, openSong, openRope, openBoard, tally, checkpoints, chipKey: () => Q.phase };
}
