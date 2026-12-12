
/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card. All words PROPOSED (WORDS.md). Only the rows in TUNING.categories get a line. ---------- */
const SHIP_RULES = (() => {
  const has = (c) => TUNING.categories.includes(c), lines = ['Tap ROLL to roll the 5 dice.', 'Tap dice to KEEP them. Roll the rest. ' + TUNING.rollsPerTurn + ' rolls a turn.',
    'Then tap a row to score it. Blue numbers show what you get.', 'Each row only once.'];
  const faces = TUNING.categories.filter(c => YA.CATS[c] && YA.CATS[c].face).map(c => WORDS.cat[c]);
  if (faces.length) lines.push(faces.join(', ') + ': add up just those dice.');
  if (has('full')) lines.push('3 + 2: three the same and two the same. Add them all.');
  if (has('four')) lines.push('4 SAME: add up those four.');
  if (has('run')) lines.push('RUN: 1 2 3 4 5 or 2 3 4 5 6 is ' + TUNING.runPoints + '.');
  if (has('little') && has('big')) lines.push('1 TO 5 or 2 TO 6: those five in a row is ' + TUNING.runPoints + '.');
  else if (has('little')) lines.push('1 TO 5: 1 2 3 4 5 is ' + TUNING.runPoints + '.');
  else if (has('big')) lines.push('2 TO 6: 2 3 4 5 6 is ' + TUNING.runPoints + '.');
  if (has('choice')) lines.push('ANY: add them all.');
  if (has('yacht')) lines.push('YACHT!: all five the same is ' + TUNING.yachtPoints + '.');
  lines.push('Most points after ' + TUNING.rounds + ' rounds wins!');
  return { title: 'HOW TO PLAY', button: 'GOT IT', how: 'HOW TO PLAY', skip: 'SKIP · game', lines };
})();
// the card's little picture: five dice, two of them kept on their plates
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => {
  const s = Math.min(h * 0.6, (w - 40) / 5.6), gap = s * 0.15, tw = 5 * s + 4 * gap, ox = x + (w - tw) / 2, oy = y + (h - s) / 2 - 8;
  [5, 5, 2, 6, 1].forEach((v, i) => yaDrawDie(ctx, ox + i * (s + gap), oy + (i < 2 ? -4 : 0), s, v, { held: i < 2 }));
};
/* ---------- the snack dice (PROPOSED ART). Plain functions: the rules card uses them too. ---------- */
const YA_PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
// one die, top-left (x, y), side s, showing v (1..6; 0 = an empty spot). o.held: sitting on its blue plate; o.rot: tumbling
function yaDrawDie(ctx, x, y, s, v, o) {
  o = o || {}; const D = DICE_LOOK, cx = x + s / 2, cy = y + s / 2, lw = Math.max(2, s * 0.05);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.held) { // the blue plate under a kept die
    ctx.beginPath(); ctx.ellipse(cx, y + s + s * 0.05, s * 0.62, s * 0.17, 0, 0, Math.PI * 2); ctx.fillStyle = D.plate; ctx.fill();
    ctx.lineWidth = lw; ctx.strokeStyle = '#1e2430'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, y + s + s * 0.03, s * 0.44, s * 0.09, 0, 0, Math.PI * 2); ctx.fillStyle = D.plateDark; ctx.fill();
  }
  if (!v) { ssRR(ctx, x, y, s, s, s * 0.2); ctx.fillStyle = '#161b38'; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = '#1e2430'; ctx.stroke(); ctx.restore(); return; }
  if (o.rot) { ctx.translate(cx, cy); ctx.rotate(o.rot); ctx.translate(-cx, -cy); }
  ssRR(ctx, x, y, s, s, s * 0.22); ctx.fillStyle = D.fill; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = D.shade; ctx.fillRect(x, y + s * 0.78, s, s * 0.3); ctx.restore(); // the soft bottom of the marshmallow
  ssRR(ctx, x, y, s, s, s * 0.22); ctx.lineWidth = Math.max(2.5, s * 0.06); ctx.strokeStyle = '#1e2430'; ctx.stroke();
  const r = s * 0.095, d = s * 0.25;
  for (const [px, py] of YA_PIPS[v]) { // chocolate chips
    ctx.beginPath(); ctx.arc(cx + px * d, cy + py * d, r, 0, Math.PI * 2); ctx.fillStyle = D.chip; ctx.fill();
    ctx.beginPath(); ctx.arc(cx + px * d - r * 0.3, cy + py * d - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fillStyle = D.chipShine; ctx.fill();
  }
  ctx.restore();
}
function ssqMulberry(a) { a = a >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function startShipGame(canvas, opts) {
  const SSP = ssPauser(), performance = SSP.perf, setTimeout = SSP.setTimeout, clearTimeout = SSP.clearTimeout, requestAnimationFrame = SSP.raf; // (paused while the rules card is open)
  const RULES = { open: false, title: SHIP_RULES.title, lines: SHIP_RULES.lines, button: SHIP_RULES.button, diagram: SHIP_RULES_DIAGRAM };
  function openRules() { RULES.open = true; SSP.pause(); }
  function closeRules() { SSP.resume(); }
  canvas.__shipRules = { R: RULES, P: SSP }; // (for the automatic tests)
  opts = opts || {};
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : function () {};
  // dice luck: Math.random, or a seeded one (opts.seed or window.SSQ_SEED) so a test can replay the same game
  const seed = opts.seed != null ? opts.seed : window.SSQ_SEED;
  let rng = seed != null ? ssqMulberry(seed) : Math.random;
  const ctx = canvas.getContext('2d');
  const OL = '#1e2430';
  // Yellow means only "go here and act". It is drawn ONLY through the APPROVED YELLOW block (goBox) and the shared soft ring.
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  let W = 0, H = 0, dpr = 1, L = {};
  let alive = true, rafId = 0;
  const now = () => performance.now();
  const level = () => TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;
  const CATS = TUNING.categories.filter(c => YA.CATS[c]), ROUNDS = Math.max(1, Math.min(TUNING.rounds, CATS.length));
  const S = {
    screen: 'start', mode: 'mops', turn: 1, first: 1, done: { s: 0, m: 0 }, sheet: { s: {}, m: {} },
    dice: [0, 0, 0, 0, 0], held: [false, false, false, false, false], rollsLeft: TUNING.rollsPerTurn, rolled: false, rolling: 0, busy: false,
    lastFill: null, said: {}, saidN: {}, timers: [], buttons: [], result: null, bubble: null, press: null, preview: null,
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, lastInput: now(), readyAt: 0, endShownAt: 0,
  };
  const dimCanvas = {};
  const stars = []; for (let i = 0; i < 70; i++) stars.push([Math.random(), Math.random(), Math.random() * 1.4 + 0.5, Math.random() * 6]);
  const who = () => S.turn === 1 ? 's' : 'm';
  const human = () => S.mode === 'two' || S.turn === 1;
  const total = (k) => Object.values(S.sheet[k]).reduce((a, b) => a + b, 0);
  const openCats = (k) => CATS.filter(c => S.sheet[k][c] == null);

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
    rattle: () => { const n = Math.max(4, Math.round(TUNING.rollMs / 70)); for (let i = 0; i < n; i++) blip(260 + Math.random() * 380, 0.035, 'square', 0.28, 0, i * TUNING.rollMs / 1000 / n); },
    land: () => { blip(180, 0.06, 'square', 0.4, 120); blip(240, 0.05, 'triangle', 0.4, 0, 0.04); },
    keep: () => { blip(620, 0.06, 'triangle', 0.7); blip(930, 0.06, 'triangle', 0.5, 0, 0.05); },
    unkeep: () => blip(520, 0.08, 'triangle', 0.6, 330),
    score: () => { blip(660, 0.08, 'triangle', 0.8); blip(990, 0.12, 'triangle', 0.7, 0, 0.08); },
    zero: () => blip(170, 0.2, 'square', 0.35, 120),
    yacht: () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => blip(f, 0.12, 'triangle', 0.9, 0, i * 0.08)); },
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
    const m = TUNING.boardMargin, n0 = CATS.length, hdrH = 36, totH = 42, rollH = 60;
    // more than 8 rows (the classic 12): the sheet splits into two halves side by side, so every row stays a 44 px tap target
    L.split = n0 > 8 ? 2 : 1; L.per = Math.ceil(n0 / L.split); const n = L.per;
    L.skip = ssSkipRect(ctx, W, SHIP_RULES.skip); // the repo's SKIP: top right (skip.js)
    L.hdrH = hdrH; L.totH = totH; L.short = false;
    if (W / H < 1.05) {           // phone held upright: Mops on top, the score sheet, the dice, Squatch and ROLL at the bottom
      L.portrait = true;
      const topH = Math.round(clamp(H * 0.19, 118, 170)), die = TUNING.die, trayH = die + 34, botMin = 128;
      L.bw = Math.min(W - 2 * m, TUNING.maxBoardW); L.bx = Math.round((W - L.bw) / 2);
      L.rowH = Math.floor(clamp((H - topH - 6 - hdrH - totH - 8 - trayH - 8 - botMin) / n, TUNING.rowHMin, TUNING.rowH));
      const sheetH = hdrH + n * L.rowH + totH, extra = Math.max(0, H - topH - 6 - sheetH - 8 - trayH - 8 - botMin);
      let y = topH + 6 + extra * 0.25;
      L.sheet = { x: L.bx, y, w: L.bw, h: sheetH }; y += sheetH + 8 + extra * 0.15;
      L.tray = { x: L.bx, y, w: L.bw, h: trayH }; y += trayH + 8;
      L.die = Math.min(die, (L.bw - 24 - 4 * 10) / 5);
      const ms = Math.max(76, Math.min(topH - 16, 132)), mx = ms * 0.58 + 6;
      L.mops = { x: mx, y: topH - 2, size: ms };
      L.bubble = { x: mx + ms * 0.5 + 6, cy: Math.max(L.skip.y + L.skip.h + 40, topH * 0.55), tail: 'left' };
      L.bubble.w = Math.max(150, W - L.bubble.x - 10);
      const sSize = Math.max(80, Math.min(170, H - 6 - y)), sx = Math.max(48, L.bx + sSize * 0.36);
      L.squatch = { x: sx, y: H - 6, size: sSize };
      const cx = sx + sSize * 0.42 + 10, cw = Math.min(L.bx + L.bw - cx, 240);
      L.roll = { x: L.bx + L.bw - cw, y: y + Math.max(0, (H - y - rollH - 26) / 2), w: cw, h: rollH };
    } else if (H < 560) {         // a phone on its side (844x390): the sheet down the left, Mops and his bubble top right, the dice, then Squatch and ROLL
      L.portrait = false; L.short = true;
      L.rowH = Math.floor(clamp((H - 2 * m - hdrH - totH) / n, TUNING.rowHMin, TUNING.rowH));
      const sheetH = hdrH + n * L.rowH + totH;
      L.bw = Math.round(Math.min(TUNING.maxBoardW, W * 0.52)); L.bx = m;
      L.sheet = { x: L.bx, y: Math.max(m, Math.round((H - sheetH) / 2)), w: L.bw, h: sheetH };
      const rx = L.bx + L.bw + m + 4, rw = W - rx - m, botH = rollH + 26;
      L.die = Math.min(TUNING.die, (rw - 24 - 4 * 10) / 5); const trayH = L.die + 34;
      const ty = H - m - botH - 8 - trayH;
      L.tray = { x: rx, y: ty, w: rw, h: trayH };
      const ms = Math.max(70, Math.min(ty - 14, 120)), mx = rx + ms * 0.5;
      L.mops = { x: mx, y: ty - 6, size: ms };
      L.bubble = { x: mx + ms * 0.5 + 6, cy: Math.max(L.skip.y + L.skip.h + 40, (ty - 6) - ms * 0.7), tail: 'left' };
      L.bubble.w = Math.max(150, W - L.bubble.x - 10);
      const sSize = Math.min(botH + 4, 90), sx = rx + sSize * 0.42;
      L.squatch = { x: sx, y: H - 4, size: sSize };
      const cx = sx + sSize * 0.5 + 10, cw = Math.min(rx + rw - cx, 240);
      L.roll = { x: rx + rw - cw, y: H - m - botH, w: cw, h: rollH };
    } else {                      // iPad sideways / desktop: the sheet and dice on the left, Mops and Squatch beside them
      L.portrait = false;
      const die = TUNING.die + 12, trayH = die + 34;
      L.rowH = Math.floor(clamp((H - 2 * m - hdrH - totH - 10 - trayH - 12 - rollH - 26) / n, TUNING.rowHMin, TUNING.rowH + 8));
      const sheetH = hdrH + n * L.rowH + totH, bh = sheetH + 10 + trayH + 12 + rollH + 26;
      L.bw = Math.min(TUNING.maxBoardW + 80, W - 3 * m - TUNING.sidePanelMin);
      const pw = Math.min(TUNING.sidePanelMax, W - L.bw - 3 * m);
      L.bx = Math.round((W - (L.bw + m + pw)) / 2);
      let y = Math.max(m, Math.round((H - bh) / 2));
      L.sheet = { x: L.bx, y, w: L.bw, h: sheetH }; y += sheetH + 10;
      L.tray = { x: L.bx, y, w: L.bw, h: trayH }; y += trayH + 12;
      L.die = Math.min(die, (L.bw - 24 - 4 * 12) / 5);
      const cw = Math.min(L.bw, 300); L.roll = { x: L.bx + (L.bw - cw) / 2, y, w: cw, h: rollH };
      const px = L.bx + L.bw + m, pcx = px + pw / 2, cs = Math.min(H * 0.29, pw * 0.85);
      L.mops = { x: pcx, y: H * 0.5, size: cs };
      L.squatch = { x: pcx - 18, y: H - 16, size: cs };
      L.bubble = { x: px, w: pw, bottom: H * 0.5 - cs * 1.02, tail: 'down' };
    }
    // the sheet's columns, in each half: the row names, then Squatch, then Mops
    const hw = L.bw / L.split;
    L.halves = [];
    for (let j = 0; j < L.split; j++) {
      const hx = L.sheet.x + j * hw, labW = Math.round(hw * (L.split > 1 ? 0.42 : 0.4)), colW = (hw - labW) / 2;
      L.halves.push({ x: hx, hw, lab: hx, s: hx + labW, m: hx + labW + colW, w: colW, labW });
    }
    L.col = L.halves[0];
    // the five dice in the tray
    const g = (L.tray.w - 5 * L.die) / 6;
    L.dice = []; for (let i = 0; i < 5; i++) L.dice.push({ x: L.tray.x + g + i * (L.die + g), y: L.tray.y + 8, w: L.die, h: L.die });
  }
  const rowY = (i) => L.sheet.y + L.hdrH + (i % L.per) * L.rowH;
  const halfOf = (i) => L.halves[Math.min(L.halves.length - 1, Math.floor(i / L.per))];

  /* ---------- talk and moods ---------- */
  function say(line, prio) {
    prio = prio || 1;
    const b = S.bubble;
    if (b && now() < b.until && (b.prio || 0) > prio) return;
    S.bubble = { text: line, until: now() + TUNING.bubbleMs, at: now(), prio };
    if (line.indexOf('Weeee') >= 0) SFX.bleat();
  }
  function sayOnce(key, line, prio) { if (S.said[key]) return false; S.said[key] = 1; say(line, prio); return true; }
  function sayUpTo(key, n, line, prio) { if ((S.saidN[key] || 0) >= n) return false; S.saidN[key] = (S.saidN[key] || 0) + 1; say(line, prio); return true; }
  function sMood(m, ms) { S.sMood = m; S.sMoodUntil = ms ? now() + ms : Infinity; }
  function mMood(m, ms) { S.mMood = m; S.mMoodUntil = ms ? now() + ms : Infinity; }

  /* ---------- game flow ---------- */
  function newGame(first) {
    S.result = null; S.first = first || 1; S.done = { s: 0, m: 0 }; S.sheet = { s: {}, m: {} };
    S.timers = []; S.said = {}; S.saidN = {}; S.bubble = null; S.lastFill = null; sMood('idle'); mMood('idle');
    S.screen = 'play'; layout();
    if (S.mode === 'mops') say(WORDS.mStart, 2); mMood('gloat', TUNING.mopsReactMs);
    startTurn(S.first);
  }
  function startTurn(turn) {
    S.turn = turn; S.dice = [0, 0, 0, 0, 0]; S.held = [false, false, false, false, false];
    S.rollsLeft = TUNING.rollsPerTurn; S.rolled = false; S.rolling = 0; S.busy = false; S.lastInput = now(); S.readyAt = now();
    if (!human()) { S.busy = true; mopsTurn(); }
  }
  function doRoll() {
    if (S.rollsLeft <= 0 || S.rolling) return false;
    if (S.held.every(Boolean) && S.rolled) return false;
    S.rolling = now(); S.rollsLeft--; SFX.rattle();
    const next = S.dice.map((v, i) => S.rolled && S.held[i] ? v : 1 + Math.floor(rng() * 6));
    S.rollTo = next; S.tumble = S.dice.map((v, i) => !(S.rolled && S.held[i]));
    after(TUNING.rollMs, () => {
      S.dice = next; S.rolling = 0; S.rolled = true; SFX.land(); S.lastInput = now(); S.readyAt = now();
      if (S.rollsLeft === 0) S.held = [false, false, false, false, false];
      if (human()) afterHumanRoll();
    });
    return true;
  }
  function afterHumanRoll() { // a little face from Squatch when the dice land well (only Squatch's player)
    if (S.turn !== 1) return;
    const c = YA.counts(S.dice);
    if (c.some(x => x === 5)) sMood('cheer', TUNING.squatchReactMs);
    else if (c.some(x => x >= 4) || openCats('s').some(k => YA.score(k, S.dice, TUNING) >= TUNING.bigScore)) sMood('happy', TUNING.squatchReactMs);
  }
  function toggleDie(i) {
    if (!human() || S.busy || !S.rolled || S.rolling || S.rollsLeft <= 0) { SFX.nope(); return; }
    S.held[i] = !S.held[i]; S.held[i] ? SFX.keep() : SFX.unkeep();
  }
  function pressRoll() { if (!human() || S.busy) return; if (doRoll()) S.lastInput = now(); else SFX.nope(); }
  function fill(cat) {
    const k = who();
    if (S.sheet[k][cat] != null || !S.rolled || S.rolling) return false;
    const pts = YA.score(cat, S.dice, TUNING);
    S.sheet[k][cat] = pts; S.lastFill = { k, cat, at: now(), pts }; S.busy = true; S.held = [false, false, false, false, false];
    if (cat === 'yacht' && pts > 0) SFX.yacht(); else if (pts === 0) SFX.zero(); else SFX.score();
    react(k, cat, pts);
    S.done[k]++;
    after(TUNING.afterScoreMs, nextTurn);
    return true;
  }
  function react(k, cat, pts) {
    const big = pts >= TUNING.bigScore || (cat === 'yacht' && pts > 0);
    if (k === 's') {
      if (cat === 'yacht' && pts > 0) { sMood('cheer', TUNING.squatchReactMs); mMood('groan', TUNING.mopsReactMs); say(WORDS.mYacht, 3); }
      else if (pts === 0) { sMood('facepalm', TUNING.squatchReactMs); mMood('gloat', TUNING.mopsReactMs); sayUpTo('zero', 2, WORDS.mZero, 2); }
      else if (big) { sMood('cheer', TUNING.squatchReactMs); mMood('groan', TUNING.mopsReactMs); sayUpTo('big', 2, WORDS.mBig, 2); }
      else if (pts >= YA.PAR[cat]) sMood('happy', TUNING.squatchReactMs);
    } else {
      if (pts === 0) { mMood('groan', TUNING.mopsReactMs); sMood('happy', TUNING.squatchReactMs); sayUpTo('oops', 2, WORDS.mOops, 2); }
      else if (big) { mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); sayUpTo('good', 2, WORDS.mGood, 2); if (cat === 'yacht') SFX.bleat(); }
    }
  }
  function nextTurn() {
    if (S.screen !== 'play') return;
    if (S.done.s >= ROUNDS && S.done.m >= ROUNDS) return finish();
    const nt = -S.turn;
    // Mops gets smug when he leads near the end
    const left = ROUNDS - Math.min(S.done.s, S.done.m);
    if (left <= TUNING.smugRoundsLeft && total('m') > total('s')) sayOnce('smug', WORDS.mSmug, 1);
    startTurn(nt);
  }
  // the computer's turn: roll, look, keep some dice (one at a time, so a kid can follow), roll again, then pick a row
  function mopsTurn() {
    mMood('think');
    after(450, mopsRoll);
  }
  function mopsRoll() { if (S.screen !== 'play') return; doRoll(); after(TUNING.rollMs + TUNING.mopsLookMs, mopsDecide); }
  function mopsDecide() {
    if (S.screen !== 'play') return;
    const open = openCats('m'), lv = level();
    if (S.rollsLeft > 0) {
      const mask = YA.decideKeep(S.dice, open, lv, rng, TUNING, S.rollsLeft);
      if (!YA.decideStop(S.dice, open, mask, lv, TUNING)) {
        const change = [0, 1, 2, 3, 4].filter(i => S.held[i] !== mask[i]);
        change.forEach((i, n) => after(TUNING.mopsKeepMs * (n + 1), () => { S.held[i] = mask[i]; mask[i] ? SFX.keep() : SFX.unkeep(); }));
        after(TUNING.mopsKeepMs * (change.length + 1) + 150, mopsRoll);
        return;
      }
    }
    S.held = [false, false, false, false, false];
    mMood('think');
    after(TUNING.mopsPickMs, () => { if (S.screen !== 'play') return; fill(YA.decidePick(S.dice, open, lv, rng, TUNING)); });
  }
  function finish() {
    S.busy = true; S.screen = 'over';
    const a = total('s'), b = total('m'), winner = a > b ? 1 : b > a ? -1 : 0;
    S.result = { won: winner === 1, winner, mode: S.mode, points: winner === 1 ? a + TUNING.pointsWinBonus : 0, s: a, m: b };
    if (winner === 1) { say(WORDS.mLose, 9); mMood('bow'); sMood('cheer'); SFX.win(); }
    else if (winner === -1) { say(WORDS.mWin, 9); mMood('rear'); sMood('facepalm'); SFX.lose(); }
    else { say(WORDS.mTie, 9); mMood('shrug'); sMood('think'); }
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
    if (id.startsWith('die-')) { toggleDie(+id.slice(4)); return; }
    if (id.startsWith('cat-')) { if (human() && !S.busy) fill(id.slice(4)); return; }
    SFX.tap();
    if (id === 'skip') { exit({ won: false, passed: true, points: 0 }); return; }
    if (id === 'rules' || id === 'help') { openRules(); return; }
    if (id === 'mode-mops') { S.mode = 'mops'; newGame(TUNING.firstTurn === 'mops' ? -1 : 1); return; }
    if (id === 'mode-two') { S.mode = 'two'; newGame(1); return; }
    if (id === 'roll') { pressRoll(); return; }
    if (S.screen === 'end') {
      if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
      if (id === 'again') {
        if (S.mode === 'two') newGame(S.result && S.result.winner === 1 ? -1 : S.result && S.result.winner === -1 ? 1 : -S.first); // whoever lost goes first
        else newGame(TUNING.firstTurn === 'mops' ? -1 : 1);
      } else if (id === 'switch') {
        S.mode = S.mode === 'two' ? 'mops' : 'two';
        newGame(S.mode === 'mops' && TUNING.firstTurn === 'mops' ? -1 : 1);
      } else if (id === 'back') {
        const r = S.result || { won: false, points: 0 };
        exit({ won: !!r.won, passed: true, points: r.points || 0 });
      }
    }
  }
  // Space / Enter never skip anything: swallow them while the game runs.
  function onKey(e) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }
