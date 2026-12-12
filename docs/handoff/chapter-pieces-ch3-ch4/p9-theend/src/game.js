/* =====================================================================
   THE END: the page. startPiece(canvas, { onEnd }) -> onEnd({ won, passed: true, points })
   Five wordless pictures (tap NEXT for each), THE END, a credits roll, then PLAY AGAIN / BACK TO THE STORY.
   ===================================================================== */
function startPiece(canvas, opts) {
  opts = opts || {};
  const onEnd = typeof opts.onEnd === "function" ? opts.onEnd : () => {};
  const ctx = canvas.getContext("2d");
  const audio = teMakeAudio(opts);
  let W = 0, H = 0, dpr = 1, L = null, ended = false, rafId = 0, lastReal = performance.now();
  let manual = !!opts.manualClock;
  // S.phase: "scene" (pictures 0..4) | "end" (THE END) | "credits" | "final" (the card)
  const S = { phase: "scene", i: 0, scroll: 0, paused: false, doneAt: 0, endAt: 0, finds: 0 };
  const U = { buttons: [], t: 0, sceneT: 0, st: [], card: false, press: null, waitSince: performance.now(), textMin: 99, yellow: [], nextMusic: 0, musicI: 0, drag: null, credits: null, taps: 0 };
  function newStates() { U.st = TE_SCENES.map((sc) => { const st = { ev: [] }; sc.init && sc.init(st); return st; }); }
  newStates();

  const FW = 400, FH = 520;
  function layout() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width || window.innerWidth); H = Math.max(200, r.height || window.innerHeight);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H * 1.05, o = { land };
    o.skip = { x: 10, y: H - 54, w: 0, h: 44 };
    ctx.save(); ctx.font = "800 15px " + SS_FONT; o.skip.w = Math.max(64, Math.ceil(ctx.measureText(WORDS.skip).width) + 36); ctx.restore();
    if (!land) {
      o.next = { x: (W - Math.min(240, W - 40)) / 2, y: o.skip.y - 10 - 58, w: Math.min(240, W - 40), h: 58 };
      o.dots = { cx: W / 2, cy: o.next.y - 20 };
      o.fa = { x: 0, y: 0, w: W, h: o.dots.cy - 16 };
    } else {
      const pw = Math.max(260, Math.min(360, W * 0.34)), nw = Math.min(220, pw - 40);
      o.next = { x: W - pw + (pw - nw) / 2, y: H / 2 - 10, w: nw, h: 58 };
      o.dots = { cx: W - pw / 2, cy: o.next.y - 34 };
      o.fa = { x: 0, y: 0, w: W - pw, h: H };
    }
    o.pause = { x: W - 10 - 96, y: H - 54, w: 96, h: 44 };
    o.cred = o.land ? { x: 0, y: 0, w: W, h: H - 62 } : { x: 0, y: 0, w: W, h: H - 62 };
    o.s = Math.min(o.fa.w / FW, o.fa.h / FH);
    o.ox = o.fa.x + (o.fa.w - FW * o.s) / 2; o.oy = o.fa.y + (o.fa.h - FH * o.s) / 2;
    L = o; U.credits = null;
  }
  const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const pulseT = () => { const d = performance.now() - U.waitSince; return d >= TUNING.pulseAfterMs ? (d - TUNING.pulseAfterMs) / 1000 + 0.001 : 0; };
  function font(px, w) { px = Math.max(TUNING.minTextPx, px); U.textMin = Math.min(U.textMin, px); ctx.font = (w || 800) + " " + px + "px " + SS_FONT; return px; }
  function btn(id, r, label, o) { U.buttons.push(Object.assign({ id }, r)); ssDrawBtn(ctx, r, label, Object.assign({ pressed: U.press === id }, o || {})); }

  /* ---------------- input ---------------- */
  const toLocal = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function down(e) {
    if (ended) return; e.preventDefault && e.preventDefault(); audio.init();
    const { x, y } = toLocal(e);
    const hit = U.buttons.find((b) => inR(b, x, y));
    if (hit) { U.press = hit.id; click(hit.id); return; }
    if (S.phase === "scene" && inR(L.fa, x, y)) stageTap((x - L.ox) / L.s, (y - L.oy) / L.s);
    if (S.phase === "credits" && TUNING.dragScroll) U.drag = { y, scroll: S.scroll, moved: 0 };
  }
  function move(e) { if (!U.drag) return; const { y } = toLocal(e); const d = U.drag.y - y; U.drag.moved = Math.max(U.drag.moved, Math.abs(d)); S.scroll = Math.max(-L.cred.h, Math.min(creditsEnd(), U.drag.scroll + d)); }
  function up() { U.press = null; U.drag = null; }
  function key(e) { /* no key moves anything on: Space and Enter never skip a card */ }
  function stageTap(wx, wy) {
    const sc = TE_SCENES[S.i], st = U.st[S.i]; let best = null, bd = 1e9;
    for (const h of sc.hot(U.sceneT, st)) { const d = Math.hypot(wx - h.x, wy - h.y); if (d <= h.r && d < bd) { bd = d; best = h; } }
    if (best) { sc.tap(best.id, st, wx, wy, U.sceneT); U.taps++; }
  }
  function click(id) {
    if (id === "skip") return finish({ won: false, passed: true, points: 0 });
    if (id === "next" && S.phase === "scene") { audio.tap(); if (S.i < TE_SCENES.length - 1) { S.i++; U.sceneT = 0; U.st[S.i] = freshState(S.i); } else { S.phase = "end"; S.endAt = U.t; U.sceneT = 0; audio.chime(); } U.waitSince = performance.now(); return; }
    if (id === "credits" && S.phase === "end") { audio.tap(); S.phase = "credits"; S.scroll = -L.cred.h * 0.9; S.paused = false; U.waitSince = performance.now(); return; }
    if (id === "pause" && S.phase === "credits") { S.paused = !S.paused; audio.tap(); return; }
    if (id === "again" && U.card) { audio.tap(); restart(); return; }
    if (id === "back" && U.card) return finish({ won: true, passed: true, points: TUNING.pointsForFinishing });
  }
  function freshState(i) { const st = { ev: [] }; TE_SCENES[i].init && TE_SCENES[i].init(st); return st; }
  function restart() { S.phase = "scene"; S.i = 0; S.scroll = 0; S.paused = false; U.card = false; U.sceneT = 0; newStates(); U.waitSince = performance.now(); }
  function finish(res) {
    if (ended) return; ended = true; cancelAnimationFrame(rafId);
    canvas.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("keydown", key); window.removeEventListener("resize", onResize);
    setTimeout(() => audio.close(), 400); onEnd(res);
  }
  const onResize = () => layout();
  canvas.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("keydown", key); window.addEventListener("resize", onResize);

  /* ---------------- credits layout ---------------- */
  function buildCredits() {
    const w = L.cred.w, items = [], maxW = Math.min(w - 36, 420); let y = 0;
    ctx.save();
    for (const c of CREDITS) {
      if (c.t === "gap") { y += 34; continue; }
      if (c.t === "title") { font(w < 420 ? 30 : 36, 900); const ls = ssWrap(ctx, c.text, maxW); items.push({ c, y, ls, px: w < 420 ? 30 : 36, h: ls.length * 44 }); y += ls.length * 44 + 10; }
      else if (c.t === "head") { font(20, 900); items.push({ c, y, ls: [c.text], px: 20, h: 30 }); y += 38; }
      else if (c.t === "cast") { const big = c.who === "guests" ? 150 : 128; items.push({ c, y, h: big + 56 }); y += big + 70; }
      else { const px = 16; font(px, 700); const ls = ssWrap(ctx, c.text, maxW); items.push({ c, y, ls, px, h: ls.length * 24 }); y += ls.length * 24 + 8; }
    }
    ctx.restore();
    U.credits = { items, total: y };
  }
  function creditsEnd() { if (!U.credits) buildCredits(); return Math.max(0, U.credits.total - L.cred.h * 0.62); }

  /* ---------------- the frame ---------------- */
  function handleEvents(st) {
    for (const ev of st.ev.splice(0)) {
      if (ev === "sing") audio.sing(U.taps); else if (ev === "heart") audio.heart(); else if (ev === "slip") audio.slip(); else if (ev === "thud") audio.thud(); else if (ev === "baa") audio.baa();
      else if (ev === "scribble") audio.scribble(); else if (ev === "pop") audio.pop(); else if (ev === "horn") audio.horn(); else if (ev === "chime") audio.chime(); else if (ev === "star") audio.star();
    }
  }
  function step(dt) {
    U.t += dt; U.sceneT += dt;
    handleEvents(U.st[S.i]);
    if (S.phase === "credits" && !S.paused && !U.drag) {
      if (!U.credits) buildCredits();
      S.scroll += TUNING.creditsSpeed * dt;
      const end = creditsEnd();
      if (S.scroll >= end) { S.scroll = end; if (!S.doneAt) S.doneAt = U.t; }
      if (S.doneAt && U.t - S.doneAt >= TUNING.finishCardAfter && !U.card) { U.card = true; S.phase = "final"; U.waitSince = performance.now(); audio.win(); }
    }
  }
  function scheduleMusic() {
    if (!audio.on) return;
    const beat = 60 / TUNING.musicBpm;
    while (U.nextMusic < U.t + 0.25) { if (U.nextMusic >= U.t - 0.05) audio.note(U.musicI, audio.now() + Math.max(0, U.nextMusic - U.t)); U.musicI++; U.nextMusic += beat; if (U.nextMusic < U.t - 1) U.nextMusic = U.t; }
  }
  function frame() {
    if (ended) return;
    const nowR = performance.now(); const dt = (nowR - lastReal) / 1000; lastReal = nowR;
    if (!manual && !document.hidden) step(Math.min(0.05, Math.max(0, dt)));
    if (!manual) scheduleMusic();
    draw(); rafId = requestAnimationFrame(frame);
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); U.buttons = []; U.yellow = [];
    ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, W, H);
    if (S.phase === "scene" || S.phase === "end") drawStage(S.phase === "end" ? 4 : S.i);
    else drawCredits();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (L.land && (S.phase === "scene" || S.phase === "end")) { ctx.fillStyle = "#1b2140"; ctx.fillRect(L.fa.w, 0, W - L.fa.w, H); }
    drawControls();
    if (U.card) drawCard();
    else { const r = { x: L.skip.x, y: L.skip.y, w: L.skip.w, h: L.skip.h }; ssDrawSkip(ctx, r, WORDS.skip); U.buttons.push(Object.assign({ id: "skip" }, r)); U.textMin = Math.min(U.textMin, 14); }
  }
  function drawStage(i) {
    ctx.save(); ctx.beginPath(); ctx.rect(L.fa.x, L.fa.y, L.fa.w, L.fa.h); ctx.clip();
    ctx.setTransform(dpr * L.s, 0, 0, dpr * L.s, dpr * L.ox, dpr * L.oy);
    const e = { T: (L.fa.y - L.oy) / L.s - 2, L: (L.fa.x - L.ox) / L.s, R: (L.fa.x + L.fa.w - L.ox) / L.s, B: Math.max(FH, (L.fa.y + L.fa.h - L.oy) / L.s) };
    const sc = TE_SCENES[i]; sc.draw(ctx, S.phase === "end" ? U.t : U.sceneT, U.st[i], e);
    ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.phase === "end") { // THE END, over the last picture
      ctx.save(); ctx.beginPath(); ctx.rect(L.fa.x, L.fa.y, L.fa.w, L.fa.h); ctx.clip(); ctx.fillStyle = "rgba(10,14,30,.5)"; ctx.fillRect(L.fa.x, L.fa.y, L.fa.w, L.fa.h);
      const px = Math.max(48, Math.min(96, L.fa.w * 0.2)); U.textMin = Math.min(U.textMin, px); ctx.font = "900 " + px + "px " + SS_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      const cx = L.fa.x + L.fa.w / 2, cy = L.fa.y + L.fa.h * 0.2; ctx.lineWidth = px * 0.16; ctx.strokeStyle = INK; ctx.strokeText(WORDS.theEnd, cx, cy); ctx.fillStyle = "#ffffff"; ctx.fillText(WORDS.theEnd, cx, cy); ctx.restore();
    }
  }
  function drawControls() {
    if (U.card) return;
    if (S.phase === "scene") {
      const p = pulseT(); if (p) ssPulseRing(ctx, L.next, p);
      btn("next", L.next, WORDS.next, { kind: "go", px: 22 }); U.textMin = Math.min(U.textMin, 22);
      const n = TE_SCENES.length, gap = 22, x0 = L.dots.cx - ((n - 1) * gap) / 2;
      for (let i = 0; i < n; i++) { ell(ctx, x0 + i * gap, L.dots.cy, i === S.i ? 7 : 5, i === S.i ? 7 : 5); ctx.fillStyle = i === S.i ? "#ffffff" : "#59657d"; ctx.fill(); }
    } else if (S.phase === "end") {
      const p = pulseT(); if (p) ssPulseRing(ctx, L.next, p);
      btn("credits", L.next, WORDS.credits, { kind: "go", px: 22 }); U.textMin = Math.min(U.textMin, 22);
    } else if (S.phase === "credits") {
      btn("pause", L.pause, S.paused ? WORDS.play : WORDS.pause, { px: 16 });
    }
  }
  function drawCredits() {
    if (!U.credits) buildCredits();
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0d1020"); g.addColorStop(1, "#1b2140"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) { const x = (i * 83.7) % W, y = (i * 61.3 + U.t * 6 * (1 + i % 3)) % H; ell(ctx, x, y, i % 7 === 0 ? 1.8 : 1.1, i % 7 === 0 ? 1.8 : 1.1); ctx.fillStyle = "rgba(255,255,255," + (0.35 + 0.5 * Math.sin(U.t + i)).toFixed(2) + ")"; ctx.fill(); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, L.cred.h + 4); ctx.clip();
    const cx = W / 2, top = L.cred.h * 0.0;
    for (const it of U.credits.items) {
      const y = it.y - S.scroll + top + L.cred.h * 0.0 + L.cred.h * 0.0; const yy = y + L.cred.h * 0.0;
      const sy = yy; if (sy > L.cred.h + 140 || sy + it.h < -140) continue;
      const c = it.c;
      if (c.t === "title") { font(it.px, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; it.ls.forEach((l, k) => { ctx.lineJoin = "round"; ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(l, cx, sy + 22 + k * 44); ctx.fillText(l, cx, sy + 22 + k * 44); }); }
      else if (c.t === "head") { font(20, 900); ctx.fillStyle = "#ff9bc4"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c.text, cx, sy + 15); }
      else if (c.t === "cast") drawCastItem(it, cx, sy);
      else { font(it.px, 700); ctx.fillStyle = c.t === "note" ? "#8a93a3" : "#dfe5ef"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; it.ls.forEach((l, k) => ctx.fillText(l, cx, sy + 12 + k * 24)); }
    }
    ctx.restore();
  }
  function drawCastItem(it, cx, sy) {
    const c = it.c, big = c.who === "guests" ? 150 : 128, fy = sy + big - 4;
    if (c.who === "squatch") teSq(ctx, cx, fy, "happy", 84);
    else if (c.who === "mops") drawMops(ctx, cx, fy, 84, "idle");
    else if (c.who === "mom") drawFamily(ctx, cx, fy, 92, "mom", "happy");
    else if (c.who === "dad") drawFamily(ctx, cx, fy, 100, "dad", "happy");
    else if (c.who === "zipship") { ctx.save(); ctx.translate(cx, sy + 60); drawZipShip(ctx, 0, 0, 0.62, { legs: 1, t: U.t }); ctx.restore(); }
    else { const ks = ["teal", "camera", "octopus", "backpack", "stilt", "robot"], gap = Math.min(58, (W - 30) / 6); ks.forEach((k, i) => drawGuest(ctx, k, cx + (i - 2.5) * gap, fy, TUNING.guestHeights[k] * 0.8, Math.sin(U.t * 2.4 + i) * 0.05, Math.max(0, Math.sin(U.t * 4 + i)) * 3, false)); }
    font(18, 800); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c.text, cx, sy + big + 10);
    if (c.role) { font(15, 700); ctx.fillStyle = "#dfe5ef"; ctx.fillText(c.role, cx, sy + big + 32); }
  }
  function drawCard() {
    ctx.save();
    ctx.fillStyle = "rgba(10,14,30,0.66)"; ctx.fillRect(0, 0, W, H);
    const cw = Math.min(W - 24, 440), ch = Math.min(H - 24, 470), cx = (W - cw) / 2, cy = Math.max(12, (H - ch) / 2), sc = Math.min(1, cw / 440);
    ssRR(ctx, cx, cy, cw, ch, 22); ctx.fillStyle = "#1e2430"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    font(SS_ENDTITLE, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.finishTitle, W / 2, cy + 34);
    const my = cy + Math.min(ch * 0.6, 290);
    drawFamily(ctx, W / 2 - 128 * sc, my, 112 * sc, "mom", "happy"); drawFamily(ctx, W / 2 + 128 * sc, my, 122 * sc, "dad", "happy");
    teSq(ctx, W / 2 - 38 * sc, my, "cheer", 84 * sc); drawMops(ctx, W / 2 + 52 * sc, my, 84 * sc, "rear");
    for (let i = 0; i < 3; i++) drawHeart(ctx, W / 2 + (i - 1) * 40, cy + 62, 12, "#ff5fa8", "#ffffff");
    ssBubble(ctx, { text: WORDS.finishMops, who: "mops", head: { x0: W / 2 + 52 * sc - 22, y0: my - 110 * sc, x1: W / 2 + 52 * sc + 6, y1: my - 76 * sc }, W, H, px: 18, maxW: cw - 60, minX: cx + 10, maxX: cx + cw - 10, minY: cy + 108 });
    U.textMin = Math.min(U.textMin, 18);
    const bw = Math.min(cw - 40, 300), bh = 52, bx = (W - bw) / 2;
    const again = { x: bx, y: cy + ch - 2 * bh - 34, w: bw, h: bh }, back = { x: bx, y: cy + ch - bh - 20, w: bw, h: bh };
    const p = pulseT(); if (p) ssPulseRing(ctx, again, p);
    btn("again", again, WORDS.playAgain, { kind: "go", px: 20 }); btn("back", back, WORDS.backToStory, { px: 18 });
    U.textMin = Math.min(U.textMin, 18);
    ctx.restore();
  }

  layout(); rafId = requestAnimationFrame(frame);
  const api = {
    S, U, get L() { return L; }, get ended() { return ended; },
    step(dt, n) { for (let i = 0; i < (n || 1); i++) step(dt); draw(); },
    fast(dt, n) { for (let i = 0; i < (n || 1); i++) step(dt); },
    manual(on) { manual = !!on; }, click, stageTap, creditsEnd,
  };
  canvas.__te = api; window.__te = api;
  return api;
}
