/* ---- Leg 2 scenery (Dec 10) ----
   - The ride: the ship that waits on its pedestal at Gloop's Gas & Grub in Chapter 2 (20-ch2.js function JA, at C0 = 820,250):
     a pale grey rounded hull (#dfe4ea, 260 x 120, corners 50), three round sky-blue portholes (#8fdcff), the grey pedestal
     (#b5bcc8) and the FUEL box with its light (green once the tank is full). This is the ship Mops fills up and they BOARD at
     the end of Chapter 2 ("Next stop: Phobos!" / "The board says Phobos. Then Mars."). Drawn as the repo draws it.
     PROPOSED (not in the repo): its flames, its door, its little landing legs, and the ship in flight.
   - Phobos from space: PROPOSED. The repo draws Phobos only as a plain dot on Zip's star map (30-ch3.js "starmap", #9c8f80) and
     from the ground (the pad, m6). Here: a lumpy grey moon in the pad's own ground colours (#8a8378, craters #766f65).
   - The Phobos landing pad: Chapter 3's first room (30-ch3.js function m6): sky #151a2c with white dots, Mars up high
     (Ut "mars" at 560,120, radius 70), grey ground #8a8378 from y 380 with a dark line, flat craters #766f65, the dark EDGE post
     at the left. Left out here: Zip's pretzel stand (Zip is first seen in Chapter 3; its sign is gold, and gold is only for
     "go here") and the tiny "EDGE" word (under 14 px). */
