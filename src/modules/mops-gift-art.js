/**
 * The Day 1 gift beat's drawings and places (mops-gift.js). The rocket and its note are the home morning's own drawing
 * (home-morning-art.js drawRocket, the note tied on); what is new is Mops carrying the rocket in his hoof, the Guardians'
 * stamp (a placeholder: a wooden handle and a red rubber face, in the game's dark outline and flat colours) and the red
 * stamp mark the note shows once it is stamped. All placeholders until Brian approves a look. Game positions are the
 * 960 x 640 picture.
 */
import { MORNING_THINGS, MORNING_SIZES, drawRocket, drawGiftNote } from "./home-morning-art.js";

const INK = "#1e2430";
const RED = "#e5533d";

/**
 * Where the gift goes and where Mops stands for it. The rocket stands where the morning finds it (MORNING_THINGS.rocket,
 * the floor in front of the bed's right end). He stands to its right with his hoof over it, clear of the crate bed, the
 * bucket and the rocket (tests/standing-spots.mjs), and far enough right that no part of him covers the note ring (tests/mops-stamp-stand.mjs, Brian 2026-12-06). `bed` is the locked crate bed (the box the PUT goal outlines, the
 * same as "closet:hidebed"); `reach` the circle round it where PUT · rocket works.
 */
export const GIFT_PLACES = Object.freeze({
  rocket: MORNING_THINGS.rocket,
  stand: Object.freeze({ x: 496, y: 590 }),
  bed: Object.freeze({ x0: 76, x1: 294, y0: 390, y1: 552 }),
  // The floor at the foot of the bed where the rocket is set down (PUT's yellow target, Brian 2026-12-05): a patch of floor round the
  // middle of the rocket's base, about the width of the rocket and a little deeper.
  floor: Object.freeze({ x0: MORNING_THINGS.rocket.x - 34, x1: MORNING_THINGS.rocket.x + 34, y0: MORNING_THINGS.rocket.y - 18, y1: MORNING_THINGS.rocket.y + 16 }),
  reach: Object.freeze({ x: 350, y: 520, r: 150 }),
});

// The rocket's unit (game pixels to one of its drawing units); the note's middle on it (the tag is at (17, -6) units from the
// middle of the rocket's base) and the box the note's dashed outline is traced inside.
const UNIT = MORNING_SIZES.rocket / 46;
export const NOTE_AT = Object.freeze({ x: MORNING_THINGS.rocket.x + 17 * UNIT, y: MORNING_THINGS.rocket.y - 6 * UNIT });
/** The box the note's outline is traced inside: a little bigger than the note (about 20 x 16 px, turned a little). */
export const NOTE_TRACE = Object.freeze({ x0: Math.floor(NOTE_AT.x - 18), x1: Math.ceil(NOTE_AT.x + 18), y0: Math.floor(NOTE_AT.y - 15), y1: Math.ceil(NOTE_AT.y + 15) });

/** Where the rocket is in his hoof while he carries it (the middle of its base), for Mops standing at `m` facing `m.f`. */
export function hoofAt(m) {
  const f = m.f || -1;
  return { x: m.x + f * 66, y: m.y - 22 };
}

/** The rocket in his hoof (its note tied on, not yet stamped), turned a little the way he faces. Returns its box. */
export function drawHeldRocket(ctx, m) {
  const h = hoofAt(m),
    f = m.f || -1;
  return drawRocket(ctx, h.x, h.y, { a: f * 0.22 });
}

/**
 * The stamp, the middle of its rubber face at (x, y), `squash` 0 to 1 pressing it down. A wooden handle with a round knob and
 * a flat red face. Returns its box.
 */
export function drawStamp(ctx, x, y, squash = 0) {
  const h = 1 - 0.18 * squash;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.roundRect(-13, -7 * h, 26, 7 * h, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c9955a";
  ctx.beginPath();
  ctx.roundRect(-5, -27 * h, 10, 20 * h, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -33 * h, 9, 6 * h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return { x0: x - 13, x1: x + 13, y0: y - 39 * h, y1: y };
}

// The note alone on a plain floor, once: the dashed outline's source (as home-morning-art.js outlineSource does for the rocket).
let noteSource = null;
/** A canvas the size of the game picture with only the note drawn at its place on the floor rocket, for the dashed outline. */
export function giftOutlineSource() {
  if (noteSource) return noteSource;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#e8e3d9";
  ctx.fillRect(0, 0, 960, 640);
  drawGiftNote(ctx, NOTE_AT.x, NOTE_AT.y, 1);
  return (noteSource = c);
}
