/**
 * The goal on a phone held on its side (review finding 36, 2026-12-23: the yellow goal covered Gloop's face and the ORDERS
 * sign). The picture fills the height there and leaves an empty column each side, so the goal stands in the right one,
 * above the action button, wrapped at 14 px, off the picture. Every chapter. A phone held upright (the bar above the
 * picture) and a computer or tablet (the goal over the picture's top edge) are as they were. Called by hudLayout
 * (src/game/80-hud.js).
 */
export const SIDE = Object.freeze({ maxHeight: 500, gap: 8, min: 110, max: 220 });

/** How wide the goal can be beside the picture, or 0: not a phone on its side, or no room there. */
export function hudSide(canvas) {
  if (!canvas || window.innerHeight > SIDE.maxHeight || window.innerWidth <= window.innerHeight) return 0;
  const free = Math.floor(document.documentElement.clientWidth - canvas.getBoundingClientRect().right) - 2 * SIDE.gap;
  return free >= SIDE.min ? Math.min(free, SIDE.max) : 0;
}

/** Puts the goal (`hud.goal`, with its chip) beside the picture, `side` wide; `side` 0 takes back what that set. */
export function hudGoalSide(hud, side) {
  hud.root.style.overflow = side ? "visible" : "hidden";
  hud.goal.style.width = side ? side + "px" : "auto";
  if (!side) return;
  Object.assign(hud.chip.style, { fontSize: "14px", whiteSpace: "normal", width: "auto", maxWidth: "100%", boxSizing: "border-box" });
  Object.assign(hud.goal.style, { left: `calc(100% + ${SIDE.gap}px)`, right: "auto", top: "0px", transform: "none", maxWidth: side + "px" });
}
