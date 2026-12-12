/* =====================================================================
   THE REUNION DANCE: the page. startPiece(canvas, { onEnd }) -> onEnd({ won, passed: true, points })
   Mom and Dad dance a short string of moves. Copy it back on the beat with the four move buttons. Four dances, each harder.
   ===================================================================== */
function startPiece(canvas, opts) {
  opts = opts || {};
  const onEnd = typeof opts.onEnd === "function" ? opts.onEnd : () => {};
  const ctx = canvas.getContext("2d");
  const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rnd = window.SSQ_SEED != null ? seeded(window.SSQ_SEED) : Math.random;
  const audio = rdMakeAudio(opts);
  let core = rdMakeCore(TUNING, rnd);
  let W = 0, H = 0, dpr = 1, L = null, ended = false, rafId = 0, lastReal = performance.now(), frameReal = lastReal;
  let manual = !!opts.manualClock, autoKid = null;
  const U = { buttons: [], bubble: null, queue: [], waitSince: performance.now(), card: null, cardAt: 0, press: null, pressAt: 0, t: 0, scheduled: new Set(),
    an: { mom: null, dad: null, mops: null, sq: null }, floats: [], hearts: [], flash: 0, flashCol: "", worry: 0, glow: 0, textMin: 99, yellow: [], hitFlash: {}, tapped: 0, cheerAt: 0, oopsAt: 0, baaAt: 0, lastBeat: 0, intro: true, nCheer: 0, nOops: 0 };

  /* ---------------- layout ---------------- */
  const FW = 400, FH = 520;
  function layout() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width || window.innerWidth); H = Math.max(200, r.height || window.innerHeight);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H * 1.05, o = { land };
    o.skip = { x: 10, y: H - 54, w: 0, h: 44 };
    if (!land) {
      const bh = Math.max(74, Math.min(92, H * 0.105));
      o.btnRow = { x: 10, y: o.skip.y - 8 - bh, w: W - 20, h: bh };
      o.strip = { x: 10, y: o.btnRow.y - 8 - 84, w: W - 20, h: 84 };
      o.hud = { x: 12, y: 8, w: W - 24, h: 52 };
      o.fa = { x: 0, y: 62, w: W, h: o.strip.y - 6 - 62 };
    } else {
      const pw = Math.max(300, Math.min(420, W * 0.4));
      o.hud = { x: W - pw + 12, y: 8, w: pw - 24, h: 52 };
      o.strip = { x: W - pw + 10, y: 66, w: pw - 20, h: 84 };
      const bh = Math.max(66, Math.min(92, H - 66 - 84 - 8 - 12 - 8)); o.btnRow = { x: W - pw + 10, y: o.strip.y + 84 + 8, w: pw - 20, h: bh };
      o.fa = { x: 0, y: 0, w: W - pw, h: H };
    }
    ctx.save(); ctx.font = "800 15px " + SS_FONT; o.skip.w = Math.max(64, Math.ceil(ctx.measureText(WORDS.skip).width) + 36); ctx.restore();
    o.s = Math.min(o.fa.w / FW, o.fa.h / FH);
    o.ox = o.fa.x + (o.fa.w - FW * o.s) / 2; o.oy = o.fa.y + (o.fa.h - FH * o.s) / 2;
    // the four move buttons (and the one big button that stands in for them on the waiting screens)
    const gap = 8, bw = (o.btnRow.w - gap * 3) / 4;
    o.moveBtn = RD_MOVES.map((m, i) => ({ id: "mv:" + m, move: m, x: o.btnRow.x + i * (bw + gap), y: o.btnRow.y, w: bw, h: o.btnRow.h }));
    const gw = Math.min(240, o.btnRow.w - 20); o.go = { x: o.btnRow.x + (o.btnRow.w - gw) / 2, y: o.btnRow.y + (o.btnRow.h - 58) / 2, w: gw, h: 58 };
    L = o;
  }
  const sx = (x) => L.ox + x * L.s, sy = (y) => L.oy + y * L.s;
  function font(px, w) { px = Math.max(TUNING.minTextPx, px); U.textMin = Math.min(U.textMin, px); ctx.font = (w || 800) + " " + px + "px " + SS_FONT; return px; }
  function btn(id, r, label, o) { U.buttons.push(Object.assign({ id }, r)); ssDrawBtn(ctx, r, label, Object.assign({ pressed: U.press === id }, o || {})); }
  const pulseT = () => { const d = performance.now() - U.waitSince; return d >= TUNING.pulseAfterMs ? (d - TUNING.pulseAfterMs) / 1000 + 0.001 : 0; };
  const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const dn = () => TUNING.dances[Math.min(core.S.d, TUNING.dances.length - 1)];

  /* ---------------- who stands where (world units) ---------------- */
  const POS = { mom: { x: 100, y: 352, s: 112 }, dad: { x: 300, y: 348, s: 122 }, sq: { x: 150, y: 466, s: 98 }, mops: { x: 262, y: 470, s: 98 } };
  function headBox(who) {
    const p = POS[who]; if (!p) return { x0: 0, y0: 0, x1: 1, y1: 1 };
    const hx = who === "mops" ? p.x - p.s * 0.2 : p.x, w = p.s * 0.16;
    return { x0: sx(hx - w), y0: sy(p.y - p.s * 0.95), x1: sx(hx + w), y1: sy(p.y - p.s * 0.55) };
  }

  /* ---------------- talk: one bubble at a time ---------------- */
  function say(who, text, dur, hold) { U.bubble = { who, text, until: hold ? 1e12 : U.t + (dur || TUNING.barkSeconds) }; }
  const NAMES = { mom: ["Mom", "#ff5fa8", "#1e2430"], dad: ["Dad", "#3478f6", "#ffffff"] };

  /* ---------------- input ---------------- */
  function toLocal(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function tapTime() { const extra = manual ? 0 : (performance.now() - frameReal) / 1000; return core.S.t + extra - TUNING.inputLatencyMs / 1000 - audio.latency(); }
  function tapMove(m, tOverride) {
    const S = core.S; if (S.phase !== "play") return null;
    const res = core.tap(m, tOverride != null ? tOverride : tapTime());
    U.an.sq = { move: m, t0: U.t }; U.tapped++;
    audio.move(m, audio.now(), true);
    U.hitFlash[m] = 1;
    return res;
  }
  function down(e) {
    if (ended) return;
    e.preventDefault && e.preventDefault();
    audio.init();
    const { x, y } = toLocal(e);
    const hit = U.buttons.find((b) => inR(b, x, y));
    if (hit) { U.press = hit.id; U.pressAt = performance.now(); click(hit.id); }
  }
  function up() { U.press = null; }
  const KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "spin", s: "spin", S: "spin" };
  function key(e) {
    if (ended || U.card) return; // the end cards never take a key (Space and Enter do not skip them)
    const m = KEYS[e.key]; if (!m || e.repeat || core.S.phase !== "play") return;
    e.preventDefault(); audio.init(); tapMove(m);
  }
  function click(id) {
    const S = core.S;
    if (id === "skip") return finish({ won: false, passed: true, points: 0 });
    if (id.startsWith("mv:")) return tapMove(id.slice(3));
    if (id === "go" && S.phase === "intro") { audio.tap(); beginDance(true); return; }
    if (id === "next" && S.phase === "between") { audio.tap(); core.next(); afterStart(); return; }
    if (id === "again" && U.card) { audio.tap(); const wasWon = U.card === "won"; U.card = null; if (wasWon) core.restartAll(); else core.again(); afterStart(); return; }
    if (id === "back" && U.card) return finish({ won: S.phase === "won", passed: true, points: Math.max(0, Math.round(S.points)) });
  }
  function beginDance(first) { core.begin(); afterStart(); }
  function afterStart() { U.bubble = null; U.queue = []; U.floats = []; U.hearts = []; U.scheduled.clear(); U.an = { mom: null, dad: null, mops: null, sq: null }; U.waitSince = performance.now(); U.card = null; if (autoKid) { const prof = autoKid.prof; autoKid = rdMakeKid(core, TUNING, rnd, prof, (m, t) => tapMove(m, t)); autoKid.prof = prof; } }
  function finish(res) {
    if (ended) return; ended = true;
    cancelAnimationFrame(rafId);
    canvas.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up); window.removeEventListener("keydown", key); window.removeEventListener("resize", onResize);
    setTimeout(() => audio.close(), 400);
    onEnd(res);
  }
  const onResize = () => layout();
  canvas.addEventListener("pointerdown", down); window.addEventListener("pointerup", up); window.addEventListener("keydown", key); window.addEventListener("resize", onResize);

  /* ---------------- what the rules just did: sound, words, hearts ---------------- */
  function leaderMoves(move) {
    const lead = dn().leader, o = {};
    if (lead === "mom") o.mom = move; else if (lead === "dad") o.dad = move;
    else { o.mom = move; o.dad = RD_MIRROR[move]; if (lead === "all") o.mops = move; }
    return o;
  }
  function spawnHearts(who, n) { const p = POS[who]; for (let i = 0; i < n; i++) U.hearts.push({ x: p.x + (rnd() - 0.5) * 40, y: p.y - p.s * 0.9, t: U.t + i * 0.07, vx: (rnd() - 0.5) * 24 }); }
  function handle(ev) {
    const S = core.S;
    switch (ev.type) {
      case "call": { const m = leaderMoves(ev.move); for (const k in m) U.an[k] = { move: m[k], t0: U.t }; break; }
      case "hit": {
        audio[ev.kind === "perfect" ? "perfect" : "good"](); spawnHearts("sq", ev.kind === "perfect" ? 2 : 1); U.glow = Math.min(1, U.glow + 0.25); U.cheerFlash = 1;
        if (ev.kind === "perfect") U.floats.push({ text: WORDS.perfect, x: 0, y: 0, t: U.t, at: "sq" });
        if (ev.combo % 5 === 0 && !(U.bubble && U.bubble.until > U.t)) { const k = U.nCheer++ % WORDS.cheer.length; say(WORDS.cheerWho[k], WORDS.cheer[k], 1.3); audio.heart(); }
        if (ev.combo % 7 === 0 && dn().leader === "all") { U.an.mops = { move: "up", t0: U.t }; audio.baa(); }
        break; }
      case "miss": case "wrong": audio[ev.type === "wrong" ? "wrong" : "miss"](); U.worry = 0.8; U.flash = 0.5; U.flashCol = "143,170,255"; U.glow = Math.max(0, U.glow - 0.3);
        if (!(U.bubble && U.bubble.until > U.t) && rnd() < 0.5) { const k = U.nOops++ % WORDS.oops.length; say(WORDS.oopsWho[k], WORDS.oops[k], 1.2); } break;
      case "extra": audio.extra(); U.worry = 0.4; break;
      case "danceDone": audio.win(); say(WORDS.doneLineWho[S.d], WORDS.doneLine[S.d] || WORDS.cheer[0], 0, true); U.waitSince = performance.now(); spawnHearts("mom", 3); spawnHearts("dad", 3); break;
      case "win": audio.win(); U.bubble = null; U.queue.push({ at: U.t + 0.4, who: "mops", text: WORDS.winMops, dur: 2 }, { at: U.t + 2.6, who: "sq", text: WORDS.winSquatch, dur: 2.2 }); for (const w of ["mom", "dad", "sq", "mops"]) spawnHearts(w, 4); break;
      case "flop": audio.lose(); U.bubble = null; break;
    }
  }
  function scheduleSounds() {
    if (!audio.on || core.S.phase !== "play") return;
    const S = core.S, now = S.t + (manual ? 0 : (performance.now() - frameReal) / 1000);
    for (const s of core.soundsBetween(now, now + 0.14)) {
      if (U.scheduled.has(s.key)) continue; U.scheduled.add(s.key);
      const when = audio.now() + Math.max(0, s.t - now);
      if (s.kind === "tone") audio.move(s.move, when, false); else audio.music(s.kind, s.bi, when);
    }
    if (U.scheduled.size > 600) U.scheduled.clear();
  }

  /* ---------------- the frame ---------------- */
  function enterWaiting() { // (the start and the "between dances" screens: one line from whoever leads next, held until a tap)
    const S = core.S, d = S.phase === "between" ? S.d + 1 : S.d;
    if (U.bubble && U.bubble.held === d + ":" + S.phase) return;
    if (S.phase === "intro" || S.phase === "between") { say(WORDS.introWho[d], WORDS.intro[d], 0, true); U.bubble.held = d + ":" + S.phase; }
  }
  function step(dt) {
    U.t += dt;
    if (autoKid) autoKid(dt);
    core.update(dt);
    for (const ev of core.S.events.splice(0)) handle(ev);
    const S = core.S;
    if (S.phase === "intro" || S.phase === "between") enterWaiting();
    if (U.bubble && U.t > U.bubble.until) U.bubble = null;
    if (U.queue.length && U.t >= U.queue[0].at) { const q = U.queue.shift(); say(q.who, q.text, q.dur); }
    if ((S.phase === "won" || S.phase === "lost") && !U.card && S.t - S.endAt >= (S.phase === "won" ? TUNING.winCardAfter : TUNING.loseCardAfter)) { U.card = S.phase; U.cardAt = U.t; U.waitSince = performance.now(); U.bubble = null; U.queue = []; }
    U.flash = Math.max(0, U.flash - dt * 2); U.worry = Math.max(0, U.worry - dt); U.glow = Math.max(0, U.glow - dt * 0.12);
    for (const m in U.hitFlash) U.hitFlash[m] = Math.max(0, U.hitFlash[m] - dt * 5);
    U.floats = U.floats.filter((f) => U.t - f.t < 0.9); U.hearts = U.hearts.filter((h) => U.t - h.t < 1.3);
  }
  function frame() {
    if (ended) return;
    const nowR = performance.now(); let dt = (nowR - lastReal) / 1000; lastReal = nowR;
    if (!manual && !document.hidden) step(Math.min(0.05, Math.max(0, dt)));
    frameReal = nowR;
    scheduleSounds();
    draw();
    rafId = requestAnimationFrame(frame);
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    U.buttons = []; U.yellow = [];
    ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, W, H);
    drawStageAll();
    drawBubble();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (L.land) { ctx.fillStyle = "#1b2140"; ctx.fillRect(L.fa.w, 0, W - L.fa.w, H); }
    drawHud(); drawStrip(); drawButtons();
    if (U.card) drawCard();
    else { const r = { x: L.skip.x, y: L.skip.y, w: L.skip.w, h: L.skip.h }; ssDrawSkip(ctx, r, WORDS.skip); U.buttons.push(Object.assign({ id: "skip" }, r)); U.textMin = Math.min(U.textMin, 14); }
    if (U.flash > 0) { ctx.fillStyle = "rgba(" + U.flashCol + "," + (0.18 * U.flash).toFixed(3) + ")"; ctx.fillRect(L.fa.x, L.fa.y, L.fa.w, L.fa.h); }
  }
  function worldT() { ctx.setTransform(dpr * L.s, 0, 0, dpr * L.s, dpr * L.ox, dpr * L.oy); }
  function beatPhase() { const S = core.S, b = 60 / (S.phase === "play" ? dn().bpm : 92), tt = S.phase === "play" ? S.t : U.t; return ((tt / b) % 1 + 1) % 1; }
  function moveK(a) { return a ? (U.t - a.t0) / TUNING.moveSeconds : -1; }
  function drawStageAll() {
    const S = core.S, t = U.t, ph = beatPhase(), beat = Math.max(0, 1 - ph * 2.6);
    ctx.save(); ctx.beginPath(); ctx.rect(L.fa.x, L.fa.y, L.fa.w, L.fa.h); ctx.clip();
    ctx.fillStyle = "#0d1020"; ctx.fillRect(L.fa.x, L.fa.y, L.fa.w, L.fa.h);
    worldT();
    const wx0 = (L.fa.x - L.ox) / L.s, wx1 = (L.fa.x + L.fa.w - L.ox) / L.s, wy1 = (L.fa.y + L.fa.h - L.oy) / L.s;
    drawDanceStage(ctx, t, beat, U.glow + (S.meter - 50) / 200, wx0, wx1, Math.max(FH, wy1));
    const inAns = S.phase === "play" && core.S.rounds.some((r) => S.t >= r.ansStart && S.t < r.end);
    const watchers = S.phase === "play" ? (inAns ? ["mom", "dad"].concat(dn().leader === "all" ? ["mops"] : []) : []) : (S.phase === "won" || S.phase === "between" ? ["mom", "dad", "mops"] : []);
    // the family's eyes: a small heart-eye over each of them (no cones: the repo turns every cone off on Mars after the hug)
    for (const w of watchers) drawWarmCone(w);
    // the dancers, back to front
    const bounce = Math.abs(Math.sin(Math.PI * ph)) * 3.2;
    const list = ["mom", "dad", "sq", "mops"].sort((a, b) => POS[a].y - POS[b].y);
    const win = S.phase === "won";
    for (const who of list) {
      const p = POS[who]; let a = U.an[who];
      if (win) { const mv = RD_MOVES[Math.floor(U.t * 1.5) % 4]; a = { move: mv, t0: Math.floor(U.t * 1.5) / 1.5 }; }
      let k = moveK(a), mv = a ? a.move : "";
      if (k > 1) { k = -1; mv = ""; }
      const mood = who === "sq" ? (mv === "up" || win ? "cheer" : U.worry > 0.3 ? "worry" : "happy") : (U.worry > 0.3 ? "worry" : mv === "up" ? "cheer" : "happy");
      danceWith(ctx, mv, k, p.x, p.y - bounce, p.s, (x, y) => {
        if (who === "sq") drawSquatch(ctx, x, y, p.s, (TUNING.disguiseOn ? "" : "plain ") + mood);
        else if (who === "mops") drawMops(ctx, x, y, p.s, (mv === "right" ? "right " : "") + (mv === "up" || win ? "rear" : "idle") + (mv === "spin" ? " bleat" : ""));
        else drawFamily(ctx, x, y, p.s, who, mood);
      });
    }
    // hearts rising off the family and Harry
    for (const h of U.hearts) { const k = (U.t - h.t) / 1.3; if (k < 0) continue; drawHeartAt(h.x + h.vx * k, h.y - 70 * k, 9 + 4 * Math.sin(k * 3), 1 - k); }
    for (const f of U.floats) { const k = (U.t - f.t) / 0.9, p = POS[f.at]; ctx.save(); ctx.globalAlpha = 1 - k; const px = Math.max(TUNING.minTextPx, 17) / L.s; U.textMin = Math.min(U.textMin, 17); ctx.font = "900 " + px + "px " + SS_FONT; ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 3 / L.s; ctx.textAlign = "center"; const fx = p.x + (f.at === "sq" ? 30 : 0); /* round 4: nudged right so "PERFECT" clears Mom's feet */ ctx.strokeText(f.text, fx, p.y - p.s - 8 - k * 26); ctx.fillText(f.text, fx, p.y - p.s - 8 - k * 26); ctx.restore(); }
    ctx.restore();
  }
  function drawHeartAt(x, y, r, a) { ctx.save(); ctx.globalAlpha = Math.max(0, a); drawHeart(ctx, x, y, r, "#ff5fa8", INK); ctx.restore(); }
  function drawWarmCone(w) {
    const p = POS[w], hx = p.x + (w === "mops" ? -8 : 0), hy = p.y - p.s * 0.72;
    const bad = U.worry > 0.3;
    // NO cone: the core turns every cone off for good once they have hugged on Mars (DECISIONS C14, 'cones off for good'). Decisions 3 and 4 (Dec 10): follow the core. Only the small heart-eye stays, so the player still feels who is watching.
    // the eye: a small round eye with a heart for a pupil when the dance goes well, a flat dash when it stumbles
    ctx.save(); ctx.translate(hx, hy - p.s * 0.22 - 4); ell(ctx, 0, 0, 8, 6); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    if (bad) { ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineWidth = 2.5; ctx.stroke(); } else drawHeart(ctx, 0, 0.5, 3.4, "#e5533d", null);
    ctx.restore();
  }
  function drawBubble() {
    const b = U.bubble; if (!b || U.card) return;
    const px = Math.max(TUNING.minTextPx, W < 420 ? 17 : 18); U.textMin = Math.min(U.textMin, px);
    const nm = NAMES[b.who];
    ssBubble(ctx, { text: b.text, who: nm ? null : b.who, name: nm ? nm[0] : undefined, color: nm ? nm[1] : undefined, nameInk: nm ? nm[2] : undefined,
      head: headBox(b.who), W, H, px, maxW: Math.min(300, L.fa.w - 20), minX: L.fa.x + 6, maxX: L.fa.x + L.fa.w - 6, minY: L.fa.y + 34 });
  }
  function drawHud() {
    const S = core.S, h = L.hud, d = Math.min(S.d, 3);
    ctx.save();
    font(16, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    const label = S.phase === "between" ? WORDS.danceDone[S.d] : WORDS.danceOf(d + 1) + " \u00b7 " + WORDS.leaders[d];
    ctx.fillText(label, h.x, h.y + 12);
    // the joy bar: a heart, then a bar with a line where it must reach
    const bx = h.x + 34, bw = Math.max(80, h.w - 40), by = h.y + 28, bh = 20, k = S.meter / 100;
    drawHeart(ctx, h.x + 13, by + bh / 2 + 1, 10, "#ff5fa8", "#ffffff");
    ssRR(ctx, bx, by, bw, bh, 10); ctx.fillStyle = "#2a3150"; ctx.fill();
    if (k > 0) { ssRR(ctx, bx, by, Math.max(bh, bw * k), bh, 10); ctx.fillStyle = S.meter >= TUNING.passMeter ? "#2bc48a" : "#ff5fa8"; ctx.fill(); }
    ssRR(ctx, bx, by, bw, bh, 10); ctx.lineWidth = 2.5; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    const lx = bx + bw * (TUNING.passMeter / 100); ctx.beginPath(); ctx.moveTo(lx, by - 3); ctx.lineTo(lx, by + bh + 3); ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    // hearts earned so far
    ctx.restore();
  }
  function drawStrip() {
    const S = core.S, r = L.strip; if (S.phase === "intro" || S.phase === "between" || U.card) return;
    const D = dn(), t = S.t, R = core.S.rounds.find((q) => t >= q.callStart - 1e-6 && t < q.end), first = S.rounds[0];
    const counting = S.phase === "play" && t < first.callStart, inCall = R && t < R.ansStart;
    ctx.save();
    ssRR(ctx, r.x, r.y, r.w, r.h, 18); ctx.fillStyle = counting ? "#1e2430" : inCall ? "#2a2640" : "#1d3a4a"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    font(16, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(counting ? WORDS.countIn : inCall ? WORDS.watch + " " + WORDS.leaders[Math.min(S.d, 3)] : WORDS.yourTurn, r.x + 16, r.y + 18);
    const x0 = r.x + 16, x1 = r.x + r.w - 16, n = D.slots, gap = (x1 - x0) / n, rad = Math.min(17, gap * 0.4), cy = r.y + r.h - 28;
    const bar = R ? R.bar : (60 / D.bpm) * D.barBeats, barStart = R ? (inCall ? R.callStart : R.ansStart) : first.callStart - bar;
    for (let i = 0; i < n; i++) {
      const cx = x0 + gap * (i + 0.5), st = R ? R.steps.find((s) => s.slot === i) : null;
      if (!st) { ell(ctx, cx, cy, 3.5, 3.5); ctx.fillStyle = "#59657d"; ctx.fill(); continue; }
      const called = t >= st.callAt;
      if (inCall) {
        if (D.show === "guide") drawMoveGlyph(ctx, st.move, cx, cy, rad, { dim: !called, ring: called ? "#ffffff" : "#59657d" });
        else if (D.show === "call") { if (called) drawMoveGlyph(ctx, st.move, cx, cy, rad, { ring: "#ffffff" }); else { ell(ctx, cx, cy, rad * 0.8, rad * 0.8); ctx.lineWidth = 2.5; ctx.strokeStyle = "#59657d"; ctx.stroke(); } }
        else { ell(ctx, cx, cy, rad * 0.8, rad * 0.8); const on = called && t - st.callAt < 0.28; ctx.fillStyle = on ? "#ffffff" : "#2a2640"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = on ? "#ffffff" : "#59657d"; ctx.stroke(); }
      } else {
        if (st.res === "perfect" || st.res === "good") { drawMoveGlyph(ctx, st.move, cx, cy, rad, { ring: "#2bc48a" }); if (st.res === "perfect") { ell(ctx, cx, cy, rad + 4, rad + 4); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke(); } }
        else if (st.res === "miss" || st.res === "wrong") { ell(ctx, cx, cy, rad * 0.85, rad * 0.85); ctx.fillStyle = "#2a3150"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#e5533d"; ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6); ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6); ctx.lineWidth = 3.5; ctx.strokeStyle = "#e5533d"; ctx.lineCap = "round"; ctx.stroke(); }
        else if (D.show === "guide") drawMoveGlyph(ctx, st.move, cx, cy, rad * 0.9, { dim: true, ring: "#8fdcff" });
        else { ell(ctx, cx, cy, rad * 0.8, rad * 0.8); ctx.lineWidth = 2.5; ctx.strokeStyle = "#8fdcff"; ctx.stroke(); }
      }
    }
    // the playhead
    const prog = Math.max(0, Math.min(1, (t - barStart) / bar)), px = x0 + prog * (x1 - x0);
    ctx.beginPath(); ctx.moveTo(px, r.y + 34); ctx.lineTo(px - 6, r.y + 27); ctx.lineTo(px + 6, r.y + 27); ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(px, r.y + 36); ctx.lineTo(px, r.y + r.h - 8); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.stroke();
    ctx.restore();
  }
  function drawButtons() {
    const S = core.S;
    if (U.card) return;
    if (S.phase === "intro" || S.phase === "between") {
      const p = pulseT(); if (p) ssPulseRing(ctx, L.go, p);
      btn(S.phase === "intro" ? "go" : "next", L.go, S.phase === "intro" ? WORDS.go : WORDS.nextDance, { kind: "go", px: 22 }); U.textMin = Math.min(U.textMin, 22);
      return;
    }
    const D = dn(), live = S.phase === "play";
    for (const b of L.moveBtn) {
      if (!D.moves.includes(b.move)) { // a move this dance does not use yet: left dim, so the row never jumps about
        ctx.save(); ctx.globalAlpha = 0.28; ssDrawBtn(ctx, b, "", { }); drawMoveGlyph(ctx, b.move, b.x + b.w / 2, b.y + b.h * 0.38, Math.min(b.w * 0.3, 22)); font(15, 800); ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.moves[b.move], b.x + b.w / 2, b.y + b.h - 17); ctx.restore(); continue;
      }
      U.buttons.push(Object.assign({}, b)); // (an id of "mv:left" ...)
      const f = U.hitFlash[b.move] || 0, pressed = U.press === b.id;
      ctx.save(); ctx.globalAlpha = live ? 1 : 0.5;
      ssRR(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 14); ctx.fillStyle = pressed ? "#dfe5ef" : "#ffffff"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
      if (f > 0) { ssRR(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 14); ctx.fillStyle = RD_COL[b.move] + Math.round(60 * f).toString(16).padStart(2, "0"); ctx.fill(); }
      drawMoveGlyph(ctx, b.move, b.x + b.w / 2, b.y + b.h * 0.4, Math.min(b.w * 0.32, 26) * (1 + f * 0.12));
      font(15, 900); ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.moves[b.move], b.x + b.w / 2, b.y + b.h - 16);
      ctx.restore();
    }
  }
  function drawCard() {
    const S = core.S, won = U.card === "won";
    ctx.save();
    ctx.fillStyle = "rgba(10,14,30,0.66)"; ctx.fillRect(0, 0, W, H);
    const cw = Math.min(W - 24, 440), ch = Math.min(H - 24, 470), cx = (W - cw) / 2, cy = Math.max(12, (H - ch) / 2);
    ssRR(ctx, cx, cy, cw, ch, 22); ctx.fillStyle = "#1e2430"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    const title = won ? WORDS.winTitle : WORDS.loseTitle;
    font(SS_ENDTITLE, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(title, W / 2, cy + 34);
    const my = cy + Math.min(ch * 0.6, 290), sc = Math.min(1, cw / 440, (ch - 330) / 140 > 0.6 ? 1 : 0.8);
    if (won) {
      drawFamily(ctx, W / 2 - 138 * sc, my, 112 * sc, "mom", "happy"); drawFamily(ctx, W / 2 + 140 * sc, my, 122 * sc, "dad", "happy"); /* spread out: Mops's jump no longer touches Dad (round 3 physics) */
      drawSquatch(ctx, W / 2 - 46 * sc, my, 84 * sc, (TUNING.disguiseOn ? "" : "plain ") + "cheer"); drawMops(ctx, W / 2 + 46 * sc, my, 84 * sc, "rear");
      for (let i = 0; i < 3; i++) drawHeart(ctx, W / 2 + (i - 1) * 40, cy + 74, 13, i < (S.hearts[3] || 1) ? "#ff5fa8" : "#2a3150", "#ffffff");
    } else {
      drawFamily(ctx, W / 2 - 100 * sc, my, 106 * sc, "mom", "worry"); drawSquatch(ctx, W / 2, my, 84 * sc, (TUNING.disguiseOn ? "" : "plain ") + "sad"); drawMops(ctx, W / 2 + 96 * sc, my, 84 * sc, "shrug");
    }
    const bx0 = W / 2 + (won ? 46 : 96) * sc;
    ssBubble(ctx, { text: won ? WORDS.winMom : WORDS.loseMops, who: won ? null : "mops", name: won ? "Mom" : undefined, color: won ? "#ff5fa8" : undefined, nameInk: won ? "#1e2430" : undefined,
      head: won ? { x0: W / 2 - 138 * sc - 14, y0: my - 112 * sc, x1: W / 2 - 138 * sc + 14, y1: my - 76 * sc } : { x0: bx0 - 18, y0: my - 100 * sc, x1: bx0 + 8, y1: my - 66 * sc }, W, H, px: 18, maxW: cw - 60, minX: cx + 10, maxX: cx + cw - 10, minY: cy + 100 });
    U.textMin = Math.min(U.textMin, 18);
    font(18, 800); ctx.fillStyle = "#8fdcff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.pointsLabel + ": " + Math.max(0, Math.round(S.points)), W / 2, my + 30);
    const bw = Math.min(cw - 40, 300), bh = 52, bx = (W - bw) / 2;
    const again = { x: bx, y: cy + ch - 2 * bh - 34, w: bw, h: bh }, back = { x: bx, y: cy + ch - bh - 20, w: bw, h: bh };
    const p = pulseT(); if (p) ssPulseRing(ctx, again, p);
    btn("again", again, WORDS.playAgain, { kind: "go", px: 20 });
    btn("back", back, WORDS.backToStory, { px: 18 });
    U.textMin = Math.min(U.textMin, 18);
    ctx.restore();
  }

  /* ---------------- start ---------------- */
  layout();
  rafId = requestAnimationFrame(frame);
  // hooks for the tests (and nothing else)
  const api = {
    get core() { return core; }, get S() { return core.S; }, U, get L() { return L; }, get ended() { return ended; },
    step(dt, n) { for (let i = 0; i < (n || 1); i++) step(dt); draw(); },
    fast(dt, n) { for (let i = 0; i < (n || 1); i++) step(dt); },
    runTo(t, dt) { const S = core.S; for (let i = 0; i < 60 * 600 && S.t < t && S.phase === "play"; i++) step(dt || 1 / 60); },
    manual(on) { manual = !!on; },
    tap(m, t) { return tapMove(m, t); }, click,
    autoplay(name) { const prof = RD_KIDS[name || "typical"]; autoKid = rdMakeKid(core, TUNING, rnd, prof, (m, t) => tapMove(m, t)); autoKid.prof = prof; },
    stopAuto() { autoKid = null; },
  };
  canvas.__rd = api; window.__rd = api;
  return api;
}
