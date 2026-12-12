/* =====================================================================
   ZIP'S RIDDLES: the page. startPiece(canvas, { onEnd }) -> onEnd({ won, passed: true, points })
   Zip sees Squatch ("Whoa! A Squatch! ...Pretzel?"), then asks riddles. Mops answers for Squatch (he talks to no stranger):
   you tap one of three answers, or TYPE it for double pretzels. A wrong answer or a run-out clock makes Zip LOUD, and the
   rover's eye creeps toward Squatch. Three of those and the rover sees him. Enough pretzels and Zip gives them the ride.
   ===================================================================== */
SS_NAMES.zip = ["Zip", "#7a4a2a", "#ffffff"];
function startPiece(canvas, opts) {
  opts = opts || {};
  const onEnd = typeof opts.onEnd === "function" ? opts.onEnd : () => {};
  const ctx = canvas.getContext("2d");
  const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rnd = window.SSQ_SEED != null ? seeded(window.SSQ_SEED) : Math.random;
  const audio = zrMakeAudio(opts); // the game passes sound:false (or a function) while its one speaker button is off
  const mkCore = () => zrMakeCore(TUNING, RIDDLES, rnd, { deck: opts.deck || window.SSQ_DECK });
  let core = mkCore();
  let W = 0, H = 0, dpr = 1, L = null, ended = false, rafId = 0, lastReal = performance.now();
  let manual = !!opts.manualClock, autoKid = null;
  const U = { buttons: [], bubble: null, waitSince: performance.now(), lockUntil: 0, press: null, card: null, flash: 0, flashCol: "", shake: 0, floats: [],
    textMin: 99, t: 0, roverX: TUNING.roverBackX[0], roverF: 1, sweep: 0, seenZip: 0, tickAt: 99, mood: { zip: "idle", mops: "idle", sq: "idle" }, moodUntil: 0,
    zipTalk: 0, found: 0, hop: 0, ping: 0, qMark: 0, replyKey: "", lastRightLine: -1, lastWrongLine: -1, cardAt: 0, popAt: [] };

  /* ---------------- layout ---------------- */
  function layout() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width || window.innerWidth); H = Math.max(200, r.height || window.innerHeight);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H * 1.05, o = { land };
    if (!land) { o.scene = { x: 0, y: 0, w: W, h: Math.round(H * 0.52) }; o.panel = { x: 0, y: o.scene.h, w: W, h: H - o.scene.h }; }
    else { const sw = Math.round(W * 0.5); o.scene = { x: 0, y: 0, w: sw, h: H }; o.panel = { x: sw, y: 0, w: W - sw, h: H }; }
    const keep = land ? 54 : 0; // sideways: the bottom-left corner belongs to SKIP, so the picture stands above it
    o.s = Math.min(o.scene.w / ZR_WORLD.w, (o.scene.h - keep) / ZR_WORLD.h);
    o.ox = o.scene.x + (o.scene.w - ZR_WORLD.w * o.s) / 2; o.oy = o.scene.y + o.scene.h - keep - ZR_WORLD.h * o.s;
    o.skip = { x: 10, y: H - 54, w: 0, h: 44 };
    ctx.save(); ctx.font = "800 15px " + SS_FONT; o.skip.w = Math.max(64, Math.ceil(ctx.measureText(WORDS.skip).width) + 36); ctx.restore();
    o.phone = Math.min(W, H) < 500;
    L = o;
  }
  const sx = (x) => L.ox + x * L.s, sy = (y) => L.oy + y * L.s;
  function font(px, w) { px = Math.max(TUNING.minTextPx, px); U.textMin = Math.min(U.textMin, px); ctx.font = (w || 800) + " " + px + "px " + SS_FONT; return px; }
  function btn(id, r, label, o) { U.buttons.push(Object.assign({ id }, r)); ssDrawBtn(ctx, r, label, Object.assign({ pressed: U.press === id }, o || {})); U.textMin = Math.min(U.textMin, (o && o.px) || 18); }
  const pulseT = () => { const d = performance.now() - U.waitSince; return d >= TUNING.pulseAfterMs ? (d - TUNING.pulseAfterMs) / 1000 + 0.001 : 0; };
  const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const newCard = () => { U.waitSince = performance.now(); U.lockUntil = performance.now() + TUNING.buttonLockMs; };

  /* ---------------- the scene's fixed spots (field units) ---------------- */
  const SPOT = { zip: { x: 262, y: 300 }, counter: { x: 262, y: 352 }, mops: { x: 52, y: 352 }, sq: { x: 140, y: 354 }, roverY: 368 };
  const zipHead = () => ({ x0: sx(SPOT.zip.x - 20), y0: sy(SPOT.zip.y - 116), x1: sx(SPOT.zip.x + 20), y1: sy(SPOT.zip.y - 84) });
  const mopsHead = () => ({ x0: sx(SPOT.mops.x + 40), y0: sy(SPOT.mops.y - 110), x1: sx(SPOT.mops.x + 76), y1: sy(SPOT.mops.y - 80) });
  function headBox(who) { return who === "zip" ? zipHead() : mopsHead(); }

  /* ---------------- what is said now (one bubble, over the one speaking) ---------------- */
  function bubbleNow() {
    const S = core.S;
    if (S.phase === "intro") return WORDS.intro[S.introIdx];
    if (S.phase === "pre") return { who: "zip", text: WORDS.echoPre };
    if (S.phase === "ask") return { who: "zip", text: S.cur.q };
    if (S.phase === "result") return { who: "zip", text: U.reply || "" };
    return null;
  }
  function replyText() {
    const S = core.S, r = S.cur, res = S.res, ans = r.show.charAt(0).toLowerCase() + r.show.slice(1);
    if (res.ok) {
      if (r.echo) return WORDS.echoRight;
      if (r.right && !res.typed) return r.right;
      if (res.typed) return pick(WORDS.rightTyped);
      return WORDS.right[(++U.lastRightLine) % WORDS.right.length];
    }
    if (r.echo) return res.how === "timeout" ? WORDS.echoTimeout : WORDS.echoWrong;
    const pool = res.how === "timeout" ? WORDS.timeout : WORDS.wrong;
    return pool[(++U.lastWrongLine) % pool.length].replace("{a}", ans);
  }

  /* ---------------- input ---------------- */
  function toLocal(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function down(e) {
    if (ended) return;
    e.preventDefault && e.preventDefault();
    audio.init();
    const { x, y } = toLocal(e);
    const hit = U.buttons.find((b) => inR(b, x, y));
    if (hit) {
      if (hit.id !== "skip" && performance.now() < U.lockUntil) return; // a card's buttons wait a moment (no double tap skipping it)
      U.press = hit.id; click(hit.id);
    }
  }
  function up() { U.press = null; }
  function key(e) {
    if (ended || U.card || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const S = core.S; if (S.phase !== "ask") return; // Space and Enter never move a card on
    const k = e.key;
    if (/^[a-zA-Z]$/.test(k)) { audio.init(); if (core.typeKey(k)) audio.tile(); e.preventDefault(); }
    else if (k === "Backspace") { if (core.back()) audio.del(); e.preventDefault(); }
    else if (k === "Enter" && S.mode === "type") { e.preventDefault(); doSubmit(); }
    else if ((k === "1" || k === "2" || k === "3") && S.mode === "pick") { e.preventDefault(); doPick(+k - 1); }
  }
  function click(id) {
    const S = core.S;
    if (id === "skip") return finish({ won: false, passed: true, points: 0 });
    if (id === "again" && U.card === "lockup") { audio.tap(); U.card = null; U.flash = 0; U.shake = 0; U.found = 0; U.mood = { zip: "idle", mops: "idle", sq: "idle" }; core.restartSection(); handleEvents(); newCard(); syncBubble(); return; }
    if (id === "again" && U.card) { audio.tap(); restart(); return; }
    if (id === "back" && U.card) return finish({ won: S.phase === "won", passed: true, points: Math.max(0, Math.round(S.points)) });
    if (id === "next") { audio.tap(); doNext(); return; }
    if (id.startsWith("choice")) return doPick(+id.slice(6));
    if (id === "type") { if (core.toType()) audio.tap(); return; }
    if (id === "choices") { core.toPick(); audio.tap(); return; }
    if (id.startsWith("tile")) { if (core.typeTile(+id.slice(4))) audio.tile(); return; }
    if (id === "del") { if (core.back()) audio.del(); return; }
    if (id === "say") return doSubmit();
  }
  function doPick(i) { const ok = core.pick(i); if (ok != null) afterAnswer(); }
  function doSubmit() { const S = core.S; if (S.mode !== "type" || S.slots.length < core.want()) return; core.submit(); afterAnswer(); }
  function doNext() {
    const S = core.S, was = S.phase;
    core.next(); handleEvents();
    newCard();
    if (S.phase === "won" || S.phase === "lost" || S.phase === "lockup") { U.card = S.phase; U.cardAt = U.t; U.bubble = null; return; }
    syncBubble(was);
  }
  function afterAnswer() { U.resultFor = core.S.q; U.reply = replyText(); handleEvents(); newCard(); syncBubble(); }
  function restart() {
    core = mkCore(); U.card = null; U.bubble = null; U.floats = []; U.flash = 0; U.shake = 0; U.found = 0; U.roverX = TUNING.roverBackX[0]; U.roverF = 1;
    U.mood = { zip: "idle", mops: "idle", sq: "idle" }; U.reply = ""; U.popAt = [];
    if (autoKid) { const prof = autoKid.prof; autoKid = zrMakeKid(core, TUNING, rnd, prof, kidHooks()); autoKid.prof = prof; }
    // a replay skips the first meeting: Zip already knows Squatch, so it goes straight to the first riddle
    core.S.introIdx = WORDS.intro.length - 1; core.next(); handleEvents(); newCard(); syncBubble();
  }
  function finish(res) {
    if (ended) return; ended = true;
    cancelAnimationFrame(rafId);
    canvas.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up); window.removeEventListener("keydown", key); window.removeEventListener("resize", onResize);
    setTimeout(() => audio.close(), 400);
    onEnd(res);
  }
  const onResize = () => layout();
  canvas.addEventListener("pointerdown", down); window.addEventListener("pointerup", up); window.addEventListener("keydown", key); window.addEventListener("resize", onResize);

  /* ---------------- what the rules just did: sound, moods, the rover ---------------- */
  function setMood(zip, mops, sq, secs) { U.mood = { zip, mops, sq }; U.moodUntil = U.t + (secs || 99); }
  function syncBubble() {
    const S = core.S, b = bubbleNow();
    U.bubble = b ? (b.who ? b : { who: "zip", text: b.text }) : null;
    if (U.bubble) { if (U.bubble.who === "zip") { audio.zip(); U.zipTalk = 1.2; } else if (U.bubble.who === "mops") audio.mops(); }
    if (S.phase === "ask") { setMood("idle", "think right", "think", 99); }
  }
  function handleEvents() {
    const S = core.S;
    for (const ev of S.events.splice(0)) {
      switch (ev.type) {
        case "intro": if (ev.i === 1) setMood("idle", "talk right", "worry", 99); else setMood("talk", "idle right", "worry", 99); if (ev.i === 3) { U.qMark = 1.5; audio.warn(1); } break;
        case "pre": setMood("smug", "shrug right", "think", 99); break;
        case "ask": audio.ask(); break;
        case "right": {
          audio.right(ev.how === "typed"); audio.pretzel();
          setMood("laugh", "rear right", "cheer", 99); U.popAt[S.pretzels - 1] = U.t;
          U.floats.push({ text: "+" + ev.gain, x: "pretz", t: U.t, col: "#ffffff" });
          if (ev.cooled) U.floats.push({ text: "COOLER", x: "rover", t: U.t, col: "#8fdcff" });
          break; }
        case "wrong":
          audio.wrong(); setMood("smug", "groan right", "worry", 99); U.flash = 0.8; U.flashCol = "229,83,61"; U.shake = 0.3; U.ping = 1; U.qMark = 1.6;
          if (ev.strikes < TUNING.strikesToLose) audio.warn(ev.strikes);
          break;
        case "found": audio.alarm(); U.flash = 1; U.flashCol = "229,83,61"; U.shake = 0.7; setMood("surprise", "bow right", "sad", 99); U.found = 1; break;
        case "lockup": audio.lose(); break;
        case "win": audio.win(); setMood("laugh", "rear right", "cheer", 99); break;
        case "lose": audio.lose(); setMood("smug", "shrug right", "sad", 99); break;
      }
    }
  }
  function kidHooks() {
    return { pick: (i) => doPick(i), next: () => doNext(), type: (w) => { core.toType(); for (const ch of zrNorm(w)) core.typeKey(ch); doSubmit(); } };
  }

  /* ---------------- the frame ---------------- */
  function step(dt) {
    U.t += dt;
    if (autoKid) autoKid(dt);
    core.update(dt); handleEvents();
    const S = core.S;
    if (S.phase === "result" && U.resultFor !== S.q) afterAnswer(); // the clock ran out: Zip answers anyway
    if (U.t > U.moodUntil && S.phase === "ask") U.mood = { zip: "idle", mops: "think right", sq: "think" };
    U.zipTalk = Math.max(0, U.zipTalk - dt); U.flash = Math.max(0, U.flash - dt * 1.6); U.shake = Math.max(0, U.shake - dt);
    U.ping = Math.max(0, U.ping - dt * 1.5); U.qMark = Math.max(0, U.qMark - dt);
    U.floats = U.floats.filter((f) => U.t - f.t < 1.1);
    // the rover creeps to where the strikes put it
    const st = Math.min(S.strikes, TUNING.strikesToLose);
    const tx = st === 0 ? TUNING.roverBackX[0] + (TUNING.roverBackX[1] - TUNING.roverBackX[0]) * (0.5 + 0.5 * Math.sin(U.t * 0.6)) : TUNING.roverX[st - 1];
    U.roverX += (tx - U.roverX) * Math.min(1, dt * (st === 0 ? 1.2 : 3));
    U.roverF = st === 0 ? (Math.cos(U.t * 0.6) > 0 ? -1 : 1) * 1 : -1;
    // the clock's ticks
    if (S.phase === "ask") { const sec = Math.ceil(S.timeLeft); if (S.timeLeft <= TUNING.lastTickSeconds && sec !== U.tickAt) { U.tickAt = sec; audio.tick(); } }
    else U.tickAt = 99;
  }
  function frame() {
    if (ended) return;
    const nowR = performance.now(); let dt = (nowR - lastReal) / 1000; lastReal = nowR;
    if (!manual && !document.hidden) step(Math.min(0.05, Math.max(0, dt)));
    draw();
    rafId = requestAnimationFrame(frame);
  }

  /* ---------------- drawing ---------------- */
  function ssDrawSkipBtn() { const r = { x: L.skip.x, y: L.skip.y, w: L.skip.w, h: L.skip.h }; ssDrawSkip(ctx, r, WORDS.skip); U.buttons.push(Object.assign({ id: "skip" }, r)); U.textMin = Math.min(U.textMin, 14); }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    U.buttons = [];
    ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, W, H);
    drawScene();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHud();
    drawBubble();
    drawPanel();
    if (U.card === "lockup") { const r = ssLockupCard(ctx, W, H, { cause: WORDS.lockupCause, caption: WORDS.lockupCaption, label: WORDS.tryAgain, pressed: U.press === "again", lines: [["Rover", WORDS.lockupRover, "#59657d", "#ffffff"], ["Squatch", WORDS.lockupSquatch, "#b5562a", "#ffffff"], ["Rover", WORDS.lockupRover2, "#59657d", "#ffffff"]] }); U.buttons.push(Object.assign({ id: "again" }, r)); const p = pulseT(); if (p) ssPulseRing(ctx, r, p); U.textMin = Math.min(U.textMin, 15); }
    else if (U.card) drawCard();
    if (!U.card || U.card === "lockup") ssDrawSkipBtn();
    if (U.flash > 0) { ctx.fillStyle = "rgba(" + U.flashCol + "," + (0.28 * Math.min(1, U.flash)).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
  }
  function worldT() { const k = L.s, sh = U.shake > 0 ? Math.sin(U.t * 70) * 5 * U.shake : 0; ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (L.ox + sh), dpr * L.oy); }
  function roverPose() {
    const S = core.S, st = Math.min(S.strikes, TUNING.strikesToLose), t = U.t;
    const x = U.roverX, y = SPOT.roverY, f = U.roverF, k = 1;
    const ex = x + f * 12, ey = y - 50;
    let ang, len = TUNING.coneLength[st], half = TUNING.coneHalf[st];
    const sq = { x: SPOT.sq.x, y: SPOT.sq.y - 40 };
    const aimSq = Math.atan2(sq.y - ey, sq.x - ex);
    if (st === 0) ang = f > 0 ? -0.5 : Math.PI + 0.5;
    else if (st === 1) ang = Math.PI + 0.12 + Math.sin(t * 1.7) * TUNING.coneSweep[1];
    else if (st === 2) ang = aimSq + Math.sin(t * 2.2) * TUNING.coneSweep[2] + 0.08;
    else ang = aimSq;
    return { x, y, f, k, ex, ey, ang, len, half, st };
  }
  function drawScene() {
    const S = core.S, t = U.t;
    ctx.save(); ctx.beginPath(); ctx.rect(L.scene.x, L.scene.y, L.scene.w, L.scene.h); ctx.clip();
    // sky out to the edges, then the picture
    ctx.fillStyle = "#151a2c"; ctx.fillRect(L.scene.x, L.scene.y, L.scene.w, L.scene.h);
    worldT();
    drawPhobosScene(ctx, { t });
    // ground (PROPOSED ART: the repo's grey Phobos pad, 30-ch3.js m6, #8a8378 with a dark line and craters)
    ctx.fillStyle = "#8a8378"; ctx.fillRect(-1500, 232, 3400, 1200);
    ctx.beginPath(); ctx.moveTo(-1500, 232); ctx.lineTo(1900, 232); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    for (let i = 0; i < 6; i++) { ell(ctx, 30 + i * 80, 262 + (i % 3) * 8, 22, 5); ctx.fillStyle = "#766f65"; ctx.fill(); }
    drawZipShip(ctx, 78, 214, 0.62, { legs: 1, t });                  // Zip's ship, parked far back (from the ship trip)
    // Zip behind his counter
    const zm = U.zipTalk > 0 && !/laugh|surprise|smug/.test(U.mood.zip) ? "talk" : U.mood.zip;
    const surprise = S.phase === "intro" && S.introIdx === 0;
    drawZip(ctx, SPOT.zip.x, SPOT.zip.y, 1.6, -1, surprise ? "surprise" : zm, t);
    if (surprise) { const hop = Math.abs(Math.sin(t * 9)) * 6; void hop; }
    drawBarrel(ctx, SPOT.counter.x - 30, SPOT.counter.y, 0.85); drawBarrel(ctx, SPOT.counter.x + 30, SPOT.counter.y, 0.85); // the repo's pretzel barrels (30-ch3.js d6)
    drawSignBoard(ctx, SPOT.counter.x, SPOT.counter.y);
    const spx = Math.max(TUNING.minTextPx, 13 * L.s) / L.s; U.textMin = Math.min(U.textMin, spx * L.s);
    ctx.font = "900 " + spx + "px " + SS_FONT; ctx.fillStyle = "#7a4a2a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("ZIP'S", SPOT.counter.x, SPOT.counter.y - 36); ctx.fillText("PRETZELS", SPOT.counter.x, SPOT.counter.y - 19);
    // sight cones: Zip's eye on Squatch (always: he sees him), then the rover's
    const zeye = { x: SPOT.zip.x - 1.6 * 2, y: SPOT.zip.y - 56 * 1.6 };
    const zang = Math.atan2(SPOT.sq.y - 50 - zeye.y, SPOT.sq.x - zeye.x);
    // Chapter 1's cone look everywhere (ssDrawCone): Zip's eye is a teaching cone, shown whole on the first meeting only; the rover's shows as it comes near
    const sqp = { x: SPOT.sq.x, y: SPOT.sq.y - 40 };
    if (S.phase === "intro" && !U.card) ssDrawCone(ctx, { x: zeye.x, y: zeye.y, a: zang, half: 0.16, len: Math.hypot(SPOT.sq.x - zeye.x, SPOT.sq.y - 50 - zeye.y) + 16, kind: "person" }, { px: sqp.x, py: sqp.y, S: 76, inside: surprise, all: true });
    const rv = roverPose();
    if (!U.card || U.card === "won") { const edge = ssDistToCone(sqp.x, sqp.y, rv.ex, rv.ey, rv.ang, rv.half, rv.len); ssDrawCone(ctx, { x: rv.ex, y: rv.ey, a: rv.ang, half: rv.half, len: rv.len, kind: "robot" }, { px: sqp.x, py: sqp.y, S: 76, inside: edge <= 0, edge }); }
    // Mops and Squatch (only drawMops and drawMopsSquatch's own functions draw them)
    drawMops(ctx, SPOT.mops.x + 6, SPOT.mops.y, 78, U.mood.mops);
    const shake = U.found > 0 ? Math.sin(t * 40) * 2 : 0;
    drawSquatch(ctx, SPOT.sq.x + shake, SPOT.sq.y, 76, U.mood.sq);
    // the pretzel Zip offers (his first meeting only)
    if (S.phase === "intro" && S.introIdx <= 1) drawPretzel(ctx, 206 - Math.min(1, U.t * 0.3) * 0, 288 + Math.sin(t * 3) * 3, 0.9, "#a8743a");
    // the rover (the ship trip's, from the repo: 30-ch3.js h2)
    drawRover(ctx, rv.x, rv.y, rv.k, rv.f, 1, t * (rv.st >= 2 ? 1.6 : 0.6));
    if (rv.st >= 3 || U.found > 0) { fieldMark("!", rv.x, rv.y - 108, "#e5533d", 40); }
    else if (U.qMark > 0 || rv.st >= 1) { fieldMark("?", rv.x, rv.y - 108, rv.st >= 2 ? "#e5533d" : "#ffffff", 30, rv.st === 1 && U.qMark <= 0 ? 0.0 : 1); }
    if (surprise) fieldMark("!", SPOT.zip.x, SPOT.zip.y - 134, "#ffffff", 36);
    ctx.restore();
  }
  function fieldMark(txt, x, y, col, px, a) {
    if (a === 0) return;
    ctx.save(); ctx.font = "900 " + px + "px " + SS_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = "round";
    const bob = Math.sin(U.t * 8) * 3; ctx.strokeText(txt, x, y + bob); ctx.fillStyle = col; ctx.fillText(txt, x, y + bob); ctx.restore();
  }
  // the pretzel meter (left) and the rover's three lights (right), over the picture
  function drawHud() {
    const S = core.S, n = TUNING.pretzelsToWin, sc = L.scene;
    const sz = Math.max(24, Math.min(30, (sc.w * 0.62 - 20) / n));
    const x0 = sc.x + 12, y0 = sc.y + 14;
    ctx.save();
    ssRR(ctx, x0 - 6, y0 - 6, n * sz + 12, sz + 12, 12); ctx.fillStyle = "rgba(30,36,48,.78)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    for (let i = 0; i < n; i++) {
      const got = i < S.pretzels, pop = U.popAt[i] != null ? Math.max(0, 1 - (U.t - U.popAt[i]) * 2.2) : 0;
      drawPretzel(ctx, x0 + i * sz + sz / 2, y0 + sz / 2, sz / 52 * (1 + pop * 0.5), got ? "#c98a4b" : "rgba(255,255,255,0.5)");
    }
    // the rover's lights: one goes red for each strike
    const lw = 3 * 26 + 40, rx = sc.x + sc.w - lw - 10;
    ssRR(ctx, rx, y0 - 6, lw, sz + 12, 12); ctx.fillStyle = "rgba(30,36,48,.78)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    drawRover(ctx, rx + 22, y0 + sz - 2, 0.34, -1, 1, 0);
    for (let i = 0; i < TUNING.strikesToLose; i++) {
      // AUDIT 2026-12-10: the same eye per chance as pieces 1 to 4, 7 (white, red once used); was a green light going red
      const on = i < S.strikes, ex = rx + 52 + i * 26, ey = y0 + sz / 2;
      ctx.beginPath(); ctx.moveTo(ex - 12, ey); ctx.quadraticCurveTo(ex, ey - 11, ex + 12, ey); ctx.quadraticCurveTo(ex, ey + 11, ex - 12, ey); ctx.closePath();
      ctx.fillStyle = on ? "#e5533d" : "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = on ? "#ffffff" : INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(ex, ey, 3.8, 0, 7); ctx.fillStyle = on ? "#ffffff" : INK; ctx.fill();
    }
    for (const f of U.floats) {
      const a = 1 - (U.t - f.t) / 1.1, fx = f.x === "pretz" ? x0 + Math.max(0, S.pretzels - 1) * sz + sz / 2 : rx + 52; const fy = y0 + sz + 22 + (U.t - f.t) * -14;
      ctx.globalAlpha = Math.max(0, a); font(18, 900); ctx.fillStyle = f.col; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(f.text, fx, fy); ctx.fillText(f.text, fx, fy); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function drawBubble() {
    const b = U.bubble; if (!b || U.card) return;
    const px = L.phone ? 16 : 18, sc = L.scene, h = headBox(b.who);
    U.textMin = Math.min(U.textMin, px);
    ssBubble(ctx, { text: b.text, who: b.who, head: h, W, H, px, maxW: Math.min(sc.w - 20, 380), minX: sc.x + 8, maxX: sc.x + sc.w - 8, minY: sc.y + 78 });
  }
  // ----- the panel under (or beside) the picture: the clock, the answers, NEXT -----
  function panelRows() {
    const P = L.panel, pad = 12, bottom = { y: H - 54, h: 44 };
    return { P, pad, bottom, x: P.x + pad, w: P.w - 2 * pad, top: P.y + (L.land ? 16 : 14), right: P.x + P.w - pad };
  }
  function drawTimer(R) {
    const S = core.S, y = R.top, h = 16, f = Math.max(0, S.timeLeft / TUNING.riddleSeconds), low = S.timeLeft <= TUNING.lastTickSeconds;
    ssRR(ctx, R.x, y, R.w, h, 8); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fill();
    if (f > 0) { ssRR(ctx, R.x, y, Math.max(h, R.w * f), h, 8); ctx.fillStyle = low ? "#e5533d" : "#8fdcff"; ctx.fill(); }
    ssRR(ctx, R.x, y, R.w, h, 8); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    return y + h + 12;
  }
  function drawPanel() {
    const S = core.S, R = panelRows(), P = R.P;
    if (!U.card) {
      ctx.fillStyle = "#1b2140"; if (L.land) ctx.fillRect(P.x, P.y, P.w, P.h); else ctx.fillRect(P.x, P.y, P.w, P.h);
      ctx.fillStyle = "#ffffff"; if (L.land) ctx.fillRect(P.x, P.y, 3, P.h); else ctx.fillRect(P.x, P.y, P.w, 3);
    }
    if (U.card) return;
    const bw = R.w;
    if (S.phase === "intro" || S.phase === "pre") {
      const last = S.phase === "intro" && S.introIdx === WORDS.intro.length - 1;
      const r = { x: R.x + (bw - Math.min(bw, 300)) / 2, y: P.y + P.h / 2 - (L.land ? 40 : 10), w: Math.min(bw, 300), h: 60 };
      const p = pulseT(); if (p) ssPulseRing(ctx, r, p);
      btn("next", r, S.phase === "pre" ? WORDS.next : last ? WORDS.go : WORDS.next, { kind: "go", px: 22 });
      return;
    }
    const compact = L.land && H < 520, bh = compact ? 46 : L.phone ? 54 : 60, gap = compact ? 6 : 10;
    let y = drawTimer(R);
    if (S.phase === "ask" && S.mode === "pick") {
      S.choices.forEach((c, i) => btn("choice" + i, { x: R.x, y: y + i * (bh + gap), w: bw, h: bh }, c.text, { px: 19 }));
      if (core.canType(S.cur)) { const tw = 168, r = { x: R.right - tw, y: R.bottom.y, w: tw, h: R.bottom.h }; btn("type", r, WORDS.typeIt, { px: 16 }); }
    } else if (S.phase === "ask") { // typing
      const n = core.want(), sw = Math.min(40, (bw - (n - 1) * 5) / n), tot = n * sw + (n - 1) * 5, sx0 = R.x + (bw - tot) / 2, sh = compact ? 40 : 48;
      for (let i = 0; i < n; i++) {
        const rr = { x: sx0 + i * (sw + 5), y, w: sw, h: sh };
        ssRR(ctx, rr.x, rr.y, rr.w, rr.h, 8); ctx.fillStyle = S.slots[i] ? "#ffffff" : "rgba(255,255,255,.12)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
        if (S.slots[i]) { font(24, 900); ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(S.slots[i].ch.toUpperCase(), rr.x + rr.w / 2, rr.y + rr.h / 2 + 1); }
      }
      y += sh + (compact ? 6 : 12);
      const cols = Math.min(6, S.tiles.length), tg = 7, tw = Math.max(44, Math.min(compact ? 46 : 58, (bw - (cols - 1) * tg) / cols)), th = compact ? 46 : Math.max(48, tw);
      const rows = Math.ceil(S.tiles.length / cols), gx = R.x + (bw - (cols * tw + (cols - 1) * tg)) / 2;
      S.tiles.forEach((tl, i) => {
        const cx = i % cols, cy = Math.floor(i / cols), r = { x: gx + cx * (tw + tg), y: y + cy * (th + tg), w: tw, h: th };
        if (tl.used) { ssRR(ctx, r.x, r.y, r.w, r.h, 12); ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fill(); }
        else btn("tile" + tl.id, r, tl.ch.toUpperCase(), { px: 24 });
      });
      y += rows * (th + tg);
      const ah = compact ? 46 : 54, ay = Math.min(R.bottom.y - ah - 8, y + 4);
      const w2 = bw - 96 - 10;
      btn("del", { x: R.x, y: ay, w: 96, h: ah }, WORDS.del, { px: 18 });
      const full = S.slots.length >= core.want(), sr = { x: R.x + 106, y: ay, w: w2, h: ah };
      if (full) { const p = pulseT(); if (p) ssPulseRing(ctx, sr, p); }
      btn("say", sr, WORDS.sayIt, { kind: "go", px: 20, dim: !full });
      const cw = 150, r2 = { x: R.right - cw, y: R.bottom.y, w: cw, h: R.bottom.h }; btn("choices", r2, WORDS.choices, { px: 16 });
    } else if (S.phase === "result") {
      S.choices.forEach((c, i) => {
        const r = { x: R.x, y: y + i * (bh + gap), w: bw, h: bh }, picked = S.res && S.res.pick === i;
        ctx.save(); if (!c.ok && !picked) ctx.globalAlpha = 0.4;
        ssRR(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 14); ctx.fillStyle = c.ok ? "#2bc48a" : picked ? "#e5533d" : "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
        font(19, 800); ctx.fillStyle = c.ok || picked ? "#ffffff" : INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c.text, r.x + r.w / 2, r.y + r.h / 2 + 1);
        ctx.restore();
      });
      const ny = y + 3 * (bh + gap) + 2, nh = compact ? 50 : 58, nw = Math.min(bw, 300);
      const r = { x: R.x + (bw - nw) / 2, y: Math.min(ny, R.bottom.y - nh - 6), w: nw, h: nh };
      if (L.land) r.x = R.x + bw - nw;
      const p = pulseT(); if (p) ssPulseRing(ctx, r, p);
      btn("next", r, WORDS.next, { kind: "go", px: 22 });
    }
  }
  // ----- the end card -----
  function drawCard() {
    const S = core.S, won = U.card === "won";
    ctx.save();
    ctx.fillStyle = "rgba(10,14,30,0.7)"; ctx.fillRect(0, 0, W, H);
    const cw = Math.min(W - 24, 460), ch = Math.min(H - 24, 480), cx = (W - cw) / 2, cy = Math.max(12, (H - ch) / 2);
    ssRR(ctx, cx, cy, cw, ch, 22); ctx.fillStyle = "#1e2430"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    const comp = ch < 400;
    font(SS_ENDTITLE, 900); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(won ? WORDS.winTitle : WORDS.loseTitle, W / 2, cy + (comp ? 24 : 34));
    const my = cy + (comp ? ch - 186 : Math.min(262, ch - 218));
    const k = comp ? 0.64 : 1;
    if (won) { drawZip(ctx, W / 2 + 70 * k, my, 1.5 * k, -1, "laugh", U.t); drawMops(ctx, W / 2 - 74 * k, my, 70 * k, "rear right"); drawSquatch(ctx, W / 2 - 4 * k, my, 62 * k, "cheer"); }
    else { drawRover(ctx, W / 2 + 90 * k, my, 1.1 * k, -1, 1, U.t * 1.6); drawMops(ctx, W / 2 - 80 * k, my, 70 * k, "shrug right"); drawSquatch(ctx, W / 2 - 6 * k, my, 62 * k, "sad"); }
    const who = won ? "zip" : "mops", line = won ? WORDS.winZip : WORDS.loseMops;
    const head = won ? { x0: W / 2 + 70 * k - 20, y0: my - 120 * k, x1: W / 2 + 70 * k + 20, y1: my - 90 * k } : { x0: W / 2 - 80 * k + 40, y0: my - 102 * k, x1: W / 2 - 80 * k + 76, y1: my - 72 * k };
    ssBubble(ctx, { text: line, who, head, W, H, px: 18, maxW: cw - 40, minX: cx + 10, maxX: cx + cw - 10, minY: cy + (comp ? 58 : 78) }); U.textMin = Math.min(U.textMin, 18);
    // the pretzels you earned
    const n = TUNING.pretzelsToWin, sz = Math.min(28, (cw - 40) / n), px0 = W / 2 - (n * sz) / 2, py = my + (comp ? 16 : 28);
    for (let i = 0; i < n; i++) drawPretzel(ctx, px0 + i * sz + sz / 2, py, sz / 52, i < S.pretzels ? "#c98a4b" : "rgba(255,255,255,0.28)");
    font(18, 800); ctx.fillStyle = "#8fdcff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(WORDS.pointsLabel + ": " + Math.max(0, Math.round(S.points)), W / 2, py + (comp ? 24 : 34));
    const bw = Math.min(cw - 40, 300), bh = comp ? 44 : 52, bx = (W - bw) / 2;
    const again = { x: bx, y: cy + ch - 2 * bh - (comp ? 20 : 34), w: bw, h: bh }, back = { x: bx, y: cy + ch - bh - (comp ? 8 : 20), w: bw, h: bh };
    const p = pulseT(); if (p) ssPulseRing(ctx, again, p);
    btn("again", again, WORDS.playAgain, { kind: "go", px: 20 });
    btn("back", back, WORDS.backToStory, { px: 18 });
    ctx.restore();
  }

  /* ---------------- start ---------------- */
  layout(); syncBubble(); setMood("surprise", "idle right", "worry", 99); handleEvents(); newCard();
  rafId = requestAnimationFrame(frame);
  // hooks for the tests (and nothing else)
  const api = {
    get core() { return core; }, get S() { return core.S; }, U, get L() { return L; }, get ended() { return ended; },
    step(dt, n) { for (let i = 0; i < (n || 1); i++) step(dt); draw(); },
    manual(on) { manual = !!on; },
    click, pick: doPick, next: doNext, submit: doSubmit, afterAnswer, replyNow: () => U.reply,
    autoplay(name) { const prof = ZR_KIDS[name || "typical"]; autoKid = zrMakeKid(core, TUNING, rnd, prof, kidHooks()); autoKid.prof = prof; },
    stopAuto() { autoKid = null; },
  };
  canvas.__zr = api; window.__zr = api;
  return api;
}
