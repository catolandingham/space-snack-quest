/**
 * Chapter 2's goals are outlined round the thing, the way Chapter 1's are, never a circle on the floor (Brian,
 * 2026-12-13, docs/DECISIONS.md). The old glowing ring (60-frame-draw.js ringZone) hands each Chapter 2 goal to the
 * bridge's `ch2GoalOutline`, which uses Chapter 1's one outline code (bridge.js drawGoalOutline: the rubber band of
 * outline.js, drawn behind anyone standing in front).
 *
 * No words beside the thing (changed 2026-12-23). The 2026-12-13 note also asks for the outline "with its white label,
 * the same way Chapter 1 does". Chapter 1 does not: Brian, 2026-11-27 (q: 110, cap-place.js), dropped the "VERB · thing"
 * words beside outlined things there; "the thick dashed gold line alone shows what can be touched", and the big action
 * button keeps its own "VERB · thing" words. The label half of that note is read as a mistake about Chapter 1 (a reviewer's,
 * not the owner's rule), so both chapters now follow the 2026-11-27 rule (bridge.js noThingWords). Listed for
 * Brian's veto in docs/DECISIONS.md, 2026-12-23.
 *
 * One outline at a time: a step puts one spot in the engine's `pulse`, the goal the chip names.
 *
 * What each outline goes round, keyed "room:spot id" like goal-targets.js (game positions, 960 x 640, read off the
 * game's own drawing in 25-capture.js: JA the gas stop, ZA the diner, WA the kitchen):
 *   rect:  a flat door on a wall (the dashed line goes round the whole door as it is drawn).
 *   trace: a thing with a shape. The room is drawn once on a hidden canvas with everyone moved off it
 *          (`ch2Still`), and the thing inside this search box is boxed from its own pixels (a little bigger than the
 *          thing, touching no other line).
 *   sig:   the game state the thing's look depends on (stateSig): the still and the traced pixels are made again when it changes.
 *   shift: a thing that walks (Rusty): how far he is now from where he was traced.
 */
let engine = null;
/** The bridge hands over the engine (drawCh2Room, pos, place, ch2) so the outlines can read the game's own drawing. */
export function setCh2Engine(e) {
  engine = e;
}

/** Draws the room with Squatch, Mops and the pump bots off it, and Rusty at `rustX` (off it too, unless he is the thing). */
function drawEmpty(ctx, room, rustX) {
  const sq = engine.pos("sq"),
    mo = engine.pos("mops"),
    c = engine.ch2 ? engine.ch2() : null,
    rust = c && c.rust,
    was = rust && rust.x,
    bots = c && c.bots;
  engine.place("sq", -400, sq.y);
  engine.place("mops", -400, mo.y);
  rust && (rust.x = rustX);
  c && (c.bots = []);
  try {
    engine.drawCh2Room(ctx, room);
  } finally {
    engine.place("sq", sq.x, sq.y);
    engine.place("mops", mo.x, mo.y);
    rust && (rust.x = was);
    c && (c.bots = bots);
  }
}

// Rusty walks, so he is traced standing at RUST_AT, by the kitchen door, clear of the crates: the pixels that differ between the lot
// with him there and the lot without him, on a plain background.
const RUST_AT = 85;
const rustNow = () => (engine && engine.ch2 ? engine.ch2().rust : null);
const rustSig = () => {
  const r = rustNow();
  return r ? [r.f > 0 ? 1 : -1, r.nap ? 1 : 0, engine.ch2().rustBowl ? 1 : 0].join(",") : "";
};
function rustStill() {
  const key = "rusty:" + rustSig();
  if (stills.has(key)) return stills.get(key);
  if (!engine || !engine.drawCh2Room || !rustNow() || typeof document === "undefined") return null;
  const make = () => {
    const c = document.createElement("canvas");
    ((c.width = 960), (c.height = 640));
    return c.getContext("2d", { willReadFrequently: true });
  };
  const a = make(),
    b = make();
  drawEmpty(a, "gas", RUST_AT);
  drawEmpty(b, "gas", -400);
  const pa = a.getImageData(0, 0, 960, 640),
    pb = b.getImageData(0, 0, 960, 640).data,
    d = pa.data;
  for (let i = 0; i < d.length; i += 4) {
    if (Math.abs(d[i] - pb[i]) + Math.abs(d[i + 1] - pb[i + 1]) + Math.abs(d[i + 2] - pb[i + 2]) > 12) continue;
    ((d[i] = 255), (d[i + 1] = 0), (d[i + 2] = 255));
  }
  a.putImageData(pa, 0, 0);
  stills.set(key, a.canvas);
  return a.canvas;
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
  drawEmpty(ctx, room, -400);
  stills.size > 12 && stills.clear();
  stills.set(key, c);
  return c;
}

