/**
 * The spare jacket on Squatch (round 9, fix 78 (c); Brian 2026-11-28: "the spare jacket on Squatch reads as a jacket
 * (Mops's jacket sized to him), not a blue box at his belly"): Mops's work-shirt blue, cut as a jacket on Squatch's
 * body from his shoulders to his hips, open down the front over his fur, a two-point collar at the neck, a chest
 * pocket, two buttons, and a sleeve over his front arm's upper half. No words on it (the spare is plain). A drawing
 * for Brian's yes. The older program calls it from its Squatch drawing (60-frame-draw.js) through window.SSQ, with the
 * canvas already in his own units: `q` his body sizes, `T` his leg length, `R` his body height, `shoulderY` where his
 * arms join, (`handX`, `handY`) his front hand.
 */
const SJ_BLUE = "#3478f6",
  SJ_DARK = "#2456b0",
  SJ_INK = "#1e2430";

function sjPaint(ctx, fill, lw) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = SJ_INK;
  ctx.stroke();
}

export function drawSquatchJacket(ctx, q, T, R, shoulderY, handX, handY) {
  const w = q.bodyW,
    top = -T - R + 2,
    hem = -T + 3;
  ctx.save();
  ctx.lineJoin = "round";
  // the body of the jacket: square shoulders, a little wider at the hem
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, top - 1);
  ctx.quadraticCurveTo(-w * 1.04, top, -w * 1.04, top + 5);
  ctx.lineTo(-w * 1.1, hem);
  ctx.lineTo(w * 1.1, hem);
  ctx.lineTo(w * 1.04, top + 5);
  ctx.quadraticCurveTo(w * 1.04, top, w * 0.55, top - 1);
  ctx.closePath();
  sjPaint(ctx, SJ_BLUE, 1.3);
  // open down the front: his fur showing in a narrow V from the neck to the hem
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, top - 1);
  ctx.lineTo(-w * 0.1, hem);
  ctx.lineTo(w * 0.1, hem);
  ctx.lineTo(w * 0.26, top - 1);
  ctx.closePath();
  sjPaint(ctx, q.fur || "#8a5a32", 1);
  // the two-point collar (as on Mops's shirt)
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * w * 0.26, top - 1);
    ctx.lineTo(s * w * 0.62, top - 0.5);
    ctx.lineTo(s * w * 0.2, top + R * 0.26);
    ctx.closePath();
    sjPaint(ctx, SJ_BLUE, 1);
  }
  // a chest pocket and two buttons
  ctx.beginPath();
  ctx.rect(w * 0.36, top + R * 0.3, w * 0.4, R * 0.2);
  sjPaint(ctx, SJ_DARK, 0.9);
  for (const k of [0.45, 0.72]) (ctx.beginPath(), ctx.arc(-w * 0.2, top + R * k, 0.9, 0, 7), (ctx.fillStyle = "#ffffff"), ctx.fill());
  // a sleeve over the upper half of his front arm
  const sx = w - 1,
    ex = sx + (handX - sx) * 0.6,
    ey = shoulderY + (handY - shoulderY) * 0.6;
  ctx.lineCap = "round";
  ctx.strokeStyle = SJ_INK;
  ctx.lineWidth = 6.4;
  ctx.beginPath();
  ctx.moveTo(sx, shoulderY);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.strokeStyle = SJ_BLUE;
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.restore();
  return true;
}
