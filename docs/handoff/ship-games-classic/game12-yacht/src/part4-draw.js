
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
  // a dark card in the repo's style (#1e2430, white border)
  function card(x, y, w, h) { rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }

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
  // a little die picture in a row name (the number rows)
  function miniDie(x, y, s, v) { yaDrawDie(ctx, x, y, s, v); }
  // the score sheet (PROPOSED ART): a dark card, the row names on the left, then a column for Squatch and one for Mops.
  // The column whose turn it is is lit; the other is dimmed. After a roll, every open row shows (in blue) what it would score.
  function drawSheet(t) {
    const R = L.sheet, n = CATS.length, k = who(), play = S.screen === 'play';
    card(R.x, R.y, R.w, R.h);
    const live = play && S.rolled && !S.rolling && !S.busy && human();
    S.preview = live ? {} : null;
    const colH = L.hdrH + L.per * L.rowH;
    // the lit column (in each half)
    if (play) for (const Hf of L.halves) { const cx = Hf[k]; ctx.save(); rr(cx + 3, R.y + 4, Hf.w - 6, (L.split > 1 ? colH : R.h) - 8, 14); ctx.fillStyle = 'rgba(143,220,255,0.16)'; ctx.fill(); ctx.restore(); }
    // header: the round (left half), then the two names over each half (name-tag colours from the repo's bubble)
    const hy = R.y + L.hdrH / 2 + 2, rd = Math.min(ROUNDS, Math.min(S.done.s, S.done.m) + 1);
    // (split sheet: the round goes in the TOTAL row, under the left half's columns, where there is room for it)
    if (L.split === 1) text(WORDS.round(rd, ROUNDS), L.halves[0].lab + L.halves[0].labW / 2, hy, 14, '#8fdcff', 'center', 800);
    ctx.font = `800 15px ${FONT}`;
    const fits = L.halves[0].w - 6 >= Math.max(ctx.measureText(WORDS.squatchName).width, ctx.measureText(WORDS.mopsName).width) + 14;
    for (const Hf of L.halves) for (const [c, nm, fill, ink] of [['s', WORDS.squatchName, '#b5562a', '#ffffff'], ['m', WORDS.mopsName, '#2bc48a', '#1e2430']]) {
      ctx.save(); if (play && c !== k) ctx.globalAlpha = 0.45;
      const tw = Hf.w - 6;
      rr(Hf[c] + (Hf.w - tw) / 2, hy - 13, tw, 26, 10); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.stroke();
      // a narrow half: the tag shows the first letter big enough to read (S / M); wide enough: the whole name
      fitText(fits ? nm : nm.slice(0, 1), Hf[c] + Hf.w / 2, hy, 15, tw - 6, ink, 'center', 800);
      ctx.restore();
    }
    if (L.split > 1) for (let j = 1; j < L.split; j++) { const x = L.halves[j].x; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, R.y + 8); ctx.lineTo(x, R.y + colH); ctx.stroke(); }
    for (let i = 0; i < n; i++) {
      const cat = CATS[i], Hf = halfOf(i), y = rowY(i), h = L.rowH, open = S.sheet[k][cat] == null;
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Hf.x + 10, y); ctx.lineTo(Hf.x + Hf.hw - 10, y); ctx.stroke();
      const tappable = live && open;
      if (tappable && S.press === 'cat-' + cat) { rr(Hf.x + 4, y + 2, Hf.hw - 8, h - 4, 10); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill(); }
      // the row name (a die picture for the number rows)
      const face = YA.CATS[cat].face, ds = Math.min(28, h - 14), pad = L.split > 1 ? 8 : 14;
      if (face) { miniDie(Hf.lab + pad, y + (h - ds) / 2, ds, face); fitText(WORDS.cat[cat], Hf.lab + pad + 8 + ds, y + h / 2 + 1, 18, Hf.labW - pad - 10 - ds, '#ffffff', 'left', 900); }
      else fitText(WORDS.cat[cat], Hf.lab + pad, y + h / 2 + 1, 18, Hf.labW - pad - 4, '#ffffff', 'left', 900);
      for (const c of ['s', 'm']) {
        const v = S.sheet[c][cat], cx = Hf[c] + Hf.w / 2, cy = y + h / 2 + 1;
        const fresh = S.lastFill && S.lastFill.k === c && S.lastFill.cat === cat && now() - S.lastFill.at < TUNING.afterScoreMs + 400;
        if (fresh) { const a = 1 - (now() - S.lastFill.at) / (TUNING.afterScoreMs + 400); rr(Hf[c] + 4, y + 4, Hf.w - 8, h - 8, 10); ctx.fillStyle = `rgba(255,255,255,${(0.35 * a).toFixed(3)})`; ctx.fill(); }
        if (v != null) text(String(v), cx, cy, 22, v === 0 ? 'rgba(255,255,255,0.55)' : '#ffffff', 'center', 900);
        else if (live && c === k) { const p = YA.score(cat, S.dice, TUNING); S.preview[cat] = p; text(String(p), cx, cy, 19, p ? '#8fdcff' : 'rgba(143,220,255,0.5)', 'center', 800); }
        else { ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 8, cy); ctx.lineTo(cx + 8, cy); ctx.stroke(); }
      }
      if (tappable) S.buttons.push({ id: 'cat-' + cat, x: Hf.x + 4, y, w: Hf.hw - 8, h });
    }
    // totals (under the last half's two columns, so they line up with the names above them)
    const ty = R.y + colH, Hl = L.halves[L.halves.length - 1];
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(R.x + 10, ty); ctx.lineTo(R.x + R.w - 10, ty); ctx.stroke();
    text(WORDS.total, L.halves[0].lab + 14, ty + L.totH / 2, 18, '#8fdcff', 'left', 900);
    for (const c of ['s', 'm']) text(String(total(c)), Hl[c] + Hl.w / 2, ty + L.totH / 2, 22, '#ffffff', 'center', 900);
    if (L.split > 1) { const H0 = L.halves[0]; fitText(WORDS.round(rd, ROUNDS), H0.s + H0.w, ty + L.totH / 2, 14, 2 * H0.w + H0.labW * 0.4, '#8fdcff', 'center', 800); }
    // where to act: once the rolls are used up, the approved band round the open rows of whoever's turn it is (in each half)
    if (live && S.rollsLeft === 0) {
      L.halves.forEach((Hf, j) => {
        const ids = CATS.map((c, i) => S.sheet[k][c] == null && halfOf(i) === Hf ? i : -1).filter(i => i >= 0);
        if (ids.length) { const y0 = rowY(ids[0]) + 3, y1 = rowY(ids[ids.length - 1]) + L.rowH - 3; goBox(ctx, Hf[k] + 4, y0, Hf.w - 8, y1 - y0, t, W); }
      });
    }
  }
  // text squeezed to fit maxW (never under 14 px)
  function fitText(s, x, y, size, maxW, color, align, weight) {
    let px = size; ctx.font = `${weight || 800} ${px}px ${FONT}`;
    while (px > 14 && ctx.measureText(s).width > maxW) { px--; ctx.font = `${weight || 800} ${px}px ${FONT}`; }
    text(s, x, y, px, color, align, weight);
  }
  // the dice tray (PROPOSED ART): a purple snack tray; kept dice sit on blue plates with KEEP under them
  function drawTray(t) {
    const R = L.tray, play = S.screen === 'play';
    rr(R.x, R.y, R.w, R.h, 18); ctx.fillStyle = '#4b3b8f'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
    rr(R.x + 6, R.y + 6, R.w - 12, R.h - 12, 13); ctx.fillStyle = '#3e3178'; ctx.fill();
    const rolling = S.rolling && play, canTap = play && human() && !S.busy && S.rolled && !rolling && S.rollsLeft > 0;
    for (let i = 0; i < 5; i++) {
      const d = L.dice[i], held = S.held[i] && S.rolled && !rolling ? true : S.held[i] && rolling && !S.tumble[i];
      let v = S.dice[i], rot = 0, dy = held ? -5 : 0, dx = 0;
      if (rolling && S.tumble && S.tumble[i]) { // tumbling: faces flick, the die wobbles and hops
        const e = (now() - S.rolling) / TUNING.rollMs, f = Math.floor((now() - S.rolling) / 70 + i * 3);
        v = 1 + ((f * 7 + i * 5) % 6); rot = Math.sin(e * 18 + i) * 0.35 * (1 - e); dy = -Math.abs(Math.sin(e * Math.PI * 3 + i)) * 10 * (1 - e); dx = Math.sin(e * 11 + i * 2) * 4 * (1 - e);
      }
      yaDrawDie(ctx, d.x + dx, d.y + dy, d.w, v, { held, rot });
      if (held) text(WORDS.keep, d.x + d.w / 2, d.y + d.h + 17, 14, '#8fdcff', 'center', 900);
      if (canTap) S.buttons.push({ id: 'die-' + i, x: d.x - 4, y: d.y - 6, w: d.w + 8, h: Math.max(44, R.y + R.h - d.y + 2) });
    }
    if (play && !S.rolled && !rolling) { // before the first roll: whose turn it is, over the empty spots
      rr(R.x + R.w / 2 - 110, R.y + R.h / 2 - 18, 220, 36, 18); ctx.fillStyle = 'rgba(30,36,48,0.85)'; ctx.fill();
      text(S.turn === 1 ? WORDS.squatchTurn : WORDS.mopsTurn, R.x + R.w / 2, R.y + R.h / 2 + 1, 17, '#ffffff', 'center', 900);
    }
  }
  function drawControls(t) {
    const play = S.screen === 'play';
    const can = play && human() && !S.busy && !S.rolling && S.rollsLeft > 0 && !(S.rolled && S.held.every(Boolean));
    goButton('roll', L.roll, WORDS.roll, can, !S.rolled ? S.readyAt : 0);
    // rolls left: three little dice-dots under ROLL (filled = a roll left). Pictures only.
    const n = TUNING.rollsPerTurn, r = 7, cy = L.roll.y + L.roll.h + 15, cx0 = L.roll.x + L.roll.w / 2 - (n - 1) * 11;
    for (let i = 0; i < n; i++) {
      ctx.beginPath(); ctx.arc(cx0 + i * 22, cy, r, 0, Math.PI * 2);
      if (play && i < S.rollsLeft) { ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke(); }
      else { ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke(); }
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
  function drawFigure(who_, P, mood, dim) {
    ctx.save();
    if (dim) {
      ctx.globalAlpha = 0.5;
      const w = P.size * 1.5, h = P.size * 1.35, foot = P.size * 0.12;
      const oc = dimCanvas[who_] || (dimCanvas[who_] = document.createElement('canvas'));
      const pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr);
      if (oc.width !== pw || oc.height !== ph) { oc.width = pw; oc.height = ph; }
      const o = oc.getContext('2d');
      o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, pw, ph); o.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (who_ === 'mops') drawMops(o, w / 2, h - foot, P.size, mood); else drawSquatch(o, w / 2, h - foot, P.size, mood);
      ctx.drawImage(oc, P.x - w / 2, P.y - h + foot, w, h);
    } else if (who_ === 'mops') drawMops(ctx, P.x, P.y, P.size, mood);
    else drawSquatch(ctx, P.x, P.y, P.size, mood);
    ctx.restore();
  }
  function drawFigures(t) {
    const play = S.screen === 'play';
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(play && S.turn === -1 && S.mode === 'mops' ? 'think' : 'idle');
    if (play && S.turn === 1 && !S.busy && S.sMood === 'idle' && now() - S.lastInput > TUNING.fidgetAfterMs) S.sMood = 'fidget';
    for (const w_ of ['mops', 'squatch']) {
      const P = L[w_], side = w_ === 'mops' ? -1 : 1, turn = play && S.turn === side;
      // turn marker: whoever's turn it is gets a soft blue glow; the other one is dimmed
      if (turn) {
        const g = ctx.createRadialGradient(P.x, P.y - P.size * 0.45, 4, P.x, P.y - P.size * 0.45, P.size * 0.7);
        g.addColorStop(0, 'rgba(140,200,255,0.55)'); g.addColorStop(1, 'rgba(140,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - P.size * 0.45, P.size * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      const dim = play && !turn;
      let mood = w_ === 'mops' ? (S.bubble && now() < S.bubble.until && S.mMood === 'idle' ? 'talk' : S.mMood) : S.sMood;
      if (w_ === 'mops' && (L.portrait || L.short)) mood += ' right'; // on the phone he stands top left, facing his bubble and the sheet
      drawFigure(w_, P, mood, dim);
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
    const ty = L.portrait ? Math.max(78, H * 0.09) : Math.max(40, H * 0.09); // (upright: under the SKIP row)
    text(WORDS.title, W / 2, ty, TUNING.titleFont + 2, '#ffffff', 'center', 900);
    // five snack dice under the title: what the game is about, at a glance
    const ds = 30; [6, 6, 6, 2, 5].forEach((v, i) => yaDrawDie(ctx, W / 2 + (i - 2.5) * (ds + 8) + 4, ty + 26, ds, v, { held: i < 3 }));
    const ty2 = ty + 44;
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
    const r = S.result, px = TUNING.bubbleFont, say1 = S.bubble ? S.bubble.text : '', bh = 58, gap = 12, infoH = 44;
    // a short, wide screen (a phone on its side, 844x390): the buttons go in a column on the right so the whole card fits
    const wideOK = W > H && H < 560, w = wideOK ? Math.min(W - 24, 760) : Math.min(W - 24, 460), cw = wideOK ? Math.round(w * 0.58) : w;
    const nl = wrap(say1, cw - 32 - 44, px).length, bubH = nl * (px + 6) + 32; // the repo's bubble (ssBubble), name tag 24 above it
    const top = 16 + 24 + bubH + 22;
    const figH = wideOK ? Math.max(70, Math.min(120, H - 20 - top - 56 - infoH - 24)) : Math.min(160, H * 0.2, w * 0.38);
    const h = wideOK ? Math.max(top + figH + 56 + infoH + 24, 3 * bh + 2 * gap + 40) : top + figH + 56 + infoH + 3 * bh + 2 * gap + 24;
    const x = (W - w) / 2, y = Math.max(10, (H - h) / 2 - 10), ccx = x + cw / 2;
    card(x, y, w, h);
    const mx = x + cw * 0.72, sx = x + cw * 0.24, fy = y + top + figH;
    drawSquatch(ctx, sx, fy, figH, S.sMood);
    drawMops(ctx, mx, fy, figH, S.mMood);
    if (say1) ssBubble(ctx, { text: say1, who: 'mops', head: { x0: mx - 18, y0: fy - figH * 0.92, x1: mx + 18, y1: fy - figH * 0.6 }, W, H, px, maxW: cw - 32, small: true,
      at: (bw2) => ({ x: clamp(mx - bw2 / 2, x + 16, x + cw - 16 - bw2), y: y + 16 + 24 }) });
    const title = r.winner === 1 ? (r.mode === 'two' ? WORDS.squatchWins : WORDS.youWin) : r.winner === -1 ? WORDS.mopsWins : WORDS.tie;
    text(title, ccx, fy + 32, TUNING.titleFont, '#ffffff', 'center', 900);
    // the two totals
    text(WORDS.squatchName + ' ' + r.s, x + cw * 0.27, fy + 64 + 10, 20, '#8fdcff', 'center', 900);
    text(WORDS.mopsName + ' ' + r.m, x + cw * 0.73, fy + 64 + 10, 20, '#8fdcff', 'center', 900);
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    const bx = wideOK ? x + cw + 4 : x + 24, bw = wideOK ? w - cw - 28 : w - 48;
    const by0 = wideOK ? y + (h - (3 * bh + 2 * gap)) / 2 : fy + 56 + infoH;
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
    if (!alive) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.buttons = [];
    drawBackground(t);
    if (S.screen === 'start') drawStart(t);
    else {
      drawSheet(t);
      drawTray(t);
      drawControls(t);
      drawFigures(t);
      if (S.screen !== 'end') drawBubble();
      if (S.screen === 'end') { S.buttons = []; drawEnd(); }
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
  // small hook for automated tests (read-only use, plus a way to load the dice for a test)
  const api = { stop, _S: S, _L: () => L, _cats: CATS, _rounds: ROUNDS, _total: total,
    _newGame: (mode, first) => { S.mode = mode; newGame(first || 1); }, _setRng: (f) => { rng = f; } };
  canvas.__ya = api;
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
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY YACHT', W / 2, by + bh / 2);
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
