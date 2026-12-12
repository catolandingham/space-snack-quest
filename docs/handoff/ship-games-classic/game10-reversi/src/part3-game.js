
/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card (opened by HOW TO PLAY on the start screen and "?" during play). All words PROPOSED (WORDS.md). ---------- */
const SHIP_RULES = {"title": "HOW TO PLAY", "button": "GOT IT", "how": "HOW TO PLAY", "skip": "SKIP · game", "lines": ["Put a cookie on a square with the dashed line.", "Mops's cookies in a line between yours flip over.", "Lines go across, up and down, or slanted.", "No move? Tap PASS.", "When nobody can move, most cookies wins."]};
// PROPOSED ART: the two sides of a snack cookie. Squatch's side: chocolate with dark chips. Mops's side: white vanilla frosting with
// pink and blue sprinkles on a thin baked rim. Never yellow or gold. (flat cartoon, thick dark outline)
const RV_CHIPS = [[-0.42, -0.3], [0.18, -0.48], [0.45, 0.05], [-0.1, 0.12], [-0.4, 0.42], [0.22, 0.45]];
const RV_SPRINKLES = [[-0.4, -0.28, 0.6, '#ff6fa3'], [0.1, -0.5, -0.4, '#4aa8ff'], [0.42, -0.1, 1.2, '#ff6fa3'], [-0.12, 0.08, 0.1, '#4aa8ff'], [-0.42, 0.34, -0.9, '#4aa8ff'], [0.2, 0.42, 0.4, '#ff6fa3']];
function rvDrawCookie(ctx, cx, cy, r, side, sx, lw) { // sx = how wide (1 = flat on the tray, 0 = edge-on mid-flip)
  sx = Math.max(0.06, sx == null ? 1 : sx); lw = lw || Math.max(2, r * 0.13);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, 1);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  if (side === 1) {
    ctx.fillStyle = '#6b3a1f'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fillStyle = '#7d4626'; ctx.fill();
    ctx.fillStyle = '#2e170a';
    for (const [x, y] of RV_CHIPS) { ctx.beginPath(); ctx.ellipse(x * r, y * r, r * 0.13, r * 0.1, 0.5, 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.fillStyle = '#b07a50'; ctx.fill();
    ctx.beginPath(); // the frosting: a soft wavy blob
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = r * (0.8 + 0.05 * Math.sin(a * 6)); i ? ctx.lineTo(rr * Math.cos(a), rr * Math.sin(a)) : ctx.moveTo(rr * Math.cos(a), rr * Math.sin(a)); }
    ctx.closePath(); ctx.fillStyle = '#f7f5f2'; ctx.fill();
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, r * 0.11);
    for (const [x, y, a, col] of RV_SPRINKLES) { ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x * r - Math.cos(a) * r * 0.11, y * r - Math.sin(a) * r * 0.11); ctx.lineTo(x * r + Math.cos(a) * r * 0.11, y * r + Math.sin(a) * r * 0.11); ctx.stroke(); }
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.lineWidth = lw / Math.max(sx, 0.5); ctx.strokeStyle = '#1e2430'; ctx.stroke();
  ctx.restore();
}
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => { // a row of the tray: chocolate, frosting, frosting, the new chocolate -> all chocolate
  const n = 4, c = Math.min(w / (2 * n + 1.4), h * 0.8), tw = n * c, gx1 = x + w / 2 - tw - c * 0.7, gx2 = x + w / 2 + c * 0.7, gy = y + h / 2 - c / 2;
  ctx.save();
  for (const gx of [gx1, gx2]) {
    ssRR(ctx, gx - 4, gy - 4, tw + 8, c + 8, 8); ctx.fillStyle = '#59657d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    for (let q = 0; q < n; q++) { ctx.fillStyle = q % 2 ? '#2a7468' : '#2f8072'; ctx.fillRect(gx + q * c, gy, c, c); }
  }
  [1, -1, -1, 1].forEach((s, q) => rvDrawCookie(ctx, gx1 + q * c + c / 2, gy + c / 2, c * 0.38, s, 1, 2));
  ctx.beginPath(); ctx.arc(gx1 + 3.5 * c, gy + c / 2, c * 0.46, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); // the new one: a white ring
  for (let q = 0; q < n; q++) rvDrawCookie(ctx, gx2 + q * c + c / 2, gy + c / 2, c * 0.38, 1, 1, 2);
  const ax = x + w / 2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(ax - c * 0.35, gy + c / 2); ctx.lineTo(ax + c * 0.3, gy + c / 2); ctx.moveTo(ax + c * 0.08, gy + c * 0.28); ctx.lineTo(ax + c * 0.32, gy + c / 2); ctx.lineTo(ax + c * 0.08, gy + c * 0.72); ctx.stroke();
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
  // Yellow means only "go here and act". It is drawn ONLY through the APPROVED YELLOW block (goBox, round the squares you may use)
  // and the ship UI's ssPulseRing (a green button that has waited 3 s).
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const N = TUNING.boardSize;
  let W = 0, H = 0, dpr = 1, L = {};
  let alive = true, rafId = 0;
  const now = () => performance.now();
  const S = {
    screen: 'start', mode: 'mops', first: 1, turn: 1, board: RV.newBoard(N), legal: [], passFor: 0,
    busy: false, timers: [], anims: [], buttons: [], press: null, result: null, bubble: null, saidSmug: false, last: -1, moves: 0,
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, lastInput: now(), waitSince: now(), endShownAt: 0, wiggle: null, startedAt: now(),
  };
  const dimCanvas = {};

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
  const SFX = {
    tap: () => blip(880, 0.05, 'triangle', 0.6),
    place: () => { blip(200, 0.08, 'sine', 0.9, 120); blip(640, 0.05, 'triangle', 0.5, 0, 0.02); },
    flip: (i, delay) => blip(520 + 60 * Math.min(i, 10), 0.06, 'triangle', 0.55, 0, delay),
    corner: () => [523, 784, 1046].forEach((f, i) => blip(f, 0.09, 'triangle', 0.7, 0, 0.1 + i * 0.07)),
    pass: () => { blip(300, 0.1, 'triangle', 0.6); blip(240, 0.14, 'triangle', 0.6, 0, 0.11); },
    nope: () => blip(160, 0.12, 'square', 0.35),
    bleat: () => { blip(420, 0.12, 'sawtooth', 0.3, 380); blip(400, 0.12, 'sawtooth', 0.3, 440, 0.11); blip(430, 0.18, 'sawtooth', 0.3, 300, 0.22); },
    win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.16, 'triangle', 0.9, 0, i * 0.1)); },
    lose: () => { blip(392, 0.25, 'triangle', 0.8, 330); blip(330, 0.25, 'triangle', 0.8, 262, 0.25); blip(262, 0.45, 'triangle', 0.8, 196, 0.5); },
    tie: () => { blip(523, 0.14, 'triangle', 0.8); blip(523, 0.14, 'triangle', 0.8, 0, 0.18); blip(659, 0.22, 'triangle', 0.8, 0, 0.36); },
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
    if (W / H < 1.05) {           // phone held upright: Mops on top, the tray, the score, then Squatch with the hint / PASS beside him
      const topH = Math.round(clamp(H * 0.185, 96, 170));
      const cb = Math.floor(clamp((W - 2 * m) / N, 20, TUNING.maxCell));
      const bx = Math.round((W - N * cb) / 2), by = topH + 26;
      const scoreY = by + N * cb + 12;
      const actX = Math.round(clamp(W * 0.36, 120, 220)), actW = W - actX - m;
      const textY = scoreY + 44 + 20, actY = textY + 18;
      const ms = Math.min(120, Math.max(70, topH - 12));
      const mx = Math.max(ms * 0.7 + 6, Math.min(W * 0.2, 140));
      const bubX = mx + ms * 0.52 + 8;
      const sqSize = Math.max(70, Math.min(170, H - scoreY - 44 - 16, actX * 1.25));
      Object.assign(L, { portrait: true, topH,
        board: { x: bx, y: by, cell: cb },
        score: { x: bx, y: scoreY, w: N * cb, h: 44 },
        text: { x: actX + actW / 2, y: textY, w: actW },
        act: { x: actX, y: actY, w: actW, h: 56 },
        mops: { x: mx, y: topH - 4, size: ms },
        squatch: { x: Math.max(52, actX / 2), y: H - 8, size: sqSize },
        bubble: { x: bubX, w: Math.max(150, W - bubX - 10), cy: Math.max(36, (topH - 4) * 0.42), tail: 'left' } });
    } else if (H < 560) {         // a phone on its side (844x390): the tray down the left, full height; the score, the hint and Mops and Squatch on the right
      const cb = Math.max(TUNING.minCell, Math.floor(Math.min((H - 2 * m - 6) / N, TUNING.maxCell)));
      const bx = m + 6, by = Math.round((H - N * cb) / 2), rx = bx + N * cb + 18, rw = W - rx - m;
      const scoreY = L.skip.y + L.skip.h + 10, aw = Math.round(rw * 0.46);
      const actY = scoreY + 44 + 34, sqSize = Math.max(70, Math.min(140, H - (actY + 56) - 14)), ms = Math.max(70, Math.min(120, H * 0.31));
      const bubX = rx + aw + 8;
      Object.assign(L, { portrait: false, short: true,
        board: { x: bx, y: by, cell: cb },
        score: { x: rx, y: scoreY, w: Math.min(rw, 340), h: 44 },
        text: { x: rx + aw / 2, y: actY - 16, w: aw },
        act: { x: rx, y: actY, w: aw, h: 56 },
        mops: { x: rx + rw * 0.74, y: H - 10, size: ms },
        squatch: { x: rx + rw * 0.22, y: H - 8, size: sqSize },
        bubble: { x: bubX, w: W - bubX - m, bottom: H - 10 - ms * 1.02, tail: 'down' } });
    } else {                      // iPad sideways / desktop: the tray on the left with the score above it; Mops and Squatch in a panel on the right
      const pw = Math.round(clamp(W * 0.3, TUNING.sidePanelMin, TUNING.sidePanelMax));
      const leftW = W - pw - 3 * m;
      const cb = Math.max(TUNING.minCell, Math.floor(Math.min((H - 2 * m - 56 - 92) / N, (leftW - 12) / N, TUNING.maxCell)));
      const tot = 56 + N * cb + 92, bx = Math.round(m + (leftW - N * cb) / 2), by = Math.round(Math.max(m, (H - tot) / 2) + 56);
      const px = W - pw - m, pcx = px + pw / 2, cs = Math.min(H * 0.26, pw * 0.8);
      const below = by + N * cb + 12;
      const aw = Math.min(N * cb, 320);
      Object.assign(L, { portrait: false,
        board: { x: bx, y: by, cell: cb },
        score: { x: bx, y: by - 54, w: N * cb, h: 44 },
        text: { x: bx + N * cb / 2, y: below + 14, w: N * cb },
        act: { x: bx + (N * cb - aw) / 2, y: below + 30, w: aw, h: 56 },
        mops: { x: pcx + cs * 0.12, y: H * 0.5, size: cs },
        squatch: { x: pcx - 18, y: H - 16, size: cs },
        bubble: { x: px, w: pw, bottom: H * 0.5 - cs * 1.02, tail: 'down' } });
    }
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
  function cellRect(k) { const B = L.board, r = Math.floor(k / N), c = k % N; return { x: B.x + c * B.cell, y: B.y + r * B.cell, w: B.cell, h: B.cell }; }
  function cellAt(x, y) { const B = L.board; const c = Math.floor((x - B.x) / B.cell), r = Math.floor((y - B.y) / B.cell); return (r >= 0 && c >= 0 && r < N && c < N) ? r * N + c : -1; }
  const yourTurn = () => S.screen === 'play' && isHuman(S.turn) && !S.busy && !S.anims.length && !S.passFor;

  /* ---------- game flow ---------- */
  function resetGame() {
    S.board = RV.newBoard(N); S.result = null; S.anims = []; S.timers = []; S.busy = false; S.passFor = 0; S.last = -1; S.moves = 0;
    S.legal = []; S.saidSmug = false; S.bubble = null; S.wiggle = null; sMood('idle'); mMood('idle'); S.startedAt = now(); S.lastInput = now();
  }
  function newGame(mode, first) {
    S.mode = mode; S.first = first; resetGame();
    S.screen = 'play'; S.turn = first;
    say(WORDS.mStart, 1); mMood('talk', 1400);
    beginTurn();
  }
  function beginTurn() {
    S.busy = false; S.passFor = 0; S.lastInput = now(); S.waitSince = now();
    S.legal = RV.legalMoves(S.board, N, S.turn);
    if (!isHuman(S.turn)) { S.busy = true; mMood('think', TUNING.mopsThinkMs + 200); after(TUNING.mopsThinkMs, mopsMove); }
  }
  // `side` puts a cookie on square k: it drops in, then the trapped cookies flip one after another, nearest first
  function place(side, k) {
    const flips = RV.apply(S.board, N, k, side); if (!flips) return false;
    S.busy = true; S.last = k; S.moves++; S.legal = [];
    const t0 = now(), start = TUNING.dropMs * 0.7;
    S.anims.push({ kind: 'drop', k, side, t0, dur: TUNING.dropMs });
    let end = TUNING.dropMs;
    flips.forEach((f, i) => {
      const at = start + (f.d - 1) * TUNING.flipStaggerMs;
      S.anims.push({ kind: 'flip', k: f.k, from: -side, to: side, t0: t0 + at, dur: TUNING.flipMs });
      SFX.flip(i, (at + TUNING.flipMs * 0.5) / 1000);
      end = Math.max(end, at + TUNING.flipMs);
    });
    SFX.place(); if (RV.isCorner(N, k)) SFX.corner();
    react(side, k, flips.length);
    after(end + 60, () => afterMove(side));
    return true;
  }
  function react(side, k, nFlips) {
    const corner = RV.isCorner(N, k), big = nFlips >= TUNING.bigFlip;
    if (side === 1) {
      if (corner) { say(WORDS.mCorner, 3); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
      else if (big) { say(WORDS.mBigFlip, 2); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
      return;
    }
    const c = RV.count(S.board), empties = N * N - c[1] - c[-1];
    if (!S.saidSmug && empties > 0 && empties <= TUNING.smugEmpties && c[-1] - c[1] >= TUNING.smugLead) {
      S.saidSmug = true; say(WORDS.mSmug, 3); mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); return;
    }
    if (corner || big) { say(WORDS.mGloat, 2); mMood(corner ? 'headbutt' : 'gloat', TUNING.mopsReactMs); sMood(corner ? 'facepalm' : 'worry', TUNING.squatchReactMs); }
  }
  function afterMove(side) {
    if (S.screen !== 'play') return;
    const next = -side;
    if (RV.hasMove(S.board, N, next)) { S.turn = next; beginTurn(); return; }
    if (RV.hasMove(S.board, N, side)) { // the other side has no move: it must pass
      S.turn = next; S.busy = false; S.legal = []; SFX.pass();
      if (isHuman(next)) { // a person passes by tapping PASS (nothing moves on by itself)
        S.passFor = next; S.waitSince = now();
        if (next === 1) { say(WORDS.mStuck, 3); mMood('gloat', TUNING.mopsReactMs); sMood('facepalm', TUNING.squatchReactMs); }
        else { say(WORDS.mPass, 3); mMood('shrug', TUNING.mopsReactMs); }
      } else { // Mops has no move: he says so, and it is your turn again
        S.busy = true; say(WORDS.mPass, 3); mMood('shrug', TUNING.mopsPassMs);
        after(TUNING.mopsPassMs, () => { if (S.screen !== 'play') return; S.turn = side; beginTurn(); });
      }
      return;
    }
    finishGame();
  }
  function doPass() {
    if (!S.passFor || S.screen !== 'play') return;
    S.lastInput = now(); S.turn = -S.passFor; S.passFor = 0; beginTurn();
  }
  function mopsMove() {
    if (S.screen !== 'play') return;
    const cfg = TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;
    const k = RV.mopsMove(S.board, N, -1, cfg);
    if (k < 0) { afterMove(-1); return; }
    place(-1, k);
  }
  function finishGame() {
    const c = RV.count(S.board), winner = c[1] > c[-1] ? 1 : c[-1] > c[1] ? -1 : 0;
    S.busy = true; S.screen = 'over'; S.legal = []; S.passFor = 0;
    S.result = { winner, mode: S.mode, counts: { 1: c[1], '-1': c[-1] }, points: (winner === 1 ? TUNING.pointsWin : winner === 0 ? TUNING.pointsTie : 0) + TUNING.pointsPerCookie * c[1] };
    if (winner === 1) { say(WORDS.mLose, 9); mMood('lose'); sMood('cheer'); SFX.win(); }
    else if (winner === -1) { say(WORDS.mWin, 9); mMood('win'); sMood('facepalm'); if (S.mode === 'two') SFX.win(); else SFX.lose(); }
    else { say(WORDS.mTie, 9); mMood('shrug'); sMood('happy'); SFX.tie(); }
    S.bubble.until = Infinity;
    after(TUNING.overDelayMs, () => { S.screen = 'end'; S.endShownAt = now(); });
  }
  function exit(result) {
    if (!alive) return;
    stop();
    onEnd(result);
  }

  /* ---------- player input ---------- */
  function boardTap(p) {
    const k = cellAt(p.x, p.y);
    if (k < 0 || !yourTurn()) return;
    if (!S.legal.some(m => m.k === k)) { S.wiggle = { k, t0: now() }; SFX.nope(); return; }
    S.lastInput = now(); if (S.sMood === 'fidget') sMood('idle');
    place(S.turn, k);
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
    if (S.screen === 'play') boardTap(p);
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
    if (id === 'pass') { doPass(); return; }
    if (S.screen === 'end') {
      if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
      if (id === 'again') {
        if (S.mode === 'two') newGame('two', S.result && S.result.winner ? -S.result.winner : -S.first); // whoever lost goes first (after a tie, the other one)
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
