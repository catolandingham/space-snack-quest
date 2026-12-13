/**
 * Words on Chapter 2's signs, doors and frames (Brian, 2026-12-13, review card c2-signs).
 * The game's own text helper never draws a word smaller than 14 CSS px (textFloor in src/game/00-core.js),
 * which on a phone is 28 picture units, so a word could not be sized to fit its sign. A sign word is
 * drawn here at SIGN_SIZE picture units instead: 23 units is 9 CSS px on a 390 wide phone (the picture is
 * 960 units across and shown about 374 px wide). The sign, door or frame is made wide enough for it, never
 * the word smaller. The words themselves are not changed. A word that wraps passes its lines joined by "\n".
 * The older program calls this through window.SSQ.drawSignText with its own drawing context.
 */
export const SIGN_SIZE = 23;
const FAMILY = "Helvetica, Arial, sans-serif";

/** Draws `text` (lines split on "\n") centered on (x, y) in `color`, ink-heavy like the game's other labels. */
export function drawSignText(ctx, text, x, y, color, size = SIGN_SIZE) {
  const lines = String(text).split("\n");
  const pitch = size + 1;
  ctx.save();
  ctx.font = `900 ${size}px ${FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * pitch));
  ctx.restore();
}
