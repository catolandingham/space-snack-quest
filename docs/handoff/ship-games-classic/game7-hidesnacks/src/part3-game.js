
/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card (opened by HOW TO PLAY on the start screen and "?" during play). All words PROPOSED (WORDS.md). ---------- */
const SHIP_RULES = {"title": "HOW TO PLAY", "button": "GOT IT", "how": "HOW TO PLAY", "skip": "SKIP · game", "lines": ["Hide your 5 snack crates in your cargo hold.", "Take turns tapping a square in the other hold.", "Red burst: you hit a crate. Grey dot: a miss.", "Hit every square of a crate to sink it.", "Sink all 5 crates first to win."]};
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => { // a little hold: one crate, two hits on it, one miss
  const n = 6, m = 3, c = Math.min(w / n, h / m), gx = x + w / 2 - (n * c) / 2, gy = y + h / 2 - (m * c) / 2; ctx.save();
  ssRR(ctx, gx - 4, gy - 4, n * c + 8, m * c + 8, 8); ctx.fillStyle = "#59657d"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  for (let r = 0; r < m; r++) for (let q = 0; q < n; q++) { ctx.fillStyle = (r + q) % 2 ? "#43507b" : "#3c4870"; ctx.fillRect(gx + q * c, gy + r * c, c, c); }
  ssRR(ctx, gx + c + 3, gy + c + 3, 3 * c - 6, c - 6, 6); ctx.fillStyle = "#b8642e"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#1e2430"; ctx.stroke();
  const burst = (cx, cy) => { ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? c * 0.2 : c * 0.42; ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } ctx.closePath(); ctx.fillStyle = "#e5533d"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#1e2430"; ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, c * 0.09, 0, 7); ctx.fillStyle = "#ffffff"; ctx.fill(); };
  burst(gx + 1.5 * c, gy + 1.5 * c); burst(gx + 2.5 * c, gy + 1.5 * c);
  ctx.beginPath(); ctx.arc(gx + 4.5 * c, gy + 0.5 * c, c * 0.17, 0, 7); ctx.fillStyle = "#8a9bbd"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#1e2430"; ctx.stroke();
  ctx.restore(); };
