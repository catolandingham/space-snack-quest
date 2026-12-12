/**
 * The pad room before Zip's riddles is drawn by the older program (src/game/25-capture.js, m6). Its ship and pretzel stand
 * are the one Chapter 3 drawing every piece uses (pieces/ch3-art.js, copied here by scripts/sync-ch3-art.mjs), handed over
 * through the bridge as the beat "ch3-pad-art".
 */
import { c3DrawShip, c3DrawStand } from "./ch3-art-shared.js";

export function createCh3PadArt() {
  return {
    /** The stand with its top-left at (x, y) of the room's canvas, scaled by k, its posts reaching floorY. */
    stand(ctx, x, y, k, floorY) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      c3DrawStand(ctx, { x: 0, y: 0, w: 170, h: 54 }, (floorY - y) / k);
      ctx.restore();
    },
    /** Zip's ship, door open, ramp down, middle of the hull at (cx, cy), scaled by k. */
    ship(ctx, cx, cy, k) {
      c3DrawShip(ctx, cx, cy, k, 1.485, 56, 0);
    },
  };
}
