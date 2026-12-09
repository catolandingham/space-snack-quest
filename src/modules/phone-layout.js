/**
 * The phone layout (Brian, 2026-11-28, his pick "A1"; "ready to go" 2026-12-08): on a phone held upright the top
 * bar starts below the notch, the picture is as wide as the screen, and the stick and the action button sit at
 * thumb height at the bottom of the screen, above the home bar (stick on the left, action button in the right
 * corner). The sound button stays in the top bar beside ↺ (80-hud.js). Sideways and on a computer the page is laid
 * out as before; every screen only adds the room the phone's own bars need, env(safe-area-inset-*), which is 0 on a
 * computer, so a computer looks exactly as it did. (index.html already sets viewport-fit=cover.)
 *
 * Who uses it: the HUD asks phoneUp() whether its zones sit in the bar above the picture (80-hud.js hudPlace), and
 * the page shell names its column "ss-page" and its controls row "ss-controls" (90-input-shell.js) for PHONE_CSS.
 * Full-screen views keep their own ↺ clear of the notch with safeInsets() (fullscreen.js).
 * Tested by tests/phone-layout.mjs.
 */
export const PHONE = Object.freeze({
  /** Narrower than this and held upright (not wider than tall) is a phone layout. */
  maxWidth: 600,
  /** The gap between the bottom of the controls and the home bar (or the screen's edge), CSS px. */
  thumbGap: 12,
});

/** True for an upright phone-sized window: the HUD bar sits above the picture and the controls sit at the bottom. */
export function isPhoneUp(w, h) {
  return w < PHONE.maxWidth && !(w > h);
}

const inset = (side) => `env(safe-area-inset-${side},0px)`;
/**
 * Every screen: #root (index.template.html, 8 px of padding) also clears the notch and the home bar.
 * Upright phone (html[data-ss-phone]): no side padding, so the picture is as wide as the screen; the page fills the
 * screen's height and the controls row sits at its bottom; the action button goes to the right corner.
 */
export const PHONE_CSS =
  `#root{padding:max(8px,${inset("top")}) max(8px,${inset("right")}) max(8px,${inset("bottom")}) max(8px,${inset("left")})}` +
  `html[data-ss-phone] #root{padding-left:${inset("left")};padding-right:${inset("right")};padding-bottom:calc(${inset("bottom")} + ${PHONE.thumbGap}px);flex:1 0 auto;display:flex;flex-direction:column}` +
  `html[data-ss-phone] #ss-page{flex:1 0 auto}` +
  `html[data-ss-phone] #ss-controls{margin-top:auto}` +
  `html[data-ss-phone] #ss-controls>[role=button]{order:3}`;

/** The notch and home-bar insets now, in CSS px ({ top, right, bottom, left }; all 0 on a computer). */
export function safeInsets(doc = typeof document < "u" ? document : null) {
  const out = { top: 0, right: 0, bottom: 0, left: 0 };
  if (!doc || !doc.body) return out;
  const probe = doc.createElement("div");
  probe.style.cssText = `position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:${inset("top")} ${inset("right")} ${inset("bottom")} ${inset("left")}`;
  doc.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  for (const side of Object.keys(out)) out[side] = parseFloat(cs["padding" + side[0].toUpperCase() + side.slice(1)]) || 0;
  probe.remove();
  return out;
}

let cached = null;
/** safeInsets(), kept until the window's size changes (for code that draws every frame). */
export function insetsNow() {
  return cached || (cached = safeInsets());
}

let win = null;
/** Whether the window is an upright phone now; keeps html[data-ss-phone] in step (the HUD calls it every frame). */
export function phoneUp() {
  const w = win || (typeof window < "u" ? window : null);
  if (!w) return false;
  const on = isPhoneUp(w.innerWidth, w.innerHeight),
    html = w.document.documentElement;
  if (on !== html.hasAttribute("data-ss-phone")) on ? html.setAttribute("data-ss-phone", "") : html.removeAttribute("data-ss-phone");
  return on;
}

/** Adds the page rules and keeps the phone flag in step with the window's size. */
export function installPhoneLayout(doc = document, w = window) {
  win = w;
  const style = doc.createElement("style");
  style.id = "ss-phone-layout";
  style.textContent = PHONE_CSS;
  (doc.head || doc.documentElement).appendChild(style);
  const sync = () => ((cached = null), phoneUp());
  w.addEventListener("resize", sync);
  w.addEventListener("orientationchange", sync);
  sync();
}