function startShipGame(canvas, opts) {
  const SSP = ssPauser(), performance = SSP.perf, setTimeout = SSP.setTimeout, clearTimeout = SSP.clearTimeout, requestAnimationFrame = SSP.raf; // (paused while the rules card is open)
  const RULES = { open: false, title: SHIP_RULES.title, lines: SHIP_RULES.lines, button: SHIP_RULES.button, diagram: SHIP_RULES_DIAGRAM };
  function openRules() { RULES.open = true; SSP.pause(); }
  function closeRules() { SSP.resume(); }
  canvas.__shipRules = { R: RULES, P: SSP }; // (for the automatic tests)
  opts = opts || {};
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : function () {};
  const ctx = canvas.getContext('2d');
  const OL = '#1e2430';
  // Yellow means only "go here and act". It is drawn ONLY through the APPROVED YELLOW block (goBox) and the ship UI's ssPulseRing.
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const N = TUNING.gridSize;
  let W = 0, H = 0, dpr = 1, L = {};
  let alive = true, rafId = 0;
  const now = () => performance.now();
  const S = {
    screen: 'start', mode: 'mops', first: 1, turn: 1, placing: 1, sel: null, pass: null,
    layouts: { 1: [], '-1': [] }, boards: { 1: null, '-1': null }, viewer: 1,
    shotDone: false, lastHit: false, busy: false, timers: [], anims: [], labels: [], marks: {}, lastShot: null,
    buttons: [], press: null, result: null, bubble: null, saidSmug: false, sunkBy: { 1: 0, '-1': 0 }, shots: { 1: 0, '-1': 0 },
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, lastInput: now(), waitSince: now(), endShownAt: 0, wiggle: null, startedAt: now(),
  };
  S.layouts[1] = HS.randomLayout(N, TUNING.crates); S.layouts[-1] = HS.randomLayout(N, TUNING.crates);
  const dimCanvas = {};
  const rivets = []; for (let i = 0; i < 40; i++) rivets.push([Math.random(), Math.random()]);

  /* ---------- sound (Web Audio, starts after first tap) ---------- */
  let AC = null;
  function audioOn() {
    if (!TUNING.sound) return;
    try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
  }
  function blip(freq, dur, type, vol, slideTo, delay) {
    if (!AC || !TUNING.sound) return;
    const t = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(TUNING.volume * (vol || 1), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function thud(delay) { if (!AC) return; for (let i = 0; i < 4; i++) blip(90 + Math.random() * 60, 0.09, 'square', 0.35, 50, (delay || 0) + i * 0.035); }
  const SFX = {
    tap: () => blip(880, 0.05, 'triangle', 0.6),
    select: () => blip(620, 0.07, 'triangle', 0.8),
    move: () => { blip(300, 0.07, 'triangle', 0.9); blip(380, 0.06, 'triangle', 0.6, 0, 0.05); },
    turn: () => { blip(500, 0.06, 'triangle', 0.7); blip(700, 0.06, 'triangle', 0.6, 0, 0.06); },
    drop: () => blip(1200, TUNING.shotMs / 1000, 'sine', 0.35, 300),
    hit: () => { thud(0); blip(520, 0.08, 'square', 0.4); blip(260, 0.18, 'square', 0.35, 110, 0.05); },
    miss: () => { blip(240, 0.08, 'sine', 0.6, 160); blip(180, 0.1, 'sine', 0.4, 120, 0.07); },
    sunk: () => { thud(0); [392, 523, 659, 523, 784].forEach((f, i) => blip(f, 0.09, 'triangle', 0.8, 0, 0.12 + i * 0.08)); },
    nope: () => blip(160, 0.12, 'square', 0.35),
    bleat: () => { blip(420, 0.12, 'sawtooth', 0.3, 380); blip(400, 0.12, 'sawtooth', 0.3, 440, 0.11); blip(430, 0.18, 'sawtooth', 0.3, 300, 0.22); },
    win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.16, 'triangle', 0.9, 0, i * 0.1)); },
    lose: () => { blip(392, 0.25, 'triangle', 0.8, 330); blip(330, 0.25, 'triangle', 0.8, 262, 0.25); blip(262, 0.45, 'triangle', 0.8, 196, 0.5); },
  };

  /* ---------- timers driven by the frame loop (stop() kills them all; they wait while the rules card is open) ---------- */
  function after(ms, fn) { S.timers.push({ at: now() + ms, fn }); }

  /* ---------- layout ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width || canvas.clientWidth || 390);
    H = Math.max(200, r.height || canvas.clientHeight || 844);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const m = TUNING.margin;
    L = {}; L.skip = ssSkipRect(ctx, W, SHIP_RULES.skip); // the repo's SKIP: top right (skip.js)
    if (W / H < 1.05) {           // phone held upright: Mops on top, the big hold, then your small hold with Squatch beside it
      const topH = Math.round(clamp(H * 0.185, 96, 170));
      const cb = Math.floor(clamp((W - 2 * m) / N, 20, TUNING.maxCell));
      const bigX = Math.round((W - N * cb) / 2), bigY = topH + 34;
      const below = bigY + N * cb + 10;
      const actH = 56, co = Math.floor(clamp((H - below - 26 - actH - 18) / N, TUNING.ownCellMin, TUNING.ownCellMax));
      const ownX = W - m - N * co, ownY = below + 26;
      const ms = Math.min(120, Math.max(70, topH - 12));
      const mx = Math.max(ms * 0.7 + 6, Math.min(W * 0.2, 140));
      const bubX = mx + ms * 0.52 + 8;
      const sqSize = Math.max(70, Math.min(170, H - below - 30, ownX * 1.2));
      Object.assign(L, { portrait: true, topH,
        big: { x: bigX, y: bigY, cell: cb }, own: { x: ownX, y: ownY, cell: co },
        act: { x: ownX, y: ownY + N * co + 10, w: N * co, h: actH },
        place: { hintY: below + 20, shuffle: { x: ownX, y: below + 52, w: N * co, h: 54 }, ready: { x: ownX, y: below + 52 + 54 + 16, w: N * co, h: 60 } },
        mops: { x: mx, y: topH - 4, size: ms },
        squatch: { x: Math.max(56, ownX / 2), y: H - 8, size: sqSize },
        bubble: { x: bubX, w: Math.max(150, W - bubX - 10), cy: Math.max(36, (topH - 4) * 0.42), tail: 'left' } });
    } else {                      // iPad sideways / desktop: the two holds on the left, Mops and Squatch in a panel on the right
      const pw = Math.round(clamp(W * 0.3, TUNING.sidePanelMin, TUNING.sidePanelMax));
      const leftW = W - pw - 3 * m;
      let co = Math.floor(clamp(leftW * 0.032, TUNING.ownCellMin, TUNING.ownCellMax));
      let cb = Math.floor(Math.min((H - 2 * m - 70) / N, (leftW - 24 - N * co) / N, TUNING.maxCell));
      cb = Math.max(TUNING.minCell, cb);
      const tot = N * cb + 24 + N * co, x0 = Math.round(m + (leftW - tot) / 2);
      const short = H < 560; // a phone on its side (844x390): the big hold uses the full height (its name sits in the thin strip above it)
      const bigY = short ? Math.max(28, H - 6 - N * cb) : Math.round((H - N * cb) / 2 + 16);
      const ownX = x0 + N * cb + 24, ownY = bigY;
      const px = W - pw - m, pcx = px + pw / 2, cs = Math.min(H * 0.26, pw * 0.8);
      Object.assign(L, { portrait: false,
        big: { x: x0, y: bigY, cell: cb }, own: { x: ownX, y: ownY, cell: co },
        act: { x: ownX, y: ownY + N * co + 18, w: N * co, h: 60 },
        place: { hintY: ownY + 10, shuffle: { x: ownX, y: ownY + 90, w: N * co, h: 56 }, ready: { x: ownX, y: ownY + 90 + 56 + 16, w: N * co, h: 60 } },
        mops: { x: pcx + cs * 0.12, y: H * 0.5, size: cs },
        squatch: { x: pcx - 18, y: H - 16, size: cs },
        bubble: { x: px, w: pw, bottom: H * 0.5 - cs * 1.02, tail: 'down' } });
      L.short = short; L.labelDy = short ? 14 : 24;
      if (short) { // Squatch at the left of the panel, Mops lower down at the right with his bubble over him, so the bubble never covers him
        const ms = Math.min(cs, 92);
        L.mops = { x: px + pw - 70, y: Math.round(H * 0.77), size: ms };
        L.squatch = { x: px + 55, y: H - 8, size: Math.min(cs, 100) };
        L.bubble = { x: px, w: pw, bottom: L.mops.y - ms * 1.02, tail: 'down' };
      }
    }
    S.markCache = null;
  }

  /* ---------- helpers ---------- */
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function text(s, x, y, size, color, align, weight) {
    ctx.font = `${weight || 800} ${Math.max(14, size)}px ${FONT}`;
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function wrap(s, maxW, size) {
    ctx.font = `800 ${size}px ${FONT}`;
    const words = s.split(' '), lines = []; let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  // the real game's button: flat, 3px dark border, pressed = darker (never smaller), no shadow. Green = go on, blue = the mode switch, white = the rest.
  function button(id, x, y, w, h, label, color, opt) {
    opt = opt || {};
    w = Math.max(44, w); h = Math.max(44, h);
    const pressed = S.press === id, white = color === '#ffffff', rad = h > 72 ? 16 : h / 2;
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    if (opt.pulse && !RULES.open) ssPulseRing(ctx, { x, y, w, h }, opt.pulse, rad); // the real big button's soft ring after waiting 3 s
    rr(x, y, w, h, rad); ctx.fillStyle = pressed && color === '#2bc48a' ? '#1f9a6c' : color; ctx.fill();
    if (pressed && color !== '#2bc48a') { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill(); }
    ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    if (label) text(label, x + w / 2, y + h / 2, opt.font || TUNING.buttonFont, white ? OL : '#ffffff', 'center', 800);
    ctx.restore();
    S.buttons.push({ id, x, y, w, h });
  }
  const pulseT = () => { const d = now() - S.waitSince; return d >= TUNING.pulseAfterMs ? (d - TUNING.pulseAfterMs) / 1000 + 0.001 : 0; };
  const isHuman = side => S.mode === 'two' || side === 1;
  function say(line, prio) {
    prio = prio || 1;
    const b = S.bubble;
    if (b && now() < b.until && (b.prio || 0) > prio) return;
    S.bubble = { text: line, until: now() + TUNING.bubbleMs, at: now(), prio };
    if (line === WORDS.mWin || line === WORDS.mStart) SFX.bleat();
  }
  function sMood(m, ms) { S.sMood = m; S.sMoodUntil = ms ? now() + ms : Infinity; }
  function mMood(m, ms) { S.mMood = m; S.mMoodUntil = ms ? now() + ms : Infinity; }
  const cratesLeft = side => S.boards[side] ? S.boards[side].sunk.filter(x => !x).length : TUNING.crates.length;

  /* ---------- which hold is drawn where ----------
     The big hold is the one you tap (the other side's); the small one is yours. Against Mops "you" is always Squatch;
     with two players it is whoever holds the device now. While hiding crates the big hold is your own. */
  function gridOf(boardSide) { // 'big' | 'own' | null
    if (S.screen === 'place') return boardSide === S.placing ? 'big' : null;
    return boardSide === -S.viewer ? 'big' : boardSide === S.viewer ? 'own' : null;
  }
  function cellRect(g, k) { const G = L[g], r = Math.floor(k / N), c = k % N; return { x: G.x + c * G.cell, y: G.y + r * G.cell, w: G.cell, h: G.cell }; }
  function cellAt(x, y) { const G = L.big; const c = Math.floor((x - G.x) / G.cell), r = Math.floor((y - G.y) / G.cell); return (r >= 0 && c >= 0 && r < N && c < N) ? r * N + c : -1; }

  /* ---------- game flow ---------- */
  function resetBoards() {
    S.boards = { 1: null, '-1': null }; S.result = null; S.sunkBy = { 1: 0, '-1': 0 }; S.shots = { 1: 0, '-1': 0 };
    S.labels = []; S.anims = []; S.timers = []; S.lastShot = null; S.saidSmug = false; S.sel = null; S.busy = false; S.shotDone = false; S.lastHit = false;
    S.layouts[1] = HS.randomLayout(N, TUNING.crates); S.layouts[-1] = HS.randomLayout(N, TUNING.crates);
    S.bubble = null; sMood('idle'); mMood('idle'); S.startedAt = now(); S.lastInput = now();
  }
  function newGame(mode, first) {
    S.mode = mode; S.first = first; resetBoards();
    if (mode === 'mops') { S.viewer = 1; S.placing = 1; S.screen = 'place'; S.waitSince = now(); say(WORDS.mHide, 1); mMood('talk', 1400); }
    else showPass(first, 'place');
  }
  function showPass(who, kind) { S.screen = 'pass'; S.pass = { who, kind }; S.waitSince = now(); S.bubble = null; S.sel = null; S.busy = false; }
  function passReady() {
    const p = S.pass; S.pass = null;
    if (p.kind === 'place') { S.placing = p.who; S.viewer = p.who; S.screen = 'place'; S.waitSince = now(); say(WORDS.mHide, 1); return; }
    S.viewer = p.who; S.turn = p.who; S.screen = 'play';
    if (!S.shots[1] && !S.shots[-1]) { say(WORDS.mStart, 1); mMood('talk', 1400); }
    beginTurn();
  }
  function placeReady() {
    S.boards[S.placing] = HS.newBoard(N, S.layouts[S.placing]); S.sel = null;
    if (S.mode === 'mops') {
      S.boards[-1] = HS.newBoard(N, S.layouts[-1]);
      S.screen = 'play'; S.viewer = 1; S.turn = S.first;
      say(WORDS.mStart, 1); mMood('talk', 1400);
      beginTurn(); return;
    }
    if (S.placing === S.first) showPass(-S.first, 'place'); else showPass(S.first, 'shoot');
  }
  function beginTurn() {
    S.busy = false; S.shotDone = false; S.lastInput = now(); S.waitSince = now();
    if (!isHuman(S.turn)) { S.busy = true; mMood('think', TUNING.mopsThinkMs + 200); after(TUNING.mopsThinkMs, mopsFire); }
  }
  function fireAt(side, k, done) { // `side` taps square k of the other side's hold
    S.busy = true;
    const target = -side, g = gridOf(target);
    SFX.drop();
    S.anims.push({ kind: 'drop', board: target, k, t0: now(), dur: TUNING.shotMs, done: () => {
      const res = HS.fire(S.boards[target], k); if (!res) { S.busy = false; return; }
      S.shots[side]++; S.lastShot = { board: target, k }; S.marks[target + ':' + k] = now();
      if (res.sunk >= 0) S.sunkBy[side]++;
      const cr = g ? cellRect(g, k) : null;
      if (cr) S.labels.push({ text: res.sunk >= 0 ? WORDS.sunk : res.hit ? WORDS.hit : WORDS.miss, kind: res.sunk >= 0 ? 'sunk' : res.hit ? 'hit' : 'miss', x: cr.x + cr.w / 2, y: cr.y, t0: now(), small: g === 'own' });
      react(side, res);
      if (res.all) { finishGame(side); return; }
      done(res);
    } });
  }
  function react(side, res) {
    if (!res.hit) { SFX.miss(); if (side === -1) mMood('shrug', 900); return; }
    if (res.sunk >= 0) SFX.sunk(); else SFX.hit();
    if (side === 1) { say(res.sunk >= 0 ? WORDS.mYouSank : WORDS.mOw, res.sunk >= 0 ? 3 : 2); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
    else {
      const smug = !S.saidSmug && !res.all && cratesLeft(1) <= TUNING.smugWhenCratesLeft && cratesLeft(-1) > cratesLeft(1);
      if (smug) { S.saidSmug = true; say(WORDS.mSmug, 3); mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); return; } // (instead of his sink line)
      say(res.sunk >= 0 ? WORDS.mISank : WORDS.mFound, res.sunk >= 0 ? 3 : 2); mMood(res.sunk >= 0 ? 'headbutt' : 'gloat', TUNING.mopsReactMs); sMood(res.sunk >= 0 ? 'facepalm' : 'worry', TUNING.squatchReactMs);
    }
  }
  function humanFire(k) {
    S.lastInput = now(); if (S.sMood === 'fidget') sMood('idle');
    fireAt(S.turn, k, res => {
      S.lastHit = res.hit;
      if (S.mode === 'mops') {
        if (res.hit && TUNING.extraShotOnHit) { after(250, beginTurn); return; }
        after(TUNING.afterKidShotMs, () => { if (S.screen !== 'play') return; S.turn = -1; beginTurn(); });
      } else { S.busy = false; S.shotDone = true; S.waitSince = now(); } // two players: look at the result, then DONE and pass the device
    });
  }
  function mopsFire() {
    if (S.screen !== 'play') return;
    const cfg = TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;
    const k = HS.mopsShot(HS.view(S.boards[1]), cfg);
    fireAt(-1, k, res => {
      if (res.hit && TUNING.extraShotOnHit) { after(TUNING.afterMopsShotMs, beginTurn); return; }
      after(TUNING.afterMopsShotMs, () => { if (S.screen !== 'play') return; S.turn = 1; beginTurn(); });
    });
  }
  function twoDone() {
    if (TUNING.extraShotOnHit && S.lastHit) { beginTurn(); return; }
    showPass(-S.turn, 'shoot');
  }
  function finishGame(winner) {
    S.busy = true; S.screen = 'over'; S.sel = null;
    S.result = { winner, mode: S.mode, shots: { ...S.shots }, points: (winner === 1 ? TUNING.pointsWin : 0) + TUNING.pointsPerCrate * S.sunkBy[1] };
    if (winner === 1) { say(WORDS.mLose, 9); mMood('lose'); sMood('cheer'); SFX.win(); }
    else { say(WORDS.mWin, 9); mMood('win'); sMood('facepalm'); if (S.mode === 'two') SFX.win(); else SFX.lose(); }
    S.bubble.until = Infinity;
    after(TUNING.overDelayMs, () => { S.screen = 'end'; S.endShownAt = now(); });
  }
  function exit(result) {
    if (!alive) return;
    stop();
    onEnd(result);
  }

  /* ---------- hiding crates ---------- */
  function crateAt(lay, k) { for (let i = 0; i < lay.length; i++) if (HS.cellsOf(lay[i], N).includes(k)) return i; return -1; }
  function tryPlace(lay, idx, k, dirs) { // put crate idx so it covers square k, nearest fit first
    const r = Math.floor(k / N), c = k % N, len = lay[idx].len;
    for (const dir of dirs) for (let o = 0; o < len; o++) {
      const cr = { len, dir, r: dir === 'v' ? r - o : r, c: dir === 'h' ? c - o : c };
      if (HS.fits(lay, idx, cr, N)) return cr;
    }
    return null;
  }
  function placeTap(k) {
    if (k < 0) return;
    const lay = S.layouts[S.placing], i = crateAt(lay, k);
    S.lastInput = now(); S.waitSince = now();
    if (i >= 0 && S.sel === i) { // tap the picked crate again: turn it
      const cur = lay[i], other = cur.dir === 'h' ? 'v' : 'h';
      const same = { ...cur, dir: other };
      const cr = HS.fits(lay, i, same, N) ? same : tryPlace(lay, i, k, [other]);
      if (cr) { lay[i] = cr; SFX.turn(); } else { S.wiggle = { crate: i, t0: now() }; SFX.nope(); }
      return;
    }
    if (i >= 0) { S.sel = i; SFX.select(); return; }
    if (S.sel === null) { S.wiggle = { all: true, t0: now() }; SFX.nope(); return; }
    const cr = tryPlace(lay, S.sel, k, [lay[S.sel].dir, lay[S.sel].dir === 'h' ? 'v' : 'h']);
    if (cr) { lay[S.sel] = cr; SFX.move(); } else { S.wiggle = { crate: S.sel, t0: now() }; SFX.nope(); }
  }

  /* ---------- player input ---------- */
  function gridTap(p) {
    const k = cellAt(p.x, p.y);
    if (S.screen === 'place') { placeTap(k); return; }
    if (S.screen !== 'play' || S.busy || S.shotDone || S.anims.length || !isHuman(S.turn) || k < 0) return;
    const b = S.boards[-S.turn];
    if (b.shot[k]) { S.wiggle = { k, t0: now() }; SFX.nope(); return; }
    humanFire(k);
  }
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }
  function hitButton(p) {
    for (let i = S.buttons.length - 1; i >= 0; i--) {
      const b = S.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.id;
    }
    return null;
  }
  function onDown(e) {
    if (!alive) return;
    e.preventDefault();
    audioOn();
    const p = pos(e);
    if (ssRulesTap(RULES, p.x, p.y, closeRules)) { SFX.tap(); S.press = null; return; }
    const id = hitButton(p);
    if (id) { S.press = id; return; }
    if (S.screen === 'place' || S.screen === 'play') gridTap(p);
  }
  function onUp(e) {
    if (!alive) return;
    if (RULES.open) { S.press = null; return; }
    const p = pos(e);
    const id = hitButton(p);
    const pressed = S.press; S.press = null;
    if (pressed && id === pressed) pressButton(id);
  }
  function pressButton(id) {
    SFX.tap();
    if (id === 'skip') { exit({ won: false, passed: true, points: 0 }); return; }
    if (id === 'rules' || id === 'help') { openRules(); return; }
    if (id === 'mode-mops') { newGame('mops', TUNING.firstTurn === 'mops' ? -1 : 1); return; }
    if (id === 'mode-two') { newGame('two', 1); return; }
    if (id === 'shuffle' && S.screen === 'place') { S.layouts[S.placing] = HS.randomLayout(N, TUNING.crates); S.sel = null; S.waitSince = now(); SFX.move(); return; }
    if (id === 'ready' && S.screen === 'place') { placeReady(); return; }
    if (id === 'imready' && S.screen === 'pass') { passReady(); return; }
    if (id === 'done' && S.screen === 'play' && S.shotDone) { twoDone(); return; }
    if (S.screen === 'end') {
      if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
      if (id === 'again') {
        if (S.mode === 'two') newGame('two', S.result ? -S.result.winner : 1); // whoever lost goes first
        else newGame('mops', TUNING.firstTurn === 'mops' ? -1 : 1);
      } else if (id === 'switch') {
        const m = S.mode === 'two' ? 'mops' : 'two';
        newGame(m, m === 'mops' && TUNING.firstTurn === 'mops' ? -1 : 1);
      } else if (id === 'back') {
        const r = S.result || { winner: -1, points: 0 };
        exit({ won: r.winner === 1, passed: true, points: r.points });
      }
    }
  }
  // Space / Enter never skip anything: swallow them while the game runs.
  function onKey(e) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }
