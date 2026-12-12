/**
 * The rip in Chapter 1's cargo hold (beat 61; Brian, 2026-12-11, Snack Quest Chat: "go ahead"). After the crew's
 * "Hold still, goat." the goat disguise comes off him: the spare jacket, the two toy boomerangs he wore as horns and
 * Mops's beard (off his chin, in his lap) fly up and away, and he is plain from then on. The pieces are the game's own
 * drawings (squatch-jacket.js drawSquatchJacket, disguise-art.js drawBoomerang, pickup-people-art.js drawGoatBeard),
 * started where each one sits on him, the way ship/rip-draw.js reuses them for the ship's old hold scene. No new shapes.
 */
import { drawSquatchJacket } from "./squatch-jacket.js";
import { drawBoomerang, BOOMERANG_COLORS } from "./disguise-art.js";
import { drawGoatBeard } from "./pickup-people-art.js";

// Squatch's body sizes in his own units, as the older program draws him standing (60-frame-draw.js m5 and Re): the
// jacket takes his body width and fur, his leg length T, his body height R, where his arms join and his front hand.
const RIP_BODY = Object.freeze({ bodyW: 11.5, fur: "#6b4428" });
const RIP_T = 7,
  RIP_R = 14,
  RIP_SHOULDER = -RIP_T - RIP_R + 3,
  RIP_HAND = Object.freeze({ x: 11.5 - 1 + Math.sin(0.35) * 12, y: RIP_SHOULDER + Math.cos(0.35) * 12 });

/**
 * Each piece: where it turns about on him (his units from his feet), where it flies to (added, his units) and how far
 * it spins (radians) by the end. A placeholder for Brian's eye: the directions and the spin.
 */
export const RIP_PIECES = Object.freeze([
  // beard first, as if pulled; then the jacket off his chest; then the horns off his head. `at` is in his own units
  // (forward is +x); `to` is on the SCREEN (x to the right, y up is negative), always away from the crew, who stands on
  // his left (pickup.js hold: crew at PK_HOLD.crewRip). `delay` holds a piece back (0 to 1 of the time) so it reads as pulled.
  Object.freeze({ id: "beard", at: { x: 4, y: -22 }, to: { x: 80, y: -70 }, spin: 1.6, delay: 0 }),
  Object.freeze({ id: "jacket", at: { x: 0, y: -14 }, to: { x: 75, y: -85 }, spin: 0.9, delay: 0.12 }),
  Object.freeze({ id: "hornL", at: { x: -8, y: -46 }, to: { x: 55, y: -115 }, spin: 2.0, delay: 0.2 }),
  Object.freeze({ id: "hornR", at: { x: 8, y: -46 }, to: { x: 105, y: -105 }, spin: 2.4, delay: 0.24 }),
]);

function ripPiece(ctx, id) {
  if (id === "jacket") drawSquatchJacket(ctx, RIP_BODY, RIP_T, RIP_R, RIP_SHOULDER, RIP_HAND.x, RIP_HAND.y);
  else if (id === "hornL") drawBoomerang(ctx, -1, BOOMERANG_COLORS[0]);
  else if (id === "hornR") drawBoomerang(ctx, 1, BOOMERANG_COLORS[1]);
  // the costume beard on its elastic, as it lay in his lap (pickup.js drawHoldNow draws it at his units (4, -22), turned -1.3)
  else drawGoatBeard(ctx, 4, -22, 1, -1.3);
}

/**
 * The pieces in the air, `k` from 0 (still on him) to 1 (gone). Drawn at his feet (x, y), his scale `sk`, facing `f`.
 * They speed out, turning, and fade over the last third, so by the end nothing of the disguise is left in the picture.
 * Returns how many pieces it drew (0 once they are gone).
 */
export function drawRipPieces(ctx, x, y, sk, f, k) {
  if (!(k >= 0) || k >= 1) return 0;
  const fs = f < 0 ? -1 : 1,
    fade = k < 0.66 ? 1 : Math.max(0, 1 - (k - 0.66) / 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sk, sk);
  ctx.globalAlpha *= fade;
  for (const p of RIP_PIECES) {
    const q = Math.max(0, Math.min(1, (k - p.delay) / (1 - p.delay))),
      go = 1 - (1 - q) * (1 - q); // fast off him, slowing as it goes
    ctx.save();
    ctx.translate(p.at.x * fs + p.to.x * go, p.at.y + p.to.y * go);
    ctx.rotate(p.spin * go);
    ctx.scale(fs, 1); // drawn the way it sits on him (mirrored when he faces left), moved on the screen
    ctx.translate(-p.at.x, -p.at.y);
    ripPiece(ctx, p.id);
    ctx.restore();
  }
  ctx.restore();
  return RIP_PIECES.length;
}
