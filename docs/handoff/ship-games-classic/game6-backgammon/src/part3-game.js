
/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card (Dec 10, Brian: "simple rules for all the games that can be clicked on"). All words PROPOSED (WORDS.md). ---------- */
const SHIP_RULES = {"title": "HOW TO PLAY", "button": "GOT IT", "how": "HOW TO PLAY", "skip": "SKIP · game", "lines": ["Roll the dice. Move your pieces that many spots.", "Doubles? You get four moves!", "Land on a lone piece to send it back to the start.", "Get all your pieces home, then take them off.", "First one with all pieces off wins."]};
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => { const bw = Math.min(w, h * 2.2), ox = x + w / 2 - bw / 2; ctx.save();
   ssRR(ctx, ox, y, bw, h, 10); ctx.fillStyle = "#2b3448"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
   const n = 6, pw = bw / n; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(ox + i * pw + 3, y + 3); ctx.lineTo(ox + i * pw + pw / 2, y + h * 0.42); ctx.lineTo(ox + (i + 1) * pw - 3, y + 3); ctx.closePath(); ctx.fillStyle = i % 2 ? "#e5533d" : "#14a3b8"; ctx.fill();
     ctx.beginPath(); ctx.moveTo(ox + i * pw + 3, y + h - 3); ctx.lineTo(ox + i * pw + pw / 2, y + h * 0.58); ctx.lineTo(ox + (i + 1) * pw - 3, y + h - 3); ctx.closePath(); ctx.fillStyle = i % 2 ? "#14a3b8" : "#e5533d"; ctx.fill(); }
   const die = (cx, cy, n2) => { const s = h * 0.3; ssRR(ctx, cx - s / 2, cy - s / 2, s, s, 6); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#1e2430"; ctx.stroke(); ctx.fillStyle = "#1e2430";
     const P = { 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[n2]; for (const [a, b] of P) { ctx.beginPath(); ctx.arc(cx + a * s * 0.27, cy + b * s * 0.27, s * 0.08, 0, 7); ctx.fill(); } };
   die(ox + bw / 2 - h * 0.2, y + h / 2, 3); die(ox + bw / 2 + h * 0.2, y + h / 2, 5); ctx.restore(); };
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
  const S = {
    screen: 'start', mode: 'mops', pos: BG.initial(TUNING.layout), view: null, turn: 1, phase: 'roll',
    dice: [{ v: 5, used: true }, { v: 2, used: true }], rem: [], legal: [], sel: null,
    anims: [], timers: [], buttons: [], result: null, hits: { s: 0, m: 0 }, bubble: null, saidSmug: false,
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, rolling: null,
    lastInput: now(), endShownAt: 0, wiggle: null, busy: false, turns: 0, startedAt: now(), forceRoll: null,
  };
  S.view = BG.clone(S.pos);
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
  function rattle(delay) { if (!AC) return; for (let i = 0; i < 6; i++) blip(900 + Math.random() * 900, 0.03, 'square', 0.25, 0, (delay || 0) + i * 0.07 + Math.random() * 0.02); }
  const SFX = {
    tap: () => blip(880, 0.05, 'triangle', 0.6),
    select: () => blip(620, 0.07, 'triangle', 0.8),
    roll: () => { rattle(0); blip(300, 0.06, 'triangle', 0.7, 0, 0.46); },
    move: () => { blip(300, 0.07, 'triangle', 0.9); blip(380, 0.06, 'triangle', 0.6, 0, 0.05); },
    hit: () => { blip(520, 0.08, 'square', 0.45); blip(240, 0.14, 'square', 0.4, 120, 0.06); },
    home: () => { blip(660, 0.08, 'triangle', 0.8); blip(990, 0.12, 'triangle', 0.7, 0, 0.07); },
    doubles: () => { [523, 784, 523, 784].forEach((f, i) => blip(f, 0.08, 'triangle', 0.7, 0, i * 0.07)); },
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
    const m = TUNING.boardMargin, fr = TUNING.frame, barH = TUNING.barH, trayH = TUNING.trayH;
    if (W / H < 1.05) {           // phone held upright / tall screens: Mops above the board, Squatch below
      const topH = Math.round(clamp(H * 0.125, 96, 170)), botH = Math.round(clamp(H * 0.115, 90, 190));
      const availH = H - topH - botH - trayH - 6;
      const bw = Math.min(W - 2 * m, TUNING.maxBoardW);
      const ph = Math.floor(clamp((availH - 2 * fr - barH) / 12, 20, TUNING.maxPoint));
      const bh = 2 * fr + barH + 12 * ph;
      const bx = Math.round((W - bw) / 2), by = topH + Math.max(0, Math.round((availH - bh) / 2));
      const ms = Math.max(70, topH - 12);
      const mx = Math.max(ms * 0.7 + 6, Math.min(W * 0.2, 140));
      const bubX = mx + ms * 0.52 + 8;
      L = { portrait: true, bx, by, bw, bh, ph,
        mops: { x: mx, y: topH - 4, size: ms },
        squatch: { x: Math.max(60, W * 0.17), y: H - 6, size: Math.max(70, H - (by + bh + 4 + trayH) - 16) },
        bubble: { x: bubX, w: Math.max(150, W - bubX - 10), cy: Math.max(36, (topH - 4) * 0.42), tail: 'left' } };
    } else {                      // iPad sideways / desktop: the board on the left, Mops and Squatch beside it
      const bh = Math.min(H - 2 * m - trayH - 4, 900);
      const ph = Math.floor(clamp((bh - 2 * fr - barH) / 12, 20, TUNING.maxPoint));
      const bh2 = 2 * fr + barH + 12 * ph;
      const colW = Math.round(ph * TUNING.pieceSize * 5.1);
      const bw = Math.min(2 * colW + TUNING.colGap + 2 * fr, W - 3 * m - TUNING.sidePanelMin);
      const pw = Math.min(TUNING.sidePanelMax, W - bw - 3 * m);
      const bx = Math.round((W - (bw + m + pw)) / 2), by = Math.round((H - (bh2 + 4 + trayH)) / 2);
      const px = bx + bw + m, pcx = px + pw / 2;
      const cs = Math.min(H * 0.29, pw * 0.85);
      L = { portrait: false, bx, by, bw, bh: bh2, ph,
        mops: { x: pcx, y: H * 0.5, size: cs },
        squatch: { x: pcx - 18, y: H - 16, size: cs },
        bubble: { x: px, w: pw, bottom: H * 0.5 - cs * 1.02, tail: 'down' } };
    }
    L.fr = fr; L.barH = barH; L.trayH = trayH;
    L.colW = (L.bw - 2 * fr - TUNING.colGap) / 2;
    L.cx = L.bx + L.bw / 2;
    L.d = Math.min(L.ph * TUNING.pieceSize, L.colW / 3.2);
    L.barY = L.by + fr + 6 * L.ph;
    const barCW = Math.min(L.colW * 0.62, L.bw * 0.3);
    L.barS = { x: L.bx + fr, y: L.barY, w: barCW, h: barH };
    L.barM = { x: L.bx + L.bw - fr - barCW, y: L.barY, w: barCW, h: barH };
    L.diceR = { x: L.barS.x + barCW, y: L.barY, w: L.barM.x - (L.barS.x + barCW), h: barH };
    const ty = L.by + L.bh + 4;
    L.trayM = { x: L.bx, y: ty, w: L.bw / 2 - 3, h: trayH };       // Mops's home tray: under the left column (he goes home there)
    L.trayS = { x: L.cx + 3, y: ty, w: L.bw / 2 - 3, h: trayH };   // Squatch's home tray: under the right column
    L.skip = ssSkipRect(ctx, W, SHIP_RULES.skip); // the repo's SKIP: top right (skip.js)
  }

  /* ---------- the board's spots ----------
     Squatch's spot 1..24 on screen. Right column: 1 at the bottom up to 6 at the bar, 7 above the bar up to 12 at the top.
     Left column: 13 at the top down to 18 at the bar, 19 below the bar down to 24 at the bottom.
     Squatch starts bottom-left, goes up the left side, across the top and down the right side into his tray.
     Mops goes the other way round, into his tray bottom-left. */
  function pointGeo(sp) {
    let col, row, top;
    if (sp <= 6) { col = 'R'; top = false; row = 6 - sp; }
    else if (sp <= 12) { col = 'R'; top = true; row = 12 - sp; }
    else if (sp <= 18) { col = 'L'; top = true; row = sp - 13; }
    else { col = 'L'; top = false; row = sp - 19; }
    const y = (top ? L.by + L.fr : L.barY + L.barH) + row * L.ph;
    const x = col === 'L' ? L.bx + L.fr : L.cx + TUNING.colGap / 2;
    return { col, x, y, w: L.colW, h: L.ph, cy: y + L.ph / 2, baseX: col === 'L' ? x : x + L.colW, dir: col === 'L' ? 1 : -1 };
  }
  const spOf = (side, k) => side === 1 ? k : 25 - k;                    // a side's own spot -> Squatch's numbering
  function spotFor(side, k) { return k === 25 ? (side === 1 ? 'barS' : 'barM') : k === 0 ? (side === 1 ? 'offS' : 'offM') : 'p' + spOf(side, k); }
  function kFromSpot(side, spot) {
    if (!spot) return null;
    if (spot[0] === 'p') { const n = +spot.slice(1); return side === 1 ? n : 25 - n; }
    if (spot === (side === 1 ? 'barS' : 'barM')) return 25;
    return null;
  }
  const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  function spotAt(x, y) {
    const p = { x, y };
    if (inR(p, L.trayS)) return 'offS';
    if (inR(p, L.trayM)) return 'offM';
    if (x < L.bx || x > L.bx + L.bw || y < L.by || y > L.by + L.bh) return null;
    if (y >= L.barY && y <= L.barY + L.barH) return x < L.diceR.x ? 'barS' : x > L.diceR.x + L.diceR.w ? 'barM' : 'dice';
    const left = x < L.cx, top = y < L.barY;
    const row = clamp(Math.floor((y - (top ? L.by + L.fr : L.barY + L.barH)) / L.ph), 0, 5);
    const sp = left ? (top ? 13 + row : 19 + row) : (top ? 12 - row : 6 - row);
    return 'p' + sp;
  }
  function spotCenter(spot) {
    if (spot === 'dice') return { x: L.diceR.x + L.diceR.w / 2, y: L.diceR.y + L.diceR.h / 2 };
    const r = { barS: L.barS, barM: L.barM, offS: L.trayS, offM: L.trayM }[spot];
    if (r) return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    const g = pointGeo(+spot.slice(1));
    return { x: g.x + g.w / 2, y: g.cy };
  }
  // where the i-th of n pieces sits on a spot (counted from the outside edge in)
  function stackXY(spot, i, n) {
    const d = L.d;
    if (spot === 'barS' || spot === 'barM') {
      const r = spot === 'barS' ? L.barS : L.barM, bd = Math.min(d, r.h - 8), dir = spot === 'barS' ? 1 : -1;
      const sp = n > 1 ? Math.min(bd * 0.9, (r.w - bd - 8) / (n - 1)) : 0;
      return { x: (dir === 1 ? r.x + 4 : r.x + r.w - 4) + dir * (bd / 2 + i * sp), y: r.y + r.h / 2, r: bd / 2 };
    }
    if (spot === 'offS' || spot === 'offM') { const r = spot === 'offS' ? L.trayS : L.trayM; return { x: r.x + r.w / 2, y: r.y + r.h / 2, r: d / 2 }; }
    const g = pointGeo(+spot.slice(1));
    const sp = n > 1 ? Math.min(d, (g.w - d - 2) / (n - 1)) : d;
    return { x: g.baseX + g.dir * (d / 2 + 1 + i * sp), y: g.cy, r: d / 2 };
  }
  function countAt(pos, side, k) { return (side === 1 ? pos.s : pos.m)[k]; }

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
  function button(id, x, y, w, h, label, color, opt) { // the real game's button: flat, 3px dark border, pressed = darker (never smaller), no shadow (Dec 10 review)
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
    S.buttons.push({ id, x, y, w, h });
  }

  /* ---------- the one yellow: the approved "go here" highlight (APPROVED YELLOW block at the top of the file) ---------- */
  function goRect(r, t, extra) { const e = extra || 0; goBox(ctx, r.x - e, r.y - e, r.w + 2 * e, r.h + 2 * e, t, W); }
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  function hull(p) {
    p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of [...p].reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function shrink(p, n) { // fewer corners without ever cutting inside (as the game's own outline.js)
    p = [...p];
    while (p.length > n) {
      const Ln = p.length; let best = -1, bq = null, ba = Infinity;
      for (let i = 0; i < Ln; i++) {
        const a = p[(i + Ln - 1) % Ln], b = p[i], c = p[(i + 1) % Ln], d = p[(i + 2) % Ln];
        const r = [b[0] - a[0], b[1] - a[1]], tt = [c[0] - d[0], c[1] - d[1]], den = r[0] * tt[1] - r[1] * tt[0];
        if (Math.abs(den) < 1e-9) continue;
        const u = ((d[0] - a[0]) * tt[1] - (d[1] - a[1]) * tt[0]) / den, v = ((d[0] - a[0]) * r[1] - (d[1] - a[1]) * r[0]) / den;
        if (u < 1 || v < 1) continue;
        const q = [a[0] + r[0] * u, a[1] + r[1] * u], area = Math.abs(cross(b, q, c)) / 2;
        if (area < ba) { ba = area; best = i; bq = q; }
      }
      if (best < 0) break;
      p[best] = bq; p.splice((best + 1) % Ln, 1);
    }
    return p;
  }
  function goShape(points, t) { // the rubber band: the hull of the thing's own shape, padded 4 px (scaled), at most 12 sides
    const pad = Math.max(2.5, 4 * goScale(W)), pp = [];
    for (const [x, y] of hull(points)) for (let k = 0; k < 16; k++) pp.push([x + pad * Math.cos(k * Math.PI / 8), y + pad * Math.sin(k * Math.PI / 8)]);
    const P = shrink(hull(pp), 12);
    if (P.length >= 3) goBand(ctx, P, t, W);
  }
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

  /* ---------- game flow ---------- */
  function newGame(first) {
    S.pos = BG.initial(TUNING.layout); S.view = BG.clone(S.pos);
    S.turn = first; S.result = null; S.hits = { s: 0, m: 0 }; S.turns = 0; S.saidSmug = false;
    S.dice = [{ v: 5, used: true }, { v: 2, used: true }]; S.rem = []; S.legal = []; S.sel = null; S.rolling = null;
    S.anims = []; S.timers = []; S.busy = false; S.screen = 'play'; S.startedAt = now(); S.lastInput = now();
    sMood('idle'); mMood('idle');
    S.bubble = null;
    say(WORDS.mStart, 1); mMood('talk', 1400);
    beginTurn();
  }
  function beginTurn() {
    S.sel = null; S.legal = []; S.rem = []; S.lastInput = now();
    for (const d of S.dice) d.used = true;
    if (isHuman(S.turn)) { S.phase = 'roll'; S.busy = false; }
    else { S.phase = 'mops'; S.busy = true; mMood('think'); after(TUNING.mopsThinkMs + Math.random() * 200, () => roll(mopsPlay)); }
  }
  function roll(done) {
    let a, b;
    if (S.forceRoll) { [a, b] = S.forceRoll; S.forceRoll = null; } else { a = 1 + Math.floor(Math.random() * 6); b = 1 + Math.floor(Math.random() * 6); }
    S.rolling = { t0: now(), a, b }; S.busy = true; S.phase = 'rolling';
    SFX.roll();
    after(TUNING.rollMs, () => {
      S.rolling = null;
      S.rem = BG.diceList(a, b);
      S.dice = S.rem.map(v => ({ v, used: false }));
      if (a === b) {
        SFX.doubles();
        if (S.turn === -1) { say(WORDS.mMopsDoubles, 1); mMood('gloat', TUNING.mopsReactMs); }
        else { say(WORDS.mSqDoubles, 1); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
      }
      done();
    });
  }
  function humanAfterRoll() {
    S.legal = BG.firstMoves(S.pos, S.turn, S.rem);
    S.busy = false;
    if (!S.legal.length) {   // can't move: the dice show it, and a tap on them passes
      S.phase = 'nomove';
      for (const d of S.dice) d.used = true;
      if (S.turn === 1) { say(WORDS.mStuck, 2); mMood('gloat', TUNING.mopsReactMs); sMood('facepalm', TUNING.squatchReactMs); }
      else { say(WORDS.mMopsStuck, 2); mMood('groan', TUNING.mopsReactMs); }
      return;
    }
    S.phase = 'move';
    autoPick();
  }
  function autoPick() {
    S.sel = null;
    if (!TUNING.autoPickOnlyPiece) return;
    const froms = [...new Set(S.legal.map(m => m.from))];
    if (froms.length === 1) S.sel = froms[0];
  }
  function mopsPlay() {
    if (S.screen !== 'play') return;
    const level = TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;
    const seq = BG.choose(S.pos, -1, S.rem, level);
    if (!seq.length) {
      for (const d of S.dice) d.used = true;
      say(WORDS.mMopsStuck, 2); mMood('groan', TUNING.mopsReactMs);
      after(TUNING.passMs, endTurn);
      return;
    }
    mMood('think');
    const step = i => {
      if (S.screen !== 'play') return;
      if (i >= seq.length) { after(TUNING.turnEndMs, endTurn); return; }
      playMove(seq[i], () => { if (S.screen === 'play') after(TUNING.mopsMoveGapMs, () => step(i + 1)); });
    };
    after(TUNING.mopsAfterRollMs, () => step(0));
  }
  // animate one move, update the position, then call done (unless the game just ended)
  function playMove(mv, done) {
    const side = S.turn, fromSpot = spotFor(side, mv.from), toSpot = spotFor(side, mv.to);
    const nFrom = countAt(S.view, side, mv.from);
    const p0 = stackXY(fromSpot, nFrom - 1, nFrom);
    const v = BG.clone(S.view); (side === 1 ? v.s : v.m)[mv.from]--;
    S.view = v;
    const nTo = mv.to === 0 ? 1 : (countAt(S.pos, side, mv.to) + 1 - (mv.hit ? 0 : 0));
    const p1 = mv.to === 0 ? stackXY(toSpot, 0, 1) : stackXY(toSpot, nTo - 1, Math.max(nTo, 1));
    S.busy = true;
    S.anims.push({ x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, side, t0: now(), dur: TUNING.slideMs, lift: L.ph * 0.6, done: () => {
      const np = BG.apply(S.pos, side, mv);
      // die used
      const di = S.dice.findIndex(d => !d.used && d.v === mv.die); if (di >= 0) S.dice[di].used = true;
      const ri = S.rem.indexOf(mv.die); if (ri >= 0) S.rem.splice(ri, 1);
      if (mv.to === 0) SFX.home(); else SFX.move();
      if (mv.hit) {
        // the hit piece flies to its bar
        const opp = -side, oSpot = spotFor(opp, 25 - mv.to), barSpot = opp === 1 ? 'barS' : 'barM';
        const pv = BG.clone(np); (opp === 1 ? pv.s : pv.m)[25]--;
        S.view = pv;
        const q0 = stackXY(oSpot, 0, 1), nb = countAt(np, opp, 25), q1 = stackXY(barSpot, nb - 1, nb);
        SFX.hit();
        S.pos = np;
        if (side === 1) S.hits.s++; else S.hits.m++;
        react(side, mv);
        S.anims.push({ x0: q0.x, y0: q0.y, x1: q1.x, y1: q1.y, side: opp, t0: now(), dur: TUNING.hitFlyMs, lift: L.ph * 0.9, done: () => { S.view = BG.clone(S.pos); landed(side, done); } });
        return;
      }
      S.pos = np; S.view = BG.clone(np);
      landed(side, done);
    } });
  }
  function landed(side, done) {
    S.busy = false;
    const me = side === 1 ? S.pos.s : S.pos.m, tot = BG.total(me);
    if (me[0] === tot) { finishGame(side); return; }
    if (side === -1 && !S.saidSmug && S.pos.m[0] >= TUNING.smugWhenMopsHome && BG.pips(S.pos.m) < BG.pips(S.pos.s)) { S.saidSmug = true; say(WORDS.mSmug, 2); mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); }
    done && done();
  }
  function react(side, mv) {
    if (side === -1) { say(WORDS.mBonk, 2); mMood('headbutt', TUNING.mopsReactMs); sMood('facepalm', TUNING.squatchReactMs); }
    else { say(WORDS.mOw, 2); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
  }
  function humanMove(mv) {
    S.sel = null; S.lastInput = now();
    playMove(mv, () => {
      if (S.screen !== 'play') return;
      S.legal = S.rem.length ? BG.firstMoves(S.pos, S.turn, S.rem) : [];
      if (!S.legal.length) { for (const d of S.dice) d.used = true; S.busy = true; after(TUNING.turnEndMs, endTurn); return; }
      autoPick();
    });
  }
  function endTurn() {
    if (S.screen !== 'play') return;
    S.turns++;
    S.turn = -S.turn;
    beginTurn();
  }
  function finishGame(winner) {
    S.busy = true; S.sel = null; S.legal = [];
    const loserHome = (winner === 1 ? S.pos.m : S.pos.s)[0];
    const gammon = TUNING.gammonCounts && loserHome === 0;
    S.result = { winner, gammon, mode: S.mode,
      points: (winner === 1 ? TUNING.pointsWin + (gammon ? TUNING.pointsGammon : 0) : 0) + TUNING.pointsPerHit * S.hits.s };
    S.screen = 'over';
    if (winner === 1) { say(WORDS.mLose, 9); mMood('lose'); sMood('cheer'); SFX.win(); }
    else { say(WORDS.mWin, 9); mMood('win'); sMood('facepalm'); if (S.mode === 'two') SFX.win(); else SFX.lose(); }
    S.bubble.until = Infinity;
    after(TUNING.endCardDelayMs, () => { S.screen = 'end'; S.endShownAt = now(); });
  }
  function exit(result) {
    if (!alive) return;
    stop();
    onEnd(result);
  }

  /* ---------- player input on the board ---------- */
  function targets() { // where the picked piece can go: [{ spot, mv }]
    if (S.sel === null) return [];
    const out = [];
    for (const m of S.legal) if (m.from === S.sel) {
      const spot = spotFor(S.turn, m.to), have = out.find(o => o.spot === spot);
      if (!have) out.push({ spot, mv: m }); else if (m.die < have.mv.die) have.mv = m; // bearing off: use the smaller die that fits
    }
    return out;
  }
  function movable() { return [...new Set(S.legal.map(m => m.from))]; }
  function boardTap(spot) {
    if (S.screen !== 'play' || S.busy || S.anims.length || !isHuman(S.turn)) return;
    S.lastInput = now();
    if (S.sMood === 'fidget') sMood('idle');
    if (S.phase === 'roll') { if (spot === 'dice') roll(humanAfterRoll); else if (spot) { S.wiggle = { spot: 'dice', t0: now() }; } return; }
    if (S.phase === 'nomove') { if (spot === 'dice') { SFX.tap(); S.busy = true; after(120, endTurn); } return; }
    if (S.phase !== 'move' || !spot) return;
    const tg = targets().find(o => o.spot === spot);
    if (tg) { humanMove(tg.mv); return; }
    const k = kFromSpot(S.turn, spot);
    if (k !== null && movable().includes(k)) { S.sel = S.sel === k ? null : k; if (S.sel !== null) SFX.select(); return; }
    if (k !== null && countAt(S.pos, S.turn, k) > 0) { S.wiggle = { spot, t0: now() }; SFX.nope(); return; }
    S.sel = null;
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
    if (S.screen === 'play') boardTap(spotAt(p.x, p.y));
  }
  function onUp(e) {
    if (!alive) return;
    if (RULES.open) { S.press = null; return; }
    const p = pos(e);
    const id = hitButton(p);
    const pressed = S.press; S.press = null;
    if (pressed && id === pressed) pressButton(id);
  }
  function firstFor(mode) { return mode === 'mops' && TUNING.firstTurn === 'mops' ? -1 : 1; }
  function pressButton(id) {
    SFX.tap();
    if (id === 'skip') { exit({ won: false, passed: true, points: 0 }); return; }
    if (id === 'rules' || id === 'help') { openRules(); return; }
    if (id === 'mode-mops') { S.mode = 'mops'; newGame(firstFor('mops')); return; }
    if (id === 'mode-two') { S.mode = 'two'; newGame(1); return; }
    if (S.screen === 'end') {
      if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
      if (id === 'again') {
        if (S.mode === 'two') newGame(S.result ? -S.result.winner : 1); // whoever lost goes first
        else newGame(firstFor('mops'));
      } else if (id === 'switch') {
        S.mode = S.mode === 'two' ? 'mops' : 'two';
        newGame(firstFor(S.mode));
      } else if (id === 'back') {
        const r = S.result || { winner: -1, points: 0 };
        exit({ won: r.winner === 1, passed: true, points: r.points });
      }
    }
  }
  // Space / Enter never skip anything: swallow them while the game runs.
  function onKey(e) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }
