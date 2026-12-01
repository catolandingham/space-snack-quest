/**
 * The last step before the speaker (Brian, 2026-11-30: the game was fine on the iPad's speakers but barely
 * heard over AirPlay to a TV, where the TV sets the level and only the game's own output level matters).
 * The engine's master volume is now 1.0 (it was 0.5), and everything it plays goes through this limiter, so a
 * loud moment is squeezed instead of cracking. One limiter per audio context, made the first time it is asked
 * for. The engine reads it through the bridge (`SSQ.soundOut(context)`) and connects its master to what this
 * returns; if this file fails to load, the engine connects to the destination as before.
 */
export const LIMITER = Object.freeze({ threshold: -10, knee: 6, ratio: 12, attack: 0.003, release: 0.25 });

const limiters = new WeakMap();

export function soundOut(ctx) {
  let node = limiters.get(ctx);
  if (!node) {
    node = ctx.createDynamicsCompressor();
    for (const k of Object.keys(LIMITER)) node[k].value = LIMITER[k];
    node.connect(ctx.destination);
    limiters.set(ctx, node);
  }
  return node;
}
