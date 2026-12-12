  function drawTakeoff(t) {
    // Leaving Phobos (no words): Chapter 3's landing pad (30-ch3.js m6) with Mars up in the sky. Zip's ship sits where the repo
    // parks it (gf = 600,250, its ramp down to Pe = 620,470). The ramp folds up, the ship shakes, lifts on its belly flames and
    // flies off up and to the right, toward Mars.
    const { W, H } = L, now = performance.now() / 1000, T = TUNING.takeoffSeconds;
    drawSky(W, H, now * 0.2, "#151a2c");
    const s = L.port ? W * 1.5 / 960 : Math.min(W / 960, H / 640);
    const ox = L.port ? W / 2 - 600 * s : (W - 960 * s) / 2, oy = L.port ? H * 0.62 - 380 * s : H - 640 * s;
    if (L.port) drawBandedPlanet(ctx, "mars", W * 0.62, H * 0.2, W * 0.15, 3); // (portrait framing PROPOSED: Mars up in the tall sky)
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
    if (!L.port) drawBandedPlanet(ctx, "mars", 560, 120, 70, Math.max(3, 1.6 / s)); // (m6: Ut("mars", 560, 120, 70))
    drawPhobosPad(ctx, s);
    const ramp = 1 - ease(clamp((st.t - 0.15) / 0.6, 0, 1));
    const shake = st.t > 0.6 && st.t < 1.3 ? Math.sin(st.t * 70) * 2.2 : 0;
    const go = clamp((st.t - 1.2) / (T - 1.2), 0, 1), up = ease(clamp(go / 0.35, 0, 1)), away = easeIn(clamp((go - 0.25) / 0.75, 0, 1));
    const sx = 585 + away * 700 + shake, sy = 296 - up * 110 - away * 560;
    if (st.t > 0.8 && go < 0.5) for (let i = 0; i < 6; i++) { const a = clamp((st.t - 0.8) / 1.2, 0, 1); ctx.fillStyle = "rgba(200,192,180," + (0.55 * (1 - go * 2)) + ")"; ell(ctx, 585 + (i - 2.5) * 30 * (1 + a), 372 - a * 10, 18 * (1 + a), 8 * (1 + a)); ctx.fill(); }
    if (away > 0) for (let i = 1; i < 5; i++) { ctx.fillStyle = "rgba(255,170,130," + (0.25 - i * 0.05) + ")"; ell(ctx, sx - 100 - i * 34, sy + i * 8, 14 * (5 - i) / 4 * 2, 14 * (5 - i) / 4 * 2); ctx.fill(); }
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.35 * away); ctx.translate(-sx, -sy);
    drawZipShip(ctx, sx, sy, 1, { ramp, belly: st.t > 0.8 && go < 0.6 ? 0.9 : 0, flame: away > 0 ? 0.5 + away : 0, legs: 1 - up, t: now });
    ctx.restore();
    ctx.restore();
    void t;
  }
  function drawLanding(arrived) {
    // Arriving at the Mars dock (no words): Chapter 4's first room by day (40-ch4.js P6). Zip's ship comes down on its belly flames
    // to the spot where P6 parks it (at the left), puts out its legs and settles. The last frame: the door open, Squatch (still in his
    // goat disguise) and Mops out on the dock, looking toward the gate, and the NEXT button. Chapter 4 opens right here ("Mars dock!").
    const { W, H } = L, now = performance.now() / 1000;
    const k = arrived ? 1 : clamp(st.t / TUNING.landingSeconds, 0, 1);
    ctx.fillStyle = "#c96a43"; ctx.fillRect(0, 0, W, H); // (P6's day sky; no stars by day)
    const s = L.port ? W * 2.0 / 960 : Math.min(W / 960, H / 640); // (portrait: closer in, from the left edge, so the ship and the two of them read on a phone)
    const ox = L.port ? 0 : (W - 960 * s) / 2, oy = L.port ? H * 0.74 - 600 * s : H - 640 * s;
    if (L.port) drawPhobos(ctx, W * 0.7, H * 0.17, W * 0.08, now); // PROPOSED: Phobos, small, up in the Mars sky (they just left it)
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
    if (!L.port) drawPhobos(ctx, 620, 110, 34, now);
    drawMarsDock(ctx, s);
    // the ship: hull middle (95, 340) puts its feet on the dock at y 410 (P6's box is 20,300 to 160,410)
    const land = ease(clamp(k / 0.78, 0, 1)), topY = -oy / s - 120;
    const shipX = lerp(360, 95, ease(clamp(k / 0.6, 0, 1))), shipY = lerp(topY, 340, land);
    const settle = k > 0.78 && !arrived ? Math.sin((k - 0.78) * 40) * 3 * (1 - k) : 0;
    const legs = clamp((k - 0.45) / 0.25, 0, 1);
    if (k > 0.72 && k < 1 && !arrived) for (let i = 0; i < 6; i++) { const a = (k - 0.72) / 0.28; ctx.fillStyle = "rgba(214,150,120," + (0.6 * (1 - a)) + ")"; ell(ctx, 95 + (i - 2.5) * 34 * (1 + a), 412 - a * 12, 20 * (1 + a), 9 * (1 + a)); ctx.fill(); }
    const door = arrived ? clamp(st.t / 0.4, 0, 1) : 0;
    drawZipShip(ctx, shipX, shipY + settle, 1, { flame: k < 0.55 ? 0.6 : 0, belly: k > 0.4 && k < 0.8 && !arrived ? 0.8 : 0, legs, door, t: now });
    if (arrived) { // PROPOSED: they step out onto the dock, looking toward the gate (Chapter 4 starts with them here)
      const a = clamp((st.t - 0.3) / 0.5, 0, 1);
      ctx.globalAlpha = a;
      drawSquatch(ctx, 270, 612, 114, "happy");
      drawMops(ctx, 400, 628, 118, "stand right");
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (arrived && st.t >= TUNING.nextButtonDelay) {
      const bw = 150, bh = 62, bx = W - bw - 16, by = H - bh - 16;
      button("next", bx, by, bw, bh, WORDS.next, finish, { px: 22, kind: "go" });
      drawCueButton("next");
    }
  }
