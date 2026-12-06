/**
 * The Guardian Box, open, close: the one picture of it that the end of the escape night (beat 52) and pickup morning
 * (beat 53) share, so the note Mops lays in it at night is the note Squatch finds in it in the morning (Brian 2026-12-05:
 * the note goes into the Guardian Box). The old Guardian notes inside, one pink corner showing under them (the slip he
 * hid in 52).
 *   drawBoxCloseup   `cover` (0 to 1): the note coming down on top until the pink is gone (PACK · note); `resting`: the
 *                    new note already lies on top of the old ones, the pink corner still showing (OPEN · box)
 *   esnotebox        the night's wordless picture (cutaway.js AUTO): Mops's hoof lays the folded note on the notes and
 *                    lifts away; it ends on the note lying there. No words, nothing to tap.
 * Drawn in the game's flat style with dark outlines. Imports only escape-art.js (cutaway.js loads this file).
 */
import { esRect, esPaint } from "./escape-art.js";

const BOX_BLUE = "#3478f6",
  BOX_PINK = "#ff9cc2",
  NOTE_CREAM = "#fff4c2",
  HOOF = "#4a505c",
  FUR_WHITE = "#ffffff";
const INK = "#1e2430";
const clamp01 = (k) => Math.max(0, Math.min(1, k));
/** The new note, folded, lying on the old ones in the box. */
export const NOTE_REST = Object.freeze({ x: 430, y: 345, a: 0.06, w: 200, h: 120 });
/** The box round the note lying there, for the goal's outline (READ · note). */
export const NOTE_BOX = Object.freeze({ x0: 326, y0: 278, x1: 534, y1: 412 });
/** The open box's inside, for the goal's outline (PACK · note). */
export const BOX_INNER = Object.freeze({ x0: 250, y0: 226, x1: 710, y1: 516 });
/** Seconds the night's picture plays: the hoof comes down with the note (0 to 1.6), lets go and lifts away (to 2.6), a still last frame. */
export const NOTE_BOX_SECONDS = 3;

/**
 * Mops's own foreleg in the game's style (the white leg with the ink outline and the dark grey hoof, as cutaway.js draws it),
 * coming in from `from` (off the picture's edge) and ending in his hoof at `hoof`; `pencil` adds a small yellow pencil whose
 * point is at `point`. Shared by the hoof-writing picture and the note going into the box.
 */
export function drawMopsForeleg(ctx, from, hoof, { pencil = null } = {}) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(from.x + (hoof.x - from.x) * 0.5, hoof.y - (hoof.y - from.y) * 0.1, hoof.x, hoof.y);
  };
  path();
  ctx.lineWidth = 52;
  ctx.strokeStyle = INK;
  ctx.stroke();
  path();
  ctx.lineWidth = 44;
  ctx.strokeStyle = FUR_WHITE;
  ctx.stroke();
  if (pencil) {
    ctx.beginPath();
    ctx.moveTo(hoof.x, hoof.y);
    ctx.lineTo(pencil.x, pencil.y);
    ctx.lineWidth = 16;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#ffcf33";
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(hoof.x, hoof.y, 32, 26, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = HOOF;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

function foldedNote(ctx, x, y, a, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  esRect(ctx, -w / 2, -h / 2, w, h, 4);
  esPaint(ctx, NOTE_CREAM, 4);
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.lineTo(0, h / 2);
  ctx.strokeStyle = "rgba(30,36,48,.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
function boxAndNotes(ctx, drawOnTop) {
  esRect(ctx, 220, 200, 520, 340, 14);
  esPaint(ctx, BOX_BLUE, 6);
  esRect(ctx, 250, 226, 460, 290, 8);
  esPaint(ctx, "#1f4fae", 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(250, 226, 460, 290);
  ctx.clip();
  // the pink corner under the notes
  ctx.beginPath();
  ctx.moveTo(610, 520);
  ctx.lineTo(700, 520);
  ctx.lineTo(700, 440);
  ctx.closePath();
  esPaint(ctx, BOX_PINK, 4);
  // the old notes
  for (const [x, y, a] of [
    [380, 330, -0.08],
    [520, 360, 0.1],
    [450, 420, -0.03],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    esRect(ctx, -90, -60, 180, 120, 4);
    esPaint(ctx, NOTE_CREAM, 3);
    ctx.restore();
  }
  drawOnTop(ctx);
  ctx.restore();
}
export function drawBoxCloseup(ctx, cover, t, resting = false) {
  ctx.save();
  ctx.fillStyle = "rgba(12,16,28,.55)";
  ctx.fillRect(0, 0, 960, 640);
  boxAndNotes(ctx, (c) => {
    // the note coming down on top (it covers the pink corner)
    if (cover > 0) {
      const y = 120 + (460 - 120) * clamp01(cover);
      foldedNote(c, 600, y, -0.05, 280, 160);
    } else if (resting) foldedNote(c, NOTE_REST.x, NOTE_REST.y, NOTE_REST.a, NOTE_REST.w, NOTE_REST.h);
  });
  ctx.restore();
  return { pinkShows: cover < 1, noteInside: resting || cover > 0 };
}

// ---------- the night: Mops lays the note in the box ----------
function hoofPanel(ctx, t) {
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, 960, 640);
  const down = clamp01(t / 1.6),
    up = clamp01((t - 1.9) / 0.7),
    ease = (k) => k * k * (3 - 2 * k),
    fall = ease(down),
    y = NOTE_REST.y - 260 * (1 - fall) - 520 * ease(up);
  const lands = down >= 1;
  boxAndNotes(ctx, (c) => lands && foldedNote(c, NOTE_REST.x, NOTE_REST.y, NOTE_REST.a, NOTE_REST.w, NOTE_REST.h));
  // the note held in his hoof while it comes down (his white foreleg from the top right), the hoof lifting away after
  if (!lands || up > 0) {
    !lands && foldedNote(ctx, NOTE_REST.x, y, NOTE_REST.a, NOTE_REST.w, NOTE_REST.h);
    const hoof = { x: NOTE_REST.x + 70, y: y - 36 };
    drawMopsForeleg(ctx, { x: hoof.x + 260, y: hoof.y - 330 }, hoof);
  }
  return { pic: "esnotebox", noteDown: lands, hoofAway: up >= 1 };
}
export const NOTEBOX_PANELS = Object.freeze({ esnotebox: [hoofPanel] });
