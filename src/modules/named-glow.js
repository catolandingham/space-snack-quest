/**
 * Two kinds of light (Brian, 2026-11-28: "I'm fine with your pick for having two kinds of light... a soft white glow
 * for things"). The yellow dashed line (outline.js OUTLINE) means only "the player must go here and act". A thing a
 * line names, while that line is on screen, gets this soft white glow instead: a few solid white strokes, wide and
 * faint outside to narrow and bright inside, pulsing gently. No dashes, no gold, no shadow blur.
 */
export const NAMED_GLOW = Object.freeze({ color: "#ffffff", rgb: "255,255,255", layers: Object.freeze([[14, 0.16], [8, 0.3], [3.5, 0.85]]) });

/** The soft white glow round box `b` (x0, y0, x1, y1), `pad` outside it, in the drawing's current units. */
export function drawNamedGlow(ctx, b, t = 0, pad = 4, unit = 1) {
  ctx.save();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  const pulse = 0.85 + 0.15 * Math.sin((t || 0) * 4);
  for (const [w, a] of NAMED_GLOW.layers) {
    ctx.globalAlpha = a * pulse;
    ctx.lineWidth = w * unit;
    ctx.strokeStyle = NAMED_GLOW.color;
    ctx.beginPath();
    ctx.roundRect(b.x0 - pad, b.y0 - pad, b.x1 - b.x0 + pad * 2, b.y1 - b.y0 + pad * 2, 8 * unit);
    ctx.stroke();
  }
  ctx.restore();
  return b;
}
