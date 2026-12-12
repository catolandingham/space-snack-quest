
/* =====================================================================
   THE CARDS (PROPOSED ART: our own design; four snack suits, no yellow or gold anywhere)
   These draw only cards and snacks, never Squatch or Mops.
   ===================================================================== */
const CE_INK = '#1e2430';
const CE_SUIT = { // the colour of each snack's numbers (darker) and its picture's colours
  donut:  { ink: '#d8336f', dough: '#a86a3d', icing: '#ff6fae' },
  cookie: { ink: '#8a4a1c', dough: '#a8693a', chip: '#4a2a14' },
  icepop: { ink: '#2a62c9', pop: '#4a90ff', light: '#9cc8ff', stick: '#a87a52' },
  pickle: { ink: '#2a7d36', skin: '#4caf50', bump: '#2e7d32', light: '#8fd694' },
};
function ceRR(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
// one snack picture, centred at (cx, cy), about s across
function ceSuitIcon(ctx, suit, cx, cy, s) {
  const C = CE_SUIT[suit], lw = Math.max(1.5, s * 0.07), r = s / 2;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = CE_INK; ctx.lineWidth = lw;
  if (suit === 'donut') {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2); ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2, true);
    ctx.fillStyle = C.dough; ctx.fill('evenodd'); ctx.stroke();
    ctx.beginPath(); // the icing: a wavy ring
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = r * (0.78 + (i % 2 ? 0.05 : -0.02)); i ? ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) : ctx.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
    ctx.closePath(); ctx.moveTo(cx + r * 0.38, cy); ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2, true);
    ctx.fillStyle = C.icing; ctx.fill('evenodd'); ctx.lineWidth = lw * 0.8; ctx.stroke();
    const spr = [['#ffffff', 0.3], ['#3478f6', 1.5], ['#ffffff', 2.6], ['#2bc48a', 3.6], ['#3478f6', 4.6], ['#ffffff', 5.5]];
    ctx.lineWidth = Math.max(1.5, s * 0.06);
    for (const [col, a] of spr) { const mx = cx + r * 0.58 * Math.cos(a), my = cy + r * 0.58 * Math.sin(a); ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(mx - s * 0.04 * Math.cos(a + 1.2), my - s * 0.04 * Math.sin(a + 1.2)); ctx.lineTo(mx + s * 0.04 * Math.cos(a + 1.2), my + s * 0.04 * Math.sin(a + 1.2)); ctx.stroke(); }
  } else if (suit === 'cookie') {
    ctx.beginPath(); for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2, rr = r * (0.9 + 0.05 * Math.sin(i * 2.7)); i ? ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) : ctx.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
    ctx.closePath(); ctx.fillStyle = C.dough; ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.chip; for (const [a, d, k] of [[0.4, 0.5, 1], [2.0, 0.55, 0.9], [3.3, 0.45, 1.1], [4.6, 0.55, 0.9], [5.6, 0.25, 0.8], [1.2, 0.1, 0.9]]) { ctx.beginPath(); ctx.arc(cx + r * d * Math.cos(a), cy + r * d * Math.sin(a), s * 0.075 * k, 0, Math.PI * 2); ctx.fill(); }
  } else if (suit === 'icepop') {
    const w = s * 0.56, h = s * 0.7, x = cx - w / 2, y = cy - s * 0.48;
    ceRR(ctx, cx - s * 0.07, y + h - s * 0.06, s * 0.14, s * 0.36, s * 0.06); ctx.fillStyle = C.stick; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(cx, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
    ctx.fillStyle = C.pop; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w, y + w * 0.55, s * 0.1, Math.PI * 0.5, Math.PI * 1.5); ctx.fillStyle = '#ffffff'; ctx.fill(); // a bite
    ctx.strokeStyle = C.light; ctx.lineWidth = Math.max(2, s * 0.07); ctx.beginPath(); ctx.moveTo(x + w * 0.28, y + h * 0.3); ctx.lineTo(x + w * 0.28, y + h * 0.82); ctx.stroke();
  } else { // pickle
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.6);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.5, 0, 0, Math.PI * 2); ctx.fillStyle = C.skin; ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.bump; for (const [bx, by] of [[-0.5, -0.15], [-0.15, 0.2], [0.2, -0.18], [0.55, 0.12], [-0.05, -0.28]]) { ctx.beginPath(); ctx.arc(bx * r, by * r, s * 0.045, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = C.light; ctx.lineWidth = Math.max(2, s * 0.06); ctx.beginPath(); ctx.ellipse(-r * 0.15, -r * 0.2, r * 0.5, r * 0.14, 0, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
// a card face. o.wild = the wild number. The top-left corner always shows the number and the snack (that is what peeks out of a fanned hand)
function ceDrawCard(ctx, x, y, w, h, card, o) {
  o = o || {}; const wild = card.n === (o.wild || 8), C = CE_SUIT[card.s], r = Math.max(6, w * 0.11), lw = Math.max(2, Math.min(3, w * 0.04));
  ctx.save();
  ceRR(ctx, x, y, w, h, r); ctx.fillStyle = wild ? '#f1e9ff' : '#ffffff'; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = CE_INK; ctx.stroke();
  const fs = Math.max(14, Math.round(w * 0.27));
  ctx.font = `900 ${fs}px ${SS_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const kx = x + Math.max(11, w * 0.17), ky = y + fs * 0.62 + 3;
  const lab = CE.rankLabel(card.n);
  ctx.fillStyle = wild ? '#6a3fc9' : C.ink; ctx.fillText(lab, kx, ky);
  const is = Math.max(13, w * 0.24);
  if (wild) { // the wild card: a big 8 and all four snacks
    if (!o.small) { // a big 8 on a four-colour wheel (one slice per snack)
      const bf = Math.round(Math.min(w * 0.6, h * 0.42)), mx = x + w * 0.6, my = y + h * 0.58, wr = Math.min(w * 0.36, h * 0.27), cl = ['#ff6fae', '#a8693a', '#4a90ff', '#4caf50'];
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.arc(mx, my, wr, -Math.PI / 2 + i * Math.PI / 2, i * Math.PI / 2); ctx.closePath(); ctx.fillStyle = cl[i]; ctx.fill(); }
      ctx.beginPath(); ctx.arc(mx, my, wr, 0, Math.PI * 2); ctx.lineWidth = lw; ctx.strokeStyle = CE_INK; ctx.stroke();
      ctx.font = `900 ${bf}px ${SS_FONT}`; ctx.lineWidth = Math.max(4, bf * 0.14); ctx.strokeStyle = CE_INK; ctx.strokeText(String(card.n), mx, my + bf * 0.04); ctx.fillStyle = '#ffffff'; ctx.fillText(String(card.n), mx, my + bf * 0.04);
    }
    // the corner (what peeks out of a fanned hand): the 8 and a little four-colour star
    const q = is * 0.5, sy = ky + fs * 0.5 + is * 0.6, cols = ['#ff6fae', '#a8693a', '#4a90ff', '#4caf50'];
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(kx, sy); ctx.arc(kx, sy, q, -Math.PI / 2 + i * Math.PI / 2, i * Math.PI / 2); ctx.closePath(); ctx.fillStyle = cols[i]; ctx.fill(); }
    ctx.beginPath(); ctx.arc(kx, sy, q, 0, Math.PI * 2); ctx.lineWidth = Math.max(1.5, q * 0.2); ctx.strokeStyle = CE_INK; ctx.stroke();
  } else {
    ceSuitIcon(ctx, card.s, kx, ky + fs * 0.5 + is * 0.6, is);
    if (!o.small) ceSuitIcon(ctx, card.s, x + w * 0.6, y + h * 0.6, Math.min(w * 0.58, h * 0.42));
  }
  ctx.restore();
}
// a card back: navy with light-blue stars and a small ringed planet (nothing yellow)
function ceDrawBack(ctx, x, y, w, h) {
  const r = Math.max(5, w * 0.11), lw = Math.max(2, Math.min(3, w * 0.05));
  ctx.save();
  ceRR(ctx, x, y, w, h, r); ctx.fillStyle = '#2b3a67'; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = CE_INK; ctx.stroke();
  const m = Math.max(3, w * 0.09); ceRR(ctx, x + m, y + m, w - 2 * m, h - 2 * m, r * 0.6); ctx.lineWidth = Math.max(1.5, w * 0.03); ctx.strokeStyle = '#8fdcff'; ctx.stroke();
  const cx = x + w / 2, cy = y + h / 2, pr = w * 0.17;
  ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fillStyle = '#e5533d'; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.03); ctx.strokeStyle = CE_INK; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy, pr * 1.7, pr * 0.5, -0.35, 0, Math.PI * 2); ctx.strokeStyle = '#8fdcff'; ctx.lineWidth = Math.max(1.5, w * 0.035); ctx.stroke();
  ctx.fillStyle = '#ffffff'; for (const [a, b, k] of [[0.25, 0.2, 1], [0.75, 0.25, 0.8], [0.3, 0.8, 0.8], [0.72, 0.78, 1]]) { ctx.beginPath(); ctx.arc(x + a * w, y + b * h, Math.max(1.2, w * 0.035 * k), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/* =====================================================================
   THE GAME
   ===================================================================== */
/* ---------- the rules card (Dec 10, Brian: "simple rules for all the games that can be clicked on"). All words PROPOSED (WORDS.md). ---------- */
const SHIP_RULES = { title: 'HOW TO PLAY', button: 'GOT IT', how: 'HOW TO PLAY', skip: 'SKIP · game', lines: ['Match the top card: same snack or same number.', 'An 8 matches anything. Then you pick the snack.', 'No match? Draw until a card fits, then play it.', 'Deck empty and no match? Tap PASS.', 'First to play all their cards wins.'] };
// the picture on the rules card: the top card, then two cards that match it (same snack, same number) and a wild 8 (no words)
const SHIP_RULES_DIAGRAM = (ctx, x, y, w, h) => {
  const cw = Math.min(h / 1.4, (w - 20) / 4.8), ch = cw * 1.4, gap = cw * 0.22, total = cw * 4 + gap * 2 + cw * 0.9;
  let cx = x + (w - total) / 2; y += (h - ch) / 2;
  ceDrawCard(ctx, cx, y, cw, ch, { s: 'cookie', n: 5 }, { wild: 8 }); cx += cw;
  const ay = y + ch / 2; ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(cx + cw * 0.18, ay); ctx.lineTo(cx + cw * 0.72, ay); ctx.moveTo(cx + cw * 0.5, ay - cw * 0.2); ctx.lineTo(cx + cw * 0.72, ay); ctx.lineTo(cx + cw * 0.5, ay + cw * 0.2); ctx.stroke(); ctx.restore();
  cx += cw * 0.9;
  ceDrawCard(ctx, cx, y, cw, ch, { s: 'cookie', n: 2 }, { wild: 8 }); cx += cw + gap;
  ceDrawCard(ctx, cx, y, cw, ch, { s: 'donut', n: 5 }, { wild: 8 }); cx += cw + gap;
  ceDrawCard(ctx, cx, y, cw, ch, { s: 'pickle', n: 8 }, { wild: 8 });
};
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
  // Yellow means only "go here and act". It is drawn ONLY through the APPROVED YELLOW block (goPill).
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  let W = 0, H = 0, dpr = 1, L = {};
  let alive = true, rafId = 0;
  const now = () => performance.now();
  const rnd = Math.random;
  const ruleOpt = first => ({ handSize: TUNING.handSize, maxNumber: TUNING.maxNumber, wild: TUNING.wild, reshuffle: TUNING.reshuffle, first });
  const S = {
    screen: 'start', mode: 'mops', G: CE.newGame(rnd, ruleOpt('s')), turn: 's', viewer: 's', phase: 'idle',
    anims: [], timers: [], buttons: [], cards: [], rectOf: {}, flying: new Set(), mustId: null, result: null, bubble: null, reveal: false,
    sMood: 'idle', sMoodUntil: 0, mMood: 'idle', mMoodUntil: 0, lastInput: now(), endShownAt: 0, wiggle: null, busy: false,
    press: null, passShownAt: 0, faces: { s: false, m: false }, sqDraws: 0,
  };
  const dimCanvas = {};
  const stars = []; for (let i = 0; i < 70; i++) stars.push([Math.random(), Math.random(), Math.random() * 1.4 + 0.5, Math.random() * 6]);
  const lvl = () => TUNING.mops[TUNING.mopsLevel] || TUNING.mops.normal;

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
    deal: () => blip(1200 + Math.random() * 300, 0.03, 'square', 0.18),
    flip: () => { blip(520, 0.05, 'triangle', 0.8, 760); blip(300, 0.06, 'triangle', 0.5, 0, 0.04); },
    draw: () => blip(700, 0.12, 'sine', 0.6, 300),
    shuffle: () => { for (let i = 0; i < 9; i++) blip(900 + Math.random() * 900, 0.025, 'square', 0.2, 0, i * 0.045); },
    eight: () => { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.09, 'triangle', 0.7, 0, i * 0.06)); },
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
    L = {};
    L.skip = ssSkipRect(ctx, W, SHIP_RULES.skip); // the repo's SKIP: top right (skip.js)
    if (W / H < 1.05) {           // phone held upright / tall screens: Mops at the top left, the piles in the middle, your hand at the bottom
      const k = clamp(Math.min(W / 390, H / 844), 0.85, 1.5);
      L.portrait = true;
      const ms = clamp(H * 0.15, 90, 170), mx = ms * 0.7 + 6, mfy = L.skip.y + L.skip.h + 8 + ms;
      L.mops = { x: mx, y: mfy, size: ms, face: 'right' };
      L.bubble = { x: mx + ms * 0.62, w: Math.max(150, W - (mx + ms * 0.62) - 10), head: { x0: mx + ms * 0.2, y0: mfy - ms * 0.95, x1: mx + ms * 0.62, y1: mfy - ms * 0.55 }, mode: 'beside' };
      const ocw = Math.round(TUNING.oppCardPhone * k), och = Math.round(ocw * 1.4);
      ctx.font = '800 17px ' + SS_FONT; const tagW = Math.max(ctx.measureText('Squatch').width, ctx.measureText('Mops').width) + 26;
      L.opp = { x: 14, y: mfy + 12, w: W - 14 - 10 - tagW - 12, h: och, cw: ocw, ch: och, tagRight: true }; // the name tag goes after the count (not over Squatch)
      const pcw = Math.round(TUNING.pileCardPhone * k), pch = Math.round(pcw * 1.4);
      const py = L.opp.y + och + 24;
      const tableX = W * 0.3, tableW = W - tableX - 10;
      L.deck = { x: tableX + tableW * 0.5 - pcw - 14 - pcw * 0.25, y: py, w: pcw, h: pch };
      L.pile = { x: L.deck.x + pcw + 22, y: py, w: pcw, h: pch };
      L.chip = { x: L.pile.x + pcw + 8 + pcw * 0.3, y: py + pch * 0.5, r: Math.max(22, pcw * 0.3) };
      if (L.chip.x + L.chip.r > W - 20) { const d = L.chip.x + L.chip.r - (W - 20); L.deck.x -= d; L.pile.x -= d; L.chip.x -= d; }
      const sfy = py + pch + 10, hy = sfy + 16;
      L.squatch = { x: Math.max(52, W * 0.15), y: sfy, size: clamp(sfy - (L.opp.y + och + 4), 90, 190) };
      L.hand = { x: 10, y: hy, w: W - 20, h: H - hy - 10 };
      L.hcw = Math.round(TUNING.handCardPhone * k); L.hch = Math.round(L.hcw * 1.4);
    } else {                      // iPad sideways / desktop: the table on the left, Mops and Squatch in a panel on the right
      L.portrait = false;
      const pw = clamp(W * 0.29, 220, 340), px = W - 10 - pw, pcx = px + pw / 2;
      const cs = Math.min(H * 0.28, pw * 0.72);
      L.mops = { x: pcx + cs * 0.1, y: H * 0.53, size: cs, face: '' };
      L.squatch = { x: pcx - cs * 0.15, y: H - 16, size: cs };
      L.bubble = { x: px, w: pw, bottom: H * 0.53 - cs * 1.02, mode: 'over' };
      if (H < 560) { // a phone on its side (844x390): Squatch at the left of the panel, Mops lower down at the right with his bubble over him (never covering him)
        const ms = Math.min(cs, 92);
        L.mops = { x: px + pw - 70, y: Math.round(H * 0.77), size: ms, face: '' };
        L.squatch = { x: px + 55, y: H - 8, size: Math.min(cs, 100) };
        L.bubble = { x: px, w: pw, bottom: L.mops.y - ms * 1.02, mode: 'over' };
      }
      const tx = 16, tw = px - 16 - tx, k = clamp(Math.min(tw / 700, H / 768), 0.75, 1.3);
      const ocw = Math.round(TUNING.oppCardWide * k), och = Math.round(ocw * 1.4);
      L.opp = { x: tx + 110, y: 16, w: tw - 110, h: och, cw: ocw, ch: och, tagX: tx };
      const pcw = Math.round(TUNING.pileCardWide * k), pch = Math.round(pcw * 1.4), py = L.opp.y + och + 28;
      L.deck = { x: tx + tw / 2 - pcw - 16, y: py, w: pcw, h: pch };
      L.pile = { x: tx + tw / 2 + 16, y: py, w: pcw, h: pch };
      L.chip = { x: L.pile.x + pcw + 14 + pcw * 0.32, y: py + pch / 2, r: Math.max(24, pcw * 0.32) };
      const hy = py + pch + 28;
      L.hand = { x: tx, y: hy, w: tw, h: H - hy - 12 };
      L.hcw = Math.round(TUNING.handCardWide * k); L.hch = Math.round(L.hcw * 1.4);
      if (H < 560) { // a phone on its side: smaller deck and pile, tighter gaps, so a big hand (the classic game can get 25+ cards) still fits in 3 rows
        const pc = 64, ph = 90; L.opp.y = 10; const py2 = L.opp.y + och + 16;
        L.deck = { x: tx + tw / 2 - pc - 16, y: py2, w: pc, h: ph };
        L.pile = { x: tx + tw / 2 + 16, y: py2, w: pc, h: ph };
        L.chip = { x: L.pile.x + pc + 14 + pc * 0.32, y: py2 + ph / 2, r: Math.max(24, pc * 0.32) };
        const hy2 = py2 + ph + 12; L.hand = { x: tx, y: hy2, w: tw, h: H - hy2 - 6 };
        L.hcw = 60; L.hch = 84;
      }
    }
  }
  // where each card of a fanned hand sits (draw order = bottom to top). Every card keeps at least minTap x minTap uncovered.
  function handRects(n) {
    const A = L.hand, cw = L.hcw, ch = L.hch, mt = TUNING.minTap, out = [];
    if (!n) return out;
    const perMax = Math.max(1, Math.floor((A.w - cw) / mt) + 1), rows = Math.ceil(n / perMax), per = Math.ceil(n / rows);
    const avail = rows > 1 ? (A.h - ch - TUNING.liftPx - 6) / (rows - 1) : 0; // (a card that fits is lifted, so a lower row may cover a little less)
    const rowStep = rows > 1 ? Math.max(Math.min(TUNING.rowStepMin + TUNING.liftPx, avail), Math.min(ch * 0.62, avail)) : 0;
    const totalH = ch + (rows - 1) * rowStep;
    const y0 = A.y + Math.max(TUNING.liftPx + 6, (A.h - totalH) / 2);
    for (let r = 0, i = 0; r < rows; r++) {
      const cnt = Math.min(per, n - i), step = cnt > 1 ? Math.min(cw + 8, (A.w - cw) / (cnt - 1)) : 0, tw = cw + (cnt - 1) * step, x0 = A.x + (A.w - tw) / 2;
      for (let j = 0; j < cnt; j++, i++) out.push({ x: x0 + j * step, y: y0 + r * rowStep, w: cw, h: ch, visW: j < cnt - 1 ? Math.min(step, cw) : cw, visH: r < rows - 1 ? rowStep : ch });
    }
    return out;
  }
  function oppRects(n) {
    const O = L.opp, out = [];
    if (!n) return out;
    const step = n > 1 ? Math.min(O.cw * 0.55, (O.w - O.cw - 46) / (n - 1)) : 0;
    for (let i = 0; i < n; i++) out.push({ x: O.x + i * step, y: O.y, w: O.cw, h: O.ch });
    return out;
  }
  const SUIT_ORDER = { donut: 0, cookie: 1, icepop: 2, pickle: 3 };
  function sorted(hand) {
    if (!TUNING.sortHand) return hand.slice();
    const wk = c => (c.n === TUNING.wild ? 10 : SUIT_ORDER[c.s]) * 100 + c.n;
    return hand.slice().sort((a, b) => wk(a) - wk(b));
  }
  // which side's hand is at the bottom (in the tray) and whether it is face up
  const isHuman = side => S.mode === 'two' || side === 's';
  function bottomSide() { return S.mode === 'two' ? S.turn : 's'; }
  function faceUp(side) {
    if (S.reveal) return true;
    if (S.mode === 'mops') return side === 's';
    return S.viewer === side && bottomSide() === side && S.phase !== 'pass';
  }
  // where a card of `side` sits right now (for flying cards in / out)
  function slotRect(side, id) {
    const hand = S.G.hands[side];
    if (side === bottomSide()) { const list = sorted(hand), i = list.findIndex(c => c.id === id), R = handRects(list.length); return R[Math.max(0, i)] || { x: L.hand.x + L.hand.w / 2 - L.hcw / 2, y: L.hand.y, w: L.hcw, h: L.hch }; }
    const i = hand.findIndex(c => c.id === id), R = oppRects(hand.length); return R[Math.max(0, i)] || { x: L.opp.x, y: L.opp.y, w: L.opp.cw, h: L.opp.ch };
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
  function button(id, x, y, w, h, label, color, opt) { // the real game's button: flat, 3px dark border, pressed = darker (never smaller), no shadow (Dec 10 review)
    opt = opt || {};
    w = Math.max(44, w); h = Math.max(44, h);
    const pressed = S.press === id, white = color === '#ffffff', rad = opt.rad != null ? opt.rad : (h > 72 ? 16 : h / 2);
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    rr(x, y, w, h, rad); ctx.fillStyle = color; ctx.fill();
    if (pressed) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill(); }
    ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    if (label) text(label, x + w / 2, y + h / 2, opt.font || TUNING.buttonFont, white ? OL : '#ffffff', 'center', 800);
    ctx.restore();
    S.buttons.push({ id, x, y, w, h });
  }
  function say(line, prio) {
    prio = prio || 1;
    const b = S.bubble;
    if (b && now() < b.until && (b.prio || 0) > prio) return;
    S.bubble = { text: line, until: now() + TUNING.bubbleMs, at: now(), prio };
    if (line === WORDS.mWin || line === WORDS.mStart) SFX.bleat();
  }
  function sMood(m, ms) { S.sMood = m; S.sMoodUntil = ms ? now() + ms : Infinity; }
  function mMood(m, ms) { S.mMood = m; S.mMoodUntil = ms ? now() + ms : Infinity; }

  /* ---------- flying cards ---------- */
  function fly(card, from, to, face, delay, done) {
    S.flying.add(card.id);
    S.anims.push({ card, from: { ...from }, to: { ...to }, face, t0: now() + (delay || 0), dur: TUNING.flyMs, done: () => { S.flying.delete(card.id); done && done(); } });
  }

  /* ---------- game flow ---------- */
  const sideName = side => side === 's' ? 'squatch' : 'mops';
  function firstFor(mode) { return mode === 'mops' && TUNING.firstTurn === 'mops' ? 'm' : 's'; }
  function newGame(first) {
    S.G = CE.newGame(rnd, ruleOpt(first));
    S.turn = first; S.viewer = S.mode === 'mops' ? 's' : null; S.result = null; S.reveal = false; S.screen = 'play'; S.phase = 'deal'; S.busy = true;
    S.anims = []; S.timers = []; S.flying = new Set(); S.mustId = null; S.bubble = null; S.wiggle = null; S.sqDraws = 0; S.said1 = {};
    sMood('idle'); mMood('idle'); S.lastInput = now();
    const deal = S.G.deal;
    deal.forEach((d, i) => {
      const card = S.G.hands[d.side].find(c => c.id === d.id);
      S.flying.add(card.id);
      // fly to where it will sit once the deal is done
      S.anims.push({ card, from: { ...L.deck }, to: null, side: d.side, face: null, t0: now() + i * TUNING.dealGapMs, dur: TUNING.flyMs, sound: true, done: () => S.flying.delete(card.id) });
    });
    const topCard = CE.top(S.G); S.flying.add(topCard.id);
    S.anims.push({ card: topCard, from: { ...L.deck }, to: { ...L.pile }, face: true, t0: now() + deal.length * TUNING.dealGapMs + 80, dur: TUNING.flyMs, done: () => { S.flying.delete(topCard.id); SFX.flip(); } });
    after(deal.length * TUNING.dealGapMs + TUNING.flyMs + 200, () => { say(WORDS.mStart); beginTurn(); });
  }
  function beginTurn() {
    if (S.screen !== 'play') return;
    const r = CE.result(S.G); if (r) { finish(r); return; }
    S.mustId = null;
    if (S.mode === 'two') { S.viewer = null; S.phase = 'pass'; S.busy = false; S.passShownAt = now(); return; }
    if (S.turn === 'm') mopsTurn(); else humanTurn();
  }
  function humanTurn() { S.viewer = S.turn; S.phase = 'turn'; S.busy = false; S.mustId = null; S.lastInput = now(); }
  function mopsTurn() {
    S.phase = 'mops'; S.busy = true; mMood('think');
    after(TUNING.mopsThinkMs, () => {
      if (S.screen !== 'play') return;
      const ch = CE.choose(S.G, 'm', lvl(), rnd);
      mMood('idle');
      if (ch) playCard('m', ch.card, ch.suit); else drawFor('m');
    });
  }
  function playableIds() {
    if (S.screen !== 'play' || S.busy || !isHuman(S.turn)) return [];
    if (S.phase === 'must') return [S.mustId];
    if (S.phase !== 'turn') return [];
    return CE.playable(S.G, S.turn).map(c => c.id);
  }
  function deckActive() {
    if (S.screen !== 'play' || S.busy || !isHuman(S.turn)) return false;
    if (S.phase === 'turn') return !TUNING.drawOnlyWhenStuck || CE.playable(S.G, S.turn).length === 0;
    return S.phase === 'must' && !TUNING.drawnMustPlay;
  }
  function playCard(side, card, suit) {
    S.busy = true; S.phase = 'flying';
    const from = S.rectOf[card.id] || slotRect(side, card.id);
    CE.play(S.G, side, card, suit || card.s);
    fly(card, from, L.pile, true, 0, () => { SFX.flip(); landed(side, card, suit); });
  }
  function landed(side, card, suit) {
    if (card.n === TUNING.wild) {
      if (isHuman(side) && !suit) { S.phase = 'suit'; S.busy = false; S.lastInput = now(); return; } // you pick the snack
      eightDone(side);
      return;
    }
    if (side === 's' && S.mode === 'mops') sMood('happy', 700);
    afterPlay(side);
  }
  function eightDone(side) {
    SFX.eight();
    if (side === 'm') { say(WORDS.mEight, 2); mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); }
    else { sMood('cheer', TUNING.squatchReactMs); mMood('groan', TUNING.mopsReactMs); }
    afterPlay(side);
  }
  function pickSuit(suit) {
    if (S.phase !== 'suit') return;
    CE.setSuit(S.G, suit); S.phase = 'flying'; S.busy = true;
    eightDone(S.turn);
  }
  function afterPlay(side) {
    const n = S.G.hands[side].length;
    if (!n) { finish(side); return; }
    if (n === 1) {
      if (side === 'm') { say(WORDS.mSmug, 3); mMood('gloat', TUNING.mopsReactMs); sMood('worry', TUNING.squatchReactMs); }
      else { say(WORDS.mWorry, 3); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
    }
    endTurn();
  }
  function endTurn() {
    S.busy = true; S.phase = 'wait'; S.mustId = null;
    if (S.mode === 'two') { S.viewer = null; after(TUNING.passScreenDelayMs, () => { S.turn = CE.other(S.turn); beginTurn(); }); }
    else after(TUNING.turnEndMs, () => { S.turn = CE.other(S.turn); beginTurn(); });
  }
  function drawFor(side) {
    S.busy = true; S.phase = 'flying';
    const d = CE.drawOne(S.G, side, rnd);
    if (d.reshuffled) SFX.shuffle();
    if (!d.card) { SFX.nope(); endTurn(); return; } // nothing left to draw: the turn passes
    SFX.draw();
    if (!d.fits) {
      if (side === 'm') { say(WORDS.mDraw); mMood('groan', TUNING.mopsReactMs); sMood('cheer', TUNING.squatchReactMs); }
      else { if (S.sqDraws++ % 2 === 0) say(WORDS.mSqDraw); mMood('gloat', TUNING.mopsReactMs); sMood('facepalm', TUNING.squatchReactMs); }
    }
    fly(d.card, L.deck, slotRect(side, d.card.id), faceUp(side), 0, () => {
      if (!d.fits) {
        if (!TUNING.drawUntilPlayable) { endTurn(); return; }
        // classic: keep drawing until a card fits (the deck stays lit for you; Mops draws again by himself)
        if (isHuman(side)) { S.phase = 'turn'; S.busy = false; S.lastInput = now(); return; }
        after(TUNING.mopsAfterDrawMs, () => { if (S.screen !== 'play') return; const ch = CE.choose(S.G, 'm', { ...lvl(), missPlay: 0 }, rnd); if (ch) playCard('m', ch.card, ch.suit); else drawFor('m'); });
        return;
      }
      if (isHuman(side)) { S.phase = 'must'; S.mustId = d.card.id; S.busy = false; S.lastInput = now(); return; }
      after(TUNING.mopsAfterDrawMs, () => { if (S.screen === 'play') playCard('m', d.card, d.card.n === TUNING.wild ? CE.pickSuit(S.G, 'm', lvl(), rnd, d.card) : null); });
    });
  }
  function finish(r) {
    S.busy = true; S.phase = 'over'; S.screen = 'over'; S.reveal = true;
    const winner = r === 's' ? 1 : r === 'm' ? -1 : 0;
    const points = winner === 1 ? TUNING.pointsWin + TUNING.pointsPerCardLeft * S.G.hands.m.length : winner === 0 ? TUNING.pointsTie : 0;
    S.result = { winner, mode: S.mode, points };
    if (winner === 1) { say(WORDS.mLose, 9); mMood('bow'); sMood('cheer'); SFX.win(); }
    else if (winner === -1) { say(WORDS.mWin, 9); mMood('rear'); sMood('facepalm'); S.mode === 'two' ? SFX.win() : SFX.lose(); }
    else { say(WORDS.mTie, 9); mMood('shrug'); sMood('think'); SFX.eight(); }
    after(TUNING.endCardDelayMs, () => { S.screen = 'end'; S.endShownAt = now(); });
  }
  function exit(result) {
    if (!alive) return;
    stop();
    onEnd(result);
  }

  /* ---------- player input on the table ---------- */
  function cardAt(x, y) {
    for (let i = S.cards.length - 1; i >= 0; i--) { const c = S.cards[i]; if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return c; }
    return null;
  }
  const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  function tableTap(p) {
    if (S.screen !== 'play' || S.busy || !isHuman(S.turn) || S.anims.length) return;
    S.lastInput = now();
    if (S.sMood === 'fidget') sMood('idle');
    if (S.phase !== 'turn' && S.phase !== 'must') return;
    const c = cardAt(p.x, p.y);
    if (c && c.mine) {
      const ok = playableIds().includes(c.id);
      if (ok) { SFX.tap(); const card = S.G.hands[S.turn].find(k => k.id === c.id); playCard(S.turn, card, null); return; }
      S.wiggle = { id: c.id, t0: now() }; SFX.nope(); return;
    }
    if (inR(p, { x: L.deck.x - 6, y: L.deck.y - 6, w: L.deck.w + 12, h: L.deck.h + 12 })) {
      if (deckActive()) { if (S.phase === 'must') { endTurn(); return; } SFX.tap(); drawFor(S.turn); }
      else { S.wiggle = { id: 'deck', t0: now() }; SFX.nope(); }
    }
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
    if (S.screen === 'play') tableTap(p);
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
    if (id === 'mode-mops') { S.mode = 'mops'; newGame(firstFor('mops')); return; }
    if (id === 'mode-two') { S.mode = 'two'; newGame('s'); return; }
    if (id === 'ready') { if (S.screen === 'play' && S.phase === 'pass') humanTurn(); return; }
    if (id.startsWith('suit-')) { pickSuit(id.slice(5)); return; }
    if (S.screen === 'end') {
      if (now() - S.endShownAt < TUNING.endCardTapGuardMs) return;
      if (id === 'again') {
        if (S.mode === 'two') newGame(S.result && S.result.winner === 1 ? 'm' : 's'); // whoever lost goes first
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
