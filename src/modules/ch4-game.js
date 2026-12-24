/**
 * Chapter 4, Mars (scenes M0 to M5), moved out of src/game/40-ch4.js when that file was retired. Every scene of the chapter
 * is a piece now (ch4-dock.js, ch4-stand.js, ch4-slip.js, ch4-house.js, ch4-reunion.js, ch4-end.js); what is here is what the
 * older program still asks the chapter for, word for word and rule for rule as it was:
 *   H              the chapter's state (window.__ss.ch4), and `resetState` to clear it
 *   start          the chapter's state before anything is shown (tests start from here: chapter-states.mjs)
 *   openDock ... openEnd   the thin openers of the six scenes: each opens its piece through the bridge and, after a SKIP or
 *                  if the piece cannot open, says the lines not yet seen so nothing is lost
 *   rating, saveBest, tally   the final score: stars, the best score kept in the browser, and the tally rows
 *   CH4_CHIPS, chipKey, spots, pickSpot, tickAct   the goal chip and spots (none: each piece shows its own)
 * The older program hands over what it needs once (`deps`) and keeps its old short names for the results
 * (src/game/90-input-shell.js).
 */
import { FAMILY } from "./snack-name.js";
import { missedEndCards, setEndCards } from "./ch4-end-cards.js";

/** Where the old rooms put things (the stand's and port's old drawing, ch4-rooms.js; the port's old cans are solids too). */
export const XF = [
  { x: 200, y: 520 },
  { x: 470, y: 545 },
  { x: 740, y: 520 },
];
export const VO = { x: 80, y: 520 };
export const P0 = { x: 900, y: 500 };
export const IN = { x: 430, y: 440 };
export const HL = { x: 800, y: 440 };
export const QA = { x: 610, y: 440 };

/**
 * The last card's rating, 3 the best, by the Total. The highest Total there is (1267) must reach 3; the middle is about the
 * same share of it as before (58 percent), and above the 350 Chapter 4 gives to nearly everybody. They were 2000 and 1200
 * when 800 more could be earned (Chapter 3's 725, Chapter 4's menu 50 and sock 25). tests/ch4-theend.mjs adds up every
 * point that can be earned and fails if 3 is out of reach.
 */
export const RATING_FROM = Object.freeze({ top: 1200, middle: 750 });
export const ratingOf = (total) => (total >= RATING_FROM.top ? 3 : total >= RATING_FROM.middle ? 2 : 1);

