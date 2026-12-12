    // the route board (PROPOSED; the repo's route board says "NEXT STOP: PHOBOS (moon of Mars)" in Chapter 3's panel). Here it is
    // pictures only, too small for words: the gas stop, Phobos, Mars on a dotted line, and the ship's blip moving along it.
    const bd = L.board;
    rrPath(ctx, bd.x, bd.y, bd.w, bd.h, 12); fillStroke(ctx, "#cfd8e6", 4);
    rrPath(ctx, bd.x + 6, bd.y + 6, bd.w - 12, bd.h - 12, 8); fillStroke(ctx, "#1e2430", 2);
    {
      const ry = bd.y + bd.h * 0.55, x0 = bd.x + bd.w * 0.17, x1 = bd.x + bd.w * 0.52, x2 = bd.x + bd.w * 0.83, pr = Math.min(bd.h * 0.16, bd.w * 0.08);
      ctx.setLineDash([4, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = "#8fdcff"; ctx.beginPath(); ctx.moveTo(x0, ry); ctx.lineTo(x2, ry); ctx.stroke(); ctx.setLineDash([]);
      drawGasStop(ctx, x0, ry, pr * 0.9, t);
      drawPhobos(ctx, x1, ry, pr * 1.05, t);
      drawBandedPlanet(ctx, "mars", x2, ry, pr * 1.25, 2);
      const bx = lerp(x0 + pr, x1 - pr * 1.1, st.phase === "takeoff" ? 0 : clamp(st.trip / TUNING.cruiseMaxProgress, 0, 1)), blink = 0.55 + 0.45 * Math.sin(t * 4);
      ell(ctx, bx, ry - pr * 1.25, pr * 0.42, pr * 0.3); ctx.fillStyle = "rgba(223,228,234," + blink + ")"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#8fdcff"; ctx.stroke();
      // a little arrow over Phobos: the next stop (white, not gold: it is a picture, not a "go here")
      ctx.beginPath(); ctx.moveTo(x1 - pr * 0.5, ry - pr * 2.3); ctx.lineTo(x1 + pr * 0.5, ry - pr * 2.3); ctx.lineTo(x1, ry - pr * 1.6); ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill();
    }
    // the fuel gauge (PROPOSED): a dial whose needle sits in the green (a full tank), with a fuel drop over it. No words.
    const gg = L.gauge, gcx = gg.x + gg.w / 2, gcy = gg.y + gg.h * 0.62, gr = Math.min(gg.w * 0.4, gg.h * 0.34);
    rrPath(ctx, gg.x, gg.y, gg.w, gg.h, 10); fillStroke(ctx, "#cfd8e6", 4);
    ctx.beginPath(); ctx.arc(gcx, gcy, gr, Math.PI, 0); ctx.closePath(); fillStroke(ctx, "#ffffff", 3);
    ctx.lineWidth = gr * 0.22; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(gcx, gcy, gr * 0.78, Math.PI, Math.PI * 1.33); ctx.strokeStyle = "#e5533d"; ctx.stroke();
    ctx.beginPath(); ctx.arc(gcx, gcy, gr * 0.78, Math.PI * 1.67, Math.PI * 2); ctx.strokeStyle = "#2bc48a"; ctx.stroke();
    const na = Math.PI * 1.9 + Math.sin(t * 1.7) * 0.025;
    ctx.beginPath(); ctx.moveTo(gcx, gcy); ctx.lineTo(gcx + Math.cos(na) * gr * 0.86, gcy + Math.sin(na) * gr * 0.86); ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.stroke();
    ell(ctx, gcx, gcy, 4, 4); ctx.fillStyle = INK; ctx.fill();
    { const dx = gcx, dy = gg.y + gg.h * 0.17, dr = Math.min(gg.w, gg.h) * 0.1; // the fuel drop (the gas stop's sign picture)
      ctx.beginPath(); ctx.moveTo(dx, dy - dr * 1.4); ctx.quadraticCurveTo(dx + dr * 1.1, dy, dx, dy + dr); ctx.quadraticCurveTo(dx - dr * 1.1, dy, dx, dy - dr * 1.4); ctx.closePath(); fillStroke(ctx, "#59657d", 2.5); }
