/**
 * The family's cake as Chapter 4's old stand draws it (ch4-rooms.js): the same drawing Chapter 1 shows on the stand's brochure
 * (evening-pictures.js drawBrochureExtras, the cut-open cake; Brian's yes 2026-11-27), copied here so the old program's
 * `Mo` (an old picture) is not used for it. (cx, cy) is the middle of the cake's top, r its radius, in the canvas's own
 * units; `small` leaves out the icing squiggle. Pieces carry their own copy of the same code (pieces/ch4-*.html, reunion.html).
 */
const INK = "#1e2430";
export function drawMarsCake(ctx, cx, cy, r, small) {
  const TAU = Math.PI * 2, ry = r * 0.42, H = r * 0.85, lw = Math.max(1.2, r * 0.055);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx - r, cy + H); ctx.ellipse(cx, cy + H, r, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + r, cy); ctx.closePath();
  ctx.fillStyle = "#5e3820"; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy, r, ry, 0, 0, TAU);
  ctx.fillStyle = "#8a5228"; ctx.fill(); ctx.stroke();
  const face = (ax, ay, bx, by, shade) => {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(bx, by + H); ctx.lineTo(ax, ay + H); ctx.closePath();
    ctx.save(); ctx.clip();
    for (const [v0, v1, col] of [[0, 0.18, "#7a4422"], [0.18, 0.45, shade], [0.45, 0.68, "#e0303a"], [0.68, 1.01, shade]]) {
      ctx.beginPath(); ctx.moveTo(ax, ay + H * v0); ctx.lineTo(bx, by + H * v0); ctx.lineTo(bx, by + H * v1); ctx.lineTo(ax, ay + H * v1); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
    }
    ctx.restore(); ctx.stroke(); ctx.restore();
  };
  face(cx, cy, cx - r * 0.42, cy + ry * 0.9, "#c98b4a");
  face(cx, cy, cx + r * 0.5, cy + ry * 0.87, "#dba274");
  if (!small) {
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const u = i / 16; ctx.lineTo(cx - r * 0.85 + r * 0.6 * u, cy - ry * 0.1 + Math.sin(u * TAU * 1.5) * ry * 0.3); }
    ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = lw * 1.5; ctx.lineCap = "round"; ctx.stroke();
  }
  ctx.restore();
}
