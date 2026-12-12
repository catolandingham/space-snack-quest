
/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card (Dec 10, Brian: "simple rules for all the games that can be clicked on"). All words PROPOSED (WORDS.md). ---------- */
const SHIP_RULES = { title: 'HOW TO PLAY', button: 'GOT IT', how: 'HOW TO PLAY', skip: 'SKIP · game',
  lines: ['Crack Mops\'s code of 4 snack lights. Then hide one for him.', 'Tap lights to make a guess. Then tap CHECK.', 'Filled dot: right light, right spot.',
    'Ring: right light, wrong spot.', TUNING.guesses + ' guesses each. Fewer guesses wins!', 'Nobody cracks it? Most lights in the right spot wins.'] };
// the card's little picture: one guess and its clue dots (1 filled, 2 rings, 1 empty)
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => {
  const rh = h * 0.62, rw = Math.min(w, rh * 6), ox = x + (w - rw) / 2, ry = y + (h - rh) / 2, pegW = rh * 1.5; ctx.save();
  ssRR(ctx, ox, ry, rw, rh, 14); ctx.fillStyle = '#34407a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  const sw = (rw - pegW - 16) / 4, r = Math.min(rh * 0.36, sw * 0.4), cy = ry + rh / 2;
  [0, 3, 1, 4].forEach((c, i) => cbDrawLight(ctx, ox + 10 + sw * (i + 0.5), cy, r, c));
  cbDrawPegs(ctx, ox + rw - pegW - 6, cy, pegW, [1, 2], 4, 4);
  ctx.restore();
};
/* ---------- the snack lights and the clue dots (PROPOSED ART). Plain functions: the rules card uses them too. ---------- */
function cbShape(ctx, shape, x, y, s) { // s = half size
  ctx.beginPath();
  if (shape === 'heart') { ctx.moveTo(x, y + s * 0.85); ctx.bezierCurveTo(x - s * 1.25, y - s * 0.05, x - s * 0.65, y - s * 1.05, x, y - s * 0.4); ctx.bezierCurveTo(x + s * 0.65, y - s * 1.05, x + s * 1.25, y - s * 0.05, x, y + s * 0.85); }
  else if (shape === 'square') { const q = s * 0.78; ctx.roundRect(x - q, y - q, 2 * q, 2 * q, s * 0.2); }
  else if (shape === 'triangle') { ctx.moveTo(x, y - s * 0.95); ctx.lineTo(x + s * 0.95, y + s * 0.72); ctx.lineTo(x - s * 0.95, y + s * 0.72); ctx.closePath(); }
  else if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s * 1.0; ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a) + s * 0.08); } ctx.closePath(); }
  else if (shape === 'diamond') { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.72, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.72, y); ctx.closePath(); }
  else { ctx.arc(x, y, s * 0.7, 0, Math.PI * 2); }
}
function cbDrawLight(ctx, x, y, r, c, o) {
  o = o || {}; const L = LIGHTS[c];
  ctx.save(); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = L.fill; ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = '#1e2430'; ctx.stroke();
  // a flat shine (the "light" in snack light)
  ctx.beginPath(); ctx.arc(x - r * 0.34, y - r * 0.38, r * 0.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  // its shape, so colour-blind kids can tell them apart
  cbShape(ctx, L.shape, x + r * 0.04, y + r * 0.06, r * 0.5);
  ctx.fillStyle = c === 5 ? '#59657d' : '#ffffff'; ctx.fill(); ctx.lineWidth = Math.max(1.2, r * 0.07); ctx.strokeStyle = L.dark; ctx.stroke();
  ctx.restore();
}
// clue dots for one guess: fb = [right spot, right light wrong spot]; n = how many slots; shown = how many have popped in yet
function cbDrawPegs(ctx, x, cy, w, fb, n, shown) {
  const r = Math.max(4, Math.min(w / (n * 2.6), 8)), step = w / n;
  for (let i = 0; i < n; i++) {
    const px = x + step * (i + 0.5), kind = i >= shown ? 0 : i < fb[0] ? 2 : i < fb[0] + fb[1] ? 1 : 0;
    ctx.beginPath();
    if (kind === 2) { ctx.arc(px, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1e2430'; ctx.stroke(); }
    else if (kind === 1) { ctx.arc(px, cy, r - 1.2, 0, Math.PI * 2); ctx.lineWidth = 2.6; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    else { ctx.arc(px, cy, Math.max(2, r * 0.32), 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill(); }
  }
}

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
  // Yellow means only "go here and act". It is drawn ONLY through the APPROVED YELLOW block (goBox / goBand).
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  let W = 0, H = 0, dpr = 1, L = {};
  let alive = true, rafId = 0;
  const now = () => performance.now();
  const level = () => TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;
  const S = {
    screen: 'start', mode: 'mops', round: 0, cracker: 1, firstCracker: 1, hideStep: 'look',
    code: [], rows: [], cur: [], setCode: [], maxG: TUNING.guesses, busy: false, done: false, revealAt: 0,
    scores: { s: null, m: null }, best: { s: 0, m: 0 }, said: {}, timers: [], buttons: [], result: null, bubble: null, press: null,
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, lastInput: now(), fullAt: 0, endShownAt: 0, wiggle: null,
  };
  const dimCanvas = {};
  const stars = []; for (let i = 0; i < 70; i++) stars.push([Math.random(), Math.random(), Math.random() * 1.4 + 0.5, Math.random() * 6]);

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
  const NOTE = [523, 587, 659, 784, 880, 1047];
  const SFX = {
    tap: () => blip(880, 0.05, 'triangle', 0.6),
    light: (c) => { blip(NOTE[c] || 660, 0.09, 'triangle', 0.8); blip((NOTE[c] || 660) * 1.5, 0.06, 'sine', 0.35, 0, 0.04); },
    unlight: () => blip(500, 0.08, 'triangle', 0.6, 300),
    check: () => { blip(300, 0.05, 'square', 0.35); blip(420, 0.05, 'square', 0.35, 0, 0.06); },
    pegHit: () => blip(1175, 0.07, 'triangle', 0.8),
    pegNear: () => blip(784, 0.07, 'sine', 0.7),
    lock: () => { blip(200, 0.05, 'square', 0.5); blip(140, 0.08, 'square', 0.45, 0, 0.05); },
    nope: () => blip(160, 0.12, 'square', 0.35),
    bleat: () => { blip(420, 0.12, 'sawtooth', 0.3, 380); blip(400, 0.12, 'sawtooth', 0.3, 440, 0.11); blip(430, 0.18, 'sawtooth', 0.3, 300, 0.22); },
    win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.16, 'triangle', 0.9, 0, i * 0.1)); },
    lose: () => { blip(392, 0.25, 'triangle', 0.8, 330); blip(330, 0.25, 'triangle', 0.8, 262, 0.25); blip(262, 0.45, 'triangle', 0.8, 196, 0.5); },
  };

  /* ---------- timers driven by the frame loop (stop() kills them all) ---------- */
  function after(ms, fn) { S.timers.push({ at: now() + ms, fn }); }

  /* ---------- layout ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width || canvas.clientWidth || 390);
    H = Math.max(200, r.height || canvas.clientHeight || 844);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    layout();
  }
  function layout() {
    const m = TUNING.boardMargin, n = S.maxG, gap = 3, lockH = 56, palS = TUNING.lightBtn, palH = palS + 12, checkH = 56;
    L.skip = ssSkipRect(ctx, W, SHIP_RULES.skip); // the repo's SKIP: top right (skip.js)
    let y;
    if (W / H < 1.05) {           // phone held upright: Mops on top with his code box, the rows, the lights, Squatch and CHECK at the bottom
      L.portrait = true; L.short = false;
      const topH = Math.round(clamp(H * 0.19, 104, 170)), botH = Math.round(clamp(H * 0.15, 100, 170));
      L.bw = Math.min(W - 2 * m, TUNING.maxBoardW); L.bx = Math.round((W - L.bw) / 2);
      const avail = H - topH - lockH - 8 - palH - 10 - botH;
      L.rowH = Math.floor(clamp((avail - TUNING.rowHNow - (n - 1) * gap) / (n - 1), 18, TUNING.rowH));
      const rowsH = (n - 1) * (L.rowH + gap) + TUNING.rowHNow, extra = Math.max(0, avail - rowsH);
      y = topH + extra * 0.35;
      L.lock = { x: L.bx, y, w: L.bw, h: lockH }; y += lockH + 8;
      L.rows0 = y; y += rowsH + 10 + extra * 0.3;
      L.pal = { x: L.bx, y, w: L.bw, h: palH }; y += palH + 10;
      const ms = Math.max(76, Math.min(topH - 20, 132)), mx = ms * 0.58 + 6;
      L.mops = { x: mx, y: topH - 4, size: ms };
      L.bubble = { x: mx + ms * 0.5 + 6, cy: Math.max(L.skip.y + L.skip.h + 40, topH * 0.55), tail: 'left' };
      L.bubble.w = Math.max(150, W - L.bubble.x - 10);
      const sSize = Math.max(80, H - 6 - y), sx = Math.max(48, L.bx + sSize * 0.36);
      L.squatch = { x: sx, y: H - 6, size: sSize };
      const cx = sx + sSize * 0.42 + 6, cw = Math.min(L.bx + L.bw - cx, 280);
      L.check = { x: L.bx + L.bw - cw, y: y + Math.max(0, (H - y - checkH) / 2 - 6), w: cw, h: checkH };
    } else if (H < 560) {         // a phone on its side (short): the board fills the height on the left; the lights, CHECK, Mops and Squatch on the right
      L.portrait = false; L.short = true;
      L.rowH = Math.floor(clamp((H - 2 * m - lockH - 8 - TUNING.rowHNow - (n - 1) * gap) / (n - 1), 16, TUNING.rowH));
      const rowsH = (n - 1) * (L.rowH + gap) + TUNING.rowHNow;
      L.bw = Math.round(Math.min(TUNING.maxBoardW, W * 0.5)); L.bx = m;
      y = Math.max(m, Math.round((H - (lockH + 8 + rowsH)) / 2));
      L.lock = { x: L.bx, y, w: L.bw, h: lockH }; y += lockH + 8;
      L.rows0 = y;
      const px = L.bx + L.bw + m + 4, pw = W - px - m;
      L.check = { x: px + pw - Math.min(260, pw - 100), y: H - m - checkH, w: Math.min(260, pw - 100), h: checkH };
      L.pal = { x: px, y: L.check.y - 22 - palH, w: pw, h: palH };
      L.squatch = { x: px + 46, y: H - 4, size: Math.max(60, H - 6 - (L.pal.y + palH)) }; // (beside CHECK, under the lights)
      const ms = Math.max(80, Math.min(150, L.pal.y - 8 - (L.skip.y + L.skip.h) - 4));
      L.mops = { x: px + ms * 0.45, y: L.pal.y - 8, size: ms };
      L.bubble = { x: L.mops.x + ms * 0.5 + 6, cy: L.mops.y - ms * 0.6, tail: 'left' };
      L.bubble.w = Math.max(150, W - L.bubble.x - 10);
    } else {                      // iPad sideways / desktop: the board on the left, Mops and Squatch beside it
      L.portrait = false; L.short = false;
      const need = lockH + 8 + 10 + palH + 12 + checkH, availH = H - 2 * m - need;
      L.rowH = Math.floor(clamp((availH - TUNING.rowHNow - (n - 1) * gap) / (n - 1), 18, TUNING.rowH + 6));
      const rowsH = (n - 1) * (L.rowH + gap) + TUNING.rowHNow, bh = need + rowsH;
      L.bw = Math.min(TUNING.maxBoardW + 80, W - 3 * m - TUNING.sidePanelMin);
      const pw = Math.min(TUNING.sidePanelMax, W - L.bw - 3 * m);
      L.bx = Math.round((W - (L.bw + m + pw)) / 2);
      y = Math.round((H - bh) / 2);
      L.lock = { x: L.bx, y, w: L.bw, h: lockH }; y += lockH + 8;
      L.rows0 = y; y += rowsH + 10;
      L.pal = { x: L.bx, y, w: L.bw, h: palH }; y += palH + 12;
      const cw = Math.min(L.bw, 300); L.check = { x: L.bx + (L.bw - cw) / 2, y, w: cw, h: checkH };
      const px = L.bx + L.bw + m, pcx = px + pw / 2, cs = Math.min(H * 0.29, pw * 0.85);
      L.mops = { x: pcx, y: H * 0.5, size: cs };
      L.squatch = { x: pcx - 18, y: H - 16, size: cs };
      L.bubble = { x: px, w: pw, bottom: H * 0.5 - cs * 1.02, tail: 'down' };
    }
    L.gap = gap;
    L.numW = 26; L.pegW = Math.min(76, L.bw * 0.2);
    L.slotW = (L.bw - 20 - L.numW - L.pegW - 8) / TUNING.slots;
    // the six light buttons
    const s = Math.min(L.portrait ? palS : palS + 10, (L.pal.w - 12 - (TUNING.colors - 1) * 8) / TUNING.colors), tw = TUNING.colors * s + (TUNING.colors - 1) * 8;
    L.lights = []; for (let c = 0; c < TUNING.colors; c++) L.lights.push({ x: L.pal.x + (L.pal.w - tw) / 2 + c * (s + 8), y: L.pal.y + (L.pal.h - s) / 2, w: s, h: s });
  }
  function curIndex() { return Math.min(S.rows.length, S.maxG - 1); }
  function rowY(i) { const c = curIndex(); return L.rows0 + i * (L.rowH + L.gap) + (i > c ? TUNING.rowHNow - L.rowH : 0); }
  function rowHt(i) { return i === curIndex() ? TUNING.rowHNow : L.rowH; }
  function slotC(i, k) { return { x: L.bx + 10 + L.numW + (k + 0.5) * L.slotW, y: rowY(i) + rowHt(i) / 2 }; }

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
  function button(id, x, y, w, h, label, color, opt) { // the real game's button: flat, 3px dark border, pressed = darker (never smaller), no shadow
    opt = opt || {};
    w = Math.max(44, w); h = Math.max(44, h);
    const pressed = S.press === id, white = color === '#ffffff', rad = h > 72 ? 16 : h / 2;
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    rr(x, y, w, h, rad); ctx.fillStyle = color; ctx.fill();
    if (pressed) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill(); }
    ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    if (label) text(label, x + w / 2, y + h / 2, opt.font || TUNING.buttonFont, white ? OL : '#ffffff', 'center', 800);
    ctx.restore();
    if (!opt.inert) S.buttons.push({ id, x, y, w, h });
  }
  function goButton(id, r, label, enabled, readySince) { // green go-on button (ssDrawBtn "go"); the real game's soft ring after 3 s of waiting
    if (enabled && readySince && now() - readySince > TUNING.pulseAfterMs) ssPulseRing(ctx, r, now() / 1000);
    if (!enabled) { ssRR(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = '#1e2430'; ctx.fill(); } // (a dimmed button is solid, not see-through)
    ssDrawBtn(ctx, r, label, { kind: 'go', px: TUNING.buttonFont, pressed: S.press === id, dim: !enabled });
    if (enabled) S.buttons.push({ id, ...r });
  }

  /* ---------- talk and moods ---------- */
  function say(line, prio) {
    prio = prio || 1;
    const b = S.bubble;
    if (b && now() < b.until && (b.prio || 0) > prio) return;
    S.bubble = { text: line, until: now() + TUNING.bubbleMs, at: now(), prio };
    if (line.indexOf('Weeee') === 0 || line.indexOf('Weeee') > 0) SFX.bleat();
  }
  function sayOnce(key, line, prio) { if (S.said[key]) return false; S.said[key] = 1; say(line, prio); return true; }
  function sMood(m, ms) { S.sMood = m; S.sMoodUntil = ms ? now() + ms : Infinity; }
  function mMood(m, ms) { S.mMood = m; S.mMoodUntil = ms ? now() + ms : Infinity; }

  /* ---------- game flow ---------- */
  function clearBoard() {
    S.rows = []; S.cur = []; S.setCode = []; S.busy = false; S.done = false; S.revealAt = 0; S.fullAt = 0; S.timers = []; S.said = {};
    S.bubble = null; sMood('idle'); mMood('idle'); S.lastInput = now();
  }
  function newGame(firstCracker) {
    S.result = null; S.round = 0; S.scores = { s: null, m: null }; S.best = { s: 0, m: 0 };
    S.firstCracker = firstCracker || 1;
    if (S.mode === 'mops') { // classic two-sided game: first you crack Mops's code, then he cracks yours (Dec 11, 2026)
      S.maxG = TUNING.guesses;
      layout(); clearBoard();
      S.cracker = 1; S.code = CB.pickCode(level(), TUNING.slots, TUNING.colors);
      S.screen = 'play'; SFX.lock();
      say(WORDS.mStart, 2); mMood('gloat', TUNING.mopsReactMs);
    } else startRound(S.firstCracker);
  }
  function startRound(cracker) { // two players: the other one makes the code first, behind a "look away" screen
    S.maxG = TUNING.guesses; layout(); clearBoard();
    S.cracker = cracker; S.code = []; S.screen = 'hide'; S.hideStep = 'look';
    if (S.mode === 'mops') { S.screen = 'set'; S.setCode = []; S.fullAt = 0; mMood('shrug'); } // vs Mops: nobody needs to look away, he plays fair
  }
  const mopsCracking = () => S.mode === 'mops' && S.cracker === -1;
  function hideReady() {
    if (S.hideStep === 'look') { S.screen = 'set'; S.setCode = []; S.fullAt = 0; return; }
    S.screen = 'play'; S.lastInput = now();
    if (S.cracker === -1) { say(WORDS.mStart2, 2); mMood('think'); }
  }
  function lockCode() {
    if (S.setCode.length < TUNING.slots) return;
    S.code = S.setCode.slice(); S.setCode = []; SFX.lock();
    if (S.mode === 'mops') { // Mops cracks it by himself; your code stays open in the box so you can watch
      S.screen = 'play'; S.revealAt = now(); S.busy = true; S.lastInput = now();
      say(WORDS.mStart2, 2); mMood('think'); after(TUNING.mopsThinkMs, mopsStep); return;
    }
    S.screen = 'hide'; S.hideStep = 'pass';
  }
  // Mops's guess: he thinks, then his lights go in one at a time, then CHECK
  function mopsStep() {
    if (S.screen !== 'play' || S.done || !mopsCracking()) return;
    const g = CB.mopsGuess(S.rows, level(), TUNING.slots, TUNING.colors);
    S.cur = [];
    g.forEach((c, i) => after(TUNING.mopsTapMs * (i + 1), () => { if (S.screen === 'play') { S.cur.push(c); SFX.light(c); } }));
    after(TUNING.mopsTapMs * (g.length + 1) + 150, () => { if (S.screen === 'play' && !S.done) doCheck(); });
  }
  function addLight(c) {
    if (S.screen === 'play' && mopsCracking()) return; // (his turn: the lights are his)
    const list = S.screen === 'set' ? S.setCode : S.cur;
    if (list.length >= TUNING.slots) { S.wiggle = { what: 'check', t0: now() }; SFX.nope(); return; }
    if (S.screen === 'set' && !TUNING.repeatsAllowed && list.includes(c)) { SFX.nope(); return; }
    list.push(c); SFX.light(c);
    if (list.length === TUNING.slots) S.fullAt = now();
  }
  function removeLight(k) {
    const list = S.screen === 'set' ? S.setCode : S.cur;
    if (k >= list.length) return;
    list.splice(k, 1); SFX.unlight(); S.fullAt = 0;
  }
  function check() {
    if (S.screen !== 'play' || S.busy || S.done || S.cur.length < TUNING.slots || mopsCracking()) return;
    doCheck();
  }
  function doCheck() {
    const guess = S.cur.slice(), fb = CB.score(S.code, guess), row = { guess, fb, shown: 0 };
    S.rows.push(row); S.cur = []; S.fullAt = 0; S.busy = true; SFX.check();
    const pops = fb[0] + fb[1];
    for (let i = 0; i < TUNING.slots; i++) after(TUNING.pegMs * (i + 1), () => { row.shown = i + 1; if (i < fb[0]) SFX.pegHit(); else if (i < pops) SFX.pegNear(); });
    after(TUNING.pegMs * TUNING.slots + TUNING.afterCheckMs, () => afterCheck(row));
  }
  function afterCheck(row) {
    if (S.screen !== 'play') return;
    const fb = row.fb, used = S.rows.length, left = S.maxG - used, sq = S.cracker === 1;
    if (fb[0] === TUNING.slots) return finishRound(true);
    if (left <= 0) return finishRound(false);
    S.busy = false; S.lastInput = now(); layout();
    const crackerMood = (m, ms) => sq ? sMood(m, ms) : mMood(m, ms), setterMood = (m, ms) => sq ? mMood(m, ms) : sMood(m, ms);
    if (fb[0] === TUNING.slots - 1) { // so close: the code maker groans
      setterMood(sq ? 'groan' : 'facepalm', TUNING.mopsReactMs); crackerMood(sq ? 'cheer' : 'gloat', TUNING.squatchReactMs);
      if (sq) sayOnce('close', WORDS.mClose, 2);
    } else if (fb[0] + fb[1] === 0) { // nothing right at all: the code maker gloats
      setterMood(sq ? 'gloat' : 'cheer', TUNING.mopsReactMs); crackerMood(sq ? 'facepalm' : 'groan', TUNING.squatchReactMs);
      if (sq) sayOnce('cold', WORDS.mCold, 1);
    } else if (sq && left === TUNING.smugWhenLeft) {
      mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); sayOnce('smug', WORDS.mSmug, 2);
    } else if (fb[0] >= 2) crackerMood(sq ? 'happy' : 'gloat', TUNING.squatchReactMs);
    else if (!sq) mMood('think');
    if (mopsCracking()) { S.busy = true; after(TUNING.mopsThinkMs, mopsStep); }
  }
  function finishRound(cracked) {
    S.busy = true; S.done = true; if (!mopsCracking()) S.revealAt = now(); layout(); // (Mops cracking: your code is already open)
    const used = S.rows.length, sq = S.cracker === 1, vsMops = S.mode === 'mops';
    // both modes: each side cracks once; fewer guesses wins
    S.scores[sq ? 's' : 'm'] = cracked ? used : null;
    S.best[sq ? 's' : 'm'] = S.rows.reduce((b, r) => Math.max(b, r.fb[0]), 0);
    S.screen = 'over';
    if (cracked) { SFX.win(); if (sq) { sMood('cheer'); mMood('groan'); } else { mMood('rear'); sMood('facepalm'); SFX.bleat(); } }
    else { SFX.lose(); if (sq) { sMood('facepalm'); mMood('gloat'); } else { mMood('groan'); sMood('cheer'); say(WORDS.mMissed2, 3); } }
    if (vsMops && sq) say(cracked ? WORDS.mLose : WORDS.mWin, 3);
    if (S.round === 0) { after(TUNING.endCardDelayMs, () => { S.screen = 'round'; S.endShownAt = now(); }); return; }
    // both rounds done: fewer guesses wins. Not cracked counts as one more than the most guesses;
    // if neither cracked it, the most lights in the right spot in one row wins (PROPOSED tie-break, Dec 11 2026)
    const sc = k => S.scores[k] != null ? S.scores[k] : S.maxG + 1 - S.best[k] / 10, a = sc('s'), b = sc('m');
    const winner = a < b ? 1 : b < a ? -1 : 0, spare = S.scores.s != null ? S.maxG - S.scores.s : 0;
    S.result = { won: winner === 1, winner, mode: vsMops ? 'mops' : 'two', points: winner === 1 ? TUNING.pointsWin + TUNING.pointsPerSpareGuess * spare : 0,
      s: S.scores.s, m: S.scores.m, bestS: S.best.s, bestM: S.best.m };
    after(TUNING.endCardDelayMs, () => {
      S.screen = 'end'; S.endShownAt = now();
      if (winner === 1) { say(WORDS.mLose, 9); mMood('bow'); sMood('cheer'); }
      else if (winner === -1) { say(WORDS.m2Win, 9); mMood('rear'); sMood('facepalm'); }
      else { say(WORDS.mTie, 9); mMood('shrug'); sMood('think'); }
      S.bubble.until = Infinity;
    });
  }
  function nextRound() { S.round = 1; startRound(-S.cracker); }
  function exit(result) {
    if (!alive) return;
    stop();
    onEnd(result);
  }

  /* ---------- pointer ---------- */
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
    S.lastInput = now(); if (S.sMood === 'fidget') sMood('idle');
    if (id.startsWith('light-')) { addLight(+id.slice(6)); return; }
    if (id.startsWith('slot-')) { removeLight(+id.slice(5)); return; }
    SFX.tap();
    if (id === 'skip') { exit({ won: false, passed: true, points: 0 }); return; }
    if (id === 'rules' || id === 'help') { openRules(); return; }
    if (id === 'mode-mops') { S.mode = 'mops'; newGame(1); return; }
    if (id === 'mode-two') { S.mode = 'two'; newGame(1); return; }
    if (id === 'check') { check(); return; }
    if (id === 'lock') { lockCode(); return; }
    if (id === 'ready') { hideReady(); return; }
    if (S.screen === 'round' || S.screen === 'end') {
      if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
      if (id === 'next' && S.screen === 'round') { nextRound(); return; }
      if (S.screen !== 'end') return;
      if (id === 'again') {
        if (S.mode === 'two') newGame(S.result && S.result.winner === 1 ? -1 : S.result && S.result.winner === -1 ? 1 : -S.firstCracker); // whoever lost cracks first
        else newGame(1);
      } else if (id === 'switch') {
        S.mode = S.mode === 'two' ? 'mops' : 'two';
        newGame(1);
      } else if (id === 'back') {
        const r = S.result || { won: false, points: 0 };
        exit({ won: !!r.won, passed: true, points: r.points || 0 });
      }
    }
  }
  // Space / Enter never skip anything: swallow them while the game runs.
  function onKey(e) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }
