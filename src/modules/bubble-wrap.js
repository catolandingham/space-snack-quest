/**
 * Narrower wraps of one speech line (Brian, 2026-12-13: "Let a wide bubble become narrower and wrap to three lines, so it
 * fits above the speaker. No words change."). Chapter 2 only: ch2-bubbles.js turns it on, bridge.js passes the line's own
 * measuring to bubble-place.js, which asks here for the same words wrapped at each narrower width, widest first. The words,
 * their order, the font size, the padding and the line height never change; only where the lines break.
 */
export const WRAP_MAX_LINES = 3;
export const WRAP_STEP = 6;
/** The text width never goes under this (px of the line's own font), so a short line is not squeezed into a column. */
export const WRAP_MIN_TEXT = 90;
const PAD_W = 44; // a bubble is its widest line plus this, and at least 110 (60-frame-draw.js)
const MIN_W = 110;

/** The words of `text` broken into lines no wider than `max` (a single longer word keeps its own line), as the game's zt does. */
export function wrapLines(text, max, measure) {
  const out = [];
  let cur = "";
  for (const word of text.split(" ")) {
    const t = cur ? cur + " " + word : word;
    measure(t) > max && cur ? (out.push(cur), (cur = word)) : (cur = t);
  }
  cur && out.push(cur);
  return out;
}

/**
 * Every narrower wrap of the line, widest first: { lines, w, h, orphan }. `wrap` is { lines, m, lh, ph }: the lines the game
 * wrapped (at its widest), its measuring function, the line height and the padding it adds to the height. `orphan` is true
 * when the last line is one short word on its own (under a third of the widest line).
 */
export function narrowerWraps(wrap) {
  const text = wrap.lines.join(" "),
    m = wrap.m,
    widest = Math.max(...wrap.lines.map(m)),
    longest = Math.max(...text.split(" ").map(m)),
    floor = Math.max(WRAP_MIN_TEXT, longest),
    out = [];
  let prev = wrap.lines.join("\n");
  for (let max = widest - WRAP_STEP; max >= floor; max -= WRAP_STEP) {
    const lines = wrapLines(text, max, m);
    if (lines.length > WRAP_MAX_LINES) break; // (narrower only adds lines)
    if (lines.join("\n") === prev) continue;
    prev = lines.join("\n");
    const top = Math.max(...lines.map(m)),
      last = lines[lines.length - 1];
    out.push({ lines, w: Math.max(MIN_W, top + PAD_W), h: lines.length * wrap.lh + wrap.ph, orphan: lines.length > 1 && !last.includes(" ") && m(last) < top / 3 });
  }
  return out;
}