// How big the game draws the two in Chapter 2's rooms (25-capture.js yn: he, and he * 1.15 for Mops).
const SQ_K = 1.6,
  MO_K = SQ_K * 1.15;
/**
 * Who can stand in front of a goal in Chapter 2's rooms, as the game draws them there, with the soup on Mops's head, so the
 * dashed line never crosses a face or the bowl (drawn-bounds.js setPeopleDrawers). Null in every other room.
 */
export function ch2PeopleNow() {
  if (!engine || !engine.drawSquatch || !engine.drawMopsOn || !["gas", "diner", "kitchen"].includes(engine.room())) return null;
  const s = engine.pos("sq"),
    m = engine.pos("mops"),
    out = [];
  engine.get("sqPose") === "stand" && s.x > -100 && out.push({ who: "sq", x: s.x, y: s.y, draw: (c) => engine.drawSquatch(c, s.x, s.y, SQ_K, { f: s.f || 1, walk: s.moving ? s.walk : 0 }) });
  engine.get("moPose") !== "hidden" &&
    m.x > -100 &&
    out.push({
      who: "mops",
      x: m.x,
      y: m.y,
      draw: (c) => {
        engine.drawMopsOn(c, m.x, m.y, MO_K, { f: m.f || 1, walk: m.moving ? m.walk : 0, noCone: true });
        if (!engine.ch2 || engine.ch2().has !== "soup") return;
        const x = m.x + 17 * MO_K * (m.f || 1),
          y = m.y - 37.5 * MO_K - 20;
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.ellipse(x, y + 4, 31, 20, 0, 0, Math.PI * 2);
        c.fill();
      },
    });
  return out;
}

const pad = (b, k) => ({ x0: b.x0 - k, x1: b.x1 + k, y0: b.y0 - k, y1: b.y1 + k });
// What a drawn thing can depend on (the crate's bowl, the lure crate that only the last step draws, the dish in the sink): the still is drawn again when it changes
const stateSig = () => {
  const c = engine && engine.ch2 ? engine.ch2() : null;
  return c ? [c.phase, c.fuel ? 1 : 0, c.sqBowl || "", c.has || "", c.held > 0 ? c.held : 0, c.done || 0].join(",") : "";
};
export const CH2_TARGETS = {
  // The gas stop: Squatch's crate by the pump, the diner's front door (OPEN), the kitchen door, Rusty (the coins), and the
  // crate he lures from at the end
  "gas:crateg": { trace: { x0: 618, x1: 762, y0: 388, y1: 500 }, sig: stateSig, source: () => ch2Still("gas", stateSig()) },
  "gas:lure": { trace: { x0: 118, x1: 262, y0: 468, y1: 580 }, sig: stateSig, source: () => ch2Still("gas", stateSig()) },
  "gas:ddoor": { rect: pad({ x0: 264, x1: 336, y0: 290, y1: 380 }, 5) },
  "gas:backd": { rect: pad({ x0: 31, x1: 139, y0: 300, y1: 380 }, 5) },
  "gas:rusty": { trace: { x0: RUST_AT - 66, x1: RUST_AT + 66, y0: 300, y1: 545 }, sig: rustSig, source: rustStill, shift: () => rustNow().x - RUST_AT },
  // The diner: Gloop at the counter, the tip jar, the kitchen door, the way out
  "diner:counter": { trace: { x0: 412, x1: 548, y0: 140, y1: 304 }, sig: stateSig, source: () => ch2Still("diner", stateSig()) },
  "diner:jar": { trace: { x0: 318, x1: 402, y0: 236, y1: 312 }, sig: stateSig, source: () => ch2Still("diner", stateSig()) },
  "diner:kdoor": { rect: pad({ x0: 822, x1: 938, y0: 240, y1: 380 }, 5) },
  "diner:dfront": { rect: pad({ x0: 18, x1: 82, y0: 260, y1: 380 }, 5) }, // the EXIT door
  // The kitchen: the dirty plates under the order window, the sink, the crate
  "kitchen:rail": { trace: { x0: 664, x1: 740, y0: 262, y1: 324 }, sig: stateSig, source: () => ch2Still("kitchen", stateSig()) },
  "kitchen:sink": { trace: { x0: 418, x1: 542, y0: 288, y1: 352 }, sig: stateSig, source: () => ch2Still("kitchen", stateSig()) },
  "kitchen:kcrate": { trace: { x0: 98, x1: 242, y0: 440, y1: 560 }, sig: stateSig, source: () => ch2Still("kitchen", stateSig()) },
};
