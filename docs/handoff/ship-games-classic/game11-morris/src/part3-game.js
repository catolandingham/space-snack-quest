
/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card (opened by HOW TO PLAY on the start screen and "?" during play). All words PROPOSED (WORDS.md). ---------- */
const SHIP_RULES = { title: 'HOW TO PLAY', button: 'GOT IT', how: 'HOW TO PLAY', skip: 'SKIP · game',
  lines: ['Take turns putting your ' + TUNING.piecesEach + ' pieces on the dots.', 'Get 3 in a row on a line: a mill!',
    "A mill takes one of the other side's pieces.", 'All placed? Slide a piece along a line to the next dot.',
    ...(TUNING.flying ? ['Down to ' + TUNING.flyAt + ' pieces? Yours can fly to any dot.'] : []),
    'Down to ' + TUNING.loseAt + ' pieces, or stuck? You lose.'] };
// the card's little picture: a corner of the board with a mill of Squatch pieces and one Mops piece
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => {
  const bw = Math.min(w, h * 2.6), bx = x + (w - bw) / 2, s = (bw - 40) / 4, cy = y + h / 2; ctx.save();
  ssRR(ctx, bx, y + 4, bw, h - 8, 14); ctx.fillStyle = BOARD.plate; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = BOARD.track;
  ctx.beginPath(); ctx.moveTo(bx + 20, cy); ctx.lineTo(bx + bw - 20, cy); ctx.stroke();
  const r = Math.min(s * 0.34, h * 0.3);
  for (let i = 0; i < 5; i++) { const px = bx + 20 + i * s; ctx.beginPath(); ctx.arc(px, cy, 7, 0, Math.PI * 2); ctx.fillStyle = BOARD.socket; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = BOARD.socketRim; ctx.stroke(); }
  // the mill: a white glow along it
  ctx.lineWidth = r * 1.0; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(bx + 20, cy); ctx.lineTo(bx + 20 + 2 * s, cy); ctx.stroke();
  for (let i = 0; i < 3; i++) mmDrawPiece(ctx, bx + 20 + i * s, cy, 1, r);
  mmDrawPiece(ctx, bx + 20 + 4 * s, cy, -1, r);
  ctx.restore();
};
/* ---------- a piece (PROPOSED ART). A plain function: the rules card and the trays use it too. ---------- */
function mmDrawPiece(ctx, x, y, side, r, o) {
  o = o || {}; const P = PIECES[side];
  ctx.save(); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (!o.flat) { ctx.beginPath(); ctx.ellipse(x, y + r * 0.22, r * 1.02, r * 0.92, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(10,12,30,0.45)'; ctx.fill(); }
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = P.fill; ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = '#1e2430'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.76, 0, Math.PI * 2); ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.strokeStyle = P.rim; ctx.stroke();
  ctx.fillStyle = P.mark;
  if (side === 1) { // a paw print: one pad and four toes
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.16, r * 0.3, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    for (const [dx, dy] of [[-0.36, -0.12], [-0.13, -0.36], [0.13, -0.36], [0.36, -0.12]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.12, 0, Math.PI * 2); ctx.fill(); }
  } else { // a hoof print: two halves of a split hoof
    for (const sg of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + sg * r * 0.06, y - r * 0.42);
      ctx.quadraticCurveTo(x + sg * r * 0.46, y - r * 0.38, x + sg * r * 0.4, y + r * 0.12);
      ctx.quadraticCurveTo(x + sg * r * 0.34, y + r * 0.44, x + sg * r * 0.06, y + r * 0.4);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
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
  // Yellow means only "go here and act". It is drawn ONLY through the APPROVED YELLOW block (goRound) and nowhere else.
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  let W = 0, H = 0, dpr = 1, L = {};
  let alive = true, rafId = 0;
  const now = () => performance.now();
  const level = () => TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;
  const S = {
    screen: 'start', mode: 'mops', first: 1, turn: 1, st: MM.initial(TUNING.piecesEach), pre: null, move: null,
    sel: -1, taking: false, busy: false, timers: [], anims: [], flash: null, lastMove: null, taken: { 1: 0, '-1': 0 },
    buttons: [], press: null, result: null, bubble: null, said: {}, blocks: 0,
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, lastInput: now(), endShownAt: 0, wiggle: null,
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
  const SFX = {
    tap: () => blip(880, 0.05, 'triangle', 0.6),
    pick: () => blip(660, 0.06, 'triangle', 0.7, 880),
    place: () => { blip(300, 0.06, 'square', 0.35); blip(520, 0.08, 'triangle', 0.6, 0, 0.04); },
    slide: () => blip(420, 0.12, 'triangle', 0.5, 560),
    fly: () => blip(500, 0.3, 'sine', 0.6, 1200),
    mill: () => { [660, 880, 1175].forEach((f, i) => blip(f, 0.1, 'triangle', 0.8, 0, i * 0.08)); },
    take: () => { blip(900, 0.08, 'square', 0.3, 300); blip(200, 0.14, 'triangle', 0.6, 120, 0.06); },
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
    const m = TUNING.boardMargin, trayH = TUNING.traySize + 14;
    L.skip = ssSkipRect(ctx, W, SHIP_RULES.skip); // the repo's SKIP: top right (skip.js)
    if (W / H < 1.05) {           // phone held upright: Mops on top, his tray, the board, Squatch's tray, Squatch at the bottom
      L.portrait = true; L.short = false;
      const topH = Math.round(clamp(H * 0.17, 104, 160));
      L.bs = Math.floor(Math.min(W - 2 * m, H - topH - 2 * trayH - 190, TUNING.maxBoard));
      L.bx = Math.round((W - L.bs) / 2);
      L.trayM = { x: L.bx + 6, y: topH + 2, h: trayH, align: 'left' };
      L.by = topH + trayH + 6;
      L.trayS = { x: L.bx + 6, y: L.by + L.bs + 4, h: trayH, align: 'left' };
      const ms = Math.max(76, Math.min(topH - 16, 132)), mx = ms * 0.58 + 6;
      L.mops = { x: mx, y: topH - 2, size: ms };
      L.bubble = { x: mx + ms * 0.5 + 6, cy: Math.max(L.skip.y + L.skip.h + 40, topH * 0.55), tail: 'left' };
      L.bubble.w = Math.max(150, W - L.bubble.x - 10);
      const y0 = L.trayS.y + trayH + 2, sSize = Math.max(80, Math.min(H - 6 - y0, 230)), sx = Math.max(48, L.bx + sSize * 0.4);
      L.squatch = { x: sx, y: H - 6, size: sSize };
      const cx = sx + sSize * 0.45 + 8, cw = Math.min(L.bx + L.bs - cx, 230);
      L.chip = { x: L.bx + L.bs - cw, y: y0 + Math.max(0, (H - y0 - 52) / 2 - 8), w: cw, h: 52 };
    } else {                      // iPad sideways / desktop: the board on the left, Mops and Squatch beside it
      L.portrait = false; L.short = false;
      const panelMin = 300;
      L.bs = Math.floor(Math.min(H - 2 * m, W - 3 * m - panelMin, TUNING.maxBoard));
      const pw = Math.min(380, W - L.bs - 3 * m);
      L.bx = Math.round((W - (L.bs + m + pw)) / 2); L.by = Math.round((H - L.bs) / 2);
      const px = L.bx + L.bs + m, pcx = px + pw / 2, cs = Math.min(H * 0.24, pw * 0.7);
      L.mops = { x: pcx + 10, y: H * 0.46, size: cs };
      L.bubble = { x: px, w: pw, bottom: H * 0.46 - cs * 1.02, tail: 'down' };
      L.trayM = { x: pcx, y: H * 0.46 + 6, h: trayH, align: 'center' };
      L.squatch = { x: pcx - 10, y: H - trayH - 14, size: cs };
      L.trayS = { x: pcx, y: H - trayH - 6, h: trayH, align: 'center' };
      const cw = Math.min(pw - 20, 260);
      L.chip = { x: pcx - cw / 2, y: L.trayM.y + trayH + 10, w: cw, h: 52 };
      if (H < 560) { // a phone on its side (844x390): Mops stands at the left of the panel with his bubble beside him, so the bubble never covers him
        L.short = true; const ms = L.mops.size; L.mops.x = px + ms * 0.62;
        L.bubble = { x: L.mops.x + ms * 0.5 + 6, cy: Math.max(L.skip.y + L.skip.h + 40, L.mops.y - ms * 0.62), tail: 'left' };
        L.bubble.w = Math.max(150, W - L.bubble.x - 10);
      }
    }
    L.pad = Math.round(L.bs * 0.075);
    L.step = (L.bs - 2 * L.pad) / 6;
    L.pr = L.step * TUNING.pieceSize / 2;
  }
  function ptXY(i) { const p = MM.POS[i]; return { x: L.bx + L.pad + p[0] * L.step, y: L.by + L.pad + p[1] * L.step }; }
  // the tap box round a dot: a whole gap wide (dots are never closer than one gap, so boxes never overlap)
  function ptBox(i) { const c = ptXY(i), h = L.step / 2; return { x: c.x - h, y: c.y - h, w: L.step, h: L.step }; }
  function trayXY(side, k) { // where tray piece k sits
    const T = side === 1 ? L.trayS : L.trayM, s = TUNING.traySize + 4, n = TUNING.piecesEach, w = n * s;
    const x0 = T.align === 'center' ? T.x - w / 2 : T.x; return { x: x0 + s * (k + 0.5), y: T.y + T.h / 2 };
  }
  function hitPoint(p) {
    if (S.screen !== 'play') return -1;
    for (let i = 0; i < 24; i++) { const b = ptBox(i); if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return i; }
    return -1;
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
  function button(id, x, y, w, h, label, color, opt) { // the real game's button: flat, 3px dark border, pressed = darker (never smaller), no shadow
    opt = opt || {};
    w = Math.max(44, w); h = Math.max(44, h);
    const pressed = S.press === id, white = color === '#ffffff', rad = h > 72 ? 16 : h / 2;
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    rr(x, y, w, h, rad); ctx.fillStyle = pressed && color === '#2bc48a' ? '#1f9a6c' : color; ctx.fill();
    if (pressed && color !== '#2bc48a') { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill(); }
    ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    if (label) text(label, x + w / 2, y + h / 2, opt.font || TUNING.buttonFont, white ? OL : '#ffffff', 'center', 800);
    ctx.restore();
    S.buttons.push({ id, x, y, w, h });
  }

  /* ---------- talk and moods ---------- */
  function say(line, prio) {
    prio = prio || 1;
    const b = S.bubble;
    if (b && now() < b.until && (b.prio || 0) > prio) return;
    S.bubble = { text: line, until: now() + TUNING.bubbleMs, at: now(), prio };
    if (line.indexOf('Weeee') >= 0) SFX.bleat();
  }
  function sayOnce(key, line, prio) { if (S.said[key]) return false; S.said[key] = 1; say(line, prio); return true; }
  function sMood(m, ms) { S.sMood = m; S.sMoodUntil = ms ? now() + ms : Infinity; }
  function mMood(m, ms) { S.mMood = m; S.mMoodUntil = ms ? now() + ms : Infinity; }
  const isHuman = side => S.mode === 'two' || side === 1;
  const humanTurn = () => S.screen === 'play' && isHuman(S.turn) && !S.busy && !S.anims.length;

  /* ---------- game flow ---------- */
  function newGame(first) {
    S.first = first || 1; S.turn = S.first; S.st = MM.initial(TUNING.piecesEach); S.pre = null; S.move = null;
    S.sel = -1; S.taking = false; S.busy = false; S.timers = []; S.anims = []; S.flash = null; S.lastMove = null; S.taken = { 1: 0, '-1': 0 };
    S.result = null; S.bubble = null; S.said = {}; S.blocks = 0; S.wiggle = null;
    sMood('idle'); mMood('idle'); S.lastInput = now();
    S.screen = 'play'; layout();
    say(WORDS.mStart, 2); mMood('gloat', TUNING.mopsReactMs); SFX.place();
    if (!isHuman(S.turn)) mopsTurn();
  }
  // the dots a picked piece can go to
  function targetsFor(p) { return MM.steps(S.st, S.turn, TUNING).filter(s => s.from === p).map(s => s.to); }
  function movable() { const set = new Set(); for (const s of MM.steps(S.st, S.turn, TUNING)) if (s.from >= 0) set.add(s.from); return [...set]; }
  function canTake() { return S.taking ? MM.takeable(S.st.b, -S.turn, TUNING) : []; }
  function tapPoint(i) {
    S.lastInput = now(); if (S.sMood === 'fidget') sMood('idle');
    if (!humanTurn()) return;
    const b = S.st.b, side = S.turn;
    if (S.taking) { if (canTake().includes(i)) doTake(i, side); else nope(i); return; }
    if (MM.placing(S.st, side)) { if (!b[i]) doStep({ from: -1, to: i }, side); else nope(i); return; }
    if (b[i] === side) {
      if (S.sel === i) { S.sel = -1; SFX.tap(); return; }
      if (targetsFor(i).length) { S.sel = i; SFX.pick(); } else nope(i);
      return;
    }
    if (S.sel >= 0 && targetsFor(S.sel).includes(i)) { doStep({ from: S.sel, to: i }, side); return; }
    nope(S.sel >= 0 ? S.sel : i);
  }
  function nope(i) { S.wiggle = { p: i, t0: now() }; SFX.nope(); }
  // a step (place, slide or fly). take = the piece Mops has already picked to take, if this is his move
  function doStep(s, side, take) {
    const st = S.st, oppThreats = MM.liveThreats(st, -side, TUNING), flyingNow = s.from >= 0 && MM.flying(st, side, TUNING);
    S.pre = { b: st.b.slice(), hand: { 1: st.hand[1], '-1': st.hand[-1] }, quiet: st.quiet, plies: st.plies };
    S.sel = -1; S.busy = true;
    const nb = MM.stepBoard(st.b, s, side), mill = MM.makesMill(nb, s.to, side);
    S.move = { from: s.from, to: s.to, take: -1, mill: !!mill };
    const from = s.from >= 0 ? ptXY(s.from) : trayXY(side, st.hand[side] - 1);
    const dur = s.from < 0 ? TUNING.moveMs : flyingNow || !MM.ADJ[s.from].includes(s.to) ? TUNING.flyMs : TUNING.moveMs;
    st.b = nb; if (s.from < 0) st.hand[side]--;
    S.anims.push({ kind: 'move', side, to: s.to, from, fly: dur === TUNING.flyMs, t0: now(), dur });
    if (s.from < 0) SFX.place(); else if (dur === TUNING.flyMs) SFX.fly(); else SFX.slide();
    after(dur, () => {
      if (S.screen !== 'play') return;
      S.lastMove = { from: s.from, to: s.to, side };
      if (side === 1 && oppThreats.includes(s.to) && !mill && S.blocks < 2) { S.blocks++; say(WORDS.mBlock, 2); mMood('groan', TUNING.mopsReactMs); sMood('happy', TUNING.squatchReactMs); }
      if (!mill) { finishTurn(); return; }
      S.flash = { mill, t0: now(), side }; SFX.mill();
      const tk = MM.takeable(nb, -side, TUNING);
      if (side === 1) { sMood('cheer', TUNING.squatchReactMs); mMood('groan', TUNING.mopsReactMs); }
      else { say(WORDS.mMill, 3); mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); }
      if (!tk.length) { finishTurn(); return; }
      if (isHuman(side)) { S.taking = true; S.busy = false; S.lastInput = now(); return; }
      const t = take != null && take >= 0 && tk.includes(take) ? take : tk[Math.floor(Math.random() * tk.length)];
      after(TUNING.mopsTakeDelayMs, () => doTake(t, side));
    });
  }
  function doTake(p, side) {
    if (S.screen !== 'play') return;
    S.taking = false; S.busy = true; S.move.take = p;
    S.st.b[p] = 0; S.taken[side]++;
    S.anims.push({ kind: 'take', side: -side, at: p, t0: now(), dur: TUNING.takeMs }); SFX.take();
    if (side === 1) { say(WORDS.mGroan, 3); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
    else { sMood('facepalm', TUNING.squatchReactMs); }
    after(TUNING.takeMs, finishTurn);
  }
  function finishTurn() {
    if (S.screen !== 'play') return;
    const side = S.turn, wasPlacing = S.pre.hand[1] + S.pre.hand[-1] > 0;
    S.st = MM.apply(S.pre, S.move, side); S.pre = null;
    S.turn = -side; S.sel = -1; S.busy = false; S.taking = false; S.lastInput = now();
    const res = MM.status(S.st, S.turn, TUNING);
    if (res) { endGame(res); return; }
    if (wasPlacing && S.st.hand[1] + S.st.hand[-1] === 0) sayOnce('slide', WORDS.mSlide, 2);
    for (const sd of [1, -1]) if (MM.flying(S.st, sd, TUNING) && MM.total(S.st, sd) > TUNING.loseAt) {
      if (sd === 1) { if (sayOnce('smug', WORDS.mSmug, 4)) { mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); } }
      else if (sayOnce('fly', WORDS.mFly, 4)) mMood('shrug', TUNING.mopsReactMs);
    }
    if (!isHuman(S.turn)) mopsTurn();
  }
  function mopsTurn() {
    S.busy = true; mMood('think');
    after(TUNING.mopsThinkMs, () => {
      if (S.screen !== 'play') return;
      const m = MM.choose(S.st, -1, level(), TUNING);
      if (!m) { endGame({ winner: 1, why: 'stuck' }); return; }
      mMood('idle'); doStep({ from: m.from, to: m.to }, -1, m.take);
    });
  }
  function endGame(res) {
    S.screen = 'over'; S.busy = true; S.sel = -1;
    const w = res.winner, two = S.mode === 'two';
    S.result = { winner: w, won: w === 1, mode: S.mode, why: res.why, points: (w === 1 ? TUNING.pointsWin : 0) + TUNING.pointsPerTake * S.taken[1] };
    if (w === 1) { say(WORDS.mLose, 9); mMood('bow'); sMood('cheer'); SFX.win(); }
    else if (w === -1) { say(WORDS.mWin, 9); mMood('rear'); sMood('facepalm'); if (!two) SFX.lose(); else SFX.win(); }
    else { say(WORDS.mTie, 9); mMood('shrug'); sMood('think'); SFX.lose(); }
    S.bubble.until = Infinity;
    after(TUNING.endCardDelayMs, () => { S.screen = 'end'; S.endShownAt = now(); });
  }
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
    const i = hitPoint(p);
    if (i >= 0) tapPoint(i);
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
    SFX.tap();
    if (id === 'skip') { exit({ won: false, passed: true, points: 0 }); return; }
    if (id === 'rules' || id === 'help') { openRules(); return; }
    if (id === 'mode-mops') { S.mode = 'mops'; newGame(TUNING.squatchFirst ? 1 : -1); return; }
    if (id === 'mode-two') { S.mode = 'two'; newGame(1); return; }
    if (S.screen !== 'end') return;
    if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
    const r = S.result || { winner: 0, points: 0 };
    if (id === 'again') {
      if (S.mode === 'two') newGame(r.winner === 1 ? -1 : r.winner === -1 ? 1 : -S.first); // whoever lost goes first (a tie: the other one)
      else newGame(TUNING.squatchFirst ? 1 : -1);
    } else if (id === 'switch') {
      S.mode = S.mode === 'two' ? 'mops' : 'two';
      newGame(S.mode === 'two' ? 1 : (TUNING.squatchFirst ? 1 : -1));
    } else if (id === 'back') exit({ won: !!r.won, passed: true, points: r.points || 0 });
  }
  // Space / Enter never skip anything: swallow them while the game runs.
  function onKey(e) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }
