/**
 * Menu and result screens hide the joystick and the big ACTION/NEXT button (visually: they keep their space, so the centred page does not shift when a screen opens; Brian, 2026-11-29: the title, the Continue
 * screen and the end-of-chapter scoreboard; a one-rule exception to the 2026-11-23 "always show controls" rule).
 * The page shell (src/game/90-input-shell.js, k1) marks the stick and the button with data-pad; this module is the
 * one place that decides when they are hidden. A screen calls menuScreen(name, true) while it is up and
 * menuScreen(name, false) when it is gone; the controls are hidden while any screen is up.
 */
const up = new Set();

function apply() {
  if (typeof document === "undefined" || !document.body) return;
  if (!document.getElementById("ss-menu-screen-style")) {
    const st = document.createElement("style");
    st.id = "ss-menu-screen-style";
    st.textContent = 'body[data-menu-screen] [data-pad]{visibility:hidden !important;pointer-events:none !important}';
    document.head.appendChild(st);
  }
  if (up.size) document.body.setAttribute("data-menu-screen", [...up].join(" "));
  else document.body.removeAttribute("data-menu-screen");
}

/** Say that the menu or result screen `name` is up (on true) or gone (false). */
export function menuScreen(name, on) {
  const had = up.has(name);
  if (on === had) return;
  on ? up.add(name) : up.delete(name);
  apply();
}

/** The names of the screens up now (tests). */
export function menuScreensUp() {
  return [...up];
}
