
  /* ---------- drawing ---------- */
  // PROPOSED ART: the cargo hold (no approved art yet): dark steel wall panels with rivets, a deck strip at the bottom
  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#232a48'); g.addColorStop(1, '#1b2038');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const pw = Math.max(90, Math.min(160, W / 5));
    ctx.strokeStyle = 'rgba(10,14,30,0.55)'; ctx.lineWidth = 3;
    for (let x = pw; x < W; x += pw) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
    for (let x = pw + 3; x < W; x += pw) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let x = pw; x < W; x += pw) for (let y = 30; y < H; y += 120) { ctx.beginPath(); ctx.arc(x - 9, y, 2.4, 0, Math.PI * 2); ctx.arc(x + 12, y, 2.4, 0, Math.PI * 2); ctx.fill(); }
    const fy = H - Math.min(56, H * 0.065);
    ctx.fillStyle = '#2f3758'; ctx.fillRect(0, fy, W, H);
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  }
  // a snack crate: wooden planks, steel corners, a pink snack-cake sticker (PROPOSED ART)
  function drawCrate(cr, G, o) {
    o = o || {};
    const c = G.cell, ins = Math.max(2, c * 0.08);
    let x = G.x + cr.c * c + ins, y = G.y + cr.r * c + ins;
    const w = (cr.dir === 'h' ? cr.len : 1) * c - 2 * ins, h = (cr.dir === 'v' ? cr.len : 1) * c - 2 * ins;
    if (o.wig) x += o.wig;
    if (o.lift) y -= o.lift;
    const lw = Math.max(2, c * 0.07), rad = Math.max(3, c * 0.14);
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.lift) { rr(x + 2, y + o.lift + 3, w, h, rad); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); }
    rr(x, y, w, h, rad); ctx.fillStyle = o.dark ? '#6e4a36' : '#b8642e'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = o.dark ? '#4e3426' : '#8a4520'; ctx.lineWidth = Math.max(1.5, c * 0.045);
    const along = cr.dir === 'h';
    for (const f of [1 / 3, 2 / 3]) { ctx.beginPath(); if (along) { ctx.moveTo(x, y + h * f); ctx.lineTo(x + w, y + h * f); } else { ctx.moveTo(x + w * f, y); ctx.lineTo(x + w * f, y + h); } ctx.stroke(); }
    for (let i = 1; i < cr.len; i++) { ctx.beginPath(); if (along) { ctx.moveTo(x + i * c - ins, y); ctx.lineTo(x + i * c - ins, y + h); } else { ctx.moveTo(x, y + i * c - ins); ctx.lineTo(x + w, y + i * c - ins); } ctx.lineWidth = Math.max(2, c * 0.06); ctx.stroke(); }
    ctx.restore();
    rr(x, y, w, h, rad); ctx.lineWidth = lw; ctx.strokeStyle = OL; ctx.stroke();
    if (c >= 26) {
      const s = c * 0.16; ctx.fillStyle = '#9aa6bd';
      for (const [cx, cy] of [[x + s * 0.9, y + s * 0.9], [x + w - s * 0.9, y + s * 0.9], [x + s * 0.9, y + h - s * 0.9], [x + w - s * 0.9, y + h - s * 0.9]]) { ctx.beginPath(); ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2); ctx.fill(); }
      const mx = x + w / 2, my = y + h / 2, cs = c * 0.2; // the sticker: a little pink snack cake
      rr(mx - cs * 1.15, my - cs * 0.75, cs * 2.3, cs * 1.5, cs * 0.5); ctx.fillStyle = o.dark ? '#a8607e' : '#ff7aa8'; ctx.fill(); ctx.lineWidth = Math.max(1.5, lw * 0.7); ctx.strokeStyle = OL; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx - cs * 0.8, my); for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(mx - cs * 0.8 + (i - 0.5) * cs * 0.4, my + (i % 2 ? -cs * 0.35 : cs * 0.35), mx - cs * 0.8 + i * cs * 0.4, my);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, c * 0.04); ctx.stroke();
    }
    if (o.picked) { rr(x - 3, y - 3, w + 6, h + 6, rad + 3); ctx.lineWidth = Math.max(3, c * 0.08); ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    ctx.restore();
  }
  function drawHit(cx, cy, c, age) {
    const s = age < 260 ? 0.4 + 0.6 * Math.sin((age / 260) * Math.PI / 2) * 1.15 : 1;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, r = i % 2 ? c * 0.2 : c * 0.43; ctx.lineTo(r * Math.cos(a), r * Math.sin(a)); } ctx.closePath();
    ctx.fillStyle = '#e5533d'; ctx.fill(); ctx.lineWidth = Math.max(1.5, c * 0.05); ctx.strokeStyle = OL; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, c * 0.1, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
  }
  function drawMiss(cx, cy, c, age) {
    const s = age < 220 ? 0.5 + 0.5 * (age / 220) : 1;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    ctx.beginPath(); ctx.arc(0, 0, c * 0.16, 0, Math.PI * 2); ctx.fillStyle = '#8a9bbd'; ctx.fill(); ctx.lineWidth = Math.max(1.5, c * 0.05); ctx.strokeStyle = OL; ctx.stroke();
    if (age < 500) { ctx.globalAlpha = 1 - age / 500; ctx.beginPath(); ctx.arc(0, 0, c * (0.2 + 0.25 * age / 500), 0, Math.PI * 2); ctx.strokeStyle = '#c9d6ea'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
  // a hold: the steel frame, the floor squares, crates (when they may be seen), hits and misses
  function drawHold(g, side, t) {
    const G = L[g], c = G.cell, sz = N * c, b = S.boards[side];
    const fr = g === 'big' ? Math.max(5, c * 0.12) : 4;
    rr(G.x - fr, G.y - fr, sz + 2 * fr, sz + 2 * fr, g === 'big' ? 12 : 8); ctx.fillStyle = '#59657d'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
    for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { ctx.fillStyle = (r + q) % 2 ? '#43507b' : '#3c4870'; ctx.fillRect(G.x + q * c, G.y + r * c, c, c); }
    ctx.strokeStyle = 'rgba(20,24,46,0.7)'; ctx.lineWidth = g === 'big' ? 1.5 : 1;
    for (let i = 1; i < N; i++) { ctx.beginPath(); ctx.moveTo(G.x + i * c, G.y); ctx.lineTo(G.x + i * c, G.y + sz); ctx.moveTo(G.x, G.y + i * c); ctx.lineTo(G.x + sz, G.y + i * c); ctx.stroke(); }
    if (g === 'big') { ctx.fillStyle = '#9aa6bd'; for (const [x, y] of [[G.x - fr / 2, G.y - fr / 2], [G.x + sz + fr / 2, G.y - fr / 2], [G.x - fr / 2, G.y + sz + fr / 2], [G.x + sz + fr / 2, G.y + sz + fr / 2]]) { ctx.beginPath(); ctx.arc(x, y, Math.max(2, fr * 0.3), 0, Math.PI * 2); ctx.fill(); } }
    if (S.screen === 'place' && side === S.placing) { // hiding: your crates, the picked one lifted with a white edge
      const lay = S.layouts[side];
      lay.forEach((cr, i) => { if (i !== S.sel) drawCrate(cr, G, { wig: wigFor(i) }); });
      if (S.sel !== null && lay[S.sel]) drawCrate(lay[S.sel], G, { lift: 4, picked: true, wig: wigFor(S.sel) });
      return;
    }
    if (!b) return;
    const mine = g === 'own', reveal = S.screen === 'over' || S.screen === 'end';
    b.layout.forEach((cr, i) => {
      if (mine || reveal || b.sunk[i]) drawCrate(cr, G, { dark: b.sunk[i], alpha: !mine && !b.sunk[i] ? 0.9 : 1 });
    });
    for (let k = 0; k < N * N; k++) if (b.shot[k]) {
      const cr = cellRect(g, k), age = now() - (S.marks[side + ':' + k] || 0);
      if (b.shot[k] === 2) drawHit(cr.x + c / 2, cr.y + c / 2, c, age); else drawMiss(cr.x + c / 2, cr.y + c / 2, c, age);
    }
    if (S.lastShot && S.lastShot.board === side) { const cr = cellRect(g, S.lastShot.k); rr(cr.x + 1.5, cr.y + 1.5, c - 3, c - 3, 4); ctx.lineWidth = g === 'big' ? 3 : 2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    if (S.wiggle && S.wiggle.k !== undefined && g === 'big' && now() - S.wiggle.t0 < 300) { const cr = cellRect(g, S.wiggle.k); rr(cr.x + 2, cr.y + 2, c - 4, c - 4, 4); ctx.lineWidth = 3; ctx.strokeStyle = '#e5533d'; ctx.stroke(); }
  }
  function wigFor(i) { const w = S.wiggle; if (!w || now() - w.t0 > 350 || !(w.all || w.crate === i)) return 0; return Math.sin((now() - w.t0) / 25) * 3; }
  // the crates still hidden in a hold, as little pictures (sunk ones dim and crossed out)
  function drawTally(side, xr, cy, unit) {
    const b = S.boards[side]; if (!b) return;
    let x = xr;
    for (let i = b.layout.length - 1; i >= 0; i--) {
      const w = b.layout[i].len * unit, h = Math.max(10, unit * 1.4); x -= w;
      ctx.save(); if (b.sunk[i]) ctx.globalAlpha = 0.35;
      rr(x, cy - h / 2, w, h, 3); ctx.fillStyle = '#b8642e'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
      ctx.restore();
      if (b.sunk[i]) { ctx.beginPath(); ctx.moveTo(x - 2, cy + h / 2 + 2); ctx.lineTo(x + w + 2, cy - h / 2 - 2); ctx.lineWidth = 3; ctx.strokeStyle = '#e5533d'; ctx.stroke(); }
      x -= 6;
    }
  }
  function holdName(side) { return side === 1 ? WORDS.holdSquatch : WORDS.holdMops; }
  function drawHolds(t) {
    const G = L.big, sz = N * G.cell, lf = TUNING.labelFont;
    if (S.screen === 'place') {
      drawHold('big', S.placing, t);
      text(WORDS.hideTitle, G.x, G.y - (L.labelDy || 24), lf + 2, '#ffffff', 'left', 900);
      const P = L.place;
      if (L.portrait) { const ls = wrap(WORDS.hideHint, W - 24, lf); ls.forEach((l, i) => text(l, W / 2, P.hintY + i * (lf + 6), lf, '#8fdcff', 'center', 700)); }
      else { const ls = wrap(WORDS.hideHint, P.shuffle.w, lf); ls.forEach((l, i) => text(l, P.shuffle.x, P.hintY + i * (lf + 6), lf, '#8fdcff', 'left', 700)); }
      button('shuffle', P.shuffle.x, P.shuffle.y, P.shuffle.w, P.shuffle.h, WORDS.shuffle, '#ffffff');
      button('ready', P.ready.x, P.ready.y, P.ready.w, P.ready.h, WORDS.ready, '#2bc48a', { pulse: pulseT() });
      return;
    }
    const tgt = -S.viewer;
    drawHold('big', tgt, t);
    drawHold('own', S.viewer, t);
    text(holdName(tgt), G.x, G.y - (L.labelDy || 24), lf + 2, '#ffffff', 'left', 900);
    drawTally(tgt, G.x + sz, G.y - (L.labelDy || 24), L.portrait ? 7 : 9);
    text(WORDS.holdYours, L.own.x, L.own.y - 16, lf, '#ffffff', 'left', 900);
    // your turn to tap: the big hold is where to act (the approved yellow band round it)
    if (S.screen === 'play' && isHuman(S.turn) && !S.busy && !S.shotDone && !S.anims.length && !RULES.open) {
      goBox(ctx, G.x, G.y, sz, sz, t, W); // (on the hold's steel rim, hugging its squares)
    }
    // the scanner dropping onto a square (white, never yellow)
    for (const a of S.anims) if (a.kind === 'drop') {
      const g = gridOf(a.board); if (!g) continue;
      const cr = cellRect(g, a.k), k = Math.min(1, (now() - a.t0) / a.dur), c = L[g].cell, rad = c * (1.3 - 0.95 * k);
      ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = g === 'big' ? 3 : 2;
      ctx.beginPath(); ctx.arc(cr.x + c / 2, cr.y + c / 2, rad, 0, Math.PI * 2); ctx.stroke();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(cr.x + c / 2 + dx * rad * 0.6, cr.y + c / 2 + dy * rad * 0.6); ctx.lineTo(cr.x + c / 2 + dx * rad * 1.25, cr.y + c / 2 + dy * rad * 1.25); ctx.stroke(); }
      ctx.restore();
    }
    if (S.screen === 'play' && S.shotDone) button('done', L.act.x, L.act.y, L.act.w, L.act.h, WORDS.done, '#2bc48a', { pulse: pulseT() });
  }
  function drawLabels() { // "HIT!", "MISS", "CRATE SUNK!" float up from the square, then fade
    S.labels = S.labels.filter(l => now() - l.t0 < TUNING.labelMs);
    for (const l of S.labels) {
      const k = (now() - l.t0) / TUNING.labelMs, px = l.kind === 'sunk' ? 22 : l.small ? 16 : 20;
      ctx.save(); ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      ctx.font = `900 ${px}px ${FONT}`; const w = ctx.measureText(l.text).width + 24, h = px + 14;
      const x = clamp(l.x - w / 2, 6, W - w - 6), y = clamp(l.y - h - 6 - k * 22, 56, H - h - 6);
      const fill = l.kind === 'miss' ? '#ffffff' : '#e5533d', ink = l.kind === 'miss' ? OL : '#ffffff';
      rr(x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      text(l.text, x + w / 2, y + h / 2 + 1, px, ink, 'center', 900);
      ctx.restore();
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
    const live = S.screen === 'play' || S.screen === 'place';
    const who1 = S.screen === 'place' ? S.placing : S.turn;
    const sActive = !live || who1 === 1, mActive = !live || who1 === -1;
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(S.screen === 'play' && S.turn === -1 && !isHuman(-1) ? 'think' : 'idle');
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
      if (who === 'mops' && L.portrait) mood += ' right'; // (upright: he faces the holds and his bubble)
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
    { const G = L.big, c = G.cell; rr(G.x - 6, G.y - 6, N * c + 12, N * c + 12, 12); ctx.fillStyle = '#59657d'; ctx.fill();
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { ctx.fillStyle = (r + q) % 2 ? '#43507b' : '#3c4870'; ctx.fillRect(G.x + q * c, G.y + r * c, c, c); }
      S.layouts[1].forEach(cr => drawCrate(cr, G)); }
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
  // pass the device: covers both holds completely, so nobody sees the other side's crates
  function drawPass() {
    const p = S.pass, w = Math.min(W - 24, 460), fig = Math.min(200, H * 0.26), bh = 60;
    const h = 24 + fig + 20 + 44 + 2 * 30 + 24 + bh + 26;
    const x = (W - w) / 2, y = Math.max(60, (H - h) / 2);
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    const fy = y + 24 + fig;
    if (p.who === 1) drawSquatch(ctx, W / 2, fy, fig, 'happy'); else drawMops(ctx, W / 2, fy, fig, 'talk');
    text(p.who === 1 ? WORDS.passToSquatch : WORDS.passToMops, W / 2, fy + 20 + 22, W < 420 ? 26 : 30, '#ffffff', 'center', 900);
    text(p.kind === 'place' ? WORDS.passHide : WORDS.passShoot, W / 2, fy + 64 + 15, 18, '#8fdcff', 'center', 700);
    text(WORDS.noPeeking, W / 2, fy + 94 + 15, 18, '#8fdcff', 'center', 700);
    const bw = Math.min(w - 48, 300);
    button('imready', W / 2 - bw / 2, y + h - 26 - bh, bw, bh, WORDS.imReady, '#2bc48a', { pulse: pulseT() });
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
    const title = r.winner === 1 ? (r.mode === 'two' ? WORDS.squatchWins : WORDS.youWin) : WORDS.mopsWins;
    text(title, ccx, fy + 32, TUNING.titleFont, '#ffffff', 'center', 900);
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    const bx = wideOK ? x + cw + 4 : x + 24, bw = wideOK ? w - cw - 28 : w - 48, by0 = wideOK ? y + (h - (3 * bh + 2 * gap)) / 2 : fy + 64; // (a phone on its side: the buttons in a column on the right)
    button('again', bx, by0, bw, bh, WORDS.playAgain, '#2bc48a', { alpha: ready ? 1 : 0.6 });
    button('switch', bx, by0 + bh + gap, bw, bh, S.mode === 'two' ? WORDS.playMops : WORDS.twoPlayers, '#3478f6', { alpha: ready ? 1 : 0.6 });
    button('back', bx, by0 + 2 * (bh + gap), bw, bh, WORDS.backToShip, '#ffffff', { alpha: ready ? 1 : 0.6 });
  }
  function stepAnims() {
    for (const a of S.anims.slice()) if (now() - a.t0 >= a.dur) { S.anims.splice(S.anims.indexOf(a), 1); a.done && a.done(); }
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
    else if (S.screen === 'pass') drawPass();
    else {
      drawHolds(t);
      drawFigures();
      drawLabels();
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
  // small hook for automated tests (read-only use)
  const api = { stop, _S: S, _L: () => L, _HS: HS,
    _cell: (g, k) => { const r = cellRect(g, k); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; },
    _crateAt: (k) => crateAt(S.layouts[S.placing], k) };
  canvas.__hs = api;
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
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY HIDE THE SNACKS', W / 2, by + bh / 2);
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
