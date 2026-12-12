/* ===== THE MARS DOCK (drawing only) =====
   The repo's Chapter 4 dock (40-ch4.js, scene M1, drawn by P6/L6/H6): orange Mars sky and rust-red floor, two grey lamp
   posts, the PORT gate bot (a white box with a dark screen and a round eye), plain grey trash cans (a banded body and a
   lid), the GATE sign, and soft light patches that wander on the floor. Changes, all PROPOSED ART:
     - the dock is drawn at dusk (the repo's colours, darkened) so the light patches show up, seen from above at a slant,
       three stretches tall instead of one wide room.
     - the light patches are cool white, not the repo's pale yellow (yellow means only "go here").
     - each patch hangs from a tower (the repo's lamp posts), with a beam to the patch and a lens that watches.
     - the gate bot is the repo's PORT bot, bigger, with an eye that follows where it looks and a cone you can see.
     - the gate has a plain white arrow on its sign (the repo's arrow is yellow).
     - crates (repo Ys art) and oil drums, the ship's ramp at the start, the airlock door at the top of stretches 1 and 2. */
const SL_INK = "#1e2430";
function slRR(ctx, x, y, w, h, r) { ssRR(ctx, x, y, w, h, r); }
function slFS(ctx, fill, lw) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = SL_INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); } }
function slDot(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }

// footprints (on the ground), width and depth, centred on (x, y)
const SL_FOOT = { can: [46, 16], crates: [64, 26], barrel: [30, 18] };

