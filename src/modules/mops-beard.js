/**
 * How the older program draws Mops's beard outside the morning (the engine's drawMops options, or null for its own
 * beard). Pickup day sets it: once his beard is snipped (56 on) the engine draws its own beard at half length
 * ({ beardLen: SNIPPED_BEARD_LEN }: the same shape, outline and layering, shortened between the chin and its full-size
 * ragged tip; Brian 2026-12-08, "1) A"). The morning's own mopping look comes first (morning.js mopsLook). Its own small
 * file so the morning and pickup day need not import each other.
 */
/** How long his beard is once snipped, as a share of the long beard (the engine's drawMops `beardLen`; 1 is the long beard). */
export const SNIPPED_BEARD_LEN = 0.5;
/** The engine's drawMops `beardLen` for Mops, snipped or not. */
export const mopsBeardLen = (snipped) => (snipped ? SNIPPED_BEARD_LEN : 1);
let mopsBeardLookFn = null;
/** `fn` returns the options for the engine's drawMops (for example { beardLen: 0.5 }), or null. */
export function setMopsBeardLook(fn) {
  mopsBeardLookFn = typeof fn === "function" ? fn : null;
}
// His head dropped, as he butts his bucket (bucket-butt.js: Day 2's morning, home-morning.js): `fn` returns { headDrop } or null. Kept apart
// from the beard look so pickup day's own beard look and this one never replace each other.
let mopsHeadDropFn = null;
export function setMopsHeadDrop(fn) {
  mopsHeadDropFn = typeof fn === "function" ? fn : null;
}
/** The options now, or null. */
export function mopsBeardLook() {
  const base = mopsBeardLookFn ? mopsBeardLookFn() || null : null,
    drop = mopsHeadDropFn ? mopsHeadDropFn() || null : null;
  return base || drop ? { ...(base || {}), ...(drop || {}) } : null;
}