export function createCh4Game(deps) {
  const { B, B2, GV, J, Ml, N, NEVER_CAUGHT, NEVER_CAUGHT_TODO, NEVER_CAUGHT_WHY, Q, Ta, countCatch, ee, n, pa, pick, setAo, ssqKey, switchTo, v, x } = deps;
  const vo = VO, Hl = HL, Qa = QA;
  const H = {
    phase: "",
    caught: 0,
    start: 0,
    miss: 0,
    lt: 0,
    bot: null,
    gone: !1,
    hug: 0,
    mom: !1,
    dad: !1,
    momX: 610,
    dadX: 700,
    slip: !1,
    box: !1,
    best: 0,
  };
  function resetState() {
    Object.assign(H, {
      phase: "",
      caught: 0,
      start: n.stars,
      miss: 0,
      lt: 0,
      bot: null,
      gone: !1,
      hug: 0,
      mom: !1,
      dad: !1,
      momX: 610,
      dadX: 700,
      slip: !1,
      box: !1,
    });
  }
  function tickAct() {
    n.ctrl && (n.act = pickSpot());
  }
  // The goal chip for Chapter 4: one table, read every frame from the phase. Every scene of the chapter is a piece now
  // (src/modules/ch4-*.js), and each piece shows its own chip, so no phase has a line here.
  const CH4_CHIPS = {};
  function ch4ChipKey() {
    return H.phase || "";
  }
  // Chapter 4's spots: none. The dock, the stand, the ship's hold, the house and the port are pieces (src/modules/ch4-*.js).
  function ch4Spots() {
    return [];
  }
  function pickSpot() {
    return pick(ch4Spots());
  }
  // Chapter 4's state, before anything is shown (tests start from here: chapter-states.mjs).
  function start() {
    (setAo(!1),
      Ml(4),
      resetState(),
      (Q.zip = !1),
      (pa.bot = "Security"),
      (n.fbPic = ""),
      (n.scene = "M0"),
      (n.room = "port"),
      (n.live = []),
      switchTo("squatch"),
      (x.spot = -1),
      (x.sing = !1),
      (x.costume = !1),
      n.pulse.clear(),
      (n.ctrl = !1),
      (B.nextBeat = "End"),
      (n.sq = { x: vo.x, y: vo.y, f: 1, walk: 0, moving: !1 }),
      (n.mo = { x: 140, y: 590, f: 1, walk: 0, moving: !1 }),
      (n.sqPose = "stand"),
      (n.moPose = "stand"),
      (H.bot = { x: 860, y: 500, hx: 860, hf: -1, f: -1, look: 0, pause: 0, alert: 0 }));
  }
  // The Mars dock is a piece (src/modules/ch4-dock.js, pieces/searchlight.html): the card, the opening talk, Mops wheels
  // the crate to the gate, Searchlight Sneak. It reports what happened; catches and the sneaky star count here with the
  // old rules. After a SKIP before the talk was read, or if the piece cannot open, the talk plays here instead.
  function openDock() {
    (start(), (n.scene = "M1"), (H.phase = "m1"));
    let talk = [
        v("zip", "Mars. Nobody's swept since the robots choked."),
        v("sq", "Trash cans. I'll use them on purpose."),
      ],
      done = (res) => {
        res && res.played && Ta("sneak-m1");
        J([...(res && res.heard ? [] : talk), B2(), N(openStand)]);
      },
      b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch4-dock");
    if (!(b && b.open(done))) J([{ k: "card", id: "ch4", text: "Chapter 4 \xB7 Mars" }, ...talk, B2(), N(openStand)]);
  }
  // The stand is a piece (story pass 159 to 164): pieces/ch4-stand.html, through the ch4-stand beat.
  // The piece says the stand's lines itself; after a SKIP the story says the rest here, so nothing is lost.
  function openStand() {
    ((n.scene = "M2"),
      (n.room = "stand"),
      (H.phase = "m2i"),
      (H.miss = 0),
      (x.sing = !1),
      n.pulse.clear(),
      (n.live = []),
      (n.ctrl = !1),
      (n.sq = { x: Qa.x - 90, y: 540, f: 1, walk: 0, moving: !1 }),
      (n.sqPose = "hidden"),
      (n.mo = { x: Qa.x - 20, y: 560, f: 1, walk: 0, moving: !1 }),
      (n.moPose = "stand"));
    let snack = (k, d) => (window.SSQ && window.SSQ.snack ? window.SSQ.snack(k) : d),
      lines = [
        v("mops", "Stay behind the crate, kiddo. Let me look first.", "whisper"),
        v("mops", "...Lost in a " + FAMILY.name + " crate."),
        v("mops", "Your crib was their crate.", "whisper"),
        v("sq", "...That's ME?", "whisper"),
        v("mops", "I saw this on Phobos. I should have said."),
        v("mom", "Can I help you, goat?"),
        v("mops", "I think I found something of yours."),
        v("mops", "Come on out, kiddo.", "whisper"),
        v("mom", "Harry? ...HARRY! It's you!"),
        v("dad", "Come in, come in! " + snack("family", "Cakes") + "!"),
        v("dad", "And a janitor! Broom's round the back, friend."),
        v("sq", "Go wait on the ship, Mops. Just for a bit."),
        v("mops", "...Sure, kiddo."),
      ],
      done = (res) => {
        let h = Math.max(0, Math.min(lines.length, (res && res.heard) || 0));
        (res && res.poster && n.found.add("poster4"),
          setAo(!0),
          n.log.push({ who: "", text: "[cones off for good: hugged on Mars]", kind: "t" }),
          (H.mom = !0),
          (H.momX = Qa.x),
          (H.dad = !0),
          (H.dadX = Qa.x + 110),
          h < lines.length && ((n.sqPose = "stand"), (x.spot = -1)),
          J([...lines.slice(h), N(openVan)]));
      },
      b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch4-stand");
    b && b.open(done) ? (n.sqPose = "hidden") : done(null);
  }
  // The ship's hold is a piece (story pass 165 and 166): pieces/ch4-slip.html, through the ch4-slip beat. Mops mops, finds the
  // slip and walks out. The piece shows the hold's lines itself; after a SKIP the story shows the rest here, over the
  // stand, so nothing is lost.
  function openVan() {
    ((n.scene = "M3"),
      (n.room = "stand"),
      (H.phase = "m3i"),
      (H.mom = !1),
      (H.dad = !1),
      switchTo("mops"),
      n.pulse.clear(),
      (n.live = []),
      (n.ctrl = !1),
      (n.sqPose = "hidden"),
      (n.sq.x = -300),
      (n.mo = { x: Qa.x - 20, y: 560, f: 1, walk: 0, moving: !1 }),
      (n.moPose = "stand"));
    let seq = [
        v("mops", "Old habits."),
        v("mops", "His Guardian Box. Something fell out."),
        { k: "panel", id: "slip4" },
        v("mops", "...That's his paw."),
        v("mops", "He ordered them. To replace me."),
      ],
      done = (res) => {
        let h = Math.max(0, Math.min(seq.length, (res && res.heard) || 0));
        (res && res.pine && ee("funny", "pine", 220, 280), (H.slip = !0), J([...seq.slice(h), N(openHouse)]));
      },
      b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch4-slip");
    (b && b.open(done)) || done(null);
  }
  // The house is a piece (story pass 162 and 167): pieces/ch4-house.html, through the ch4-house beat. The ship's headlights
  // (a passing light) (nothing catches him), Rule #1, then the ship: Mops is gone, and Squatch works out who the Guardians were.
  // After a SKIP the story shows the rest here, over the stand.
  function openHouse() {
    ((n.scene = "M4"),
      (n.room = "stand"),
      (H.phase = "m4i"),
      (H.gone = !0),
      (H.mom = !0),
      (H.dad = !0),
      (H.momX = Qa.x),
      (H.dadX = Qa.x + 110),
      switchTo("squatch"),
      n.pulse.clear(),
      (n.ctrl = !1),
      (n.moPose = "hidden"),
      (n.sq = { x: Qa.x - 90, y: 540, f: 1, walk: 0, moving: !1 }),
      (n.sqPose = "stand"),
      (x.spot = -1));
    let seq = [
        v("mom", "Eat up, Harry! Three dozen pretzels, and " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + " forever."),
        v("sq", "It FIZZED! Mops, it..."),
        v("sq", "...Mops?"),
        v("dad", "Sweetie? Sasquatches never hide!"),
        v("sq", "But Rule #1... The Guardians said stay hidden."),
        v("sq", "You sent them, right?"),
        v("mom", "Sweetie, we didn't know where you were."),
        v("sq", "...Then who were the Guardians?"),
        v("mom", "Brave Sasquatches stay hidden. \u2014 The Guardians"),
        v("mom", "Somebody loved you very much."),
        v("sq", "Mops wrote them. All of them."),
        { k: "panel", id: "gbox4" },
        v("sq", "Big, furry... and a goat."),
        v("sq", "Mops? ...Mops?"),
        { k: "panel", id: "slip4" },
        v("sq", "He found it."),
        v("sq", "Mops."),
      ],
      done = (res) => {
        let h = Math.max(0, Math.min(seq.length, (res && res.heard) || 0));
        (res && res.photo && ee("secret", "photo", 260, 300), (H.box = !0), J([...seq.slice(h), N(() => ((H.mom = H.dad = !1), openPort()))]));
      },
      b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch4-house");
    (b && b.open(done)) || done(null);
  }
  // The port is a piece (story pass 166 to 170): pieces/reunion.html, through the ch4-reunion beat. "No more hiding.",
  // the walk to Mops, the apology, Mom and Dad holding notes, and the song (one SING tap; the Reunion Dance is gone).
  // After a SKIP, or if the piece cannot open, the story says the lines not yet seen here, so nothing is lost.
  function openPort() {
    ((n.scene = "M5"),
      (n.room = "port"),
      (H.phase = "m5i"),
      (H.gone = !0),
      (H.mom = H.dad = !1),
      (x.sing = !1),
      n.pulse.clear(),
      (n.live = []),
      (n.ctrl = !1),
      switchTo("squatch"),
      (n.sq = { x: vo.x, y: 575, f: 1, walk: 0, moving: !1 }),
      (n.sqPose = "stand"),
      (n.mo = { x: 620, y: 540, f: -1, walk: 0, moving: !1 }),
      (n.moPose = "stand"),
      (H.bot = null));
    let seq = [
        v("sq", "No more hiding."),
        v("sq", "MOPS! I'll always come get you."),
        v("mops", "You ordered robots, kiddo."),
        v("sq", "I'm sorry. I was scared to go without you."),
        v("sq", "So I got you replaced. So you'd come with me."),
        v("sq", "You were my Guardian the whole time."),
        v("mops", "...Brave Sasquatches don't hide. I was wrong about that."),
        v("dad", "We don't need a janitor. We need whoever wrote these."),
        v("sq", "Harry to my family. Squatch to my goat."),
        ...[
          // Chapter 1's own song lines (morning-lines.js sq-sing and mops-sing), Brian 2026-12-12: no new words
          ["sq", "\u266A I'm floating in space! \u266A", "song"],
          ["mops", "\u266A Weeee-eenn-nnttt! \u266A", "song"],
          ["mom", "What IS that?"],
          ["sq", "It's our song."],
          ["sq", "\u266A I'm floating in space! \u266A", "song"],
        ].map(([l, o, k]) => v(l, o, k)),
      ],
      done = (res) => {
        let h = Math.max(0, Math.min(seq.length, (res && res.heard) || 0));
        ((H.gone = !1), (H.mom = H.dad = !0), (H.momX = 780), (H.dadX = 880), (n.mo.f = 1), J([...seq.slice(h, 9), N(() => (x.sing = !0)), ...seq.slice(Math.max(h, 9)), N(openEnd)]));
      },
      b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch4-reunion");
    (b && b.open(done)) || done(null);
  }
  // The end of the story, after the song: the never-caught bonus and the best score, then the ending piece
  // (story pass 171 to 173): pieces/theend.html, through the ch4-end beat (five pictures, the tally, THE END, the
  // credits, the postcard, the final score). If it cannot open, the story shows the score cards itself (below). Then the title.
  function openEnd() {
    ((n.ctrl = !1), (n.act = null), (x.sing = !1), H.caught === 0 && !n.found.has("ghost4") && (n.found.add("ghost4"), (n.stars += 250)), saveBest());
    let done = () => ((pa.bot = "Security"), Ml(4), (n.on = !1), GV("title")),
      data = { rows: tally(), stars: n.stars, rating: rating(), best: H.best },
      b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch4-end");
    // The ending is never lost: whatever the page did not show (it could not open, or never answered) the story shows itself before
    // the title: the Chapter 4 score card, THE END and the final score with its rating (ch4-end-cards.js), from these same numbers.
    let after = (res) => {
      let rest = missedEndCards(res);
      rest.length ? J([...rest, N(done)]) : done();
    };
    (setEndCards(data), (H.phase = "m5e"), (b && b.open(after, data)) || after(null));
  }
  function rating() {
    return ratingOf(n.stars);
  }
  function saveBest() {
    Ml(4);
    let l = 0;
    try {
      l = parseInt(window.localStorage.getItem(ssqKey("best")) || "0", 10) || 0;
    } catch {}
    H.best = Math.max(l, n.stars);
    try {
      window.localStorage.setItem(ssqKey("best"), String(H.best));
    } catch {}
  }
  function tally() {
    let l = ["photo"],
      o = ["pine"],
      i = ["sneak-m1"],
      s = H.caught;
    return [
      "Secrets found " + l.filter((q) => n.found.has(q)).length + "/" + l.length,
      "Funny finds " + o.filter((q) => n.found.has(q)).length + "/" + o.length,
      "Sneaky! " + i.filter((q) => n.found.has(q)).length + "/" + i.length,
      "Times caught " + s,
      ...(s === 0 ? [NEVER_CAUGHT, NEVER_CAUGHT_WHY] : [NEVER_CAUGHT_TODO]),
      "Chapter score \u2605 " + (n.stars - H.start),
      "Total \u2605 " + n.stars,
    ];
  }
  return { H, xf: XF, resetState, tickAct, CH4_CHIPS, ch4ChipKey, ch4Spots, pickSpot, start, openDock, openStand, openVan, openHouse, openPort, openEnd, rating, saveBest, tally };
}