// the repo's trash can (L6): banded body, lid. k = scale. hid = Squatch is inside (green ring). lidUp = 0..1 how far the lid is lifted (hop in/out).
function drawCan(ctx, x, y, o) {
  o = o || {}; const k = 0.72, hid = !!o.hid, lift = o.lidUp || 0, rock = o.rock || 0;
  ctx.save(); ctx.translate(x + Math.sin(rock * 40) * rock * 2.2, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.ellipse(0, 4, 38, 9, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(20,14,24,.3)"; ctx.fill();
  if (hid) { ctx.beginPath(); ctx.ellipse(0, 4, 46, 12, 0, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = "#2bc48a"; ctx.stroke(); }
  slRR(ctx, -36, -84, 72, 84, 8); slFS(ctx, hid ? "#6f9a98" : "#7d8a99", 3.5);
  ctx.beginPath(); ctx.moveTo(-36, -56); ctx.lineTo(36, -56); ctx.moveTo(-36, -28); ctx.lineTo(36, -28); ctx.lineWidth = 3; ctx.strokeStyle = "#59657d"; ctx.stroke();
  ctx.save(); ctx.translate(lift > 0 ? 18 * lift : 0, -96 - 22 * lift); ctx.rotate(-0.5 * lift);
  slRR(ctx, -42, -7, 84, 14, 6); slFS(ctx, "#9aa6b4", 3);
  ctx.restore();
  if (hid) { ctx.beginPath(); ctx.arc(0, -42, 5, 0, 7); ctx.fillStyle = "#2bc48a"; ctx.fill(); }
  ctx.restore();
}

// a searchlight tower (the repo's grey lamp post, P6): the post, the lamp head with its lens. heat 0..1 = suspicion, alarm = caught
function drawTower(ctx, x, y, o) {
  o = o || {}; const hy = y - 128; // ground at y, lamp head at hy
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y + 2, 20, 6, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(20,14,24,.3)"; ctx.fill();
  slRR(ctx, x - 7, hy + 10, 14, y - hy - 10, 3); slFS(ctx, "#59657d", 3);
  slRR(ctx, x - 14, y - 12, 28, 12, 4); slFS(ctx, "#59657d", 3);
  slRR(ctx, x - 24, hy - 14, 48, 28, 8); slFS(ctx, "#dfe4ea", 3);
  const ex = x + (o.ax || 0) * 9, ey = hy + (o.ay || 0) * 5, col = o.alarm ? "#e5533d" : o.heat > 0.02 ? "#ff8a3d" : "#ffffff";
  ctx.beginPath(); ctx.ellipse(ex, ey, 14, 9, 0, 0, Math.PI * 2); slFS(ctx, SL_INK, 2);
  ctx.beginPath(); ctx.ellipse(ex, ey, 9, 6, 0, 0, Math.PI * 2); slFS(ctx, col, 0);
  slDot(ctx, ex + (o.ax || 0) * 2.5, ey + (o.ay || 0) * 1.5, 2.6, SL_INK);
  ctx.restore();
  return { x, y: hy };
}

// the lit patch on the ground: exactly the ellipse where Squatch is seen. heat 0..1 turns it orange; alarm = red
function drawPool(ctx, cx, cy, rx, ry, heat, alarm, t) {
  ctx.save();
  const c = alarm ? [255, 90, 70] : heat > 0.02 ? [255, 160 - 50 * heat, 90 - 40 * heat] : [235, 247, 255];
  const a0 = alarm ? 0.5 : heat > 0.02 ? 0.22 + 0.25 * heat : 0.2;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
  g.addColorStop(0, "rgba(" + c.join(",") + "," + a0 + ")"); g.addColorStop(1, "rgba(" + c.join(",") + "," + (a0 * 0.7) + ")");
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = alarm ? "rgba(229,83,61,.95)" : heat > 0.02 ? "rgba(255,138,61,.95)" : "rgba(255,255,255,.9)"; ctx.stroke();
  ctx.restore();
}
// the beam from the lamp head to the patch (in the air, drawn over everything)
function drawBeam(ctx, hx, hy, cx, cy, rx, ry, heat, alarm) {
  ctx.save();
  const c = alarm ? "255,120,100" : heat > 0.02 ? "255,170,110" : "235,247,255";
  ctx.beginPath(); ctx.moveTo(hx - 6, hy + 4); ctx.lineTo(hx + 6, hy + 4);
  const a = Math.atan2(cy - hy, cx - hx), px = -Math.sin(a), py = Math.cos(a);
  ctx.lineTo(cx + px * rx * 0.55, cy + py * ry * 0.3); ctx.lineTo(cx - px * rx * 0.55, cy - py * ry * 0.3); ctx.closePath();
  ctx.fillStyle = "rgba(" + c + ",.13)"; ctx.fill();
  ctx.restore();
}

// the gate bot (the repo's PORT bot, H6, bigger): a white box, dark screen with a round eye that looks where the bot looks, two wheels
// face = the direction it looks (radians); blind = listening to a song (the eye is closed to a slit, no cone); alarm = caught; heat 0..1
function drawGateBot(ctx, x, y, o, txt) {
  o = o || {}; const k = 1.22, a = o.face || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 8, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(20,14,24,.3)"; ctx.fill();
  const bob = o.moving ? Math.sin((o.step || 0)) * 1.5 : 0; ctx.translate(0, bob);
  slRR(ctx, -26, -70, 52, 62, 10); slFS(ctx, "#dfe4ea", 3);
  slRR(ctx, -20, -62, 40, 28, 7); slFS(ctx, SL_INK, 2);
  const ex = Math.cos(a) * 7, ey = -48 + Math.sin(a) * 4;
  if (o.blind) { ctx.beginPath(); ctx.moveTo(-9 + ex, ey); ctx.lineTo(9 + ex, ey); ctx.lineWidth = 4; ctx.strokeStyle = "#8fdcff"; ctx.lineCap = "round"; ctx.stroke(); }
  else { const col = o.alarm ? "#e5533d" : o.heat > 0.02 ? "#ff8a3d" : "#ffffff"; ctx.beginPath(); ctx.ellipse(ex, ey, 10, 8.5, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); slDot(ctx, ex + Math.cos(a) * 3.4, ey + Math.sin(a) * 2.6, 4, SL_INK); }
  txt("PORT", 0, -24, 15, "#59657d", 900);
  slDot(ctx, -14, -6, 7, "#59657d"); slDot(ctx, 14, -6, 7, "#59657d");
  ctx.beginPath(); ctx.arc(-14, -6, 7, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = SL_INK; ctx.stroke(); ctx.beginPath(); ctx.arc(14, -6, 7, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, -80); ctx.lineWidth = 3; ctx.strokeStyle = SL_INK; ctx.stroke(); slDot(ctx, 0, -82, 4, o.alarm ? "#e5533d" : "#ffffff"); ctx.beginPath(); ctx.arc(0, -82, 4, 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = SL_INK; ctx.stroke();
  ctx.restore();
}

function drawThing(ctx, th, txt) {
  const [fw, fd] = SL_FOOT[th.kind], x = th.x, base = th.y + fd / 2;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, base - fd / 2 + 2, fw / 2 + 4, fd / 2 + 2, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(20,14,24,.25)"; ctx.fill();
  if (th.kind === "crates") drawCrateStack(ctx, x, base, 0.72);
  else if (th.kind === "barrel") { // PROPOSED ART: an oil drum (same as the gas stop's)
    slRR(ctx, x - 15, base - 42, 30, 40, 5); slFS(ctx, "#2b3a67", 3);
    for (const yy of [-30, -16]) { ctx.beginPath(); ctx.moveTo(x - 15, base + yy); ctx.lineTo(x + 15, base + yy); ctx.lineWidth = 2.5; ctx.strokeStyle = SL_INK; ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, base - 42, 15, 4, 0, 0, Math.PI * 2); slFS(ctx, "#59657d", 2.5);
  }
  ctx.restore();
}
// the repo's crate stack (10-ch1.js Ys)
function drawCrateStack(ctx, x, base, k) {
  ctx.save(); ctx.translate(x, base); ctx.scale(k, k);
  slRR(ctx, -44, -46 - 4, 88, 50, 4); slFS(ctx, "#cdbb98", 3 / k * 0.8);
  slRR(ctx, -30, -88 - 4, 60, 44, 4); slFS(ctx, "#d9c7a3", 3 / k * 0.8);
  ctx.lineWidth = 2; ctx.strokeStyle = "#a8916b";
  ctx.beginPath(); ctx.moveTo(-44, -34); ctx.lineTo(44, -34); ctx.moveTo(-30, -76); ctx.lineTo(30, -76); ctx.stroke();
  ctx.restore();
}

// the dock's ground for a stretch (in dock units). n = the stretch's number (1..3)
function drawGround(ctx, n, W, H, txt, t) {
  ctx.fillStyle = "#a8553a"; ctx.fillRect(0, 0, W, H); // the repo's floor colour (the dock is dimmed to dusk in main.js; the lit patches show it as it is)
  const cr = [[60, 130], [340, 100], [180, 270], [380, 390], [40, 410], [250, 530], [90, 650], [360, 670], [200, 700], [310, 450]];
  cr.forEach(([cx, cy], k) => { const cx2 = (cx + n * 97 * (k % 2 ? 1 : -1) + 420) % 420; ctx.beginPath(); ctx.ellipse(cx2, cy, 22, 6, 0, 0, Math.PI * 2); ctx.fillStyle = "#964a33"; ctx.fill(); });
  // worn painted lane line (PROPOSED ART)
  ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 4; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(0, 395); ctx.lineTo(W, 395); ctx.stroke(); ctx.setLineDash([]);
  if (n === 1) { // the ship's ramp where Squatch starts (PROPOSED ART): a grey ramp with a hull edge
    ctx.beginPath(); ctx.moveTo(120, H); ctx.lineTo(300, H); ctx.lineTo(276, H - 34); ctx.lineTo(144, H - 34); ctx.closePath(); slFS(ctx, "#59657d", 3);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(130 + k * 0, H - k * 8.5); ctx.lineTo(290, H - k * 8.5); ctx.stroke(); }
  }
  // the top wall
  const top = n === 3 ? 100 : 96;
  ctx.fillStyle = "#3a2a3a"; ctx.fillRect(0, 0, W, top);
  for (let a = 0; a < 16; a++) slDot(ctx, (a * 113 + n * 40) % W, 6 + (a * 37) % 36, 1.4, "#ffffff");
  slRR(ctx, 4, 40, W - 8, top - 36, 8); slFS(ctx, "#59657d", 4);
  if (n === 3) { // the gate: a big door with its sign (the repo's GATE and CRATER ROW sign; the arrow is white here, not yellow)
    slRR(ctx, 112, 22, 132, top - 18, 6); slFS(ctx, "#3b414a", 4);
    slRR(ctx, 120, 6, 116, 30, 6); slFS(ctx, "#1e2430", 3);
    txt("GATE", 156, 21, 17, "#ffffff", 900); txt("\u2192", 208, 21, 18, "#ffffff", 900);
    ctx.beginPath(); ctx.moveTo(178, 40); ctx.lineTo(178, top + 2); ctx.lineWidth = 3; ctx.strokeStyle = SL_INK; ctx.stroke();
  } else {
    slRR(ctx, 142, 24, 136, top - 18, 6); slFS(ctx, "#3b414a", 4);
    ctx.beginPath(); ctx.moveTo(210, 30); ctx.lineTo(210, top + 2); ctx.lineWidth = 3; ctx.strokeStyle = SL_INK; ctx.stroke();
    slRR(ctx, 168, 4, 84, 24, 6); slFS(ctx, "#1e2430", 3); txt("DOCK " + (n === 1 ? "A" : "B"), 210, 17, 15, "#ffffff", 900);
  }
  ctx.beginPath(); ctx.moveTo(0, top + 4); ctx.lineTo(W, top + 4); ctx.lineWidth = 4; ctx.strokeStyle = SL_INK; ctx.stroke();
}
