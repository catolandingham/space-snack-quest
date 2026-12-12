/* ---------- the pad's own pictures (PROPOSED ART unless the note says the repo draws it; see WORDS.md) ---------- */
// Phobos's pad: the repo's ground colour and line (30-ch3.js m6: ground #8a8378 under a dark line, craters #766f65). Everything
// is drawn in field units; (x0, x1) = the visible left and right, yTop = the top of what is visible.
function drawPadGround(ctx, x0, x1, yBottom) {
  ctx.fillStyle = "#8a8378"; ctx.fillRect(x0, RR_GROUND, x1 - x0, yBottom - RR_GROUND + 4);
  ctx.beginPath(); ctx.moveTo(x0, RR_GROUND); ctx.lineTo(x1, RR_GROUND); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = -3; i < 14; i++) { const cx = 40 + i * 78 + (i % 3) * 9, cy = RR_GROUND + 22 + (i % 3) * 14; ell(ctx, cx, cy, 24, 7); ctx.fillStyle = "#766f65"; ctx.fill(); }
  ell(ctx, 288, RR_GROUND + 9, 96, 11); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.stroke(); // PROPOSED: a landing ring painted on the pad (white, never gold)
}
// PROPOSED ART: the loading gantry. Two steel posts and a rail across the top; the three ropes hang from clamps on the rail.
function drawGantry(ctx, ropesX, railY) {
  const post = (x) => { rrPath(ctx, x - 7, railY - 20, 14, RR_GROUND - railY + 22, 3); fillStroke(ctx, "#59657d", 3.5);
    for (let y = railY + 30; y < RR_GROUND - 20; y += 52) { ell(ctx, x, y, 2.6, 2.6); ctx.fillStyle = "#b5bcc8"; ctx.fill(); } };
  post(0); post(RR_FIELD.w);
  rrPath(ctx, -14, railY - 20, RR_FIELD.w + 28, 22, 6); fillStroke(ctx, "#b5bcc8", 3.5);
  ctx.beginPath(); ctx.moveTo(-8, railY - 9); ctx.lineTo(RR_FIELD.w + 8, railY - 9); ctx.lineWidth = 2; ctx.strokeStyle = "#8d97a6"; ctx.stroke();
  for (const x of ropesX) { rrPath(ctx, x - 10, railY - 2, 20, 12, 4); fillStroke(ctx, "#59657d", 3); ell(ctx, x, railY + 12, 4.5, 4.5); fillStroke(ctx, "#cfd6e0", 2.2); }
}
// A rope (the repo's rope colours: 30-ch3.js, #e8b06a and #c98a4b), from the clamp to its end, with a loop to hold at the end.
function drawRope(ctx, r, held, t) {
  const ex = Math.sin(r.th), ey = Math.cos(r.th), x1 = r.ax + r.len * ex, y1 = r.ay + r.len * ey;
  const sag = held ? 0 : Math.sin(t * 1.3 + r.i) * 2.5;      // a loose rope wobbles a little
  const mx = (r.ax + x1) / 2 + ey * sag, my = (r.ay + y1) / 2 - ex * sag;
  ctx.save(); ctx.lineCap = "round";
  for (const [lw, col] of [[8.5, INK], [5, "#e8b06a"]]) { ctx.beginPath(); ctx.moveTo(r.ax, r.ay + 10); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke(); }
  ctx.setLineDash([2.5, 7]); ctx.beginPath(); ctx.moveTo(r.ax, r.ay + 10); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.lineWidth = 3; ctx.strokeStyle = "#c98a4b"; ctx.stroke(); ctx.setLineDash([]);
  // the loop at the end
  ctx.translate(x1, y1); ctx.rotate(-r.th); ell(ctx, 0, 9, 11, 14); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ell(ctx, 0, 9, 11, 14); ctx.lineWidth = 2.6; ctx.strokeStyle = "#e8b06a"; ctx.stroke();
  ctx.restore();
}
// Zip's cargo cart with its rope coil (30-ch3.js: red body, grey wheels, a tan coil on top), small, at the left of the pad
function drawCart(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ell(ctx, 0, 1, 40, 6); ctx.fillStyle = "rgba(30,36,48,.18)"; ctx.fill();
  rrPath(ctx, -30, -34, 60, 24, 5); fillStroke(ctx, "#e5533d", 3);
  ell(ctx, -17, -8, 7, 7); fillStroke(ctx, "#59657d", 2.2); ell(ctx, 17, -8, 7, 7); fillStroke(ctx, "#59657d", 2.2);
  ell(ctx, 0, -40, 17, 8); fillStroke(ctx, "#e8b06a", 2.6); ell(ctx, 0, -40, 9, 4); fillStroke(ctx, "#c98a4b", 2);
  ctx.restore();
}
// a heart (Mops's cone fills with hearts when he sees Squatch: DECISIONS #48)
function drawHeart(ctx, x, y, k, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-12, -2, -8, -12, 0, -6); ctx.bezierCurveTo(8, -12, 12, -2, 0, 6); ctx.closePath(); fillStroke(ctx, "#ff6f91", 1.8);
  ctx.restore();
}
