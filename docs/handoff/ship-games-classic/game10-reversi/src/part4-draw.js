
  /* ---------- drawing ---------- */
  // PROPOSED ART: the ship's snack lounge (no approved art yet): dark blue wall panels, a few far stars through a long low window (phone upright), a deck strip
  const stars = []; for (let i = 0; i < 46; i++) stars.push([Math.random(), Math.random(), Math.random()]);
  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#20284a'); g.addColorStop(1, '#191e36');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const pw = Math.max(90, Math.min(170, W / 5));
    ctx.strokeStyle = 'rgba(10,14,30,0.5)'; ctx.lineWidth = 3;
    for (let x = pw; x < W; x += pw) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    // the long low window, with stars (upright only; sideways the score sits up there)
    if (L.portrait) {
    const wy = H * (L.portrait ? 0.02 : 0.03), wh = Math.min(70, H * 0.08);
    rr(10, wy, W - 20, wh, wh / 2); ctx.fillStyle = '#0d1126'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3a4468'; ctx.stroke();
    ctx.save(); rr(10, wy, W - 20, wh, wh / 2); ctx.clip();
    for (const [sx, sy, sz] of stars) { ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * sz})`; ctx.beginPath(); ctx.arc(14 + sx * (W - 28), wy + 4 + sy * (wh - 8), 0.8 + sz * 1.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    }
    const fy = H - Math.min(56, H * 0.065);
    ctx.fillStyle = '#2f3758'; ctx.fillRect(0, fy, W, H);
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  }
  // PROPOSED ART: the snack tray: a steel frame with corner rivets, teal squares in a soft checker, thin dark lines between them
  function drawTray(B, ghost) {
    const c = B.cell, sz = N * c, fr = Math.max(5, c * 0.13);
    rr(B.x - fr, B.y - fr, sz + 2 * fr, sz + 2 * fr, 12); ctx.fillStyle = '#59657d'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
    for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { ctx.fillStyle = (r + q) % 2 ? '#2a7468' : '#2f8072'; ctx.fillRect(B.x + q * c, B.y + r * c, c, c); }
    ctx.strokeStyle = 'rgba(16,30,36,0.75)'; ctx.lineWidth = 1.5;
    for (let i = 1; i < N; i++) { ctx.beginPath(); ctx.moveTo(B.x + i * c, B.y); ctx.lineTo(B.x + i * c, B.y + sz); ctx.moveTo(B.x, B.y + i * c); ctx.lineTo(B.x + sz, B.y + i * c); ctx.stroke(); }
    ctx.fillStyle = '#9aa6bd';
    for (const [x, y] of [[B.x - fr / 2, B.y - fr / 2], [B.x + sz + fr / 2, B.y - fr / 2], [B.x - fr / 2, B.y + sz + fr / 2], [B.x + sz + fr / 2, B.y + sz + fr / 2]]) { ctx.beginPath(); ctx.arc(x, y, Math.max(2, fr * 0.3), 0, Math.PI * 2); ctx.fill(); }
  }
  // what each square shows right now (a cookie still waiting to flip shows its old side)
  function shownSides() {
    const out = Array.from(S.board), info = {};
    for (const a of S.anims) {
      if (a.kind === 'flip') {
        const k = Math.max(0, (now() - a.t0) / a.dur);
        info[a.k] = { flip: Math.min(1, k) };
        if (k < 0.5) out[a.k] = a.from;
      } else if (a.kind === 'drop') info[a.k] = { drop: Math.min(1, (now() - a.t0) / a.dur) };
    }
    return { out, info };
  }
  function drawBoard(t) {
    const B = L.board, c = B.cell;
    drawTray(B);
    const { out, info } = shownSides(), rad = c * 0.4;
    for (let k = 0; k < N * N; k++) if (out[k]) {
      const R = cellRect(k), cx = R.x + c / 2, cy = R.y + c / 2, a = info[k];
      if (a && a.drop !== undefined) {
        const s = 1.35 - 0.35 * a.drop;
        ctx.save(); ctx.globalAlpha = Math.min(1, 0.3 + a.drop); rvDrawCookie(ctx, cx, cy - (1 - a.drop) * c * 0.15, rad * s, out[k]); ctx.restore();
      } else if (a && a.flip !== undefined && a.flip < 1) {
        const sx = Math.abs(Math.cos(Math.PI * a.flip)), lift = Math.sin(Math.PI * a.flip) * c * 0.12;
        ctx.save(); ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.ellipse(cx, cy + rad * 0.15, rad * Math.max(sx, 0.2), rad * 0.95, 0, 0, Math.PI * 2); ctx.fillStyle = '#0f1a20'; ctx.fill(); ctx.restore();
        rvDrawCookie(ctx, cx, cy - lift, rad, out[k], sx);
      } else rvDrawCookie(ctx, cx, cy, rad, out[k]);
    }
    if (S.last >= 0 && S.screen !== 'start') { const R = cellRect(S.last); ctx.beginPath(); ctx.arc(R.x + c / 2, R.y + c / 2, rad + Math.max(3, c * 0.06), 0, Math.PI * 2); ctx.lineWidth = Math.max(2.5, c * 0.05); ctx.strokeStyle = '#ffffff'; ctx.stroke(); } // the newest cookie: a white ring
    if (S.wiggle && now() - S.wiggle.t0 < TUNING.wiggleMs) { const R = cellRect(S.wiggle.k), dx = Math.sin((now() - S.wiggle.t0) / 25) * 2; rr(R.x + 3 + dx, R.y + 3, c - 6, c - 6, 6); ctx.lineWidth = 3; ctx.strokeStyle = '#e5533d'; ctx.stroke(); }
    // your turn: the approved yellow band round each square you may put a cookie on ("go here and act")
    if (yourTurn() && !RULES.open) { const ins = Math.max(4, c * 0.1); for (const m of S.legal) { const R = cellRect(m.k); goBox(ctx, R.x + ins, R.y + ins, c - 2 * ins, c - 2 * ins, t, W); } }
  }
  function shownCount() { const { out } = shownSides(); let a = 0, m = 0; for (const v of out) { if (v === 1) a++; else if (v === -1) m++; } return { 1: a, '-1': m }; }
  // the score: a chocolate cookie and Squatch's count, a frosted cookie and Mops's count; whoever's turn it is gets a white edge
  function drawScore() {
    const Sc = L.score, cnt = shownCount(), live = S.screen === 'play', cw = Math.min(150, Sc.w / 2 - 8);
    for (const side of [1, -1]) {
      const x = side === 1 ? Sc.x : Sc.x + Sc.w - cw, y = Sc.y, active = live && (S.passFor || S.turn) === side;
      rr(x, y, cw, Sc.h, Sc.h / 2); ctx.fillStyle = '#1e2430'; ctx.fill();
      ctx.lineWidth = active ? 4 : 2; ctx.strokeStyle = active ? '#ffffff' : '#59657d'; ctx.stroke();
      rvDrawCookie(ctx, x + Sc.h / 2 + 2, y + Sc.h / 2, Sc.h * 0.34, side);
      text(String(cnt[side]), x + Sc.h + (cw - Sc.h) / 2, y + Sc.h / 2 + 1, 24, '#ffffff', 'center', 900);
    }
  }
  function drawPrompt() {
    const T = L.text;
    if (S.screen === 'play' && S.passFor) {
      text(WORDS.noMoves, T.x, T.y, 20, '#ffffff', 'center', 900);
      button('pass', L.act.x, L.act.y, L.act.w, L.act.h, WORDS.pass, '#2bc48a', { pulse: pulseT() });
      return;
    }
    if (S.screen === 'play' && S.moves < TUNING.hintMoves && S.turn === 1) { // (Squatch's turn only: the line is about Mops's cookies)
      const lf = TUNING.labelFont, ls = wrap(WORDS.hint, T.w, lf);
      ls.forEach((l, i) => text(l, T.x, T.y + i * (lf + 6), lf, '#8fdcff', 'center', 700));
    }
  }
  function drawBubble() { // the repo's speech bubble (SHIP UI ssBubble): Mops's name tag, the tail to his head
    const b = S.bubble;
    if (!b || now() > b.until) return;
    const B = L.bubble, appear = Math.min(1, (now() - b.at) / 120), M = L.mops;
    if (B.tail === 'left') { // upright: beside him, on his right, level with his head (under the SKIP row)
      const hx = B.x - 22, hy = B.cy;
      ssBubble(ctx, { text: b.text, who: 'mops', head: { x0: hx - 14, y0: hy - 12, x1: hx + 6, y1: hy + 12 }, W, H, px: TUNING.bubbleFont, maxW: B.w, alpha: appear, small: true,
        at: (w, h) => ({ x: B.x + 10, y: Math.max(L.skip.y + L.skip.h + 34, B.cy - h / 2) }) });
    } else { // sideways: over him, in the side panel
      ssBubble(ctx, { text: b.text, who: 'mops', head: { x0: M.x - 16, y0: B.bottom + 6, x1: M.x + 16, y1: B.bottom + 30 }, W, H, px: TUNING.bubbleFont, maxW: B.w, alpha: appear, minX: B.x, maxX: B.x + B.w, minY: L.skip.y + L.skip.h + 34 });
    }
  }
  function drawFigures() {
    const live = S.screen === 'play';
    const who1 = S.passFor || S.turn;
    const sActive = !live || who1 === 1, mActive = !live || who1 === -1;
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(S.screen === 'play' && S.turn === -1 && !isHuman(-1) && S.busy ? 'think' : 'idle');
    if (live && S.sMood === 'idle' && who1 === 1 && now() - S.lastInput > TUNING.fidgetAfterMs) S.sMood = 'fidget';
    for (const who of ['mops', 'squatch']) {
      const P = L[who], active = who === 'mops' ? mActive : sActive;
      ctx.save();
      if (live) {
        // turn marker: whoever's turn it is gets a soft blue glow, the other is dimmed
        if (active) {
          const g = ctx.createRadialGradient(P.x, P.y - P.size * 0.45, 4, P.x, P.y - P.size * 0.45, P.size * 0.7);
          g.addColorStop(0, 'rgba(140,200,255,0.55)'); g.addColorStop(1, 'rgba(140,200,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - P.size * 0.45, P.size * 0.7, 0, Math.PI * 2); ctx.fill();
        } else ctx.globalAlpha = 0.5;
      }
      let mood = who === 'mops' ? (S.bubble && now() < S.bubble.until && S.mMood === 'idle' ? 'talk' : S.mMood) : S.sMood;
      if (who === 'mops' && L.portrait) mood += ' right'; // (upright: he faces the tray and his bubble)
      if (ctx.globalAlpha < 1) {
        const w = P.size * 1.5, h = P.size * 1.35, foot = P.size * 0.12;
        const oc = dimCanvas[who] || (dimCanvas[who] = document.createElement('canvas'));
        const pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr);
        if (oc.width !== pw || oc.height !== ph) { oc.width = pw; oc.height = ph; }
        const o = oc.getContext('2d');
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, pw, ph); o.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (who === 'mops') drawMops(o, w / 2, h - foot, P.size, mood); else drawSquatch(o, w / 2, h - foot, P.size, mood);
        ctx.drawImage(oc, P.x - w / 2, P.y - h + foot, w, h);
      } else if (who === 'mops') drawMops(ctx, P.x, P.y, P.size, mood);
      else drawSquatch(ctx, P.x, P.y, P.size, mood);
      ctx.restore();
    }
  }
  function drawPeople(x, y, n, s) { // tiny "how many players" icon (plain shapes)
    for (let i = 0; i < n; i++) {
      const px = x + (i - (n - 1) / 2) * s * 1.1;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, y - s * 0.35, s * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(px - s * 0.3, y - s * 0.08, s * 0.6, s * 0.48, s * 0.2); ctx.fill(); ctx.stroke();
    }
  }
  function drawStart(t) {
    ctx.save(); ctx.globalAlpha = 0.3;
    { const B = L.board; drawTray(B); const st = RV.newBoard(N); for (let k = 0; k < N * N; k++) if (st[k]) { const R = cellRect(k); rvDrawCookie(ctx, R.x + B.cell / 2, R.y + B.cell / 2, B.cell * 0.4, st[k]); } }
    ctx.restore();
    ctx.fillStyle = 'rgba(20,24,46,0.55)'; ctx.fillRect(0, 0, W, H);
    const ty = L.portrait ? Math.max(78, H * 0.09) : Math.max(40, H * 0.09); // (upright: under the SKIP row)
    text(WORDS.title, W / 2, ty, L.portrait ? Math.min(TUNING.titleFont, 32) : TUNING.titleFont + 2, '#ffffff', 'center', 900);
    const cards = [['mode-mops', WORDS.playMops, '#3478f6', 1], ['mode-two', WORDS.twoPlayers, '#2bc48a', 2]];
    if (L.portrait) {
      const w = Math.min(W - 32, 460), h = Math.min(230, (H - ty - 140) / 2 - 10), x = (W - w) / 2;
      cards.forEach(([id, label, col, n], i) => {
        const y = ty + 40 + i * (h + 22);
        button(id, x, y, w, h, '', col);
        const fs = Math.min(h * 0.72, 130), sx = x + w * 0.16;
        drawMops(ctx, sx + fs * 0.85, y + h - 12, fs * 0.9, i === 1 ? 'gloat' : 'think');
        drawSquatch(ctx, sx, y + h - 12, fs, i === 1 ? 'cheer' : 'idle');
        text(label, x + w * 0.8, y + h * 0.38, 22, '#ffffff', 'center', 900);
        drawPeople(x + w * 0.78, y + h * 0.7, n, Math.min(36, h * 0.2));
      });
    } else {
      const w = Math.min((W - 60) / 2, 400), h = Math.min(H - ty - 120, 360), gap = 24;
      cards.forEach(([id, label, col, n], i) => {
        const x = W / 2 - w - gap / 2 + i * (w + gap), y = ty + 46;
        button(id, x, y, w, h, '', col);
        const fs = Math.min(h * 0.55, w * 0.45);
        drawSquatch(ctx, x + w * 0.27, y + h * 0.68, fs, i === 1 ? 'cheer' : 'idle');
        drawMops(ctx, x + w * 0.72, y + h * 0.68, fs * 0.9, i === 1 ? 'gloat' : 'think');
        text(label, x + w / 2, y + h * 0.8, 24, '#ffffff', 'center', 900);
        drawPeople(x + w / 2, y + h * 0.93, n, Math.min(28, h * 0.08));
      });
    }
  }
  function drawEnd() {
    ctx.fillStyle = 'rgba(15,18,36,0.72)'; ctx.fillRect(0, 0, W, H);
    const r = S.result, px = TUNING.bubbleFont, say1 = S.bubble ? S.bubble.text : '', bh = 56, gap = 12, scoreH = 48;
    // a short, wide screen (a phone on its side, 844x390): the buttons go in a column on the right so the whole card fits
    const wideOK = W > H && H < 560, w = wideOK ? Math.min(W - 24, 760) : Math.min(W - 24, 460), cw = wideOK ? Math.round(w * 0.58) : w;
    const nl = wrap(say1, cw - 32 - 44, px).length, bubH = nl * (px + 6) + 32; // the repo's bubble (ssBubble), name tag 24 above it
    const figH = wideOK ? Math.max(70, Math.min(120, H - 2 * 10 - (16 + 24 + bubH + 22) - 56 - scoreH - 22)) : Math.min(160, H * 0.2, w * 0.38);
    const top = 16 + 24 + bubH + 22;
    const h = wideOK ? Math.max(top + figH + 56 + scoreH + 22, 3 * bh + 2 * gap + 40) : top + figH + 56 + scoreH + 3 * bh + 2 * gap + 22;
    const x = (W - w) / 2, y = Math.max(10, (H - h) / 2 - 10), ccx = x + cw / 2;
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); // the repo's card: dark, white border
    const mx = x + cw * 0.72, sx = x + cw * 0.24, fy = y + top + figH;
    drawSquatch(ctx, sx, fy, figH, S.sMood);
    drawMops(ctx, mx, fy, figH, S.mMood);
    if (say1) ssBubble(ctx, { text: say1, who: 'mops', head: { x0: mx - 18, y0: fy - figH * 0.92, x1: mx + 18, y1: fy - figH * 0.6 }, W, H, px, maxW: cw - 32, small: true,
      at: (bw2) => ({ x: clamp(mx - bw2 / 2, x + 16, x + cw - 16 - bw2), y: y + 16 + 24 }) });
    const title = r.winner === 1 ? (r.mode === 'two' ? WORDS.squatchWins : WORDS.youWin) : r.winner === -1 ? WORDS.mopsWins : WORDS.tie;
    text(title, ccx, fy + 30, TUNING.titleFont, '#ffffff', 'center', 900);
    // the final count: chocolate cookie and number, frosted cookie and number
    const cy = fy + 56 + scoreH / 2 - 6, ir = 15;
    rvDrawCookie(ctx, ccx - 92, cy, ir, 1); text(String(r.counts[1]), ccx - 46, cy + 1, 26, '#ffffff', 'center', 900);
    rvDrawCookie(ctx, ccx + 46, cy, ir, -1); text(String(r.counts[-1]), ccx + 92, cy + 1, 26, '#ffffff', 'center', 900);
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    const bx = wideOK ? x + cw + 4 : x + 24, bw = wideOK ? w - cw - 28 : w - 48;
    const by0 = wideOK ? y + (h - (3 * bh + 2 * gap)) / 2 : fy + 56 + scoreH;
    button('again', bx, by0, bw, bh, WORDS.playAgain, '#2bc48a', { alpha: ready ? 1 : 0.6 });
    button('switch', bx, by0 + bh + gap, bw, bh, S.mode === 'two' ? WORDS.playMops : WORDS.twoPlayers, '#3478f6', { alpha: ready ? 1 : 0.6 });
    button('back', bx, by0 + 2 * (bh + gap), bw, bh, WORDS.backToShip, '#ffffff', { alpha: ready ? 1 : 0.6 });
  }
  function stepAnims() {
    for (const a of S.anims.slice()) if (now() - a.t0 >= a.dur) S.anims.splice(S.anims.indexOf(a), 1);
  }
  function frame() {
    if (!alive) return;
    rafId = requestAnimationFrame(frame);
    const t = now() / 1000;
    const due = S.timers.filter(x => now() >= x.at);
    if (due.length) { S.timers = S.timers.filter(x => now() < x.at); due.forEach(x => x.fn()); }
    stepAnims();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.buttons = [];
    drawBackground();
    if (S.screen === 'start') drawStart(t);
    else {
      drawBoard(t);
      drawScore();
      drawPrompt();
      drawFigures();
      if (S.screen !== 'end') drawBubble();
      if (S.screen === 'end') drawEnd();
    }
    // SKIP: the repo's button (skip.js): white, top right, "SKIP · thing"; HOW TO PLAY on the start screen, "?" in the game; the rules card on top
    if (S.screen !== 'end') { ssDrawSkip(ctx, L.skip, SHIP_RULES.skip); S.buttons.push({ id: 'skip', ...L.skip }); } // (no SKIP on the end card; it has PLAY AGAIN, the mode switch and BACK TO SHIP)
    if (S.screen === 'start') { ctx.font = '800 16px ' + SS_FONT; const r = { x: 10, y: H - 56, w: Math.ceil(ctx.measureText(SHIP_RULES.how).width) + 36, h: 48 }; ssDrawWhiteButton(ctx, r, SHIP_RULES.how, 16); S.buttons.push({ id: 'rules', ...r }); }
    else { const hr = S.screen === 'end' ? { x: W - 50, y: 6, w: 44, h: 44 } : ssHelpRect(L.skip); ssDrawHelp(ctx, hr); S.buttons.push({ id: 'help', ...hr }); }
    ssDrawRules(ctx, W, H, RULES);
  }
  function stop() {
    alive = false;
    cancelAnimationFrame(rafId);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKey);
    S.timers = [];
    if (AC) { const a = AC; AC = null; window.setTimeout(() => { try { a.close(); } catch (e) {} }, 400); } // (audit: let go of this game's sound; phones allow only a few at once)
  }
  canvas.style.touchAction = 'none';
  { // a canvas sized only by its width/height attributes: pin its CSS size so the sharp (retina) backing size doesn't grow it
    const r0 = canvas.getBoundingClientRect();
    if (Math.round(r0.width) === canvas.width && Math.round(r0.height) === canvas.height) { canvas.style.width = r0.width + 'px'; canvas.style.height = r0.height + 'px'; }
  }
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', onKey);
  resize();
  rafId = requestAnimationFrame(frame);
  // small hook for automated tests (read-only use, plus _setBoard to set up a position for the pass tests)
  const api = { stop, _S: S, _L: () => L, _RV: RV,
    _cell: (k) => { const r = cellRect(k); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; },
    _setBoard: (arr, turn) => { S.board = Int8Array.from(arr); S.turn = turn; S.last = -1; beginTurn(); } };
  canvas.__rv = api;
  return api;
}

/* ---------- opened on its own: start the game; our own onEnd shows a card ---------- */
(function standalone() {
  const canvas = document.getElementById('game');
  if (!canvas || window.SSQ_EMBEDDED) return;
  function run() {
    startShipGame(canvas, {
      onEnd: function (result) {
        window.__lastResult = result;
        showDone(result);
      },
    });
  }
  function showDone(result) {
    const ctx = canvas.getContext('2d');
    const r = canvas.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = r.width, H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1b2140'; ctx.fillRect(0, 0, W, H);
    ctx.font = '900 28px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BACK ON THE SHIP', W / 2, H / 2 - 70);
    const bw = 300, bh = 60, bx = (W - bw) / 2, by = H / 2 - 10;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 30); ctx.fillStyle = '#2bc48a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1e2430'; ctx.stroke();
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY REVERSI', W / 2, by + bh / 2);
    function tap(e) {
      const p = canvas.getBoundingClientRect(), x = e.clientX - p.left, y = e.clientY - p.top;
      if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) { canvas.removeEventListener('pointerdown', tap); run(); }
    }
    canvas.addEventListener('pointerdown', tap);
  }
  run();
})();
</script>
</body>
</html>
