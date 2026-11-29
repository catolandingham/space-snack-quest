/**
 * "Escaped!" (Brian 2026-11-28, Snack Quest Chat: "Conga, yes. Octopus, yes. Goal line, yes."; fix 21): when the
 * octopus gives up (his 20 seconds are over, or Squatch hid), the word pops over Squatch's head on a gold badge with
 * a burst of stars flying out, then fades. That moment, not his noticing, is when the octopus counts as found.
 * Game positions (960 x 640). The words come from party-lines.js.
 */
import { partyLine } from "./party-lines.js";
import { rr, words, INK } from "./party-art.js";

// PLACEHOLDER for Brian: how long "Escaped!" stays up (seconds).
export const ESCAPED_SHOW = 1.8;

// one small gold star at (x, y), radius r
function escStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      d = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffcf33";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Draws "Escaped!" over Squatch (feet `s`, hall scale `k`) if it popped at `at` and time `t` is within its show. */
export function drawOctopusEscaped(ctx, at, s, k, t) {
  const u = at == null ? -1 : (t - at) / ESCAPED_SHOW;
  if (!(u >= 0 && u < 1)) return false;
  const x = s.x,
    y = s.y - 76 * k - 34,
    pop = Math.min(1, u / 0.12),
    grow = pop < 1 ? 0.5 + 0.7 * pop : 1.2 - 0.2 * Math.min(1, (u - 0.12) / 0.1);
  ctx.save();
  ctx.globalAlpha = u > 0.8 ? (1 - u) / 0.2 : 1;
  // the burst: eight stars flying out from the badge
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.3,
      d = 40 + 90 * Math.min(1, u * 1.6);
    escStar(ctx, x + Math.cos(a) * d * 1.4, y + Math.sin(a) * d * 0.8, 9);
  }
  ctx.translate(x, y);
  ctx.scale(grow, grow);
  rr(ctx, -110, -32, 220, 64, 32, "#ffcf33", 4);
  words(ctx, partyLine("octopus-escaped"), 0, 2, 36, INK);
  ctx.restore();
  return true;
}
