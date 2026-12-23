/**
 * Chapter 2's crate: the one Chapter 1 pushes and ride 1 lands with (pickup-art.js drawPkCrate: the wooden crate, the
 * worn family stamp, the FOR PICKUP label), in the three places the walking rooms have a crate: by the pump, by the
 * ship, and in the kitchen. Before 2026-12-23 the rooms drew two stacked tan boxes (review finding 9: "Same crate
 * everywhere"). While Squatch hides in it, only his eyes show, as in Chapter 1.
 */
import { drawPkCrate } from "./pickup-art.js";

/** Its size: 0.72 of the full crate, 108 wide and 79 tall on its pallet, so Squatch (80 tall, standing) fits curled up. */
export const CH2_CRATE_K = 0.72;

/** Draws the crate at `at` (where Squatch's feet are when he is in it). `eyes`: he is in it. Returns its box. */
export function drawCh2Crate(ctx, at, eyes) {
  return drawPkCrate(ctx, at.x, at.y + 4, CH2_CRATE_K, { label: true, eyes: !!eyes });
}
