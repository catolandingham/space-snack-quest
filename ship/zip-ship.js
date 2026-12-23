/**
 * Zip's pretzel ship: the ONE drawing of it (pretzel orange hull, red tail fin, sky-blue cockpit, the pretzel on a cream
 * plate). Loaded by the pump bell (pieces/pumpbell.html), the boarding (pieces/zip-ride.html), ride 2 (leg2.html) and
 * ride 3 (leg3.html). Do not copy it into a page: change it here and every page changes.
 *
 * drawZipShip(ctx, x, y, k, o): side-on, nose to the right; (x, y) is the middle of the hull (150 x 100 units); k = scale.
 * ZIP_SHIP gives the places on it that pages need, in its own units from the middle of the hull.
 */
(function () {
  const ZS_INK = "#1e2430";
  function zsBox(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function zsFill(ctx, fill, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = ZS_INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
  }
  function zsOval(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2); }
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
      ctx.beginPath(); ctx.moveTo(-74, -26); ctx.lineTo(-80 - f, 0); ctx.lineTo(-74, 26); ctx.closePath(); zsFill(ctx, "#f2a65a", lw(4));
      ctx.beginPath(); ctx.moveTo(-74, -13); ctx.lineTo(-80 - f * 0.55, 0); ctx.lineTo(-74, 13); ctx.closePath(); ctx.fillStyle = "#ffe9c9"; ctx.fill();
    }
    if (o.belly > 0) for (const fx of [-42, 42]) { // PROPOSED: belly flames for lifting off and landing
      const f = o.belly * (46 + Math.sin(t * 44 + fx) * 8);
      ctx.beginPath(); ctx.moveTo(fx - 15, 48); ctx.lineTo(fx, 48 + f); ctx.lineTo(fx + 15, 48); ctx.closePath(); zsFill(ctx, "#f2a65a", lw(4));
    }
    if (o.legs > 0) for (const sx of [-1, 1]) { // PROPOSED: two little landing legs
      const L2 = 30 * o.legs;
      ctx.beginPath(); ctx.moveTo(sx * 46, 44); ctx.lineTo(sx * (54 + 12 * o.legs), 44 + L2); ctx.lineWidth = lw(7); ctx.strokeStyle = ZS_INK; ctx.lineCap = "round"; ctx.stroke();
      ctx.lineWidth = lw(3.5); ctx.strokeStyle = "#b5bcc8"; ctx.stroke();
      zsBox(ctx, sx * (54 + 12 * o.legs) - 13, 40 + L2, 26, 9, 4); zsFill(ctx, "#b5bcc8", lw(3));
    }
    if (o.ramp > 0) { // the repo's ramp (m6: a brown trapezoid from the ship down to the pad), folding up as it goes
      const rl = 125 * o.ramp;
      ctx.beginPath(); ctx.moveTo(-6, 46); ctx.lineTo(42, 46); ctx.lineTo(52, 46 + rl); ctx.lineTo(-18, 46 + rl); ctx.closePath(); zsFill(ctx, "#c98a4b", lw(3));
    }
    // tail fin (PROPOSED), behind the hull
    ctx.beginPath(); ctx.moveTo(-70, -30); ctx.lineTo(-86, -74); ctx.lineTo(-48, -74); ctx.lineTo(-30, -40); ctx.closePath(); zsFill(ctx, "#e5533d", lw(4));
    // the hull: the repo's box, pretzel orange (the repo's is gold), with a rounder nose
    ctx.beginPath(); ctx.moveTo(-75 + 20, -50); ctx.lineTo(40, -50); ctx.quadraticCurveTo(84, -48, 84, 0); ctx.quadraticCurveTo(84, 48, 40, 50); ctx.lineTo(-55, 50); ctx.arcTo(-75, 50, -75, 30, 20); ctx.lineTo(-75, -30); ctx.arcTo(-75, -50, -55, -50, 20); ctx.closePath();
    zsFill(ctx, "#e39a4b", lw(4));
    zsBox(ctx, -68, 28, 140, 14, 7); ctx.fillStyle = "#c97f35"; ctx.fill(); // a darker belly stripe
    // cockpit window (PROPOSED): whoever flies it stays out of sight
    ctx.beginPath(); ctx.moveTo(40, -42); ctx.quadraticCurveTo(74, -38, 76, -8); ctx.lineTo(40, -8); ctx.closePath(); zsFill(ctx, "#8fdcff", lw(3));
    zsOval(ctx, 52, -28, 5, 4); ctx.fillStyle = "#c8ecff"; ctx.fill();
    // the repo's pretzel, on a cream plate
    zsOval(ctx, -36, -12, 26, 22); zsFill(ctx, "#fff3d6", lw(3));
    drawPretzel(ctx, -36, -12, 0.95, "#a8743a");
    if (o.door != null) { // PROPOSED: the door (it slides open at the Mars dock)
      zsBox(ctx, 2, -16, 30, 58, 6); zsFill(ctx, "#c97f35", lw(3));
      if (o.door > 0) { zsBox(ctx, 2, -16, 30 * o.door, 58, 6); ctx.fillStyle = "#28303a"; ctx.fill(); zsBox(ctx, 2, -16, 30, 58, 6); ctx.lineWidth = lw(3); ctx.strokeStyle = ZS_INK; ctx.stroke(); }
    }
    ctx.restore();
  }
  window.drawPretzel = drawPretzel;
  window.drawZipShip = drawZipShip;
  // left, top, right: the hull with its fin; feet: the bottom of its legs when they are down; door: the middle of the door's foot
  window.ZIP_SHIP = Object.freeze({ left: -88, right: 86, top: -76, bottom: 52, feet: 79, door: Object.freeze({ x: 17, y: 42 }) });
})();
