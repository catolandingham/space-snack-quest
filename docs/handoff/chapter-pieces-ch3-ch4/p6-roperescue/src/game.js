/* =====================================================================
   ROPE RESCUE: the page. startPiece(canvas, { onEnd }) -> onEnd({ won, passed: true, points })
   Mops has floated up off Phobos in the low gravity. Squatch bounds to a rope, then touches the screen where he wants to go:
   the rope swings and climbs toward the finger. LET GO sends him floating; grab another rope, or Mops.
   ===================================================================== */
function startPiece(canvas, opts) {
  opts = opts || {};
  const onEnd = typeof opts.onEnd === "function" ? opts.onEnd : () => {};
  const ctx = canvas.getContext("2d");
  const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rnd = window.SSQ_SEED != null ? seeded(window.SSQ_SEED) : Math.random;
  const audio = rrMakeAudio(opts);
  let core = rrMakeCore(TUNING, rnd);
  let W = 0, H = 0, dpr = 1, L = null, ended = false, rafId = 0, lastReal = performance.now(), frameReal = lastReal;
  let manual = !!opts.manualClock, autoKid = null;
  const U = { buttons: [], bubble: null, queue: [], waitSince: performance.now(), card: null, cardAt: 0, press: null, hearts: [], bits: [], rings: [],
    shake: 0, flash: 0, flashCol: "", textMin: 99, yellow: [], t: 0, finger: null, keys: { l: 0, r: 0, u: 0, d: 0 }, ropeT: 0, heartAt: 0, goneBleat: false, winScene: null, stars: [] };
  for (let i = 0; i < 70; i++) U.stars.push([rnd() * 1000 - 300, rnd() * 900 - 330, 0.8 + rnd() * 1.4]);
  const HANDK = 0.53;                           // hands are this fraction of his drawn height above his feet
  const SQ = 54, MOPS = TUNING.mops.size;
  const FOOT = 10; // PHYSICS (Dec 10 round 3): the ground the characters stand on is drawn 10 units in FRONT of the wall line the cart and ship sit on, so nobody looks like they float at the edge or sink into a prop; the rope physics is unchanged

  /* ---------------- layout ---------------- */
  function layout() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width || window.innerWidth); H = Math.max(200, r.height || window.innerHeight);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H * 1.05, o = { land };
    const stripH = land ? 0 : 76;
    o.fa = { x: 0, y: 0, w: W, h: H - stripH };
    o.s = land ? H / RR_FIELD.h : Math.min(o.fa.w / RR_FIELD.w, o.fa.h / RR_FIELD.h);
    o.ox = o.fa.x + (o.fa.w - RR_FIELD.w * o.s) / 2;
    o.oy = land ? 0 : o.fa.y + o.fa.h - RR_FIELD.h * o.s;       // the ground sits on the bottom strip
    o.skip = { x: 10, y: H - 54, w: 0, h: 44 };
    const bw = Math.min(190, W * 0.5), bh = land ? 64 : 58;
    o.main = { x: W - 12 - bw, y: land ? H - 12 - bh : H - stripH + (stripH - bh) / 2, w: bw, h: bh };   // GO / LET GO
    o.strip = { x: 0, y: H - stripH, w: W, h: stripH };
    const gx = land ? Math.min(W - 40, o.ox + RR_FIELD.w * o.s + 34) : W - 28;
    o.gauge = { x: gx - 7, y: Math.max(54, o.fa.y + (land ? 56 : o.oy * 0.5 + 38)), w: 14, h: Math.min(o.fa.h * 0.46, 360) };
    ctx.save(); ctx.font = "800 15px " + SS_FONT; o.skip.w = Math.max(64, Math.ceil(ctx.measureText(WORDS.skip).width) + 36); ctx.restore();
    L = o; GO_CACHE.clear();
  }
  const sx = (x) => L.ox + x * L.s, sy = (y) => L.oy + y * L.s;
  const wx = (x) => (x - L.ox) / L.s, wy = (y) => (y - L.oy) / L.s;
  function font(px, w) { px = Math.max(TUNING.minTextPx, px); U.textMin = Math.min(U.textMin, px); ctx.font = (w || 800) + " " + px + "px " + SS_FONT; return px; }
  function btn(id, r, label, o) { U.buttons.push(Object.assign({ id }, r)); ssDrawBtn(ctx, r, label, Object.assign({ pressed: U.press === id }, o || {})); }
  const pulseT = () => { const d = performance.now() - U.waitSince; return d >= TUNING.pulseAfterMs ? (d - TUNING.pulseAfterMs) / 1000 + 0.001 : 0; };
  const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  /* ---------------- talk: one bubble at a time ---------------- */
  function say(who, text, dur, hold) { U.bubble = { who, text, until: hold ? 1e12 : U.t + (dur || TUNING.barkSeconds) }; }
  const handsOf = () => { const S = core.S; return { x: S.sq.x, y: S.sq.y }; };
  function headBox(who) {
    const S = core.S;
    if (who === "mops") { const m = mopsDraw(); return { x0: sx(m.x - 12), y0: sy(m.y - 34), x1: sx(m.x + 12), y1: sy(m.y - 14) }; }
    const h = squatchHead(); return { x0: sx(h.x - 12), y0: sy(h.y - 8), x1: sx(h.x + 12), y1: sy(h.y + 12) };
  }
  function squatchHead() { // where his head is, in field units (his hands are about at his head height when he holds a rope)
    const S = core.S, q = S.sq;
    if (S.phase === "won" && U.winScene) { const w = U.winScene; return { x: w.sqx, y: w.sqy - SQ * 0.82 }; }
    if (q.mode === "ground") return { x: q.x, y: RR_GROUND + FOOT - SQ * 0.82 };
    return { x: q.x, y: q.y - 6 };
  }
  function mopsDraw() { // where Mops is drawn (his middle), in field units
    const S = core.S;
    if (S.phase === "won" && U.winScene) { const w = U.winScene; return { x: w.mx, y: w.my }; }
    return { x: S.mops.x, y: S.mops.y };
  }

  /* ---------------- input ---------------- */
  function toLocal(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function nearestRope(fx) { let best = 0, bd = 1e9; core.ropes.forEach((r) => { const d = Math.abs(core.ropeTip(r).x - fx); if (d < bd) { bd = d; best = r.i; } }); return best; }
  function doLeap(i) { if (core.leap(i)) { audio.leap(); return true; } return false; }
  function doLetGo() { if (core.letGo()) { U.ropeT = 99; return true; } return false; }
  function down(e) {
    if (ended) return;
    e.preventDefault && e.preventDefault();
    audio.init();
    const { x, y } = toLocal(e);
    const hit = U.buttons.find((b) => inR(b, x, y));
    if (hit) { U.press = hit.id; U.pressAt = performance.now(); click(hit.id); return; }
    if (core.S.phase === "play" && !U.card && !inR(L.strip, x, y)) {
      const fx = wx(x), fy = wy(y);
      if (core.S.sq.mode === "ground") { doLeap(nearestRope(fx)); }
      U.finger = { id: e.pointerId, fx, fy };
    }
  }
  function move(e) { if (!U.finger || e.pointerId !== U.finger.id) return; const { x, y } = toLocal(e); U.finger.fx = wx(x); U.finger.fy = wy(y); }
  function up(e) { U.press = null; if (U.finger && e && e.pointerId === U.finger.id) U.finger = null; }
  const KEYS = { ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r", ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d" };
  function keydown(e) {
    if (ended || U.card) return;               // the end card never takes a key (Space and Enter do not skip it)
    if (core.S.phase !== "play") return;
    const k = KEYS[e.key];
    if (k) { e.preventDefault(); audio.init(); U.keys[k] = 1; if (core.S.sq.mode === "ground") doLeap(nearestRope(k === "l" ? 0 : k === "r" ? 9999 : core.S.mops.x)); }
    else if (e.key === " " && !e.repeat) { e.preventDefault(); audio.init(); doLetGo(); }
  }
  function keyup(e) { const k = KEYS[e.key]; if (k) U.keys[k] = 0; }
  function click(id) {
    if (id === "skip") return finish({ won: false, passed: true, points: 0 });
    if (id === "go" && core.S.phase === "intro") { audio.tap(); U.bubble = null; core.start(); U.waitSince = performance.now(); say("sq", WORDS.squatchStart, 1.6); return; }
    if (id === "letgo") { doLetGo(); return; }
    if (id === "again" && U.card) { audio.tap(); restart(); return; }
    if (id === "back" && U.card) { const S = core.S; return finish({ won: S.phase === "won", passed: true, points: Math.max(0, Math.round(S.points)) }); }
  }
  function restart() {
    core = rrMakeCore(TUNING, rnd); U.card = null; U.bubble = null; U.queue = []; U.hearts = []; U.bits = []; U.rings = []; U.flash = 0; U.shake = 0; U.winScene = null; U.finger = null; U.ropeT = 0; U.goneBleat = false;
    if (autoKid) { const prof = autoKid.prof; autoKid = rrMakeKid(core, TUNING, rnd, prof, { leap: doLeap, letGo: doLetGo }); autoKid.prof = prof; }
    core.start(); U.waitSince = performance.now(); say("sq", WORDS.squatchStart, 1.6);
  }
  function finish(res) {
    if (ended) return; ended = true;
    cancelAnimationFrame(rafId);
    canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
    window.removeEventListener("keydown", keydown); window.removeEventListener("keyup", keyup); window.removeEventListener("resize", onResize);
    setTimeout(() => audio.close(), 400);
    onEnd(res);
  }
  const onResize = () => layout();
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  window.addEventListener("keydown", keydown); window.addEventListener("keyup", keyup); window.addEventListener("resize", onResize);

  /* ---------------- what the rules just did: sound, words, bits ---------------- */
  function burst(x, y, n, cols, spd, life) { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, v = (0.4 + rnd() * 0.6) * (spd || 60); U.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, t: U.t, life: life || 0.6, c: cols[i % cols.length], r: 1.8 + rnd() * 2 }); } }
  function handle(ev) {
    const S = core.S;
    switch (ev.type) {
      case "grab": audio.grab(ev.speed); U.rings.push({ x: S.sq.x, y: S.sq.y, t: U.t }); U.ropeT = Math.min(U.ropeT, 0.0001); break;
      case "release": audio.release(ev.speed); break;
      case "leap": break;
      case "land": audio.land(ev.speed); burst(S.sq.x, RR_GROUND + FOOT - 2, 7, ["#c9c2b6", "#ffffff"], 50, 0.7); if (ev.speed > 160) U.shake = 0.25; break;
      case "bonk": audio.bonk(); U.shake = 0.25; break;
      case "hop": U.bits.push({ text: "+" + TUNING.pointsHop, x: S.sq.x, y: S.sq.y - 30, t: U.t, life: 0.9, txt: true }); break;
      case "seen": audio.heart(); break;
      case "win": audio.win(); U.flash = 0.8; U.flashCol = "255,255,255"; burst(S.mops.x, S.mops.y, 14, ["#ffffff", "#2bc48a", "#8fdcff"], 120, 0.9);
        U.winScene = { x0: S.sq.x, y0: S.sq.y, mx0: S.mops.x, my0: S.mops.y, sqx: S.sq.x, sqy: S.sq.y + SQ * HANDK, mx: S.mops.x, my: S.mops.y, p: 0, landed: false };
        U.queue.push({ at: U.t + 1.9, who: "sq", text: WORDS.squatchWin, dur: TUNING.winLineSeconds }, { at: U.t + 1.9 + TUNING.winLineSeconds, who: "mops", text: WORDS.mopsWin, dur: TUNING.winLineSeconds });
        if (ev.fly) U.bits.push({ text: WORDS.leapCatch, x: S.sq.x, y: S.sq.y - 74, t: U.t, life: 1.4, txt: true });
        break;
      case "lose": audio.lose(); say("mops", WORDS.mopsLose, 2); audio.bleat(); break;
    }
  }

  /* ---------------- the frame ---------------- */
  function applyInput() {
    const S = core.S;
    if (S.phase !== "play") { core.setKeys(0, 0); return; }
    const K = U.keys;
    if (K.l || K.r || K.u || K.d) { core.setKeys(K.r - K.l, K.u - K.d); return; }
    if (U.finger) core.setFinger(U.finger.fx, U.finger.fy); else core.setKeys(0, 0);
  }
  let lastTh = 0, lastClimbSnd = 0;
  function step(dt) {
    U.t += dt;
    if (autoKid) autoKid(dt);
    else applyInput();
    core.update(dt);
    for (const ev of core.S.events.splice(0)) handle(ev);
    const S = core.S, q = S.sq;
    if (q.mode === "rope") {
      U.ropeT += dt;
      if (Math.sign(q.th) !== Math.sign(lastTh) && Math.abs(q.om) > 0.22) audio.swish(Math.abs(q.om * q.r));
      if (Math.abs(q.om) > 0.9) audio.creak();
      if (S.in.dy > 0.4 && U.t - lastClimbSnd > 0.16) { lastClimbSnd = U.t; audio.climb(); }
    }
    lastTh = q.th;
    // hearts when Mops sees him
    if (S.mops.sees && S.phase === "play" && U.t - U.heartAt > 0.4) { U.heartAt = U.t; U.hearts.push({ x: S.mops.x + (rnd() - 0.5) * 30, y: S.mops.y - 34, t: U.t }); }
    U.hearts = U.hearts.filter((h) => U.t - h.t < 1.4);
    U.bits = U.bits.filter((b) => U.t - b.t < b.life); U.rings = U.rings.filter((r) => U.t - r.t < 0.5);
    for (const b of U.bits) if (!b.txt) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 90 * dt; }
    // the win scene: both float down together, then stand
    if (U.winScene) { const w = U.winScene; w.p = Math.min(1, w.p + dt / 1.6); const e = w.p * w.p * (3 - 2 * w.p);
      const gx = Math.max(118, Math.min(236, w.x0)); /* round 3: land between the cart and the ship, never on them */ w.sqx = w.x0 + (gx - w.x0) * e; w.sqy = (w.y0 + SQ * HANDK) + (RR_GROUND + FOOT - (w.y0 + SQ * HANDK)) * e;
      w.mx = w.mx0 + (gx + 46 - w.mx0) * e; w.my = w.my0 + ((RR_GROUND + FOOT - 31) - w.my0) * e;
      if (w.p >= 1 && !w.landed) { w.landed = true; audio.land(60); burst(w.sqx, RR_GROUND + FOOT - 2, 8, ["#c9c2b6", "#ffffff"], 50, 0.7); } }
    if (U.bubble && U.t > U.bubble.until) U.bubble = null;
    if (U.queue.length && U.t >= U.queue[0].at) { const qq = U.queue.shift(); say(qq.who, qq.text, qq.dur); }
    if ((S.phase === "won" || S.phase === "lost") && !U.card && S.t - S.endAt >= (S.phase === "won" ? TUNING.winCardAfter : TUNING.loseCardAfter)) {
      U.card = S.phase; U.cardAt = U.t; U.waitSince = performance.now(); U.bubble = null; U.queue = [];
    }
    U.flash = Math.max(0, U.flash - dt * 1.5); U.shake = Math.max(0, U.shake - dt);
  }
  function frame() {
    if (ended) return;
    const nowR = performance.now(); let dt = (nowR - lastReal) / 1000; lastReal = nowR;
    if (!manual && !document.hidden) step(Math.min(0.05, Math.max(0, dt)));
    frameReal = nowR;
    draw();
    rafId = requestAnimationFrame(frame);
  }

  /* ---------------- drawing ---------------- */
  function worldT() { const k = L.s, sh = U.shake > 0 ? Math.sin(U.t * 70) * 4 * U.shake : 0; ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (L.ox + sh), dpr * L.oy); }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    U.buttons = []; U.yellow = [];
    drawField();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBubble();
    drawGauge();
    drawHint();
    drawMainButtons();
    if (U.card) drawCard();
    else { const r = { x: L.skip.x, y: L.skip.y, w: L.skip.w, h: L.skip.h }; ssDrawSkip(ctx, r, WORDS.skip); U.buttons.push(Object.assign({ id: "skip" }, r)); U.textMin = Math.min(U.textMin, 14); }
    if (U.flash > 0) { ctx.fillStyle = "rgba(" + U.flashCol + "," + (0.35 * U.flash).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
  }
  function drawField() {
    const S = core.S, q = S.sq, t = U.t;
    ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, W, H);
    worldT();
    const x0 = (0 - L.ox) / L.s - 4, x1 = (W - L.ox) / L.s + 4, yTop = -L.oy / L.s - 4, yBot = (H - L.oy) / L.s + 4;
    // stars
    ctx.fillStyle = "#ffffff"; for (const [a, b, r] of U.stars) { const x = x0 + ((a + 300) / 1000) * (x1 - x0), y = yTop + ((b + 330) / 900) * (RR_GROUND - yTop - 20); ell(ctx, x, y, r, r); ctx.fill(); }
    // Mars, big in the sky (the repo draws it banded; drawBandedPlanet is the title screen's)
    drawBandedPlanet(ctx, "mars", 304, 112, 46, 3);
    drawPadGround(ctx, x0, x1, yBot);
    drawCart(ctx, 52, RR_GROUND - 2);
    drawZipShip(ctx, 332, RR_GROUND - 36, 0.46, { legs: 1, t });
    drawGantry(ctx, core.ropes.map((r) => r.ax), TUNING.railY);
    // Mops's eyes (under everyone)
    drawMopsCone();
    // the yellow "go here": the end of the rope to bound to
    const hintRope = S.phase === "intro" || (S.phase === "play" && q.mode === "ground") ? bestRope() : -1;
    // ropes
    for (const r of core.ropes) drawRope(ctx, r, q.mode === "rope" && q.rope === r.i, t);
    if (hintRope >= 0) drawGoHere(hintRope);
    // the dotted path he would fly if he let go now
    drawPreview();
    // Mops, then Squatch
    drawMopsFigure(); drawSquatchFigure();
    // hearts, bits, rings
    for (const h of U.hearts) { const k = (U.t - h.t) / 1.4; drawHeart(ctx, h.x + Math.sin(k * 8) * 4, h.y - k * 44, 1.1 + 0.3 * (1 - k), 1 - k * k); }
    for (const b of U.bits) { const k = (U.t - b.t) / b.life; if (b.txt) { ctx.globalAlpha = 1 - k; fieldText(b.text, b.x, b.y - k * 26, 17, "#ffffff"); ctx.globalAlpha = 1; } else { ctx.globalAlpha = 1 - k; ell(ctx, b.x, b.y, b.r, b.r); ctx.fillStyle = b.c; ctx.fill(); ctx.globalAlpha = 1; } }
    for (const r of U.rings) { const k = (U.t - r.t) / 0.5; ctx.beginPath(); ctx.arc(r.x, r.y, 10 + k * 26, 0, 7); ctx.lineWidth = 3 * (1 - k); ctx.strokeStyle = "rgba(255,255,255," + (1 - k) + ")"; ctx.stroke(); }
    // the coach: a white ring that shows where to touch (first seconds on the rope)
    drawCoach();
    // finger ring
    if (U.finger && S.phase === "play") { ctx.beginPath(); ctx.arc(U.finger.fx, U.finger.fy, 16, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.stroke(); ell(ctx, U.finger.fx, U.finger.fy, 4, 4); ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fill(); }
  }
  function fieldText(text, x, y, cssPx, color, w) { const k = L.s; const px = Math.max(TUNING.minTextPx, cssPx); U.textMin = Math.min(U.textMin, px); ctx.font = (w || 900) + " " + px / k + "px " + SS_FONT; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    // round 4: keep the words fully on screen (LEAP CATCH! was cut off at the left edge) and give them a dark outline so they read over the pale gantry rail
    const hw = ctx.measureText(text).width / 2, lo = (6 - L.ox) / L.s + hw, hi = (W - 6 - L.ox) / L.s - hw; if (hi > lo) x = Math.max(lo, Math.min(hi, x));
    ctx.lineJoin = "round"; ctx.lineWidth = 3.5 / k; ctx.strokeStyle = "rgba(15,20,40,0.85)"; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); }
  function bestRope() { const S = core.S; return nearestRope(S.mops.x); }
  function drawGoHere(i) {
    const r = core.ropes[i], tip = core.ropeTip(r);
    const box = { x: -34, y: -70, w: 68, h: 104 };
    ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(-r.th);
    goThingDrawn(ctx, "tip" + ":" + W + "x" + H, box, (c) => {
      c.save(); c.beginPath(); c.moveTo(0, -64); c.lineTo(0, 0); c.lineWidth = 6; c.strokeStyle = "#000"; c.lineCap = "round"; c.stroke(); ell(c, 0, 9, 11, 14); c.lineWidth = 5; c.stroke(); c.restore();
    }, U.t, Math.min(W, 960));
    ctx.restore();
    const m = ctx.getTransform();   // for the colour test: the screen box of the band
    const cx = sx(tip.x), cy = sy(tip.y);
    U.yellow.push({ x: cx - 40 * L.s - 14, y: cy - 74 * L.s - 14, w: 80 * L.s + 28, h: 112 * L.s + 28 }); void m;
  }
  function drawPreview() {
    const S = core.S, q = S.sq;
    if (S.phase !== "play" || !TUNING.previewSeconds || (q.mode !== "rope" && q.mode !== "fly")) return;
    if (q.mode === "rope" && Math.abs(q.om * q.r) < 18) return;
    const pr = core.predictRelease(TUNING.previewSeconds); if (!pr.pts.length) return;
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.8)";
    const n = Math.floor(TUNING.previewSeconds * 30);
    for (let i = 5; i < pr.pts.length && i < n; i += 4) { const k = 1 - i / n; ell(ctx, pr.pts[i][0], pr.pts[i][1], 2.2 + 1.6 * k, 2.2 + 1.6 * k); ctx.globalAlpha = 0.35 + 0.55 * k; ctx.fill(); }
    ctx.restore();
  }
  function drawCoach() {
    const S = core.S, q = S.sq;
    if (S.phase !== "play" || q.mode !== "rope" || U.finger || U.ropeT > 9 || S.stats.maxSwing > 0.9) return;
    // show where to touch: ahead of his swing, and up toward Mops
    const toM = S.mops.x - q.x, dir = Math.abs(q.om) > 0.06 ? Math.sign(q.om) : Math.sign(toM || 1);
    const tx = q.x + dir * 58, ty = Math.min(q.y, Math.max(S.mops.y, q.y - 120));
    const k = 0.5 + 0.5 * Math.sin(U.t * 5);
    ctx.save(); ctx.beginPath(); ctx.arc(tx, ty, 17 + 4 * k, 0, 7); ctx.lineWidth = 3.2; ctx.strokeStyle = "rgba(255,255,255," + (0.55 + 0.3 * k).toFixed(2) + ")"; ctx.stroke();
    ell(ctx, tx, ty, 5, 5); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fill(); ctx.restore();
  }
  function drawMopsCone() {  // Chapter 1's cone look (ssDrawCone, the shared module): calm dashed, seen yellow. The hearts that float up from Mops are drawn separately.
    const S = core.S, m = S.mops; if (S.phase !== "play" && S.phase !== "intro") return;
    const M = TUNING.mops, f = m.f || -1, ex = m.x + f * 12, ey = m.y - 8, a0 = f > 0 ? 0 : Math.PI, q = S.sq;
    ssDrawCone(ctx, { x: ex, y: ey, a: a0, half: M.sightHalfAngle, len: M.sightLength, kind: "person" }, { px: q.x, py: q.y + 14, S: SQ, inside: !!m.sees });
  }
  function drawMopsFigure() {
    const S = core.S, m = mopsDraw(), won = S.phase === "won" && U.winScene;
    ctx.save(); ctx.translate(m.x, m.y);
    if (won) { const w = U.winScene; ctx.rotate(w.p < 1 ? (1 - w.p) * S.mops.tumble : 0); }
    else ctx.rotate(S.mops.tumble * (S.phase === "lost" ? 1.6 : 1));
    const mood = (won ? "rear right" : (S.mops.f > 0 ? "right" : "left") + (S.mops.sees || S.phase === "lost" ? " bleat" : ""));
    drawMops(ctx, 0, MOPS * 0.46, MOPS, mood);
    ctx.restore();
  }
  function drawSquatchFigure() {
    const S = core.S, q = S.sq;
    if (S.phase === "won" && U.winScene) { const w = U.winScene; drawSquatch(ctx, w.sqx, w.sqy, SQ, w.landed ? "happy" : "cheer"); return; }
    const mood = S.phase === "lost" ? "sad" : null;
    if (q.mode === "ground") { drawSquatch(ctx, q.x, RR_GROUND + FOOT, SQ, mood || (S.phase === "play" ? "worry" : "idle")); return; }
    ctx.save(); ctx.translate(q.x, q.y);
    if (q.mode === "rope") ctx.rotate(-q.th); else ctx.rotate(Math.max(-0.55, Math.min(0.55, q.vx / 280)) * 1.0 + Math.sin(U.t * 1.8) * 0.06);
    drawSquatch(ctx, 0, SQ * HANDK, SQ, mood || (q.mode === "fly" && q.vy > 120 ? "worry" : "cheer"));
    ctx.restore();
  }
  function drawBubble() {
    if (!U.bubble || U.card) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const b = U.bubble, px = W < 500 ? 17 : 19; U.textMin = Math.min(U.textMin, px);
    ssBubble(ctx, { text: b.text, who: b.who, head: headBox(b.who), W, H, px, maxW: Math.min(320, W - 20), minX: 6, maxX: W - 6, minY: 34 });
  }
  function drawGauge() {
    const S = core.S, g = L.gauge; if (S.phase === "intro") return;
    const k = Math.max(0, Math.min(1, S.t / S.limit));
    ctx.save();
    ssRR(ctx, g.x, g.y, g.w, g.h, 7); ctx.fillStyle = "rgba(42,49,80,.9)"; ctx.fill();
    const fh = Math.max(g.w, g.h * k); ssRR(ctx, g.x, g.y + g.h - fh, g.w, fh, 7); ctx.fillStyle = k > 0.75 ? "#e5533d" : "#8fdcff"; ctx.fill();
    ssRR(ctx, g.x, g.y, g.w, g.h, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    // Mops climbs the gauge
    const my = g.y + g.h - g.h * k; ell(ctx, g.x + g.w / 2, my, 11, 11); fillStroke(ctx, "#f4f5f8", 2.5); ell(ctx, g.x + g.w / 2 - 3, my - 2, 1.6, 1.6); ctx.fillStyle = INK; ctx.fill(); ell(ctx, g.x + g.w / 2 + 3, my - 2, 1.6, 1.6); ctx.fill();
    font(14, 800); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(WORDS.gauge, Math.min(W - 26, Math.max(26, g.x + g.w / 2)), g.y - 8);
    ctx.restore();
  }
  function drawHint() {
    const S = core.S, q = S.sq; if (U.card) return;
    if (S.phase !== "play" || !(q.mode === "ground" || (q.mode === "rope" && U.ropeT < 12 && S.stats.maxSwing < 0.8))) return;
    ctx.save(); font(15, 800); const w = ctx.measureText(WORDS.hint).width + 26, h = 30, cx = (L.land ? sx(RR_FIELD.w / 2) : W / 2), y = sy(RR_GROUND) + 24; /* below their feet: the old spot (54 above the ground) sat right on Squatch's head */
    ssRR(ctx, cx - w / 2, y, w, h, 15); ctx.fillStyle = "rgba(30,36,48,.82)"; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.hint, cx, y + h / 2 + 1); ctx.restore();
  }
  function drawMainButtons() {
    const S = core.S, m = L.main;
    if (L.strip.h > 0) { ctx.fillStyle = "#1b2140"; ctx.fillRect(L.strip.x, L.strip.y, L.strip.w, L.strip.h); ctx.fillStyle = "#ffffff"; ctx.fillRect(0, L.strip.y, W, 2); }
    if (U.card) return;
    if (S.phase === "intro") { const p = pulseT(); if (p) ssPulseRing(ctx, m, p); btn("go", m, WORDS.go, { kind: "go", px: 22 }); U.textMin = Math.min(U.textMin, 22); }
    else if (S.phase === "play") { const live = S.sq.mode === "rope"; btn("letgo", m, WORDS.letGo, { kind: "go", px: 17, dim: !live }); U.textMin = Math.min(U.textMin, 17); }
  }
  function drawCard() {
    const S = core.S, won = U.card === "won";
    ctx.save();
    ctx.fillStyle = "rgba(10,14,30,0.66)"; ctx.fillRect(0, 0, W, H);
    const cw = Math.min(W - 24, 440), ch = Math.min(H - 24, 480), cx = (W - cw) / 2, cy = Math.max(12, (H - ch) / 2), short = ch < 420;
    ssRR(ctx, cx, cy, cw, ch, 22); ctx.fillStyle = "#1e2430"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    font(SS_ENDTITLE, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(won ? WORDS.winTitle : WORDS.loseTitle, W / 2, cy + (short ? 28 : 38));
    const bw = Math.min(cw - 40, 300), bh = short ? 46 : 52, bx = (W - bw) / 2;
    const again = { x: bx, y: cy + ch - 2 * bh - (short ? 26 : 34), w: bw, h: bh }, back = { x: bx, y: cy + ch - bh - (short ? 14 : 20), w: bw, h: bh };
    const ptsY = again.y - 22, feet = ptsY - 20, sz = short ? 48 : 78;       // the two friends stand on the line above the points
    const dx = sz * 0.52;
    if (won) { drawSquatch(ctx, W / 2 - dx, feet, sz, "cheer"); drawMops(ctx, W / 2 + dx, feet, sz, "rear right"); }
    else { ctx.save(); ctx.translate(W / 2 + dx, feet - sz * 0.9); ctx.rotate(0.3); drawMops(ctx, 0, sz * 0.5, sz * 0.8, "left bleat"); ctx.restore(); drawSquatch(ctx, W / 2 - dx, feet, sz, "sad"); }
    const line = won ? WORDS.mopsBleat : WORDS.loseMopsCard, hy = feet - sz * 1.25 - (won ? 0 : sz * 0.2);
    ssBubble(ctx, { text: line, who: "mops", head: { x0: W / 2 + dx - 14, y0: hy, x1: W / 2 + dx + 14, y1: hy + 22 }, W, H, px: 18, maxW: cw - 40, minX: cx + 10, maxX: cx + cw - 10, minY: cy + (short ? 86 : 74) });
    U.textMin = Math.min(U.textMin, 18);
    font(18, 800); ctx.fillStyle = "#8fdcff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.pointsLabel + ": " + Math.max(0, Math.round(S.points)), W / 2, ptsY);
    const p = pulseT(); if (p) ssPulseRing(ctx, again, p);
    btn("again", again, WORDS.playAgain, { kind: "go", px: 20 });
    btn("back", back, WORDS.backToStory, { px: 18 });
    U.textMin = Math.min(U.textMin, 18);
    ctx.restore();
  }

  /* ---------------- start ---------------- */
  layout();
  say("mops", WORDS.mopsIntro, 0, true);
  rafId = requestAnimationFrame(frame);
  // hooks for the tests (and nothing else)
  const api = {
    get core() { return core; }, get S() { return core.S; }, U, get L() { return L; }, get ended() { return ended; },
    step(dt, n) { for (let i = 0; i < (n || 1); i++) step(dt); draw(); },
    manual(on) { manual = !!on; },
    get audioOn() { return audio.on; },
    leap(i) { return doLeap(i); }, letGo() { return doLetGo(); },
    autoplay(name) { const prof = RR_KIDS[name || "typical"]; autoKid = rrMakeKid(core, TUNING, rnd, prof, { leap: doLeap, letGo: doLetGo }); autoKid.prof = prof; },
    stopAuto() { autoKid = null; },
    restart() { restart(); },
    click,
    toScreen(x, y) { return { x: sx(x), y: sy(y) }; },
  };
  canvas.__rr = api; window.__rr = api;
  return api;
}
