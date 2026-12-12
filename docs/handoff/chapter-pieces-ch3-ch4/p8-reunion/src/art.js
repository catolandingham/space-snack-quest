/* ---------- the dance's own pictures (PROPOSED ART unless the note says the repo draws it; see WORDS.md) ---------- */
const RD_COL = { left: "#3478f6", right: "#ff5fa8", up: "#8b5cf6", spin: "#ff8a3d" };
// A move's little picture: a coloured round with a white sign in it (an arrow, a hands-up person, a swirl). PROPOSED ART.
function drawMoveGlyph(ctx, move, cx, cy, r, o) {
  o = o || {};
  ctx.save(); ctx.translate(cx, cy);
  ell(ctx, 0, 0, r, r); ctx.fillStyle = o.dim ? "#3a4260" : RD_COL[move]; ctx.fill(); ctx.lineWidth = Math.max(2, r * 0.12); ctx.strokeStyle = o.ring || INK; ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.fillStyle = "#ffffff"; ctx.lineWidth = Math.max(2.2, r * 0.17); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const u = r * 0.5;
  if (move === "left" || move === "right") {
    const f = move === "left" ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(-f * u * 0.9, 0); ctx.lineTo(f * u * 0.9, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(f * u * 0.15, -u * 0.8); ctx.lineTo(f * u * 0.95, 0); ctx.lineTo(f * u * 0.15, u * 0.8); ctx.stroke();
  } else if (move === "up") {
    ctx.beginPath(); ctx.moveTo(0, u * 0.9); ctx.lineTo(0, -u * 0.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.8, -u * 0.15); ctx.lineTo(0, -u * 0.95); ctx.lineTo(u * 0.8, -u * 0.15); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, u * 0.9, Math.PI * 0.2, Math.PI * 1.75); ctx.stroke();            // a swirl with an arrow head
    ctx.beginPath(); ctx.moveTo(u * 0.3, -u * 1.15); ctx.lineTo(u * 0.95, -u * 0.55); ctx.lineTo(u * 0.1, -u * 0.35); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawHeart(ctx, x, y, r, fill, stroke) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = Math.max(1.6, r * 0.2); ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke(); }
  ctx.restore();
}
// A dancer: the move's pose is the context's own turning and hopping around the feet; the drawing itself is drawSquatch / drawMops.
// k = 0..1 progress of the move (or -1 for none). Feet at (x, y).
function danceWith(ctx, move, k, x, y, size, draw) {
  const env = k < 0 || k > 1 ? 0 : Math.sin(Math.PI * k);
  ctx.save(); ctx.translate(x, y);
  if (move === "left") { ctx.translate(-size * 0.14 * env, 0); ctx.rotate(-0.3 * env); }
  else if (move === "right") { ctx.translate(size * 0.14 * env, 0); ctx.rotate(0.3 * env); }
  else if (move === "up") { ctx.translate(0, -size * 0.2 * env); }
  else if (move === "spin" && k >= 0 && k <= 1) { ctx.translate(0, -size * 0.1 * env); const c = Math.cos(2 * Math.PI * k); ctx.scale((c < 0 ? -1 : 1) * Math.max(0.3, Math.abs(c)), 1); }
  draw(0, 0, env);
  ctx.restore();
}
// Mom and Dad: the repo draws them as the same Sasquatch as Harry, 1.15 and 1.25 times his size (40-ch4.js So), Mom with two pink bows. PROPOSED: nothing new.
function drawFamily(ctx, x, y, size, who, mood) {
  drawSquatch(ctx, x, y, size, "plain " + (mood || "idle"));
  if (who === "mom") { // the repo's two pink bows on top of her head (X(l-14, o-150i, 12, 7) / X(l+6, ...), fill #ff5fa8, outline 2)
    const k = size / 150;
    for (const dx of [-14, 6]) { ell(ctx, x + dx * k * 1.15, y - size * 0.93, 12 * k * 1.15, 7 * k * 1.15); fillStroke(ctx, "#ff5fa8", Math.max(1.5, 2 * k * 1.15)); }
  }
}
// The port at night (the repo's M5 port: dark star sky, #4a3a3a ground, two lamp posts) with a dance floor and string lights. PROPOSED ART.
// World is 400 x 520 units. beat = 0..1 (1 on the beat). glow = 0..1 how well the dance is going.
function drawDanceStage(ctx, t, beat, glow, wx0, wx1, wy1) {
  const L = Math.min(0, wx0), R = Math.max(400, wx1);
  ctx.fillStyle = "#0d1020"; ctx.fillRect(L, -40, R - L, 260);
  for (let i = 0; i < 46; i++) { const x = L + ((i * 83.7) % (R - L)), y = -20 + ((i * 41.3) % 200); ell(ctx, x, y, i % 5 === 0 ? 1.8 : 1.2, i % 5 === 0 ? 1.8 : 1.2); ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(t * 1.4 + i)).toFixed(2) + ")"; ctx.fill(); }
  // Mars' two moons, small
  ell(ctx, 320, 40, 14, 14); ctx.fillStyle = "#cfd6e0"; ctx.fill(); ell(ctx, 60, 70, 7, 7); ctx.fillStyle = "#9aa4b2"; ctx.fill();
  // far dunes
  ctx.beginPath(); ctx.moveTo(L, 205); ctx.bezierCurveTo(60, 160, 120, 190, 190, 176); ctx.bezierCurveTo(260, 160, 330, 195, R, 172); ctx.lineTo(R, 220); ctx.lineTo(L, 220); ctx.closePath(); ctx.fillStyle = "#2a2030"; ctx.fill();
  // ground
  ctx.fillStyle = "#4a3a3a"; ctx.fillRect(L, 205, R - L, wy1 - 205);
  ctx.beginPath(); ctx.moveTo(L, 205); ctx.lineTo(R, 205); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  // the family's CAKES stand, small, in the back (the repo's Crater Row stand colours: cream body, red awning)
  ctx.save(); ctx.translate(200, 206); ctx.scale(0.5, 0.5);
  rrPath(ctx, -120, -120, 240, 120, 8); fillStroke(ctx, "#fff3d6", 5);
  ctx.beginPath(); ctx.moveTo(-135, -118); ctx.lineTo(135, -118); ctx.lineTo(112, -158); ctx.lineTo(-112, -158); ctx.closePath(); fillStroke(ctx, "#e5533d", 5);
  ctx.font = "900 26px " + SS_FONT; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.cakesSign, 0, -138);
  rrPath(ctx, -50, -80, 100, 50, 6); fillStroke(ctx, "#8fdcff", 4);
  ctx.restore();
  // lamp posts (the repo's: a grey post with a pale box on top)
  for (const lx of [36, 364]) { rrPath(ctx, lx - 4, 100, 8, 108, 2); fillStroke(ctx, "#59657d", 3); rrPath(ctx, lx - 14, 82, 28, 18, 4); fillStroke(ctx, "#dfe4ea", 3); }
  // string lights between the posts (never yellow: pink, blue, green, white)
  const cols = ["#ff5fa8", "#8fdcff", "#2bc48a", "#ffffff", "#ff8a3d", "#8b5cf6"];
  ctx.beginPath(); ctx.moveTo(36, 90); ctx.quadraticCurveTo(200, 140, 364, 90); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i <= 10; i++) { const u = i / 10, x = 36 + 328 * u, y = 90 + 2 * u * (1 - u) * 50 * 1 + 4; const on = (i + Math.floor(t * 3)) % 2 === 0; ell(ctx, x, y + 5, 5, 6); ctx.fillStyle = on ? cols[i % cols.length] : "#3a4260"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); }
  // the dance floor: a round of tiles that pulses on the beat
  const fy = 405, rx = 176, ry = 84;
  ell(ctx, 200, fy + 8, rx + 6, ry + 6); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
  ell(ctx, 200, fy, rx, ry); ctx.fillStyle = "#2a3150"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(200, fy, rx - 3, ry - 3, 0, 0, 7); ctx.clip();
  for (let i = -6; i < 6; i++) for (let j = -3; j < 3; j++) {
    const x = 200 + i * 38 + 19, y = fy + j * 32 + 16, on = ((i + j) & 1) === 0;
    const pulse = beat * 0.35 + glow * 0.25;
    ctx.fillStyle = on ? "rgba(143,220,255," + (0.18 + pulse).toFixed(2) + ")" : "rgba(255,95,168," + (0.12 + pulse * 0.8).toFixed(2) + ")";
    ctx.fillRect(x - 19, y - 16, 38, 32);
  }
  ctx.restore();
  ell(ctx, 200, fy, rx, ry); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
}
