/**
 * The hook the Easter egg count will use (Brian 2026-11-29: Squatch's paw squeezes Mops's beard in the morning's wringing
 * picture). `beardSqueezedByPlayer()` is called when the PLAYER taps the glowing beard (not when it squirts by itself
 * after 3 s). src/modules/egg-found.js (markEggFound) is not on main yet, so this is a named no-op; when it lands, this
 * is the one place to call markEggFound("beard").
 */
export function beardSqueezedByPlayer() {
  // (nothing yet: egg-found.js is not on main; see the report of 2026-11-29)
  return true;
}
