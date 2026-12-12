    // Zip's star map (PROPOSED; Zip gets his star map back in Chapter 3, and the repo's panel shows Phobos as a grey dot by Mars).
    // Pictures only, too small for words: Phobos, then Mars, on a dotted line, the ship's blip moving along it, a white arrow over Mars.
    const bd = L.board;
    rrPath(ctx, bd.x, bd.y, bd.w, bd.h, 12); fillStroke(ctx, "#cfd8e6", 4);
    rrPath(ctx, bd.x + 6, bd.y + 6, bd.w - 12, bd.h - 12, 8); fillStroke(ctx, "#1e2430", 2);
    {
      const ry = bd.y + bd.h * 0.58, x1 = bd.x + bd.w * 0.22, x2 = bd.x + bd.w * 0.74, pr = Math.min(bd.h * 0.17, bd.w * 0.085);
      ctx.fillStyle = "rgba(255,255,255,0.7)"; for (const [a, b2] of [[0.1, 0.25], [0.45, 0.2], [0.9, 0.3], [0.6, 0.85], [0.15, 0.85]]) { ell(ctx, bd.x + bd.w * a, bd.y + bd.h * b2, 1.3, 1.3); ctx.fill(); }
      ctx.setLineDash([4, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = "#8fdcff"; ctx.beginPath(); ctx.moveTo(x1, ry); ctx.lineTo(x2, ry); ctx.stroke(); ctx.setLineDash([]);
      drawPhobos(ctx, x1, ry, pr * 1.0, t);
      drawBandedPlanet(ctx, "mars", x2, ry, pr * 1.6, 2);
      const bx = lerp(x1 + pr, x2 - pr * 1.9, st.phase === "takeoff" ? 0 : clamp(st.trip / TUNING.cruiseMaxProgress, 0, 1)), blink = 0.55 + 0.45 * Math.sin(t * 4);
      ell(ctx, bx, ry - pr * 1.25, pr * 0.42, pr * 0.3); ctx.fillStyle = "rgba(227,154,75," + blink + ")"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#8fdcff"; ctx.stroke();
      // a little arrow over Mars: the last stop (white, not gold: it is a picture, not a "go here")
      ctx.beginPath(); ctx.moveTo(x2 - pr * 0.5, ry - pr * 2.75); ctx.lineTo(x2 + pr * 0.5, ry - pr * 2.75); ctx.lineTo(x2, ry - pr * 2.05); ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill();
    }
    // cargo straps on the back wall (PROPOSED: this is Zip's cargo hold)
    ctx.strokeStyle = "#8f7a58"; ctx.lineWidth = 5;
    for (const k of [0.36, 0.66]) { const xx = W * k; ctx.beginPath(); ctx.moveTo(xx, L.win.y + L.win.h + 16); ctx.lineTo(xx, L.floorTop - 16); ctx.stroke(); }
    // the pretzel barrel (Chapter 3's barrel, d6): a pretzel hops out when Squatch peeks in
    const br = L.barrel, bk = br.w / 80;
    drawBarrel(ctx, br.x + br.w / 2, br.y + br.h, bk);
    if (st.pop >= 0) { const a = st.pop / TUNING.pretzelPopSeconds, hop = Math.sin(Math.PI * clamp(a, 0, 1)); drawPretzel(ctx, br.x + br.w / 2, br.y + br.h - 92 * bk - hop * br.h * 0.75, 0.9 * bk, "#a8743a"); }
    // bench with two seat belts (PROPOSED: purple on Zip's ship)
    const b = L.bench;
    rrPath(ctx, b.x, b.y - b.h * 1.15, b.w, b.h * 0.85, 12); fillStroke(ctx, "#7c5cd6", 4);
    rrPath(ctx, b.x - 4, b.y - b.h * 0.5, b.w + 8, b.h * 0.7, 10); fillStroke(ctx, "#6346b8", 4);
    ctx.fillStyle = INK; ctx.fillRect(b.x + 12, b.y + b.h * 0.2, 8, b.h * 0.5); ctx.fillRect(b.x + b.w - 20, b.y + b.h * 0.2, 8, b.h * 0.5);
    ctx.strokeStyle = "#2b3448"; ctx.lineWidth = 4;
    for (const k of [0.3, 0.78]) { ctx.beginPath(); ctx.moveTo(b.x + b.w * k - 14, b.y - b.h * 1.0); ctx.lineTo(b.x + b.w * k - 14, b.y - b.h * 0.4); ctx.stroke(); }
  }
  function roverAwake() { const h = st.spot.t; return h >= 0 && h < TUNING.humSeconds * 0.8 ? 1 : 0; }
  function drawRoverThing() { // Chapter 3's rover, asleep on the floor of the hold, with little white "z" lines when it sleeps
    const r = spotRect(), k = r.w / 70, t = performance.now() / 1000, cx = r.x + r.w / 2, by = r.y + r.h;
    drawRover(ctx, cx, by, k, st.sq.nx < SPOT_NX ? -1 : 1, roverAwake(), t);
    if (!roverAwake()) { // sleeping: three small zigzags drifting up (white lines, no letters)
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1, zx = cx + 18 * k + ph * 16 * k + i * 4, zy = by - 70 * k - ph * 34 * k, zs = (5 + i * 1.5) * k;
        ctx.globalAlpha = Math.sin(Math.PI * ph); ctx.beginPath(); ctx.moveTo(zx - zs, zy - zs); ctx.lineTo(zx + zs, zy - zs); ctx.lineTo(zx - zs, zy + zs); ctx.lineTo(zx + zs, zy + zs); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawCharacters() {
    const list = [
      { y: fy(st.sq.ny), d: () => drawSquatch(ctx, fx(st.sq.nx), fy(st.sq.ny) - (st.phase === "seating" && st.sq.mood === "sit" ? L.bench.h * 0.4 : 0), L.cs, sqMood()) },
      { y: fy(st.mo.ny) + 0.1, d: () => drawMops(ctx, fx(st.mo.nx), fy(st.mo.ny) - (st.mo.mood === "sit" ? L.bench.h * 0.4 : 0), L.cs * 1.02, moMood()) },
      { y: fy(SPOT_NY) - 0.2, d: drawRoverThing },
    ];
    list.sort((a, b) => a.y - b.y).forEach((c) => c.d());
    // Squatch hums: notes rise from beside his head (the repo's sung-note picture, Pt)
    const h = st.spot.t;
    if (h >= 0.5) {
      const [hx, hy] = sqHead(), dir = st.sq.faceRover || 1;
      for (let i = 0; i < 3; i++) { const ph = ((h - 0.5) * 0.9 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * ph); drawNote(ctx, hx + dir * (L.cs * 0.3 + ph * L.cs * 0.25) + Math.sin(ph * 9 + i) * 6, hy - ph * L.cs * 0.55, L.cs * 0.1); ctx.restore(); }
    }
  }
