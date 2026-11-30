/**
 * The big action button's text size (Brian 2026-11-29, his phone: "PICK UP · boomerangs" showed as "PICK UP · / boomeran / gs").
 * The button (src/game/90-input-shell.js r8) breaks lines only at spaces; a word wider than the circle shrinks the
 * letters instead, never below 14 px. `label` is the text, `size` the button's width in px (its border and padding are 12).
 */
export const BUTTON_FONT = Object.freeze({ max: 16, min: 14, chrome: 12 });
const measured = new Map();
function wordWidthAt100(word) {
  if (!measured.has(word)) {
    let w = word.length * 64;
    if (typeof document !== "undefined") {
      const c = document.createElement("canvas").getContext("2d");
      c.font = '800 100px system-ui, -apple-system, "Segoe UI", sans-serif';
      w = c.measureText(word).width || w;
    }
    measured.set(word, w);
  }
  return measured.get(word);
}
/** The font size (px) at which the longest word of `label` fits across the button, between 14 and 16. */
export function buttonFont(label, size) {
  const words = String(label || "").split(/[\s·]+/).filter(Boolean),
    widest = Math.max(1, ...words.map(wordWidthAt100)),
    fit = ((size - BUTTON_FONT.chrome) / widest) * 100 * 0.96;
  return Math.max(BUTTON_FONT.min, Math.min(BUTTON_FONT.max, Math.floor(fit)));
}
