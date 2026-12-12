const ZR_WORLD = { w: 400, h: 380 };
/* ---------- the stand's own pictures (the scene is 400 wide x 380 tall; feet on the ground at the bottom) ---------- */
// ZIP, the space raccoon. The repo draws him in 30-ch3.js c2 (grey body with a red "Z" patch, pointed ears, a pale face
// with a dark mask, a stripy tail, scale 1.6). This is that drawing, ported as it is, facing f (1 right, -1 left).
// PROPOSED ART: only his moods (wide eyes, squint, laugh, a mouth that moves while he talks). Feet at (x, y), k = scale (1.6 = the repo's size).
function drawZip(ctx, x, y, k, f, mood, t) {
  const has = (s) => (" " + (mood || "idle") + " ").indexOf(" " + s + " ") >= 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const sway = Math.sin((t || 0) * 3) * (has("laugh") ? 5 : 1.2);
  ell(ctx, 0, 0, 24, 6); ctx.fillStyle = "rgba(30,36,48,.18)"; ctx.fill();
  // tail: a stripy rope curling up behind him
  ctx.beginPath(); ctx.moveTo(-f * 10, -14); ctx.quadraticCurveTo(-f * 40, -20 + sway * 0.4, -f * 36, -46); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.lineCap = "round"; ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = "#9aa3ad"; ctx.stroke();
  for (const s of [0.4, 0.7]) { ell(ctx, -f * (10 + 26 * s), -14 - 26 * s, 4, 4); ctx.fillStyle = "#3b414a"; ctx.fill(); }
  // body with the red patch
  rrPath(ctx, -14, -40, 28, 36, 10); fillStroke(ctx, "#9aa3ad", 2.5);
  rrPath(ctx, -10, -30, 20, 16, 4); fillStroke(ctx, "#e5533d", 2);
  ctx.font = "900 9px " + SS_FONT; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Z", 0, -22);
  // head tilts a little when he laughs or is smug
  ctx.save(); ctx.translate(0, -54); ctx.rotate(has("laugh") ? Math.sin((t || 0) * 12) * 0.08 : has("smug") ? -0.12 * f : 0); ctx.translate(0, 54);
  for (const s of [-12, 12]) { ctx.beginPath(); ctx.moveTo(s - 6, -60); ctx.lineTo(s, -74); ctx.lineTo(s + 6, -60); ctx.closePath(); fillStroke(ctx, "#9aa3ad", 2); }
  ell(ctx, 0, -54, 15, 15); fillStroke(ctx, "#c3c9d1", 2.5);
  ell(ctx, f * 2, -56, 13, 5); ctx.fillStyle = "#3b414a"; ctx.fill();
  const ex = [f * 2 - 5, f * 2 + 6];
  if (has("laugh")) { // happy arcs
    for (const e of ex) { ctx.beginPath(); ctx.arc(e, -55, 2.6, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 1.8; ctx.strokeStyle = "#ffffff"; ctx.stroke(); }
  } else if (has("surprise")) {
    for (const e of ex) { ell(ctx, e, -56, 3.7, 3.7); ctx.fillStyle = "#ffffff"; ctx.fill(); ell(ctx, e + f * 0.8, -56, 1.3, 1.3); ctx.fillStyle = INK; ctx.fill(); }
  } else if (has("smug")) {
    for (const e of ex) { ell(ctx, e, -56, 2.6, 2.2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.beginPath(); ctx.moveTo(e - 3.4, -57.6); ctx.lineTo(e + 3.4, -57.6); ctx.lineWidth = 2; ctx.strokeStyle = "#3b414a"; ctx.stroke(); }
  } else {
    for (const e of ex) { ell(ctx, e, -56, 2.2, 2.2); ctx.fillStyle = "#ffffff"; ctx.fill(); }
  }
  ell(ctx, f * 6, -48, 2.5, 2.5); ctx.fillStyle = INK; ctx.fill();
  // mouth (PROPOSED ART)
  const mx = f * 5, my = -43;
  if (has("surprise")) { ell(ctx, mx, my, 2.6, 3.3); ctx.fillStyle = INK; ctx.fill(); }
  else if (has("laugh")) { ctx.beginPath(); ctx.moveTo(mx - 5, my - 2); ctx.quadraticCurveTo(mx, my + 7, mx + 5, my - 2); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); }
  else if (has("talk")) { const o = 1.5 + Math.abs(Math.sin((t || 0) * 14)) * 2.6; ell(ctx, mx, my, 3, o); ctx.fillStyle = INK; ctx.fill(); }
  else if (has("smug")) { ctx.beginPath(); ctx.moveTo(mx - 4, my); ctx.quadraticCurveTo(mx + f * 2, my + 3, mx + f * 6, my - 2); ctx.lineWidth = 1.8; ctx.strokeStyle = INK; ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(mx - 3.5, my); ctx.quadraticCurveTo(mx, my + 2.4, mx + 3.5, my); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
// The sign board across the front of Zip's two barrels (PROPOSED ART: cream, not the repo's gold board, because gold means "go here").
// The repo's barrels (30-ch3.js d6) are drawn by drawBarrel (from the ship trip). Centre x, bottom y.
function drawSignBoard(ctx, x, y) {
  ctx.save(); rrPath(ctx, x - 56, y - 52, 112, 44, 7); fillStroke(ctx, "#fff3d6", 2.5); ctx.restore();
}
// a sight cone from an eye: (x, y) the eye, ang the direction, half the opening, len how far. col = "r,g,b".
function drawCone(ctx, x, y, ang, half, len, col, alpha, edge) {
  ctx.save(); ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang - half) * len, y + Math.sin(ang - half) * len);
  ctx.arc(x, y, len, ang - half, ang + half);
  ctx.closePath(); ctx.fillStyle = "rgba(" + col + "," + alpha + ")"; ctx.fill();
  if (edge) { ctx.lineWidth = 2; ctx.strokeStyle = "rgba(" + col + "," + Math.min(1, alpha * 2.6) + ")"; ctx.stroke(); }
  ctx.restore();
}
// a few fixed stars (PROPOSED ART: the repo's Phobos sky is plain dark blue; the stars are only dots)
const ZR_STARS = [[22, 24], [80, 60], [140, 18], [206, 54], [262, 22], [318, 66], [372, 30], [48, 110], [180, 96], [344, 118], [118, 140], [292, 150], [30, 170], [388, 176]];
function drawPhobosScene(ctx, o) {
  // sky and ground are drawn by the caller out to the edges of the picture; here: the planet, the pad line, the far ship
  const t = o.t;
  ctx.save();
  for (const [sx, sy] of ZR_STARS) { ell(ctx, sx, sy, 1.6, 1.6); ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.4 * Math.sin(t * 1.5 + sx)) + ")"; ctx.fill(); }
  drawBandedPlanet(ctx, "mars", 340, 62, 34, 3);
  ctx.restore();
}
