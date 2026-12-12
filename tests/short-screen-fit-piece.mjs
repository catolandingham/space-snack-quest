/**
 * Shared bits for the piece recipes in tests/short-screen-fit/piece-*.mjs (not a recipe itself, so it sits beside the runner).
 * A piece is opened on its own at /pieces/<name>.html?host=1 (host=1 stops the page starting itself, so the recipe starts it and
 * the piece's onEnd cannot navigate away) and the recipe calls start(page). Controls are read in the page's own units
 * (what the piece draws in) and mapped to screen pixels: x * k + the canvas's place, where k is ship/fit.js's scale (1 when
 * the page does not load it, or the screen is tall enough).
 */
export const ready = () => typeof window.startPiece === "function";

/** Starts the piece on the page's canvas; window.__pc is what it returned, window.__end what it ended with. */
export const start = (page) => page.evaluate(() => {
  window.__pc = window.startPiece(document.querySelector("canvas"), { onEnd: (r) => { window.__end = r; } });
});

/** fn runs in the page and returns [{id,x,y,w,h}] in page units. */
export const reader = (fn) => (page) => page.evaluate((src) => {
  const list = (0, eval)("(" + src + ")")() || [];
  const cv = document.querySelector("canvas"), r = cv.getBoundingClientRect(), k = (window.FIT && window.FIT.last && window.FIT.last.k) || 1;
  return { k, ox: r.left, oy: r.top, controls: list.filter((b) => b && b.w > 0).map((b) => ({ id: b.id, x: r.left + b.x * k, y: r.top + b.y * k, w: b.w * k, h: b.h * k })) };
}, fn.toString());

/** Buttons that are real elements of the page: screen pixels as they are. */
export const dom = (page, sel = "button") => page.evaluate((sel) => ({
  k: 1, ox: 0, oy: 0,
  controls: [...document.querySelectorAll(sel)].filter((e) => !e.hidden && getComputedStyle(e).display !== "none").map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, x: r.left, y: r.top, w: r.width, h: r.height }; }),
}), sel);
