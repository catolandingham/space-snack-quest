/**
 * Chapter 2's goals are outlined round the thing, the way Chapter 1's are (Brian, 2026-12-13: "Chapter 1's rule is that a goal
 * is never a circle on the floor: it is a dashed yellow outline round the thing itself ... Draw the dashed outline round
 * the thing (the sink, the crate, the counter bell and so on) with its white label, the same way Chapter 1 does, and
 * remove the floor circles."). The old glowing ring (60-frame-draw.js ringZone) now hands each Chapter 2 goal to the
 * bridge's `ch2GoalOutline`, which uses Chapter 1's one outline code (bridge.js drawGoalOutline: the rubber band of
 * outline.js, drawn behind anyone standing in front). The white "VERB · thing" label is the game's own (drawCap), with the
 * words the spot already has.
 *
 * What each outline goes round, keyed "room:spot id" like goal-targets.js (game positions, 960 x 640, read off the
 * game's own drawing in 25-capture.js: JA the gas stop, ZA the diner, WA the kitchen):
 *   rect:  a flat door or window frame on a wall (the dashed line goes round this box).
 *   trace: a thing with a shape. The room is drawn once on a hidden canvas with Squatch and Mops moved off it
 *          (`ch2Still`), and the thing inside this search box is boxed from its own pixels (a little bigger than the
 *          thing, touching no other line).
 *   sig:   the game state the thing's look depends on (stateSig): the still and the traced pixels are made again when it changes.
 */
let engine = null;
/** The bridge hands over the engine (drawCh2Room, pos, place, ch2) so the outlines can read the game's own drawing. */
export function setCh2Engine(e) {
  engine = e;
}

const stills = new Map();
/** The room as the game draws it with nobody in it, on a 960 x 640 canvas, kept under `room` and `sig`; null until the engine is handed over. */
export function ch2Still(room, sig = "") {
  const key = room + ":" + sig;
  if (stills.has(key)) return stills.get(key);
  if (!engine || !engine.drawCh2Room || typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const sq = engine.pos("sq"),
    mo = engine.pos("mops");
  engine.place("sq", -400, sq.y);
  engine.place("mops", -400, mo.y);
  try {
    engine.drawCh2Room(ctx, room);
  } finally {
    engine.place("sq", sq.x, sq.y);
    engine.place("mops", mo.x, mo.y);
  }
  stills.size > 12 && stills.clear();
  stills.set(key, c);
  return c;
}

const pad = (b, k) => ({ x0: b.x0 - k, x1: b.x1 + k, y0: b.y0 - k, y1: b.y1 + k });
// What a drawn thing can depend on (the crate's bowl, the lure crate that only the last step draws, the dish in the sink): the still is drawn again when it changes
const stateSig = () => {
  const c = engine && engine.ch2 ? engine.ch2() : null;
  return c ? [c.phase, c.fuel ? 1 : 0, c.sqBowl || "", c.has || "", c.held > 0 ? 1 : 0].join(",") : "";
};
export const CH2_TARGETS = {
  // The gas stop: Squatch's crate by the pump, the kitchen door, and the crate he lures from at the end
  "gas:crateg": { trace: { x0: 628, x1: 752, y0: 378, y1: 502 }, sig: stateSig, source: () => ch2Still("gas", stateSig()) },
  "gas:lure": { trace: { x0: 128, x1: 252, y0: 458, y1: 584 }, sig: stateSig, source: () => ch2Still("gas", stateSig()) },
  "gas:backd": { rect: pad({ x0: 57, x1: 113, y0: 300, y1: 380 }, 5) }, // the kitchen door (brown) in the diner's wall
  // The diner: Gloop at the counter, the tip jar, the kitchen door, the way out
  "diner:counter": { trace: { x0: 412, x1: 548, y0: 140, y1: 304 }, sig: stateSig, source: () => ch2Still("diner", stateSig()) },
  "diner:jar": { trace: { x0: 318, x1: 402, y0: 236, y1: 312 }, sig: stateSig, source: () => ch2Still("diner", stateSig()) },
  "diner:kdoor": { rect: pad({ x0: 840, x1: 920, y0: 240, y1: 380 }, 5) },
  "diner:dfront": { rect: pad({ x0: 20, x1: 76, y0: 260, y1: 380 }, 5) }, // the EXIT door
  // The kitchen: the order window (the dish rack), the sink, the crate
  "kitchen:rail": { rect: pad({ x0: 500, x1: 800, y0: 44, y1: 254 }, 5) }, // the order window's frame
  "kitchen:sink": { trace: { x0: 418, x1: 542, y0: 288, y1: 352 }, sig: stateSig, source: () => ch2Still("kitchen", stateSig()) },
  "kitchen:kcrate": { trace: { x0: 108, x1: 232, y0: 436, y1: 562 }, sig: stateSig, source: () => ch2Still("kitchen", stateSig()) },
};
