/**
 * Where Chapter 2's speech bubbles keep off (Brian, 2026-12-12, the bubble audit: "when you actually look at what we did
 * in chapter 1 and how things are set up now"; AUDIT.md findings 1, 2 and 10 of the second pass). Chapter 1's rule is in
 * bubble-place.js: close above the speaker, off every other head, off the named things, on screen. The gas stop, the
 * diner and the kitchen are drawn by the older program (src/game/25-capture.js), which knew only Squatch's and Mops's
 * heads, so Gloop's, Rusty's, Blorp's, the cook's and the pump bots' bubbles sat on a point, and every bubble could
 * cover a face or a sign. This beat gives the one rule what it lacked, with no per-line offsets:
 *   - speakerBox(who): each of those speakers' heads (bridge.js bubbleHead), so his bubble sits over his head and its
 *     tail ends on it;
 *   - bubbleThings(): the faces of all of them (marked `hard`, bubble-place.js: kept clear even when a sign cannot be)
 *     and the room's readable signs and the things its lines name (bridge.js bubbleThingsNow). The goal's own box is
 *     already there (the engine's last yellow outline).
 * The numbers are the drawing code's own: JA (the gas stop), ZA (the diner), WA (the kitchen), KA (Rusty), eq (Gloop),
 * FA (Blorp) and f2 (a pump bot) in src/game/25-capture.js. Their state (Rusty's walk, the cook, the bots) is the older
 * program's ch2 object, read through its test hook window.__ss.ch2 like bridge.js reads conesDrawn; with no hook, only the
 * fixed signs and Gloop's three windows apply.
 */
const rect = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
/** Readable signs and the things the lines are about, by room (picture pixels). */
export const CH2_SIGNS = Object.freeze({
  gas: Object.freeze([
    rect(46, 66, 354, 116), // GLOOP'S GAS & GRUB
    rect(276, 306, 324, 330), // OPEN
    rect(56, 282, 114, 298), // KITCHEN
    rect(680, 280, 720, 296), // FUEL
    rect(510, 300, 570, 420), // the pump: GAS, COINS ONLY
  ]),
  diner: Object.freeze([
    rect(545, 26, 695, 58), // GLOOP'S
    rect(845, 222, 915, 238), // KITCHEN
    rect(28, 292, 68, 308), // EXIT
    rect(340, 250, 380, 306), // the TIPS jar
    rect(718, 166, 782, 214), // the MARS card
  ]),
  kitchen: Object.freeze([
    rect(610, 62, 690, 82), // ORDERS
    rect(40, 200, 92, 220), // DINER
  ]),
});

// What shows words only some of the time: the TV once the news is on (ch2.tv), the frame once it is flipped (ch2.flipFrame)
const DINER_WORDS = Object.freeze({ tv: rect(800, 70, 930, 160), flipFrame: rect(90, 90, 170, 180) });

const gloop = (x, y, s) => rect(x - 36 * s, y - 106 * s, x + 36 * s, y + 4 * s); // eq(x, y, s): head at (0, -30) radius 34, hat to -104
const state = () => (typeof window !== "undefined" && window.__ss && window.__ss.ch2) || null;

/** The faces on screen now, by speaker id (the older program's ids: gloop, rust, blorp, cook, bot, bot2). */
export function ch2Faces(room, c2) {
  const out = {};
  if (room === "gas") out.gloop = gloop(200, 250, 0.7);
  if (room === "diner") (out.gloop = gloop(480, 290, 1.25)), (out.blorp = rect(212, 324, 268, 474));
  if (room === "kitchen") {
    const watch = !!c2 && (c2.phase === "wash1" || c2.phase === "wash5") && (c2.warn > 0 || c2.peek > 0 || c2.eye > 0);
    out.gloop = watch ? gloop(650, 200, 1.45) : gloop(744, 176, 1);
  }
  if (!c2) return out;
  if (room === "gas" && c2.rust) out.rust = rect(c2.rust.x - 30, 334, c2.rust.x + 30, 472); // KA: the cap at -64, the head at -48, scale 2.1, feet at 470
  if (room === "kitchen" && c2.cook && c2.cook !== "gone") {
    const cx = c2.cookX || 640,
      cy = c2.cookY || 530;
    out.cook = c2.cook === "down" ? rect(cx - 46, cy - 40, cx + 46, cy + 14) : rect(cx - 16, cy - 112, cx + 16, cy - 26);
  }
  (c2.bots || []).forEach((b, i) => (out[i ? "bot2" : "bot"] = { ...rect(b.x - 26, b.y - 92, b.x + 26, b.y - 8), light: true })); // f2 (light: covered before a bubble has to fly off)
  return out;
}

/** The room's readable signs now. */
export function ch2Signs(room, c2) {
  const out = [...(CH2_SIGNS[room] || [])];
  if (room === "diner" && c2) for (const k of Object.keys(DINER_WORDS)) c2[k] && out.push(DINER_WORDS[k]);
  return out;
}

export function createCh2Bubbles(bridge) {
  const room = () => {
    const e = bridge.engine();
    return e && String(e.get("scene") || "").startsWith("G") ? e.room() : "";
  };
  return {
    /** Only in Chapter 2's three rooms (its scenes are the older program's G scenes). */
    active() {
      return ["gas", "diner", "kitchen"].includes(room());
    },
    /** A speaker's head box, or null for Squatch, Mops and anyone this does not draw. */
    speakerBox(who) {
      return ch2Faces(room(), state())[who] || null;
    },
    /** The door a heard-through-a-door line comes from, as a small box the tail ends on (the older program's own: 24 by 24 at the point). */
    earBox(at) {
      return at ? { x: at.x - 12, y: at.y - 6, w: 24, h: 24, ear: true } : null;
    },
    /** The faces (marked `hard`) and signs a bubble keeps off. */
    bubbleThings() {
      const r = room(),
        faces = Object.values(ch2Faces(r, state())).map((b) => ({ ...b, hard: true }));
      // the white "VERB · thing" label over the spot the big button acts on (60-frame-draw.js drawCap): it shows while a
      // line is only chatter (the player still holds the controls), and a bubble must not cover its words
      const n = window.__ss && window.__ss.op,
        cap = n && n.ctrl && n.act && n.act.cap && n.lastCap && n.lastCap.box;
      return [...ch2Signs(r, state()), ...faces, ...(cap ? [cap] : [])];
    },
  };
}
