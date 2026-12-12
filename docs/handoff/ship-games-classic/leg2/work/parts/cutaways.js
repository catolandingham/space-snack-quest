  function drawTakeoff(t) {
    // Leaving the gas stop (no words): the ride waits on its pedestal at Gloop's lot (20-ch2.js JA), shakes, lifts on its belly
    // flames and shoots off up and to the right. The pedestal and the FUEL box stay behind. Mars small and far, high up.
    const { W, H } = L, now = performance.now() / 1000, T = TUNING.takeoffSeconds;
    drawSky(W, H, now * 0.2, "#1e2430");
    drawBandedPlanet(ctx, "mars", W * 0.82, H * 0.14, Math.min(W, H) * 0.055, 2.5);
    const s = L.port ? W * 1.15 / 960 : Math.min(W / 960, H / 640);
    const ox = L.port ? W - 960 * s : (W - 960 * s) / 2, oy = L.port ? H * 0.74 - 370 * s : H - 640 * s;
    const fontFn = (txt, x, y, px, col, wt) => { if (px * s < 14) return; ctx.font = (wt || 800) + " " + px + "px system-ui, -apple-system, 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = col; ctx.fillText(txt, x, y); };
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
    drawGasLot(ctx, s, now, fontFn);
    drawRidePad(ctx, 820, 250, 1, "pedestal", now);
    const shake = st.t < 0.9 ? Math.sin(st.t * 70) * 2.2 * (st.t / 0.9) : 0;
    const go = clamp((st.t - 0.9) / (T - 0.9), 0, 1), up = ease(clamp(go / 0.35, 0, 1)), away = easeIn(clamp((go - 0.25) / 0.75, 0, 1));
    const sx = 820 + away * 900 + shake, sy = 250 - up * 110 - away * 520;
    if (st.t > 0.4 && go < 0.5) for (let i = 0; i < 6; i++) { const a = clamp((st.t - 0.4) / 1.2, 0, 1); ctx.fillStyle = "rgba(220,205,190," + (0.55 * (1 - go * 2)) + ")"; ell(ctx, 820 + (i - 2.5) * 34 * (1 + a), 372 - a * 10, 20 * (1 + a), 9 * (1 + a)); ctx.fill(); }
    if (away > 0) for (let i = 1; i < 5; i++) { ctx.fillStyle = "rgba(255,170,130," + (0.25 - i * 0.05) + ")"; ell(ctx, sx - 150 - i * 40, sy - 30 + i * 6, 16 * (5 - i) / 4 * 2, 16 * (5 - i) / 4 * 2); ctx.fill(); }
    drawRideShip(ctx, sx, sy, 1, { belly: st.t > 0.4 && go < 0.6 ? 0.9 : 0, flame: away > 0 ? 0.5 + away : 0, t: now });
    drawRidePad(ctx, 820, 250, 1, "fuel", now);
    ctx.restore();
    void t;
  }
  function drawLanding(arrived) {
    // Arriving on Phobos (no words): Chapter 3's landing pad (30-ch3.js m6) with Mars big in the sky. The ride comes down on its
    // belly flames, puts out its little legs and settles. The last frame: the door open, Squatch (still in his goat disguise) and
    // Mops out on the pad, looking at Mars, and the NEXT button.
    const { W, H } = L, now = performance.now() / 1000;
    const k = arrived ? 1 : clamp(st.t / TUNING.landingSeconds, 0, 1);
    drawSky(W, H, now * 0.2, "#151a2c");
    const s = L.port ? W * 1.7 / 960 : Math.min(W / 960, H / 640); // (portrait: closer in, so the ship and the two of them read on a phone)
    const ox = L.port ? W - 960 * s : (W - 960 * s) / 2, oy = L.port ? H * 0.72 - 560 * s : H - 640 * s;
    if (L.port) drawBandedPlanet(ctx, "mars", W * 0.42, H * 0.27, W * 0.17, 3); // (portrait framing PROPOSED: the tall sky gets Mars up in it)
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
    if (!L.port) drawBandedPlanet(ctx, "mars", 560, 120, 70, Math.max(3, 1.6 / s)); // (m6: Ut("mars", 560, 120, 70))
    drawPhobosPad(ctx, s);
    // the ship: C0 point (690, 378) puts its feet on the pad's landing ring
    const land = ease(clamp(k / 0.78, 0, 1)), topY = -oy / s - 160;
    const shipX = lerp(470, 690, ease(clamp(k / 0.6, 0, 1))), shipY = lerp(topY, 378, land);
    const settle = k > 0.78 && !arrived ? Math.sin((k - 0.78) * 40) * 3 * (1 - k) : 0;
    const legs = clamp((k - 0.45) / 0.25, 0, 1);
    if (k > 0.72 && k < 1 && !arrived) for (let i = 0; i < 6; i++) { const a = (k - 0.72) / 0.28; ctx.fillStyle = "rgba(200,192,180," + (0.6 * (1 - a)) + ")"; ell(ctx, 690 + (i - 2.5) * 40 * (1 + a), 448 - a * 14, 22 * (1 + a), 10 * (1 + a)); ctx.fill(); }
    const door = arrived ? clamp(st.t / 0.4, 0, 1) : 0;
    drawRideShip(ctx, shipX, shipY + settle, 1, { flame: k < 0.55 ? 0.6 : 0, belly: k > 0.4 && k < 0.8 && !arrived ? 0.8 : 0, legs, door, t: now });
    if (arrived) { // PROPOSED: they step out onto the pad (Chapter 3 starts with them here: "Phobos! Mars is RIGHT next door!")
      const a = clamp((st.t - 0.3) / 0.5, 0, 1);
      ctx.globalAlpha = a;
      drawMops(ctx, 882, 522, 118, "stand left");
      drawSquatch(ctx, 770, 566, 114, "happy");
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (arrived && st.t >= TUNING.nextButtonDelay) {
      const bw = 150, bh = 62, bx = W - bw - 16, by = H - bh - 16;
      button("next", bx, by, bw, bh, WORDS.next, finish, { px: 22, kind: "go" });
      drawCueButton("next");
    }
  }