// The ride, in Chapter 2's own units (C0 is the hull's reference point; the hull centre is C0.y - 30). k = scale.
// o: { flame (0..1, back flame), belly (0..1), legs (0..1), door (0..1 open; leave out for no door), t }
function drawRideShip(ctx, x, y, k, o) {
  o = o || {}; const t = o.t || 0;
  const lw = (w) => Math.max(w, 1.6 / k);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); // origin = C0
  if (o.flame > 0) { // PROPOSED: a flame from the back (left end), orange and cream, never gold
    const f = o.flame * (90 + Math.sin(t * 40) * 12);
    ctx.beginPath(); ctx.moveTo(-126, -60); ctx.lineTo(-130 - f, -30); ctx.lineTo(-126, 0); ctx.closePath(); fillStroke(ctx, "#f2a65a", lw(4));
    ctx.beginPath(); ctx.moveTo(-126, -46); ctx.lineTo(-130 - f * 0.55, -30); ctx.lineTo(-126, -14); ctx.closePath(); ctx.fillStyle = "#ffe9c9"; ctx.fill();
  }
  if (o.belly > 0) for (const fx of [-70, 70]) { // PROPOSED: belly flames for lifting off and landing
    const f = o.belly * (54 + Math.sin(t * 44 + fx) * 9);
    ctx.beginPath(); ctx.moveTo(fx - 20, 28); ctx.lineTo(fx, 28 + f); ctx.lineTo(fx + 20, 28); ctx.closePath(); fillStroke(ctx, "#f2a65a", lw(4));
  }
  if (o.legs > 0) for (const sx of [-1, 1]) { // PROPOSED: two little landing legs
    const L2 = 46 * o.legs;
    ctx.beginPath(); ctx.moveTo(sx * 70, 20); ctx.lineTo(sx * (84 + 20 * o.legs), 20 + L2); ctx.lineWidth = lw(7); ctx.strokeStyle = SC_INK; ctx.lineCap = "round"; ctx.stroke();
    ctx.lineWidth = lw(3.5); ctx.strokeStyle = "#b5bcc8"; ctx.stroke();
    rrPath(ctx, sx * (84 + 20 * o.legs) - 16, 16 + L2, 32, 10, 4); fillStroke(ctx, "#b5bcc8", lw(3));
  }
  rrPath(ctx, -130, -90, 260, 120, 50); fillStroke(ctx, "#dfe4ea", lw(5)); // JA's hull
  for (const A of [-60, 0, 60]) { ctx.beginPath(); ctx.arc(A, -40, 14, 0, Math.PI * 2); fillStroke(ctx, "#8fdcff", lw(3)); }
  if (o.door != null) { // PROPOSED: the door under the middle porthole (it slides open on Phobos)
    rrPath(ctx, -20, -18, 40, 46, 6); fillStroke(ctx, "#b5bcc8", lw(3));
    if (o.door > 0) { rrPath(ctx, -20, -18, 40 * o.door, 46, 6); ctx.fillStyle = "#28303a"; ctx.fill(); rrPath(ctx, -20, -18, 40, 46, 6); ctx.lineWidth = lw(3); ctx.strokeStyle = SC_INK; ctx.stroke(); }
  }
  ctx.restore();
}
// The lot's part of it (JA): the pedestal the ship sits on, and the FUEL box (its 10 px "FUEL" word is too small to show; the light
// is green once the tank is full, as in the repo). part: "pedestal" (drawn before the ship) or "fuel" (drawn after it).
function drawRidePad(ctx, x, y, k, part, t) {
  const lw = (w) => Math.max(w, 1.6 / k);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (part === "pedestal") { ctx.beginPath(); ctx.moveTo(-34, 30); ctx.lineTo(34, 30); ctx.lineTo(50, 130); ctx.lineTo(-50, 130); ctx.closePath(); fillStroke(ctx, "#b5bcc8", lw(3)); }
  else { rrPath(ctx, -136, -6, 32, 32, 6); fillStroke(ctx, "#59657d", lw(3)); rrPath(ctx, -130, 2, 20, 16, 2); fillStroke(ctx, "#2bc48a", lw(2)); }
  ctx.restore(); void t;
}
// Phobos from space (PROPOSED): a lumpy potato moon in the pad's ground colours, with one big crater.
function drawPhobos(ctx, cx, cy, r, t) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.35);
  const lw = Math.max(1.5, r * 0.045), rnd = seeded(31);
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, kk = 1 + (i === 22 ? 0 : (rnd() - 0.5) * 0.14); const px = Math.cos(a) * r * kk, py = Math.sin(a) * r * 0.74 * kk; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fillStyle = "#8a8378"; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = SC_INK; ctx.lineJoin = "round"; ctx.stroke();
  // shade on the lower side
  ctx.save(); ctx.clip(); ell(ctx, r * 0.15, r * 0.55, r * 1.2, r * 0.45); ctx.fillStyle = "rgba(60,55,50,0.18)"; ctx.fill(); ctx.restore();
  // the big crater, and small ones
  ell(ctx, -r * 0.5, -r * 0.05, r * 0.26, r * 0.22); ctx.fillStyle = "#766f65"; ctx.fill(); ctx.lineWidth = Math.max(1, lw * 0.6); ctx.strokeStyle = "rgba(30,36,48,0.55)"; ctx.stroke();
  for (const [x, y, kk] of [[0.25, -0.3, 0.1], [0.5, 0.15, 0.08], [0.05, 0.35, 0.07], [-0.15, -0.42, 0.06], [0.7, -0.15, 0.05]]) { ell(ctx, x * r, y * r, kk * r, kk * r * 0.8); ctx.fillStyle = "#766f65"; ctx.fill(); }
  ctx.restore();
  void t;
}
// Chapter 3's landing pad (30-ch3.js m6), in its own 960 x 640 units: ground, line, craters, the EDGE post. Sky and Mars are drawn by the caller.
function drawPhobosPad(ctx, s) {
  const lw = (w) => Math.max(w, 1.6 / s);
  ctx.save();
  ctx.fillStyle = "#8a8378"; ctx.fillRect(-2000, 380, 4960, 2000);
  ctx.beginPath(); ctx.moveTo(-2000, 380); ctx.lineTo(2960, 380); ctx.lineWidth = lw(4); ctx.strokeStyle = SC_INK; ctx.stroke();
  for (let i = 0; i < 9; i++) { ell(ctx, 80 + i * 110, 610 - (i % 3) * 50, 24, 7); ctx.fillStyle = "#766f65"; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(20, 380); ctx.lineTo(20, 2000); ctx.lineWidth = lw(5); ctx.strokeStyle = "#59657d"; ctx.stroke();
  // PROPOSED: a landing ring painted on the pad where the ship sets down (white, never gold)
  ell(ctx, 690, 450, 120, 26); ctx.lineWidth = lw(4); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.stroke();
  ctx.restore();
}
