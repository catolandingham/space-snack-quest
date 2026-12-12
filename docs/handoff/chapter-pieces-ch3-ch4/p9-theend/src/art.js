/* ---------- the closing pictures' own drawing (PROPOSED ART unless the note says the repo draws it; see WORDS.md) ---------- */
// The six approved guests (docs/approved-art/guests, cut from Brian's Nov 8 sheet) are embedded by build.mjs as GUEST_B64.
const GIMG = {};
function loadGuests() { if (typeof GUEST_B64 === "undefined") return; for (const k in GUEST_B64) { const im = new Image(); im.src = "data:image/png;base64," + GUEST_B64[k]; GIMG[k] = im; } }
loadGuests();
// a guest, feet at (x, y), h tall. lean = radians about the feet, hop = pixels up
function drawGuest(ctx, k, x, y, h, lean, hop, flip) {
  const im = GIMG[k]; if (!im || !im.complete || !im.naturalWidth) return;
  const w = h * im.naturalWidth / im.naturalHeight;
  ctx.save(); ctx.translate(x, y - (hop || 0)); ctx.rotate(lean || 0); if (flip) ctx.scale(-1, 1);
  ell(ctx, 0, 0, w * 0.4, 5); ctx.fillStyle = "rgba(30,36,48,.18)"; ctx.fill();
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
}
function drawHeart(ctx, x, y, r, fill, stroke) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = Math.max(1.6, r * 0.2); ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke(); }
  ctx.restore();
}
// Mom and Dad: the repo draws them as the same Sasquatch as Harry, 1.15 and 1.25 times his size (40-ch4.js So), Mom with two pink bows.
function drawFamily(ctx, x, y, size, who, mood) {
  drawSquatch(ctx, x, y, size, "plain " + (mood || "idle"));
  if (who === "mom") { const k = size / 150; for (const dx of [-14, 6]) { ell(ctx, x + dx * k * 1.15, y - size * 0.93, 12 * k * 1.15, 7 * k * 1.15); fillStroke(ctx, "#ff5fa8", Math.max(1.5, 2 * k * 1.15)); } }
}
// The "I can see you" eye: a small eye with a heart for a pupil (warm, never a cone: the repo turns every cone off on Mars after the hug). pulse 0..1.
function drawWarmEye(ctx, x, y, pulse) {
  ctx.save(); ctx.translate(x, y); const k = 1 + 0.18 * (pulse || 0);
  ell(ctx, 0, 0, 9 * k, 6.5 * k); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
  drawHeart(ctx, 0, 0.5, 3.8 * k, "#e5533d", null); ctx.restore();
}
function drawMusicNote(ctx, x, y, r, col, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ell(ctx, 0, 0, r, r * 0.72, -0.4); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * 0.85, -r * 0.2); ctx.lineTo(r * 0.85, -r * 2.8); ctx.lineTo(r * 2, -r * 2.0); ctx.lineWidth = Math.max(2, r * 0.3); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
  ctx.restore();
}
function drawStar5(ctx, x, y, r, fill, stroke, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke(); } ctx.restore();
}
// the Guardian Box: the repo's small blue box with a white G (blue 52,120,246; 3 px dark outline; corner 4; docs/approved-art/closet README)
function drawGuardianBox(ctx, x, y, k, lid) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrPath(ctx, -26, -36, 52, 36, 4); fillStroke(ctx, "#3478f6", 3);
  ctx.font = "900 24px " + SS_FONT; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("G", 0, -17);
  if (lid) { ctx.save(); ctx.translate(-26, -36); ctx.rotate(-lid * 1.1); rrPath(ctx, 0, -6, 52, 8, 3); fillStroke(ctx, "#2a62c9", 3); ctx.restore(); }
  ctx.restore();
}
function drawCake(ctx, x, y, k) { // a Stars Cake: a round cake with a red marshmallow middle and a little star on top
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrPath(ctx, -16, -16, 32, 16, 6); fillStroke(ctx, "#c98a4b", 2.5); rrPath(ctx, -12, -11, 24, 6, 3); ctx.fillStyle = "#e5533d"; ctx.fill();
  drawStar5(ctx, 0, -22, 6, "#ffffff", INK); ctx.restore();
}
