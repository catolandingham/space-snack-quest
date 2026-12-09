/**
 * The memorial plaque on the Day 2 hallway's back wall (Brian 2026-12-04, "Yes, build it": built exactly like mockup 4,
 * plaque-memorial-mockup.png in the private pickup folder; moved and made smaller 2026-12-05). A drawn prop over the locked hallway picture
 * (docs/locked-rooms/hallway-room-empty-v7.png), which does not change. It is not a secret: no star, not in the secrets
 * count. The picture is the TV story's air scrubber with its ball of fur (tv-story-art.js drawScrubber) in a brown frame
 * with a dark panel, a black ribbon in the corner and a small bunch of flowers on a shelf below.
 * Its box (PLAQUE) is the frame as drawn, flowers included. The four lines are Brian's approved words; what Squatch says
 * about it after LOOK · plaque is hall-plaque-look.js (Brian 2026-12-08).
 */
import { drawScrubber } from "./tv-story-art.js";

/** The plaque is drawn at this fraction of its design size (220 x 218), so it is smaller than the first try (Brian 2026-12-05: "sized badly"). */
export const PLAQUE_SCALE = 0.8;
const DESIGN = Object.freeze({ w: 220, h: 218 });
/**
 * The frame and the shelf as drawn, in game positions (the 960 x 640 canvas). The hallway's back wall runs x 48 to 920 and
 * y 50 to 252 (read from the locked picture's pixels); the Employee of the Month photos and their title fill x 275 to 684,
 * y 91 to 215. The plaque sits in the clear patch of wall to the right of the photos, centred in it, 34 px from them.
 */
export const PLAQUE = Object.freeze({ x0: 718, y0: 64, x1: 718 + Math.round(DESIGN.w * PLAQUE_SCALE), y1: 64 + Math.round(DESIGN.h * PLAQUE_SCALE) });
/** The photos and their title as drawn in the locked picture (pixel extents, tests check them against the canvas). */
export const HALL_PHOTOS = Object.freeze({ x0: 275, y0: 91, x1: 684, y1: 215 });
/** The hallway's wall (inside the room's frame, above the floor line), tests check the plaque sits inside it. */
export const HALL_WALL = Object.freeze({ x0: 48, y0: 50, x1: 920, y1: 252 });
/** The words on it, as Brian approved them (2026-12-05: "words are right"), one per line. */
export const PLAQUE_DESIGN = DESIGN;
export const PLAQUE_WORDS = Object.freeze(["IN LOVING MEMORY", "FUR IS MURDER", "Air Scrubber 4", "Never forget"]);

const INK = "#222222";
const SERIF = "Georgia, serif";
const SANS = "Arial Rounded MT Bold, Arial, sans-serif";

function plaqueWords(ctx, t, x, y, size, color, font, extra = "") {
  ctx.font = `${extra} ${size}px ${font}`.trim();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}
function flower(ctx, x, y, petal) {
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = INK;
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#6b3f1f";
  ctx.beginPath();
  ctx.arc(x, y, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The memorial plaque on the wall. Returns what it drew (tests). */
export function drawHallPlaque(ctx) {
  drawPlaqueAt(ctx, PLAQUE.x0, PLAQUE.y0, PLAQUE_SCALE);
  return { box: PLAQUE, words: [...PLAQUE_WORDS] };
}

/** The same drawing with its top left at (x, y), `scale` times its design size (220 x 218): the wall's, or the close-up card's (hall-plaque-look.js). */
export function drawPlaqueAt(ctx, x, y, scale) {
  const P = { x0: 0, y0: 0, x1: DESIGN.w, y1: DESIGN.h },
    cx = (P.x0 + P.x1) / 2,
    fx = P.x0 + 8,
    fw = P.x1 - P.x0 - 16,
    top = P.y0,
    fh = 184;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = "rgba(30,36,48,.16)";
  ctx.fillRect(fx + 4, top + 5, fw, fh);
  ctx.beginPath();
  ctx.roundRect(fx, top, fw, fh, 8);
  ctx.fillStyle = "#5a3a22";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(fx + 12, top + 12, fw - 24, fh - 24, 3);
  ctx.fillStyle = "#3a3f45";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // the black ribbon in the top right corner
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.moveTo(fx + fw - 24, top + 2);
  ctx.lineTo(fx + fw - 2, top + 2);
  ctx.lineTo(fx + fw - 2, top + 24);
  ctx.closePath();
  ctx.fill();
  plaqueWords(ctx, PLAQUE_WORDS[0], cx, top + 36, 16, "#e8e2d4", SERIF);
  // the air scrubber with its ball of fur (the TV story's own drawing)
  ctx.save();
  ctx.translate(cx, top + 120);
  ctx.scale(1.25, 1.25);
  drawScrubber(ctx);
  ctx.restore();
  plaqueWords(ctx, PLAQUE_WORDS[1], cx, top + 136, 22, "#f2b8a8", SANS, "bold");
  plaqueWords(ctx, PLAQUE_WORDS[2], cx, top + 154, 18, "#e8e2d4", SERIF);
  plaqueWords(ctx, PLAQUE_WORDS[3], cx, top + 172, 18, "#c9c2b2", SERIF, "italic");
  // the shelf and the flowers
  const sy = P.y1 - 10;
  ctx.beginPath();
  ctx.roundRect(cx - 50, sy, 100, 8, 3);
  ctx.fillStyle = "#5a3a22";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.strokeStyle = "#3c7a3a";
  ctx.lineWidth = 2;
  for (const dx of [-30, -20, -10, 0, 10, 20, 30]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, sy - 18 + (dx % 20 ? 4 : 0));
    ctx.lineTo(cx, sy);
    ctx.stroke();
  }
  [["#d9415a", -30], ["#f4f1ea", -20], ["#9a5fd1", -10], ["#d9415a", 0], ["#f4f1ea", 10], ["#9a5fd1", 20], ["#d9415a", 30]].forEach(([c, dx]) => flower(ctx, cx + dx, sy - 20 + (dx % 20 ? 4 : 0), c));
  ctx.restore();
  return { box: PLAQUE, words: [...PLAQUE_WORDS] };
}
