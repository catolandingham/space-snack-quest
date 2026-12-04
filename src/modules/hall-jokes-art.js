/**
 * The wanted poster on the Day 2 hallway's back wall (the old hall joke brought back, Brian 2026-11-30). The plaque is held for Brian's yes (57617a4e has it).
 * Both are drawn props, not part of the locked hallway picture (docs/locked-rooms/hallway-room-empty-v7.png): they are
 * layers drawn over it, right of the Employee of the Month grid, and nothing in the picture changes. The old
 * drawings (src/game/50-story-frame.js F6, before the cleanup of 2026-11-29) are kept in shape and colour: the poster is a cream sheet, WANTED in red, a brown furry
 * blob with a white "?" for a face, and the reward. It is bigger than the old one, so the words are 18 game pixels:
 * 14 CSS px on an iPad in portrait (tests/canvas-text.mjs).
 * Its box (POSTER) is the sheet as drawn: the tap area and the soft white glow use them, so
 * nothing is typed twice.
 */

/** The sheet and the frame as drawn, in game positions (the 960 x 640 canvas). The hallway's back wall ends at about y 228. */
export const POSTER = Object.freeze({ x0: 736, y0: 34, x1: 864, y1: 210 });

const INK = "#1e2430";
const FONT = "system-ui, -apple-system, sans-serif";

/** The old fuzzy blob (60-frame-draw.js XV): `n` bumps round an ellipse, each bulging out by `d`. */
function fuzz(ctx, cx, cy, rx, ry, n, d, a0 = 0) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * Math.PI * 2,
      px = cx + Math.cos(a) * rx,
      py = cy + Math.sin(a) * ry;
    if (i === 0) {
      ctx.moveTo(px, py);
      continue;
    }
    const m = a0 + ((i - 0.5) / n) * Math.PI * 2;
    ctx.quadraticCurveTo(cx + Math.cos(m) * (rx + d * 1.6), cy + Math.sin(m) * (ry + d * 1.6), px, py);
  }
  ctx.closePath();
}
function fillInk(ctx, fill, line) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}
function hjWords(ctx, t, x, y, size, color) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}

/** The poster's white "?" for a face, drawn as strokes (not text: the hallway's looks are checked for any "?" drawn as a word). */
function questionMark(ctx, cx, cy, s) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = s * 0.26;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.22, s * 0.42, Math.PI * 1.05, Math.PI * 2.5);
  ctx.lineTo(cx, cy + s * 0.34);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.68, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The wanted poster. Returns what it drew (tests). */
export function drawWantedPoster(ctx) {
  const P = POSTER,
    cx = (P.x0 + P.x1) / 2;
  ctx.save();
  ctx.fillStyle = "rgba(30,36,48,.16)";
  ctx.fillRect(P.x0 + 4, P.y0 + 5, P.x1 - P.x0, P.y1 - P.y0);
  ctx.beginPath();
  ctx.roundRect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0, 4);
  fillInk(ctx, "#fff3d6", 3);
  // two bits of tape at the top corners
  ctx.fillStyle = "rgba(235,220,170,.9)";
  ctx.fillRect(P.x0 - 4, P.y0 - 3, 24, 9);
  ctx.fillRect(P.x1 - 20, P.y0 - 3, 24, 9);
  hjWords(ctx, "WANTED", cx, P.y0 + 28, 22, "#b91c1c");
  fuzz(ctx, cx, P.y0 + 72, 26, 28, 9, 3, 1);
  fillInk(ctx, "#8b4a1c", 2);
  questionMark(ctx, cx, P.y0 + 70, 24);
  hjWords(ctx, "REWARD:", cx, P.y0 + 126, 18, INK);
  hjWords(ctx, "1 FREE", cx, P.y0 + 146, 18, INK);
  hjWords(ctx, "AIR FILTER", cx, P.y0 + 166, 18, INK);
  ctx.restore();
  return { box: P, words: ["WANTED", "REWARD:", "1 FREE", "AIR FILTER"] };
}
