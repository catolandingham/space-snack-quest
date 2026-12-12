/* ---- Leg 3 scenery (Dec 10) ----
   - Zip's ship: Chapter 3 draws it on the Phobos pad as a rounded box (30-ch3.js m6, at gf = 600,250: 150 x 100, corners 20)
     with "ZIP" and a pretzel (xo) on it and a ramp down to the pad (Pe = 620,470); Chapter 4 parks the same box at the Mars dock
     (40-ch4.js P6: 20,300, 140 x 110). The repo fills it gold (#ffcf33); gold is only for "go here", so here it is pretzel orange.
     PROPOSED (not in the repo): the colour, the cockpit window, the tail fin, the flames, the legs, the door. The "ZIP" word is
     left off (the cutaways have no words). The pretzel is the repo's own (xo: three brown strokes, #a8743a).
   - The Mars dock: Chapter 4's first room (40-ch4.js P6, by day): sky #c96a43, ground #a8553a from y 380 with a dark line, two lamp
     posts (x 200 and 760), the gate (P0 = 900,500), the LOST+FOUND box (ia = 330) and the three trash cans (L6, at xf). The words on
     them ("GATE", "-> CRATER ROW", "LOST+FOUND") are left off (10 to 14 px, and the arrow is gold). PROPOSED: Phobos small in the sky.
   - The rover asleep in the hold: Chapter 3's rover (30-ch3.js h2) without its 9 px "ROVER" word, and with its gold light white.
   - The pretzel barrel: Chapter 3's barrel (30-ch3.js d6) without its 11 px "PRETZELS" word. */
