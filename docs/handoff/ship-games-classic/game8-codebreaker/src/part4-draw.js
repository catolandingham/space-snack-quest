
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
  // the snack lock: Mops's code box. Four little windows with caps; the caps lift off when the round ends (PROPOSED ART)
  function drawLock(t, code, open) {
    const R = L.lock, n = TUNING.slots;
    rr(R.x, R.y, R.w, R.h, 16); ctx.fillStyle = '#5b6584'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
    rr(R.x + 6, R.y + 6, R.w - 12, R.h - 12, 11); ctx.fillStyle = '#434c6c'; ctx.fill();
    for (const bx of [R.x + 13, R.x + R.w - 13]) for (const by of [R.y + 13, R.y + R.h - 13]) { ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fillStyle = '#9aa6b8'; ctx.fill(); }
    // a padlock picture on the left (a picture, not a button)
    const px = R.x + 10 + L.numW / 2 + 2, py = R.y + R.h / 2 + 3;
    ctx.beginPath(); ctx.arc(px, py - 7, 6, Math.PI, 0); ctx.lineWidth = 3.5; ctx.strokeStyle = open ? 'rgba(201,210,222,0.4)' : '#c9d2de'; ctx.stroke();
    rr(px - 9, py - 7, 18, 15, 4); ctx.fillStyle = '#c9d2de'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
    const r = Math.min(R.h * 0.34, L.slotW * 0.34), lift = open ? clamp((now() - S.revealAt) / 400, 0, 1) : 0;
    for (let k = 0; k < n; k++) {
      const x = L.bx + 10 + L.numW + (k + 0.5) * L.slotW, y = R.y + R.h / 2;
      ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fillStyle = '#161b38'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      if (open && code[k] != null) cbDrawLight(ctx, x, y, r, code[k]);
      if (lift < 1) { // the cap
        ctx.save(); ctx.globalAlpha = 1 - lift; const cy = y - lift * r * 1.2;
        ctx.beginPath(); ctx.arc(x, cy, r + 1, 0, Math.PI * 2); ctx.fillStyle = '#2b3150'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
        text('?', x, cy + 1, Math.max(16, r * 1.1), '#8fdcff', 'center', 900);
        ctx.restore();
      }
    }
    // the clue key beside the box: a filled dot and a ring (pictures only)
    const kx = L.bx + L.bw - 10 - L.pegW;
    cbDrawPegs(ctx, kx, R.y + R.h / 2, L.pegW * 0.5, [1, 0], 1, 1);
    cbDrawPegs(ctx, kx + L.pegW * 0.5, R.y + R.h / 2, L.pegW * 0.5, [0, 1], 1, 1);
  }
  function drawRows(t) {
    const n = S.maxG, c = curIndex(), live = S.screen === 'play' && !S.done;
    const top = L.rows0 - 6, bottom = rowY(n - 1) + rowHt(n - 1) + 6;
    rr(L.bx - 2, top, L.bw + 4, bottom - top, 16); ctx.fillStyle = '#4b3b8f'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
    for (let i = 0; i < n; i++) {
      const y = rowY(i), h = rowHt(i), row = S.rows[i], isCur = live && i === S.rows.length;
      rr(L.bx + 5, y, L.bw - 10, h, Math.min(12, h / 2)); ctx.fillStyle = isCur ? '#3b4890' : row ? '#2c3566' : '#252c57'; ctx.fill();
      if (isCur) { ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      text(String(i + 1), L.bx + 10 + L.numW / 2, y + h / 2 + 1, 14, row || isCur ? '#8fdcff' : 'rgba(143,220,255,0.45)', 'center', 800);
      const rL = Math.max(6, Math.min(h * 0.38, L.slotW * (isCur ? 0.36 : 0.3)));
      for (let k = 0; k < TUNING.slots; k++) {
        const p = slotC(i, k), v = row ? row.guess[k] : isCur ? S.cur[k] : undefined;
        if (v != null) cbDrawLight(ctx, p.x, p.y, rL, v);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, rL * (isCur ? 0.9 : 0.55), 0, Math.PI * 2); ctx.fillStyle = '#161b38'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke(); }
        if (isCur && v != null && !S.busy) S.buttons.push({ id: 'slot-' + k, x: p.x - L.slotW / 2, y, w: L.slotW, h });
      }
      cbDrawPegs(ctx, L.bx + L.bw - 10 - L.pegW, y + h / 2, L.pegW, row ? row.fb : [0, 0], TUNING.slots, row ? row.shown : 0);
    }
  }
  function drawPalette(t, enabled, list) {
    for (let c = 0; c < TUNING.colors; c++) {
      const r = L.lights[c], id = 'light-' + c, used = !TUNING.repeatsAllowed && S.screen === 'set' && list.includes(c);
      if (!enabled || used) { ssRR(ctx, r.x, r.y, r.w, r.h, 14); ctx.fillStyle = '#1e2430'; ctx.fill(); } // (dimmed, but solid)
      ssDrawBtn(ctx, r, '', { pressed: S.press === id, dim: !enabled || used });
      cbDrawLight(ctx, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.36, c, { alpha: !enabled || used ? 0.45 : 1 });
      if (enabled && !used) S.buttons.push({ id, ...r });
    }
    // where to act: the approved band round the six lights while the guess still needs lights
    if (enabled && list.length < TUNING.slots) { const a = L.lights[0], b = L.lights[L.lights.length - 1]; goBox(ctx, a.x - 4, a.y - 4, b.x + b.w - a.x + 8, a.h + 8, t, W); }
  }
  function wiggleOff() { return S.wiggle && S.wiggle.what === 'check' && now() - S.wiggle.t0 < 350 ? Math.sin((now() - S.wiggle.t0) / 25) * 4 : 0; }
  function drawControls(t) {
    if (S.screen !== 'play' || S.done) { drawPalette(t, false, S.cur); return; }
    if (mopsCracking()) { drawPalette(t, false, S.cur); goButton('check', L.check, WORDS.check, false, 0); return; } // Mops's turn: you watch
    const can = !S.busy;
    drawPalette(t, can && S.cur.length < TUNING.slots, S.cur);
    ctx.save(); ctx.translate(wiggleOff(), 0);
    goButton('check', L.check, WORDS.check, can && S.cur.length === TUNING.slots, S.fullAt);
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
  function drawFigures(t, only) {
    const play = S.screen === 'play';
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(play && S.cracker === -1 && !S.done ? 'think' : 'idle');
    if (play && !S.done && S.cracker === 1 && S.sMood === 'idle' && now() - S.lastInput > TUNING.fidgetAfterMs) S.sMood = 'fidget';
    for (const who of ['mops', 'squatch']) {
      if (only && only !== who) continue;
      const P = L[who], side = who === 'mops' ? -1 : 1, cracking = play && !S.done && S.cracker === side;
      // turn marker: whoever is cracking the code gets a soft blue glow; in 2 players the code maker is dimmed
      if (cracking) {
        const g = ctx.createRadialGradient(P.x, P.y - P.size * 0.45, 4, P.x, P.y - P.size * 0.45, P.size * 0.7);
        g.addColorStop(0, 'rgba(140,200,255,0.55)'); g.addColorStop(1, 'rgba(140,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - P.size * 0.45, P.size * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      const dim = play && !S.done && S.mode === 'two' && !cracking;
      let mood = who === 'mops' ? (S.bubble && now() < S.bubble.until && S.mMood === 'idle' ? 'talk' : S.mMood) : S.sMood;
      if (who === 'mops' && (L.portrait || L.short)) mood += ' right'; // on the phone he faces his bubble (upright: top left; on its side: in the right panel)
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
  function drawStart(t) {
    ctx.save(); ctx.globalAlpha = 0.35; drawLock(t, [], false); drawRows(t); ctx.restore();
    ctx.fillStyle = 'rgba(20,24,46,0.55)'; ctx.fillRect(0, 0, W, H);
    const ty = L.portrait ? Math.max(78, H * 0.09) : Math.max(40, H * 0.09); // (upright: under the SKIP row)
    text(WORDS.title, W / 2, ty, TUNING.titleFont + 2, '#ffffff', 'center', 900);
    // three snack lights under the title: what the game is about, at a glance
    const lr = 16; [0, 3, 2, 4].forEach((c, i) => cbDrawLight(ctx, W / 2 + (i - 1.5) * 42, ty + 42, lr, c));
    const ty2 = ty + 34;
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
  // a dark card in the repo's style (#1e2430, white border)
  function card(x, y, w, h) { rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
  function textLines(s, cx, y, maxW, size, color, weight) { const ls = wrap(s, maxW, size); ls.forEach((l, i) => text(l, cx, y + i * (size + 6), size, color, 'center', weight || 900)); return ls.length * (size + 6); }
  // two players: the hidden-code screens. Nothing of the board shows behind them.
  function drawHide(t) {
    ctx.fillStyle = '#151a2c'; ctx.fillRect(0, 0, W, H);
    const setter = -S.cracker, look = S.hideStep === 'look';
    const title = look ? (setter === -1 ? WORDS.mopsMakes : WORDS.squatchMakes) : (S.cracker === 1 ? WORDS.passSquatch : WORDS.passMops);
    const line = look ? (setter === -1 ? WORDS.squatchLook : WORDS.mopsLook) : WORDS.crackIt;
    const w = Math.min(W - 24, 460), figH = Math.min(190, H * 0.24, w * 0.42), bh = 60;
    ctx.font = `900 30px ${FONT}`; const tl = wrap(title, w - 48, 30).length;
    const h = 28 + tl * 36 + 10 + 30 + 20 + figH + 26 + bh + 28, x = (W - w) / 2, y = Math.max(L.skip.y + L.skip.h + 8, (H - h) / 2);
    card(x, y, w, h);
    let yy = y + 28 + 15; yy += textLines(title, W / 2, yy, w - 48, 30, '#ffffff') + 4;
    text(line, W / 2, yy + 8, 20, '#8fdcff', 'center', 800); yy += 30 + 20;
    const fy = yy + figH;
    if (look) { // the code maker thinks; the other one covers his eyes
      const sq = setter === 1;
      drawSquatch(ctx, x + w * 0.28, fy, figH, sq ? 'think' : 'facepalm');
      drawMops(ctx, x + w * 0.72, fy, figH, sq ? 'shrug' : 'think');
    } else if (S.cracker === 1) drawSquatch(ctx, W / 2, fy, figH, 'cheer');
    else drawMops(ctx, W / 2, fy, figH, 'gloat');
    goButton('ready', { x: x + 24, y: fy + 26, w: w - 48, h: bh }, WORDS.ready, true, 0);
  }
  // two players: the code maker makes the code (the other one is looking away)
  function drawSet(t) {
    const setter = -S.cracker;
    if (S.mode === 'mops') drawFigures(t); else drawFigures(t, setter === -1 ? 'mops' : 'squatch'); // (vs Mops: no secret, both stand there)
    const top = L.lock.y, cx = L.bx + L.bw / 2;
    let yy = top + 18; yy += textLines(S.mode === 'mops' ? WORDS.hideForMops : setter === -1 ? WORDS.mopsMakes : WORDS.squatchMakes, cx, yy, L.bw - 20, 26, '#ffffff');
    text(WORDS.makeCode, cx, yy + 10, 18, '#8fdcff', 'center', 800);
    // the code panel: four big windows; tap a light in it to take it out
    const ph = 96, py = Math.max(yy + 36, (yy + 36 + L.pal.y - ph) / 2), sw = Math.min(84, (L.bw - 40) / TUNING.slots), r = Math.min(30, sw * 0.38);
    rr(L.bx, py, L.bw, ph, 18); ctx.fillStyle = '#5b6584'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
    rr(L.bx + 7, py + 7, L.bw - 14, ph - 14, 13); ctx.fillStyle = '#434c6c'; ctx.fill();
    for (let k = 0; k < TUNING.slots; k++) {
      const x = cx + (k - (TUNING.slots - 1) / 2) * sw, y = py + ph / 2, v = S.setCode[k];
      ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fillStyle = '#161b38'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      if (v != null) { cbDrawLight(ctx, x, y, r, v); S.buttons.push({ id: 'slot-' + k, x: x - sw / 2, y: py, w: sw, h: ph }); }
    }
    drawPalette(t, S.setCode.length < TUNING.slots, S.setCode);
    ctx.save(); ctx.translate(wiggleOff(), 0);
    goButton('lock', L.check, WORDS.lockIt, S.setCode.length === TUNING.slots, S.fullAt);
    ctx.restore();
  }
  function drawCodeRow(cx, y, code, r) { const n = code.length, sp = r * 2.6; code.forEach((c, i) => cbDrawLight(ctx, cx + (i - (n - 1) / 2) * sp, y, r, c)); }
  // two players, after the first round: how it went, then NEXT
  function drawRound(t) {
    ctx.fillStyle = 'rgba(15,18,36,0.72)'; ctx.fillRect(0, 0, W, H);
    const w = Math.min(W - 24, 460), figH = Math.min(150, H * 0.18, w * 0.36), bh = 60;
    const h = 24 + 36 + 34 + figH + 20 + 30 + 46 + 24 + bh + 24, x = (W - w) / 2, y = Math.max(10, (H - h) / 2);
    card(x, y, w, h);
    const sq = S.cracker === 1, n = sq ? S.scores.s : S.scores.m;
    text(sq ? WORDS.squatchName : WORDS.mopsName, W / 2, y + 24 + 18, TUNING.titleFont - 4, '#ffffff', 'center', 900);
    text(n != null ? WORDS.cracked + ' ' + WORDS.inGuesses(n) : WORDS.notCracked, W / 2, y + 24 + 36 + 16, 20, '#8fdcff', 'center', 800);
    const fy = y + 24 + 36 + 34 + figH;
    if (sq) drawSquatch(ctx, W / 2, fy, figH, n != null ? 'cheer' : 'facepalm'); else drawMops(ctx, W / 2, fy, figH, n != null ? 'rear' : 'groan');
    text(WORDS.theCode, W / 2, fy + 20 + 12, 16, '#ffffff', 'center', 800);
    drawCodeRow(W / 2, fy + 20 + 30 + 18, S.code, 17);
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    ctx.save(); if (!ready) ctx.globalAlpha = 0.6;
    goButton('next', { x: x + 24, y: y + h - 24 - bh, w: w - 48, h: bh }, WORDS.next, true, 0);
    ctx.restore();
  }
  function fitLine(s, x, y, size, maxW, color) { // one line of text, made smaller (never under 14px) until it fits
    let px = size; ctx.font = `800 ${px}px ${FONT}`; while (px > 14 && ctx.measureText(s).width > maxW) { px--; ctx.font = `800 ${px}px ${FONT}`; }
    text(s, x, y, px, color, 'center', 800);
  }
  function drawEnd(t) {
    ctx.fillStyle = 'rgba(15,18,36,0.72)'; ctx.fillRect(0, 0, W, H);
    // both modes: each side cracked once, so the card shows both results. A phone on its side: the buttons in a column on the right.
    const r = S.result, wideOK = W > H && H < 560, w = wideOK ? Math.min(W - 24, 760) : Math.min(W - 24, 460), cw = wideOK ? Math.round(w * 0.58) : w;
    const bh = 58, gap = 12, infoH = 66, px = TUNING.bubbleFont;
    const say1 = S.bubble ? S.bubble.text : '', bubH = wrap(say1, cw - 32 - 44, px).length * (px + 6) + 32, top = 16 + 24 + bubH + 22; // (room for the repo bubble and its name tag)
    const figH = wideOK ? Math.max(60, Math.min(130, H - 20 - top - 52 - infoH - 16)) : Math.min(150, H * 0.19, w * 0.36);
    const h = wideOK ? Math.max(top + figH + 52 + infoH + 12, 3 * bh + 2 * gap + 40) : top + figH + 52 + infoH + 3 * bh + 2 * gap + 22;
    const x = (W - w) / 2, y = Math.max(10, (H - h) / 2 - 6);
    card(x, y, w, h);
    const ccx = x + cw / 2, mx = x + cw * 0.72, sx = x + cw * 0.26, fy = y + top + figH;
    drawSquatch(ctx, sx, fy, figH, S.sMood);
    drawMops(ctx, mx, fy, figH, S.mMood);
    // Mops's last line: the repo's bubble (ssBubble, name tag, no tail line), as on the other ship games' end cards
    if (say1) ssBubble(ctx, { text: say1, who: 'mops', head: { x0: mx - 18, y0: fy - figH * 0.92, x1: mx + 18, y1: fy - figH * 0.6 }, W, H, px, maxW: cw - 32, small: true,
      at: (bw2) => ({ x: clamp(mx - bw2 / 2, x + 16, x + cw - 16 - bw2), y: y + 16 + 24 }) });
    const title = r.winner === 1 ? (r.mode === 'two' ? WORDS.squatchWins : WORDS.youWin) : r.winner === -1 ? WORDS.mopsWins : WORDS.tie;
    text(title, ccx, fy + 30, TUNING.titleFont, '#ffffff', 'center', 900);
    const iy = fy + 52;
    const res = (n, b) => n != null ? WORDS.inGuesses(n) : r.s == null && r.m == null ? WORDS.notCrackedBest(b) : WORDS.notCracked;
    fitLine(WORDS.squatchName + ': ' + res(r.s, r.bestS), ccx, iy + 14, 18, cw - 24, '#8fdcff');
    fitLine(WORDS.mopsName + ': ' + res(r.m, r.bestM), ccx, iy + 44, 18, cw - 24, '#8fdcff');
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    const bx = wideOK ? x + cw + 4 : x + 24, bw = wideOK ? w - cw - 28 : w - 48, by0 = wideOK ? y + (h - (3 * bh + 2 * gap)) / 2 : iy + infoH + 4;
    button('again', bx, by0, bw, bh, WORDS.playAgain, '#2bc48a', { alpha: ready ? 1 : 0.6 });
    button('switch', bx, by0 + bh + gap, bw, bh, S.mode === 'two' ? WORDS.playMops : WORDS.twoPlayers, '#3478f6', { alpha: ready ? 1 : 0.6 });
    button('back', bx, by0 + 2 * (bh + gap), bw, bh, WORDS.backToShip, '#ffffff', { alpha: ready ? 1 : 0.6 });
  }
  function frame() {
    if (!alive) return;
    rafId = requestAnimationFrame(frame);
    const t = now() / 1000;
    const due = S.timers.filter(x => now() >= x.at);
    if (due.length) { S.timers = S.timers.filter(x => now() < x.at); due.forEach(x => x.fn()); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.buttons = [];
    drawBackground(t);
    if (S.screen === 'start') drawStart(t);
    else if (S.screen === 'hide') drawHide(t);
    else if (S.screen === 'set') drawSet(t);
    else {
      drawLock(t, S.code, S.done || (mopsCracking() && S.screen !== 'round')); // (Mops cracking your code: it stays open so you can watch)
      drawRows(t);
      drawControls(t);
      drawFigures(t);
      if (S.screen !== 'end') drawBubble();
      if (S.screen === 'round') drawRound(t);
      if (S.screen === 'end') drawEnd(t);
    }
    // SKIP: the repo's button (skip.js): white, top right, "SKIP · thing"; HOW TO PLAY on the start screen, "?" in the game; the rules card on top
    if (S.screen !== 'end') { ssDrawSkip(ctx, L.skip, SHIP_RULES.skip); S.buttons.push({ id: 'skip', ...L.skip }); } // (Dec 10, Brian's call: no SKIP on the end card)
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
  // small hook for automated tests (read-only use)
  const api = { stop, _S: S, _L: () => L, _slot: slotC, _row: (i) => ({ y: rowY(i), h: rowHt(i) }),
    _newGame: (mode, first) => { S.mode = mode; newGame(first || 1); }, _setCode: (c) => { S.code = c.slice(); } };
  canvas.__cb = api;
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
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY CODE BREAKER', W / 2, by + bh / 2);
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
