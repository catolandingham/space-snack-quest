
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
  // a piece: Squatch's are brown with a paw print, Mops's white with a little horn mark (seen from above)
  function drawPiece(x, y, side, r, extra) {
    extra = extra || {};
    const sq = side === 1;
    const base = sq ? '#7a4a2a' : '#ffffff', rim = sq ? '#5a3418' : '#c9d2de', mark = sq ? '#f5c49a' : '#b08a62';
    ctx.save();
    ctx.translate(x, y);
    if (extra.scale) ctx.scale(extra.scale, extra.scale);
    ctx.lineWidth = Math.max(2, r * 0.13); ctx.strokeStyle = OL;
    ctx.beginPath(); ctx.arc(0, r * 0.1, r, 0, Math.PI * 2); ctx.fillStyle = rim; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = base; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.strokeStyle = rim; ctx.stroke();
    if (sq) {
      ctx.fillStyle = mark;
      ctx.beginPath(); ctx.ellipse(0, r * 0.12, r * 0.26, r * 0.21, 0, 0, Math.PI * 2); ctx.fill();
      for (const [tx, ty] of [[-0.3, -0.18], [-0.1, -0.33], [0.1, -0.33], [0.3, -0.18]]) { ctx.beginPath(); ctx.arc(tx * r, ty * r, r * 0.09, 0, Math.PI * 2); ctx.fill(); }
    } else {
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.1, r * 0.2);
        ctx.quadraticCurveTo(s * r * 0.08, -r * 0.35, s * r * 0.42, -r * 0.2);
        ctx.strokeStyle = OL; ctx.lineWidth = r * 0.2; ctx.stroke();
        ctx.strokeStyle = mark; ctx.lineWidth = r * 0.11; ctx.stroke();
      }
    }
    ctx.restore();
  }
  function countBadge(x, y, n, r) {
    const br = Math.max(12, r * 0.62);
    ctx.beginPath(); ctx.arc(x, y, br, 0, Math.PI * 2); ctx.fillStyle = OL; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(String(n), x, y + 1, Math.max(14, br * 1.05), '#ffffff', 'center', 900);
  }
  function triangle(g, color) {
    const inset = 2, tip = g.baseX + g.dir * g.w * 0.97;
    ctx.beginPath();
    ctx.moveTo(g.baseX, g.y + inset); ctx.lineTo(tip, g.cy); ctx.lineTo(g.baseX, g.y + g.h - inset); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.stroke();
  }
  function trayBox(r, side, n, label) {
    rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = '#26305c'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
    // home pieces stand on their edge, side by side
    const tot = BG.total(side === 1 ? S.pos.s : S.pos.m), sw = (r.w - 14) / Math.max(15, tot), sh = r.h - 14;
    for (let i = 0; i < n; i++) {
      const x = side === 1 ? r.x + r.w - 7 - (i + 1) * sw : r.x + 7 + i * sw;
      rr(x + 0.5, r.y + 7, sw - 1, sh, 3); ctx.fillStyle = side === 1 ? '#7a4a2a' : '#ffffff'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
    }
  }
  function drawBoard(t) {
    const { bx, by, bw, bh, fr } = L;
    rr(bx - 4, by - 4, bw + 8, bh + 8, 14); ctx.fillStyle = '#4b3b8f'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
    ctx.fillStyle = '#2c3566'; ctx.fillRect(bx + fr, by + fr, bw - 2 * fr, bh - 2 * fr);
    for (let sp = 1; sp <= 24; sp++) {
      const g = pointGeo(sp);
      const row = (g.y - (g.y < L.barY ? L.by + L.fr : L.barY + L.barH)) / L.ph;
      triangle(g, (Math.round(row) + (g.col === 'L' ? 0 : 1)) % 2 ? '#e8735c' : '#3fb6a8');
    }
    // the bar across the middle
    ctx.fillStyle = '#4b3b8f'; ctx.fillRect(bx + fr, L.barY, bw - 2 * fr, L.barH);
    ctx.lineWidth = 3; ctx.strokeStyle = OL;
    ctx.beginPath(); ctx.moveTo(bx + fr, L.barY); ctx.lineTo(bx + bw - fr, L.barY); ctx.moveTo(bx + fr, L.barY + L.barH); ctx.lineTo(bx + bw - fr, L.barY + L.barH); ctx.stroke();
    rr(L.diceR.x + 4, L.diceR.y + 4, L.diceR.w - 8, L.diceR.h - 8, 10); ctx.fillStyle = '#3a2f78'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.strokeRect(bx + fr, by + fr, bw - 2 * fr, bh - 2 * fr);
    ctx.beginPath(); ctx.moveTo(L.cx, by + fr); ctx.lineTo(L.cx, L.barY); ctx.moveTo(L.cx, L.barY + L.barH); ctx.lineTo(L.cx, by + bh - fr); ctx.lineWidth = 3; ctx.stroke();
    trayBox(L.trayM, -1, S.view.m[0]);
    trayBox(L.trayS, 1, S.view.s[0]);
  }
  function drawPieces(t) {
    const human = S.screen === 'play' && isHuman(S.turn) && S.phase === 'move' && !S.busy && !S.anims.length;
    const mv = human ? movable() : [];
    const tg = human ? targets() : [];
    const spots = [];
    for (let sp = 1; sp <= 24; sp++) spots.push('p' + sp);
    spots.push('barS', 'barM');
    for (const spot of spots) {
      let side = 0, n = 0;
      if (spot === 'barS') { side = 1; n = S.view.s[25]; }
      else if (spot === 'barM') { side = -1; n = S.view.m[25]; }
      else { const sp = +spot.slice(1); if (S.view.s[sp]) { side = 1; n = S.view.s[sp]; } else if (S.view.m[25 - sp]) { side = -1; n = S.view.m[25 - sp]; } }
      if (!n) continue;
      const k = side === S.turn ? kFromSpot(side, spot) : null;
      const canMove = k !== null && mv.includes(k), picked = human && k !== null && S.sel === k;
      let wig = 0;
      if (S.wiggle && S.wiggle.spot === spot && now() - S.wiggle.t0 < 350) wig = Math.sin((now() - S.wiggle.t0) / 25) * L.d * 0.08;
      for (let i = 0; i < n; i++) {
        const p = stackXY(spot, i, n), top = i === n - 1;
        if (top && canMove && !picked) { // can move: green ring round the top piece
          ctx.beginPath(); ctx.arc(p.x + wig, p.y, p.r + 5 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
          ctx.lineWidth = 4; ctx.strokeStyle = '#2bc48a'; ctx.stroke();
        }
        if (top && picked) {
          ctx.beginPath(); ctx.arc(p.x, p.y - 3, p.r + 6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
          ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        }
        drawPiece(p.x + wig, p.y - (top && picked ? 3 : 0), side, p.r, { scale: top && picked ? 1.08 : 1 });
      }
      if (n > 5) { const p = stackXY(spot, n - 1, n); countBadge(p.x, p.y, n, p.r); }
    }
    // "go here": the approved yellow line round each spot the picked piece can go to
    for (const o of tg) {
      if (o.spot === 'offS' || o.spot === 'offM') { goRect(o.spot === 'offS' ? L.trayS : L.trayM, t); continue; }
      const g = pointGeo(+o.spot.slice(1)), tip = g.baseX + g.dir * g.w * 0.97;
      const pts = [[g.baseX, g.y + 2], [g.baseX, g.y + g.h - 2], [tip, g.cy]];
      const sp = +o.spot.slice(1), n = S.view.s[sp] || S.view.m[25 - sp] || 0;
      for (let i = 0; i < n; i++) { const p = stackXY(o.spot, i, n); for (let a = 0; a < 8; a++) pts.push([p.x + p.r * Math.cos(a * Math.PI / 4), p.y + p.r * Math.sin(a * Math.PI / 4)]); }
      goShape(pts, t);
    }
    // moving pieces
    for (const a of S.anims) {
      const k = Math.min(1, (now() - a.t0) / a.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      drawPiece(a.x0 + (a.x1 - a.x0) * e, a.y0 + (a.y1 - a.y0) * e - Math.sin(k * Math.PI) * a.lift, a.side, L.d / 2, { scale: 1 + Math.sin(k * Math.PI) * 0.15 });
    }
  }
  function die(x, y, s, v, used, rot) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.globalAlpha = used ? 0.4 : 1;
    rr(-s / 2, -s / 2 + 3, s, s, s * 0.2); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    rr(-s / 2, -s / 2, s, s, s * 0.2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
    ctx.fillStyle = OL;
    for (const [px, py] of P) { ctx.beginPath(); ctx.arc(px * s * 0.26, py * s * 0.26, s * 0.09, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawDice(t) {
    const R = L.diceR, cy = R.y + R.h / 2;
    let list = S.dice;
    if (S.rolling) {
      const k = (now() - S.rolling.t0) / TUNING.rollMs, f = Math.floor(now() / 70);
      list = [{ v: 1 + (f * 7 + 3) % 6 }, { v: 1 + (f * 5 + 1) % 6 }];
      const s = Math.min(R.h - 12, (R.w - 24) / 2);
      list.forEach((d, i) => die(R.x + R.w / 2 + (i ? 1 : -1) * (s * 0.62) + Math.sin(f * 2.3 + i) * 3, cy - Math.abs(Math.sin(k * Math.PI * 3)) * 5, s, d.v, false, Math.sin(f * 1.7 + i * 2) * 0.5));
      return;
    }
    const n = list.length, gap = 6;
    const s = Math.min(R.h - 12, (R.w - 16 - gap * (n - 1)) / n);
    const tw = n * s + (n - 1) * gap, x0 = R.x + (R.w - tw) / 2 + s / 2;
    let wig = 0;
    if (S.wiggle && S.wiggle.spot === 'dice' && now() - S.wiggle.t0 < 350) wig = Math.sin((now() - S.wiggle.t0) / 25) * 3;
    list.forEach((d, i) => die(x0 + i * (s + gap) + wig, cy, s, d.v, d.used, 0));
    // time to roll (or to pass): the dice are where to act
    const act = S.screen === 'play' && isHuman(S.turn) && !S.busy && !S.anims.length && (S.phase === 'roll' || S.phase === 'nomove');
    if (act) goRect({ x: x0 - s / 2, y: cy - s / 2, w: tw, h: s + 3 }, t);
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
  function drawFigures(t) {
    const play = S.screen === 'play' || S.screen === 'over';
    const sActive = !play || S.screen === 'over' || S.turn === 1, mActive = !play || S.screen === 'over' || S.turn === -1;
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(S.screen === 'play' && S.turn === -1 && !isHuman(-1) ? 'think' : 'idle');
    if (S.screen === 'play' && S.sMood === 'idle' && S.turn === 1 && now() - S.lastInput > TUNING.fidgetAfterMs) S.sMood = 'fidget';
    for (const who of ['mops', 'squatch']) {
      const P = L[who], active = who === 'mops' ? mActive : sActive;
      ctx.save();
      if (S.screen === 'play') {
        // turn marker: whoever's turn it is gets a soft blue glow, the other is dimmed
        if (active) {
          const g = ctx.createRadialGradient(P.x, P.y - P.size * 0.45, 4, P.x, P.y - P.size * 0.45, P.size * 0.7);
          g.addColorStop(0, 'rgba(140,200,255,0.55)'); g.addColorStop(1, 'rgba(140,200,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - P.size * 0.45, P.size * 0.7, 0, Math.PI * 2); ctx.fill();
        } else ctx.globalAlpha = 0.5;
      }
      const mood = who === 'mops' ? (S.bubble && now() < S.bubble.until && S.mMood === 'idle' ? 'talk' : S.mMood) : S.sMood;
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
    ctx.save(); ctx.globalAlpha = 0.35; drawBoard(t); drawPieces(t); ctx.restore();
    ctx.fillStyle = 'rgba(20,24,46,0.55)'; ctx.fillRect(0, 0, W, H);
    const ty = L.portrait ? Math.max(78, H * 0.09) : Math.max(40, H * 0.09); // (upright: under the SKIP row)
    text(WORDS.title, W / 2, ty, TUNING.titleFont + 2, '#ffffff', 'center', 900);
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
  function drawEnd(t) {
    ctx.fillStyle = 'rgba(15,18,36,0.72)'; ctx.fillRect(0, 0, W, H);
    const r = S.result, w = Math.min(W - 24, 460), px = TUNING.bubbleFont, say1 = S.bubble ? S.bubble.text : '';
    const nl = wrap(say1, w - 32 - 44, px).length, bubH = nl * (px + 6) + 32; // the repo's bubble (ssBubble), name tag 24 above it
    const figH = Math.min(170, H * 0.22, w * 0.4), bh = 60, gap = 12;
    const top = 16 + 24 + bubH + 22;
    const h = top + figH + 56 + 3 * bh + 2 * gap + 24;
    const x = (W - w) / 2, y = Math.max(10, (H - h) / 2 - 10);
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); // the repo's card: dark, white border
    const mx = x + w * 0.72, sx = x + w * 0.24, fy = y + top + figH;
    drawSquatch(ctx, sx, fy, figH, S.sMood);
    drawMops(ctx, mx, fy, figH, S.mMood);
    if (say1) ssBubble(ctx, { text: say1, who: 'mops', head: { x0: mx - 18, y0: fy - figH * 0.92, x1: mx + 18, y1: fy - figH * 0.6 }, W, H, px, maxW: w - 32, small: true,
      at: (bw2) => ({ x: clamp(mx - bw2 / 2, x + 16, x + w - 16 - bw2), y: y + 16 + 24 }) });
    const title = r.winner === 1 ? (r.mode === 'two' ? WORDS.squatchWins : WORDS.youWin) : WORDS.mopsWins;
    text(title, W / 2, fy + 32, TUNING.titleFont, '#ffffff', 'center', 900);
    const ready = now() - S.endShownAt >= TUNING.endCardTapGuardMs;
    const by0 = fy + 64, bw = w - 48;
    button('again', x + 24, by0, bw, bh, WORDS.playAgain, '#2bc48a', { alpha: ready ? 1 : 0.6 });
    button('switch', x + 24, by0 + bh + gap, bw, bh, S.mode === 'two' ? WORDS.playMops : WORDS.twoPlayers, '#3478f6', { alpha: ready ? 1 : 0.6 });
    button('back', x + 24, by0 + 2 * (bh + gap), bw, bh, WORDS.backToShip, '#ffffff', { alpha: ready ? 1 : 0.6 });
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
    drawBackground(t);
    if (S.screen === 'start') drawStart(t);
    else {
      drawBoard(t);
      drawPieces(t);
      drawDice(t);
      drawFigures(t);
      if (S.screen !== 'end') drawBubble();
      if (S.screen === 'end') drawEnd(t);
    }
    // SKIP: the repo's button (skip.js): white, top right, "SKIP · thing"; HOW TO PLAY on the start screen, "?" in the game; the rules card on top
    if (S.screen !== 'end') { ssDrawSkip(ctx, L.skip, SHIP_RULES.skip); S.buttons.push({ id: 'skip', ...L.skip }); } // (Dec 10, Brian's call: no SKIP on the end card; it has PLAY AGAIN, the mode switch and BACK TO SHIP)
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
  const api = { stop, _S: S, _L: () => L, _spot: spotCenter, _spotFor: spotFor, _spotAt: spotAt,
    _newGame: (mode, first) => { S.mode = mode; newGame(first || 1); },
    _setPos: (p, turn) => { S.pos = BG.clone(p); S.view = BG.clone(p); S.turn = turn; S.anims = []; S.timers = []; S.busy = false; S.screen = 'play'; beginTurn(); },
    _forceRoll: (a, b) => { S.forceRoll = [a, b]; } };
  canvas.__bg = api;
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
    const bw = 280, bh = 60, bx = (W - bw) / 2, by = H / 2 - 10;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fillStyle = '#2bc48a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2430'; ctx.stroke();
    ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY BACKGAMMON', W / 2, by + bh / 2);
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
