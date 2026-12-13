/**
 * The pad room before Zip's riddles is drawn by the older program (src/game/25-capture.js, m6). Its ship and pretzel stand
 * are the one Chapter 3 drawing every piece uses (pieces/ch3-art.js, copied here by scripts/sync-ch3-art.mjs), handed over
 * through the bridge as the beat "ch3-pad-art".
 *
 * Where its speech bubbles keep off (Brian, 2026-12-12, the Chapter 3 recordings: Zip's bubble crossed the ship's ramp and sat on his
 * sign). The Chapter 1 rule (bubble-place.js): off every face, off the signs and the things the scene names. In this room that is:
 * Zip's face, his stand's board (ZIP'S PRETZELS, Mars deliveries daily!) and the ship's ramp. The numbers are the drawing code's own
 * (m6 in src/game/25-capture.js: the stand at (80, 150) scale 1.8, the ship at (640, 190) scale 1.2 with its ramp 1.485 long
 * slanted 56, Zip at (Q.zipX, 380) scale 1.6).
 */
import { c3DrawShip, c3DrawStand } from "./ch3-art-shared.js";

const rect = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
/** The stand's board, the one place with words (the stand at 80, 150, 1.8 on a 170 by 54 board). */
export const PAD_SIGN = Object.freeze(rect(74, 150, 392, 248));
/** The ramp from the ship's door to the pad, as four slices that follow its slant (it is a slanted trapezoid, not a box). */
export function padRamp() {
  const k = 1.2,
    pt = (x, y) => [640 + k * x, 190 + k * y],
    len = 125 * 1.485,
    slant = -56,
    top = [pt(-6, 46), pt(42, 46)],
    foot = [pt(-18 + slant, 46 + len), pt(52 + slant, 46 + len)],
    out = [];
  const at = (t) => [top[0][0] + (foot[0][0] - top[0][0]) * t, top[1][0] + (foot[1][0] - top[1][0]) * t];
  for (let i = 0; i < 4; i++) {
    const a = at(i / 4),
      b = at((i + 1) / 4),
      y0 = top[0][1] + ((foot[0][1] - top[0][1]) * i) / 4,
      y1 = top[0][1] + ((foot[0][1] - top[0][1]) * (i + 1)) / 4;
    out.push(rect(Math.min(a[0], b[0]) - 4, y0, Math.max(a[1], b[1]) + 4, y1));
  }
  return out;
}
/** Zip's face (his ears to his chin) behind the counter, while he is there. */
export function padZipFace(zipX) {
  return rect(zipX - 30, 262, zipX + 30, 332);
}
/** What a bubble keeps off for Zip: his face and the counter under it, so a bubble's name tag (24 above it) stays off his face too. */
const padZipKeep = (zipX) => rect(zipX - 30, 262, zipX + 30, 372);

export function createCh3PadArt(bridge) {
  const state = () => (typeof window !== "undefined" && window.__ss && window.__ss.ch3) || null;
  const here = () => {
    const e = bridge && bridge.engine();
    return !!e && e.room() === "pad" && /^P/.test(String(e.get("scene") || ""));
  };
  const zipOn = () => {
    const q = state();
    return !!q && !!q.zip;
  };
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
    /** Only on the pad (the scenes P0 to P2). */
    active: () => here(),
    /** Zip's head box, for his bubble (bridge.js bubbleHead). */
    speakerBox(who) {
      const q = state();
      return who === "zip" && q && q.zip ? padZipFace(q.zipX == null ? 230 : q.zipX) : null;
    },
    /** What a bubble keeps off here: the board with Zip's words, the ramp, and Zip's face when someone else is speaking. */
    bubbleThings() {
      const q = state();
      return [PAD_SIGN, ...padRamp(), ...(zipOn() ? [padZipKeep(q.zipX == null ? 230 : q.zipX)] : [])];
    },
  };
}
