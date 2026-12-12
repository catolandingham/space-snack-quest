
  /* ---------- drawing ---------- */
  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b2140'); g.addColorStop(1, '#2a2350');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const [sx, sy, r, ph] of stars) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.5 + ph);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx * W, sy * H, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const fy = H - Math.min(70, H * 0.08);
    ctx.fillStyle = '#3a3366'; ctx.fillRect(0, fy, W, H);
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  }
  // the board (PROPOSED ART): a steel plate with corner bolts, three squares of light-blue track, round dot sockets
  function drawBoardPlate() {
    const x = L.bx, y = L.by, s = L.bs;
    rr(x, y, s, s, 22); ctx.fillStyle = BOARD.plate; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
    rr(x + 8, y + 8, s - 16, s - 16, 16); ctx.fillStyle = BOARD.plateIn; ctx.fill();
    for (const bx of [x + 18, x + s - 18]) for (const by of [y + 18, y + s - 18]) { ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fillStyle = '#9aa6b8'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke(); }
    const lw = Math.max(5, L.step * 0.12);
    const lines = (w, col) => {
      ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let k = 0; k < 3; k++) { const a = ptXY([0, 3, 6][k]), b = ptXY([23, 20, 17][k]); ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); }
      for (const [p, q] of [[1, 7], [16, 22], [9, 11], [12, 14]]) { const a = ptXY(p), b = ptXY(q); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    };
    lines(lw + 5, OL); lines(lw, BOARD.track);
    for (let i = 0; i < 24; i++) {
      const c = ptXY(i), r = Math.max(7, L.step * 0.17);
      ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fillStyle = BOARD.socket; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x, c.y, r - 3, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = BOARD.socketRim; ctx.stroke();
    }
  }
  function wig(i) { return S.wiggle && S.wiggle.p === i && now() - S.wiggle.t0 < 350 ? Math.sin((now() - S.wiggle.t0) / 25) * L.step * 0.06 : 0; }
  function drawBoard(t) {
    drawBoardPlate();
    const b = S.st.b, pr = L.pr, human = humanTurn();
    // the last move: soft white rings where it came from and went (not a "go here")
    if (S.lastMove && S.screen === 'play') {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
      for (const i of [S.lastMove.from, S.lastMove.to]) if (i >= 0) { const c = ptXY(i); ctx.beginPath(); ctx.arc(c.x, c.y, pr + 6, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    // a new mill: a white glow along its line
    if (S.flash && now() - S.flash.t0 < TUNING.millFlashMs + 400) {
      const k = clamp(1 - (now() - S.flash.t0 - TUNING.millFlashMs) / 400, 0, 1), m = S.flash.mill, a = ptXY(m[0]), c = ptXY(m[2]);
      ctx.save(); ctx.globalAlpha = 0.6 * k; ctx.lineCap = 'round'; ctx.lineWidth = pr * 2.5; ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke(); ctx.restore();
    }
    const moving = new Set(S.anims.filter(a => a.kind === 'move').map(a => a.to));
    const tk = S.taking && human ? canTake() : [];
    const placingNow = human && !S.taking && MM.placing(S.st, S.turn);
    const mv = human && !S.taking && !placingNow && S.sel < 0 ? movable() : [];
    const tg = human && !S.taking && S.sel >= 0 ? targetsFor(S.sel) : [];
    // "go here" (the only yellow in the game, the approved band): drawn under the pieces
    if (placingNow) for (let i = 0; i < 24; i++) if (!b[i]) { const c = ptXY(i); goRound(ctx, c.x, c.y, Math.max(12, L.step * 0.26), t, W); }
    for (const i of tg) { const c = ptXY(i); goRound(ctx, c.x, c.y, Math.max(12, L.step * 0.26), t, W); }
    for (const i of mv) { const c = ptXY(i); goRound(ctx, c.x + wig(i), c.y, pr + 3, t, W); }
    for (const i of tk) { const c = ptXY(i); goRound(ctx, c.x, c.y, pr + 3, t, W); }
    for (let i = 0; i < 24; i++) {
      if (!b[i] || moving.has(i)) continue;
      const c = ptXY(i); let x = c.x + wig(i), y = c.y;
      const picked = S.sel === i && human;
      if (picked) { ctx.beginPath(); ctx.arc(x, y - 4, pr + 7, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      let r = pr * (picked ? 1.08 : 1);
      if (S.flash && S.flash.mill.includes(i) && now() - S.flash.t0 < TUNING.millFlashMs) r *= 1 + 0.12 * Math.sin((now() - S.flash.t0) / TUNING.millFlashMs * Math.PI);
      if (tk.includes(i)) x += Math.sin(t * 9 + i) * 1.6; // the ones you can take shiver a little
      mmDrawPiece(ctx, x, y - (picked ? 4 : 0), b[i], r);
    }
    // pieces on the move
    for (const a of S.anims) {
      const k = clamp((now() - a.t0) / a.dur, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      if (a.kind === 'move') {
        const p1 = ptXY(a.to), lift = Math.sin(k * Math.PI) * (a.fly ? L.step * 0.9 : L.step * 0.15);
        mmDrawPiece(ctx, a.from.x + (p1.x - a.from.x) * e, a.from.y + (p1.y - a.from.y) * e - lift, a.side, L.pr * (1 + Math.sin(k * Math.PI) * (a.fly ? 0.2 : 0.08)));
      } else if (a.kind === 'take') { // pops up and shrinks away, with a little puff
        const c = ptXY(a.at);
        mmDrawPiece(ctx, c.x, c.y - k * L.step * 0.3, a.side, L.pr * (1 + 0.25 * Math.sin(Math.min(1, k * 2) * Math.PI / 2)) * (1 - k * 0.9), { alpha: 1 - k });
        ctx.save(); ctx.globalAlpha = 0.7 * (1 - k); ctx.fillStyle = '#ffffff';
        for (let j = 0; j < 6; j++) { const an = j / 6 * Math.PI * 2, d = L.pr * (0.6 + k * 1.2); ctx.beginPath(); ctx.arc(c.x + Math.cos(an) * d, c.y + Math.sin(an) * d, L.pr * 0.18 * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
    }
  }
  // the trays: pieces still to put down (solid), and the ones the other side has taken (faded, with a slash)
  function drawTray(side) {
    const n = TUNING.piecesEach, hand = S.st.hand[side], lost = S.taken[-side], r = TUNING.traySize / 2;
    for (let k = 0; k < n; k++) {
      const c = trayXY(side, k);
      if (k < hand) mmDrawPiece(ctx, c.x, c.y, side, r, { flat: true });
      else if (k >= n - lost) {
        mmDrawPiece(ctx, c.x, c.y, side, r, { flat: true, alpha: 0.35 });
        ctx.save(); ctx.strokeStyle = '#e5533d'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c.x - r * 0.75, c.y + r * 0.75); ctx.lineTo(c.x + r * 0.75, c.y - r * 0.75); ctx.stroke(); ctx.restore();
      }
    }
  }
  // a little dark chip with white words: "MILL! TAKE ONE." or "3 LEFT: FLY!" (a sign, not a button)
  function drawChip(t) {
    if (S.screen !== 'play') return;
    let words = null;
    if (S.taking && humanTurn()) words = WORDS.takeOne;
    else if (humanTurn() && MM.flying(S.st, S.turn, TUNING)) words = WORDS.fly;
    if (!words) return;
    const C = L.chip;
    ctx.save(); ctx.font = `900 18px ${FONT}`; const w = Math.min(C.w, ctx.measureText(words).width + 32), x = C.x + (C.w - w);
    rr(L.portrait ? x : C.x + (C.w - w) / 2, C.y, w, C.h, 16); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(words, (L.portrait ? x : C.x + (C.w - w) / 2) + w / 2, C.y + C.h / 2 + 1, 18, '#ffffff', 'center', 900);
    ctx.restore();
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
  function drawFigure(who, P, mood, dim) {
    ctx.save();
    if (dim) {
      ctx.globalAlpha = 0.5;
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
  function drawFigures() {
    const play = S.screen === 'play';
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(play && S.turn === -1 && S.busy && S.mode === 'mops' ? 'think' : 'idle');
    if (play && humanTurn() && S.turn === 1 && S.sMood === 'idle' && now() - S.lastInput > TUNING.fidgetAfterMs) S.sMood = 'fidget';
    for (const who of ['mops', 'squatch']) {
      const P = L[who], side = who === 'mops' ? -1 : 1, mine = play && S.turn === side;
      // turn marker: whoever's turn it is gets a soft blue glow; in 2 players the other one is dimmed
      if (mine) {
        const g = ctx.createRadialGradient(P.x, P.y - P.size * 0.45, 4, P.x, P.y - P.size * 0.45, P.size * 0.7);
        g.addColorStop(0, 'rgba(140,200,255,0.55)'); g.addColorStop(1, 'rgba(140,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - P.size * 0.45, P.size * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      const dim = play && S.mode === 'two' && !mine;
      let mood = who === 'mops' ? (S.bubble && now() < S.bubble.until && S.mMood === 'idle' ? 'talk' : S.mMood) : S.sMood;
      if (who === 'mops' && (L.portrait || L.short)) mood += ' right'; // on the phone he stands top left, facing his bubble and the board
      drawFigure(who, P, mood, dim);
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
  function fitTitle(s, max, maxW) { let f = max; ctx.font = `900 ${f}px ${FONT}`; while (f > 22 && ctx.measureText(s).width > maxW) { f -= 1; ctx.font = `900 ${f}px ${FONT}`; } return f; }
  function drawStart(t) {
    ctx.save(); ctx.globalAlpha = 0.3; drawBoardPlate(); ctx.restore();
    ctx.fillStyle = 'rgba(20,24,46,0.55)'; ctx.fillRect(0, 0, W, H);
    const ty = L.portrait ? Math.max(78, H * 0.09) : Math.max(40, H * 0.09); // (upright: under the SKIP row)
    text(WORDS.title, W / 2, ty, fitTitle(WORDS.title, L.portrait ? 32 : TUNING.titleFont + 2, W - 40), '#ffffff', 'center', 900);
    // three pieces in a row under the title: what the game is about, at a glance
    [1, 1, 1].forEach((sd, i) => mmDrawPiece(ctx, W / 2 + (i - 1) * 40, ty + 40, sd, 15));
    const ty2 = ty + 36;
    const cards = [['mode-mops', WORDS.playMops, '#3478f6', 1], ['mode-two', WORDS.twoPlayers, '#2bc48a', 2]];
    if (L.portrait) {
      const w = Math.min(W - 32, 460), h = Math.min(230, (H - ty2 - 150) / 2 - 10), x = (W - w) / 2;
      cards.forEach(([id, label, col, n], i) => {
        const y = ty2 + 40 + i * (h + 22);
        button(id, x, y, w, h, '', col);
        const fs = Math.min(h * 0.72, 130), sx = x + w * 0.16;
        drawMops(ctx, sx + fs * 0.85, y + h - 12, fs * 0.9, i === 1 ? 'gloat' : 'think');
        drawSquatch(ctx, sx, y + h - 12, fs, i === 1 ? 'cheer' : 'idle');
        text(label, x + w * 0.8, y + h * 0.38, 22, '#ffffff', 'center', 900);
        drawPeople(x + w * 0.78, y + h * 0.7, n, Math.min(36, h * 0.2));
      });
    } else {
      const w = Math.min((W - 60) / 2, 400), h = Math.min(H - ty2 - 130, 360), gap = 24;
      cards.forEach(([id, label, col, n], i) => {
        const x = W / 2 - w - gap / 2 + i * (w + gap), y = ty2 + 46;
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
    const r = S.result, wideOK = W > H && H < 560, w = wideOK ? Math.min(W - 24, 760) : Math.min(W - 24, 460), cw = wideOK ? Math.round(w * 0.58) : w, px = TUNING.bubbleFont, say1 = S.bubble ? S.bubble.text : '';
    const nl = wrap(say1, cw - 32 - 44, px).length, bubH = nl * (px + 6) + 32; // the repo's bubble (ssBubble), name tag 24 above it
    const bh = 60, gap = 12, figH = wideOK ? Math.max(70, Math.min(130, H - 20 - (16 + 24 + bubH + 22) - 64 - 24)) : Math.min(170, H * 0.22, w * 0.4);
    const top = 16 + 24 + bubH + 22;
    const h = wideOK ? Math.max(top + figH + 64 + 24, 3 * bh + 2 * gap + 40) : top + figH + 56 + 3 * bh + 2 * gap + 24;
    const x = (W - w) / 2, y = Math.max(10, (H - h) / 2 - 10);
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); // the repo's card: dark, white border
    const ccx = x + cw / 2, mx = x + cw * 0.72, sx = x + cw * 0.24, fy = y + top + figH;
    drawSquatch(ctx, sx, fy, figH, S.sMood);
    drawMops(ctx, mx, fy, figH, S.mMood);
    if (say1) ssBubble(ctx, { text: say1, who: 'mops', head: { x0: mx - 18, y0: fy - figH * 0.92, x1: mx + 18, y1: fy - figH * 0.6 }, W, H, px, maxW: cw - 32, small: true,
      at: (bw2) => ({ x: clamp(mx - bw2 / 2, x + 16, x + cw - 16 - bw2), y: y + 16 + 24 }) });
    const title = r.winner === 1 ? (r.mode === 'two' ? WORDS.squatchWins : WORDS.youWin) : r.winner === -1 ? WORDS.mopsWins : WORDS.tie;
    text(title, ccx, fy + 32, TUNING.titleFont, '#ffffff', 'center', 900);
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    const bx = wideOK ? x + cw + 4 : x + 24, bw = wideOK ? w - cw - 28 : w - 48, by0 = wideOK ? y + (h - (3 * bh + 2 * gap)) / 2 : fy + 64; // (a phone on its side: the buttons in a column on the right)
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
    drawBackground(t);
    if (S.screen === 'start') drawStart(t);
    else {
      drawBoard(t);
      drawTray(-1); drawTray(1);
      drawFigures();
      drawChip(t);
      if (S.screen !== 'end') drawBubble();
      if (S.screen === 'end') drawEnd();
    }
    // SKIP: the repo's button (skip.js): white, top right, "SKIP · thing"; HOW TO PLAY on the start screen, "?" in the game; the rules card on top
    if (S.screen !== 'end') { ssDrawSkip(ctx, L.skip, SHIP_RULES.skip); S.buttons.push({ id: 'skip', ...L.skip }); } // (no SKIP on the end card)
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
  // small hook for automated tests (read-only use, plus a way to set up a board)
  const api = { stop, _S: S, _L: () => L, _pt: ptXY, _box: ptBox, _MM: MM, _targets: targetsFor, _movable: movable, _canTake: canTake, _human: humanTurn,
    _newGame: (mode, first) => { S.mode = mode; newGame(first || 1); } };
  canvas.__mm = api;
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
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh / 2); ctx.fillStyle = '#2bc48a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1e2430'; ctx.stroke();
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY MORRIS', W / 2, by + bh / 2);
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