function drawPretzel(ctx, x, y, k, col) { // the repo's xo(): two loops and a V, brown strokes
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.strokeStyle = col || "#a8743a"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.arc(-8, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(8, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(0, -6); ctx.lineTo(14, 12); ctx.stroke();
  ctx.restore();
}
// Zip's ship, side-on, nose to the right. Origin = the middle of the hull (150 x 100 units, the repo's box). k = scale.
// o: { flame (0..1, back flame), belly (0..1), legs (0..1), door (0..1 open; leave out for no door), ramp (0..1 down), t }
function drawZipShip(ctx, x, y, k, o) {
  o = o || {}; const t = o.t || 0;
  const lw = (w) => Math.max(w, 1.6 / k);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (o.flame > 0) { // PROPOSED: a flame from the back (left end), orange and cream, never gold
    const f = o.flame * (80 + Math.sin(t * 40) * 11);
    ctx.beginPath(); ctx.moveTo(-74, -26); ctx.lineTo(-80 - f, 0); ctx.lineTo(-74, 26); ctx.closePath(); fillStroke(ctx, "#f2a65a", lw(4));
    ctx.beginPath(); ctx.moveTo(-74, -13); ctx.lineTo(-80 - f * 0.55, 0); ctx.lineTo(-74, 13); ctx.closePath(); ctx.fillStyle = "#ffe9c9"; ctx.fill();
  }
  if (o.belly > 0) for (const fx of [-42, 42]) { // PROPOSED: belly flames for lifting off and landing
    const f = o.belly * (46 + Math.sin(t * 44 + fx) * 8);
    ctx.beginPath(); ctx.moveTo(fx - 15, 48); ctx.lineTo(fx, 48 + f); ctx.lineTo(fx + 15, 48); ctx.closePath(); fillStroke(ctx, "#f2a65a", lw(4));
  }
  if (o.legs > 0) for (const sx of [-1, 1]) { // PROPOSED: two little landing legs
    const L2 = 30 * o.legs;
    ctx.beginPath(); ctx.moveTo(sx * 46, 44); ctx.lineTo(sx * (54 + 12 * o.legs), 44 + L2); ctx.lineWidth = lw(7); ctx.strokeStyle = SC_INK; ctx.lineCap = "round"; ctx.stroke();
    ctx.lineWidth = lw(3.5); ctx.strokeStyle = "#b5bcc8"; ctx.stroke();
    rrPath(ctx, sx * (54 + 12 * o.legs) - 13, 40 + L2, 26, 9, 4); fillStroke(ctx, "#b5bcc8", lw(3));
  }
  if (o.ramp > 0) { // the repo's ramp (m6: a brown trapezoid from the ship down to the pad), folding up as it goes
    const rl = 125 * o.ramp;
    ctx.beginPath(); ctx.moveTo(-6, 46); ctx.lineTo(42, 46); ctx.lineTo(52, 46 + rl); ctx.lineTo(-18, 46 + rl); ctx.closePath(); fillStroke(ctx, "#c98a4b", lw(3));
  }
  // tail fin (PROPOSED), behind the hull
  ctx.beginPath(); ctx.moveTo(-70, -30); ctx.lineTo(-86, -74); ctx.lineTo(-48, -74); ctx.lineTo(-30, -40); ctx.closePath(); fillStroke(ctx, "#e5533d", lw(4));
  // the hull: the repo's box, pretzel orange (the repo's is gold), with a rounder nose
  ctx.beginPath(); ctx.moveTo(-75 + 20, -50); ctx.lineTo(40, -50); ctx.quadraticCurveTo(84, -48, 84, 0); ctx.quadraticCurveTo(84, 48, 40, 50); ctx.lineTo(-55, 50); ctx.arcTo(-75, 50, -75, 30, 20); ctx.lineTo(-75, -30); ctx.arcTo(-75, -50, -55, -50, 20); ctx.closePath();
  fillStroke(ctx, "#e39a4b", lw(4));
  rrPath(ctx, -68, 28, 140, 14, 7); ctx.fillStyle = "#c97f35"; ctx.fill(); // a darker belly stripe
  // cockpit window (PROPOSED): whoever flies it stays out of sight
  ctx.beginPath(); ctx.moveTo(40, -42); ctx.quadraticCurveTo(74, -38, 76, -8); ctx.lineTo(40, -8); ctx.closePath(); fillStroke(ctx, "#8fdcff", lw(3));
  ell(ctx, 52, -28, 5, 4); ctx.fillStyle = "#c8ecff"; ctx.fill();
  // the repo's pretzel, on a cream plate
  ell(ctx, -36, -12, 26, 22); fillStroke(ctx, "#fff3d6", lw(3));
  drawPretzel(ctx, -36, -12, 0.95, "#a8743a");
  if (o.door != null) { // PROPOSED: the door (it slides open at the Mars dock)
    rrPath(ctx, 2, -16, 30, 58, 6); fillStroke(ctx, "#c97f35", lw(3));
    if (o.door > 0) { rrPath(ctx, 2, -16, 30 * o.door, 58, 6); ctx.fillStyle = "#28303a"; ctx.fill(); rrPath(ctx, 2, -16, 30, 58, 6); ctx.lineWidth = lw(3); ctx.strokeStyle = SC_INK; ctx.stroke(); }
  }
  ctx.restore();
}
// Chapter 4's Mars dock by day (40-ch4.js P6), in its own 960 x 640 units: ground, line, lamp posts, gate, LOST+FOUND box, trash cans.
// The sky is drawn by the caller. Zip's ship is drawn by the caller too (where P6 has its box, 20,300 to 160,410).
function drawMarsDock(ctx, s) {
  const lw = (w) => Math.max(w, 1.6 / s);
  ctx.save();
  ctx.fillStyle = "#a8553a"; ctx.fillRect(-2000, 380, 4960, 2000);
  ctx.beginPath(); ctx.moveTo(-2000, 380); ctx.lineTo(2960, 380); ctx.lineWidth = lw(4); ctx.strokeStyle = SC_INK; ctx.stroke();
  for (let i = 0; i < 8; i++) { ell(ctx, 120 + i * 120, 620 - (i % 3) * 40, 26, 7); ctx.fillStyle = "#984a32"; ctx.fill(); } // (PROPOSED: a few flat dips, as on the other pads)
  for (const px of [200, 760]) { rrPath(ctx, px - 10, 120, 20, 260, 3); fillStroke(ctx, "#59657d", lw(3)); rrPath(ctx, px - 26, 100, 52, 30, 6); fillStroke(ctx, "#dfe4ea", lw(3)); }
  rrPath(ctx, 900 - 40, 260, 80, 140, 6); fillStroke(ctx, "#59657d", lw(4)); // the gate ("GATE" and "-> CRATER ROW" left off)
  rrPath(ctx, 900 - 28, 300, 56, 100, 4); ctx.fillStyle = "#3b4457"; ctx.fill();
  rrPath(ctx, 330 - 40, 380, 80, 60, 6); fillStroke(ctx, "#3478f6", lw(3)); // LOST+FOUND (its 10 px words left off)
  for (const [cx, cy] of [[200, 520], [470, 545], [740, 520]]) { // the trash cans (L6)
    rrPath(ctx, cx - 36, cy - 84, 72, 84, 8); fillStroke(ctx, "#7d8a99", lw(3.5));
    for (const yy of [56, 28]) { ctx.beginPath(); ctx.moveTo(cx - 36, cy - yy); ctx.lineTo(cx + 36, cy - yy); ctx.lineWidth = lw(3); ctx.strokeStyle = "#59657d"; ctx.stroke(); }
    rrPath(ctx, cx - 42, cy - 96, 84, 14, 6); fillStroke(ctx, "#9aa6b4", lw(3));
  }
  ctx.restore();
}
// Chapter 3's rover (30-ch3.js h2), feet at (x, y), k = scale, f = facing (1 right, -1 left). awake: 0 asleep .. 1 awake.
function drawRover(ctx, x, y, k, f, awake, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ell(ctx, 0, 0, 34, 9); ctx.fillStyle = "rgba(30,36,48,.18)"; ctx.fill();
  rrPath(ctx, -32, -40, 64, 32, 8); fillStroke(ctx, "#b5bcc8", 3);
  ctx.beginPath(); ctx.arc(0, -40, 24, Math.PI, 0); ctx.closePath(); fillStroke(ctx, awake > 0.5 ? "#8fdcff" : "#6f93ad", 3);
  // its light: an open eye when awake, a sleepy line when not (the repo's light is gold; white here)
  if (awake > 0.5) { ell(ctx, f * 12, -50, 6, 6); fillStroke(ctx, "#ffffff", 2); ell(ctx, f * 13.5, -50, 2.4, 2.4); ctx.fillStyle = SC_INK; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(f * 12 - 6, -49); ctx.quadraticCurveTo(f * 12, -45, f * 12 + 6, -49); ctx.lineWidth = 2.5; ctx.strokeStyle = SC_INK; ctx.lineCap = "round"; ctx.stroke(); }
  for (const d of [-20, 0, 20]) { ell(ctx, d, -4, 7, 7); fillStroke(ctx, "#59657d", 2); }
  ctx.beginPath(); ctx.moveTo(-f * 18, -60); ctx.lineTo(-f * 22, -80); ctx.lineWidth = 2.5; ctx.strokeStyle = SC_INK; ctx.stroke();
  ell(ctx, -f * 22, -82, 4, 4); ctx.fillStyle = awake > 0.5 && Math.sin(t * 10) > 0 ? "#e5533d" : "#2bc48a"; ctx.fill();
  ctx.restore();
}
// Chapter 3's pretzel barrel (30-ch3.js d6), bottom middle at (x, y), k = scale ("PRETZELS" left off)
function drawBarrel(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ell(ctx, 0, -2, 40, 10); fillStroke(ctx, "#7a4a2a", 3);
  rrPath(ctx, -40, -92, 80, 90, 14); fillStroke(ctx, "#c98a4b", 3.5);
  for (const yy of [-70, -26]) { ctx.beginPath(); ctx.moveTo(-40, yy); ctx.lineTo(40, yy); ctx.lineWidth = 4; ctx.strokeStyle = "#7a4a2a"; ctx.stroke(); }
  ell(ctx, 0, -92, 40, 10); fillStroke(ctx, "#e8b06a", 3);
  drawPretzel(ctx, 0, -48, 0.7, "#7a4a2a");
  ctx.restore();
}
// a sung note (the repo's Pt(): a pale pink disc with a pink note), drawn as shapes
function drawNote(ctx, x, y, r) {
  ell(ctx, x, y, r, r); ctx.fillStyle = "#ffe3f1"; ctx.fill(); ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.strokeStyle = SC_INK; ctx.stroke();
  ell(ctx, x - r * 0.18, y + r * 0.32, r * 0.28, r * 0.2, -0.4); ctx.fillStyle = "#ff5fa8"; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + r * 0.06, y + r * 0.3); ctx.lineTo(x + r * 0.06, y - r * 0.5); ctx.quadraticCurveTo(x + r * 0.4, y - r * 0.3, x + r * 0.45, y - r * 0.05); ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.strokeStyle = "#ff5fa8"; ctx.lineCap = "round"; ctx.stroke();
}
