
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
  // the card table (PROPOSED ART): a rounded mat under the deck and the pile, and the tray your hand sits in
  function drawTable() {
    const m = 14, x0 = Math.min(L.deck.x, L.pile.x) - m, x1 = Math.max(L.chip.x + L.chip.r, L.pile.x + L.pile.w) + m;
    rr(x0, L.deck.y - m, x1 - x0, L.deck.h + 2 * m, 18); ctx.fillStyle = '#2f5a6e'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
    rr(x0 + 6, L.deck.y - m + 6, x1 - x0 - 12, L.deck.h + 2 * m - 12, 13); ctx.lineWidth = 2; ctx.strokeStyle = '#4f8aa3'; ctx.stroke();
    const A = L.hand; rr(A.x, A.y, A.w, A.h, 18); ctx.fillStyle = '#26305c'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
  }
  function wig(id) { return S.wiggle && S.wiggle.id === id && now() - S.wiggle.t0 < 350 ? Math.sin((now() - S.wiggle.t0) / 25) * 4 : 0; }
  function drawDeck(t) {
    const D = L.deck, n = S.G.draw.length, layers = Math.min(3, Math.ceil(n / 8)), wx = wig('deck');
    if (!n) { rr(D.x, D.y, D.w, D.h, 8); ctx.save(); ctx.globalAlpha = 0.45; ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ctx.restore();
      if (deckActive()) text(WORDS.pass, D.x + wx + D.w / 2, D.y + D.h / 2, 18, '#ffffff', 'center', 900); } // the deck is empty and nothing fits: tap here to pass (classic)
    for (let i = layers - 1; i >= 0; i--) ceDrawBack(ctx, D.x + wx + i * 3, D.y - i * 3, D.w, D.h);
    if (deckActive()) goPill(ctx, D.x + wx, D.y - (layers - 1) * 3, D.w + (layers - 1) * 3, D.h + (layers - 1) * 3, 8, t, W);
  }
  function drawPile() {
    const P = L.pile, list = S.G.pile.filter(c => !S.flying.has(c.id)), shown = list.slice(-3);
    shown.forEach((c, i) => {
      const a = ((c.id * 37) % 11 - 5) * 0.012 * (i < shown.length - 1 ? 1 : 0.4);
      ctx.save(); ctx.translate(P.x + P.w / 2, P.y + P.h / 2); ctx.rotate(a); ceDrawCard(ctx, -P.w / 2, -P.h / 2, P.w, P.h, c, { wild: TUNING.wild }); ctx.restore();
    });
    const top = shown[shown.length - 1];
    // after an 8: the snack to match now, in a round chip beside the pile
    if (top && top.n === TUNING.wild && S.phase !== 'suit' && !(S.phase === 'flying' && S.G.pile[S.G.pile.length - 1] !== top)) {
      const C = L.chip;
      ctx.beginPath(); ctx.arc(C.x, C.y, C.r, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CE_SUIT[S.G.suit].ink; ctx.stroke();
      ctx.beginPath(); ctx.arc(C.x, C.y, C.r + 2.5, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
      ceSuitIcon(ctx, S.G.suit, C.x, C.y, C.r * 1.25);
    }
  }
  function drawHands(t) {
    S.cards = []; S.faces = { s: false, m: false };
    const bs = bottomSide(), os = CE.other(bs), ids = playableIds();
    // the other player's cards: face down (or turned over at the end), with a name tag and how many
    const oh = S.G.hands[os], OR = oppRects(oh.length), ofu = faceUp(os);
    if (ofu && oh.length) S.faces[os] = true;
    const nm = SS_NAMES[os === 's' ? 'sq' : 'mops'];
    { ctx.font = '800 17px ' + SS_FONT; const tw = ctx.measureText(nm[0]).width + 26, ty = L.opp.y + L.opp.ch / 2 - 15, lastR = OR[OR.length - 1], tx = L.opp.tagRight ? (lastR ? lastR.x + lastR.w + 22 + 16 + 12 : L.opp.x) : L.opp.tagX;
      rr(tx, ty, tw, 30, 12); ctx.fillStyle = nm[1]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); text(nm[0], tx + tw / 2, ty + 15, 17, nm[2], 'center', 800); }
    oh.forEach((c, i) => {
      const r = OR[i]; S.rectOf[c.id] = r; if (S.flying.has(c.id)) return;
      ofu ? ceDrawCard(ctx, r.x, r.y, r.w, r.h, c, { wild: TUNING.wild, small: true }) : ceDrawBack(ctx, r.x, r.y, r.w, r.h);
    });
    if (oh.length) { const last = OR[OR.length - 1], bx = last.x + last.w + 22, by = last.y + last.h / 2, br = 16;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fillStyle = OL; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); text(String(oh.length), bx, by + 1, 16, '#ffffff', 'center', 900); }
    // the hand at the bottom
    const list = sorted(S.G.hands[bs]), R = handRects(list.length), fu = faceUp(bs);
    if (fu && list.length) S.faces[bs] = true;
    const bands = [];
    list.forEach((c, i) => {
      const r = { ...R[i] }, lift = fu && ids.includes(c.id) ? TUNING.liftPx : 0; r.y -= lift; r.x += wig(c.id);
      S.rectOf[c.id] = r;
      if (S.flying.has(c.id)) return;
      fu ? ceDrawCard(ctx, r.x, r.y, r.w, r.h, c, { wild: TUNING.wild }) : ceDrawBack(ctx, r.x, r.y, r.w, r.h);
      S.cards.push({ id: c.id, mine: fu, x: r.x, y: r.y, w: r.w, h: r.h, visW: r.visW, visH: r.visH + lift });
      if (lift) bands.push(r);
    });
    // the one yellow: the approved rubber band round each card you can play (round the part of it you can see)
    for (const r of bands) goPill(ctx, r.x + 1, r.y + 1, r.visW - 2, Math.min(r.h, r.visH + TUNING.liftPx) - 2, 8, t, W);
  }
  function drawAnims() {
    for (const a of S.anims) {
      const e = now() - a.t0; if (e < 0) continue;
      if (a.sound && !a.started) { a.started = true; SFX.deal(); }
      const to = a.to || slotRect(a.side, a.card.id), face = a.face == null ? faceUp(a.side) : a.face;
      const k = Math.min(1, e / a.dur), q = k * k * (3 - 2 * k), arc = Math.sin(k * Math.PI) * 30;
      const x = a.from.x + (to.x - a.from.x) * q, y = a.from.y + (to.y - a.from.y) * q - arc, w = a.from.w + (to.w - a.from.w) * q, h = a.from.h + (to.h - a.from.h) * q;
      const showFace = face && (a.from === L.deck || a.from.x === L.deck.x ? k > 0.5 : true);
      if (showFace) ceDrawCard(ctx, x, y, w, h, a.card, { wild: TUNING.wild, small: w < 50 });
      else ceDrawBack(ctx, x, y, w, h);
    }
  }
  function drawBubble() { // the repo's speech bubble (SHIP UI ssBubble): Mops's name tag, the tail to his head
    const b = S.bubble;
    if (!b || now() > b.until) return;
    const B = L.bubble, appear = Math.min(1, (now() - b.at) / 120), M = L.mops;
    if (B.mode === 'beside') { // upright: beside him, on his right, level with his head (under the SKIP row)
      ssBubble(ctx, { text: b.text, who: 'mops', head: B.head, W, H, px: TUNING.bubbleFont, maxW: B.w, alpha: appear, small: true,
        at: (w, h) => ({ x: B.x + 8, y: Math.max(L.skip.y + L.skip.h + 34, Math.min(B.head.y0 - 6, L.opp.y + L.opp.ch - h)) }) });
    } else { // sideways: over him, in the side panel
      ssBubble(ctx, { text: b.text, who: 'mops', head: { x0: M.x - 16, y0: B.bottom + 6, x1: M.x + 16, y1: B.bottom + 30 }, W, H, px: TUNING.bubbleFont, maxW: B.w, alpha: appear, minX: B.x, maxX: B.x + B.w, minY: L.skip.y + L.skip.h + 34 });
    }
  }
  function drawFigures(t) {
    const play = S.screen === 'play' || S.screen === 'over';
    const sActive = !play || S.screen === 'over' || S.turn === 's', mActive = !play || S.screen === 'over' || S.turn === 'm';
    if (now() > S.sMoodUntil) sMood('idle');
    if (now() > S.mMoodUntil) mMood(S.screen === 'play' && S.turn === 'm' && !isHuman('m') ? 'think' : 'idle');
    if (S.screen === 'play' && S.sMood === 'idle' && S.turn === 's' && (S.phase === 'turn' || S.phase === 'must') && now() - S.lastInput > TUNING.fidgetAfterMs) S.sMood = 'fidget';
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
      let mood = who === 'mops' ? (S.bubble && now() < S.bubble.until && S.mMood === 'idle' ? 'talk' : S.mMood) : S.sMood;
      if (who === 'mops' && P.face) mood += ' ' + P.face;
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
    ctx.save(); ctx.globalAlpha = 0.35; drawTable(); drawDeck(t); drawPile(); ctx.restore();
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
  // after you play an 8: pick the snack (four plain white buttons, each with its snack; never yellow)
  function drawSuitPicker() {
    ctx.fillStyle = 'rgba(15,18,36,0.55)'; ctx.fillRect(0, 0, W, H);
    const w = Math.min(W - 24, 420), bh = Math.max(80, Math.min(110, H * 0.11)), gap = 12, h = 22 + 40 + 2 * bh + gap + 22 + 10;
    const x = (W - w) / 2, y = L.portrait ? Math.max(70, L.pile.y + L.pile.h / 2 - h / 2) : (H - h) / 2;
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(WORDS.pickSnack, W / 2, y + 22 + 16, 26, '#ffffff', 'center', 900);
    const bw = (w - 44 - gap) / 2;
    CE.SUITS.forEach((s, i) => {
      const bx = x + 22 + (i % 2) * (bw + gap), by = y + 22 + 40 + Math.floor(i / 2) * (bh + gap);
      button('suit-' + s, bx, by, bw, bh, '', '#ffffff', { rad: 16 });
      const isz = Math.min(bh * 0.56, bw * 0.3), ix = bx + 12 + isz / 2;
      ceSuitIcon(ctx, s, ix, by + bh / 2, isz);
      const room = bw - (ix + isz / 2 + 8 - bx) - 10; let fs = 20; ctx.font = `900 ${fs}px ${FONT}`;
      while (fs > 14 && ctx.measureText(WORDS.suitNames[s]).width > room) { fs--; ctx.font = `900 ${fs}px ${FONT}`; }
      text(WORDS.suitNames[s], ix + isz / 2 + 8 + room / 2, by + bh / 2, fs, CE_SUIT[s].ink, 'center', 900);
    });
  }
  // two players: cover the table so the next player can take the device without seeing the other hand
  function drawPassScreen() {
    drawBackground(now() / 1000);
    const next = S.turn, title = next === 's' ? WORDS.passToSquatch : WORDS.passToMops;
    const w = Math.min(W - 24, 460), fig = Math.min(220, H * 0.3), bh = 64, h = 30 + 44 + fig + 30 + bh + 28;
    const x = (W - w) / 2, y = Math.max(L.skip.y + L.skip.h + 10, (H - h) / 2);
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(title, W / 2, y + 30 + 14, Math.min(30, (w - 30) / title.length * 1.6), '#ffffff', 'center', 900);
    const fy = y + 30 + 44 + fig;
    if (next === 's') drawSquatch(ctx, W / 2, fy, fig, 'happy'); else drawMops(ctx, W / 2 + fig * 0.1, fy, fig * 0.95, 'idle');
    button('ready', x + 40, fy + 30, w - 80, bh, WORDS.ready, '#2bc48a');
  }
  function drawEnd(t) {
    ctx.fillStyle = 'rgba(15,18,36,0.72)'; ctx.fillRect(0, 0, W, H);
    const r = S.result, wideOK = W > H && H < 560, w = wideOK ? Math.min(W - 24, 760) : Math.min(W - 24, 460), cw = wideOK ? Math.round(w * 0.58) : w;
    const say1 = S.bubble ? S.bubble.text : '', bubH = wrap(say1, cw - 32 - 44, TUNING.bubbleFont).length * (TUNING.bubbleFont + 6) + 32, top = 16 + 24 + bubH + 22; // (audit: room for the repo bubble and its name tag)
    const bh = 60, gap = 12, figH = wideOK ? Math.max(70, Math.min(130, H - 20 - (16 + 24 + bubH + 22) - 64 - 24)) : Math.min(170, H * 0.22, w * 0.4);
    const h = wideOK ? Math.max(top + figH + 64 + 24, 3 * bh + 2 * gap + 40) : top + figH + 56 + 3 * bh + 2 * gap + 24;
    const x = (W - w) / 2, y = Math.max(10, (H - h) / 2 - 10);
    rr(x, y, w, h, 22); ctx.fillStyle = '#1e2430'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); // the repo's card: dark, white border
    const ccx = x + cw / 2, mx = x + cw * 0.72, sx = x + cw * 0.24, fy = y + top + figH;
    drawSquatch(ctx, sx, fy, figH, S.sMood);
    drawMops(ctx, mx, fy, figH, S.mMood);
    // Mops's last line: the repo's bubble (ssBubble, name tag and tail), as on the other ship games' end cards (audit, Dec 10)
    if (say1) ssBubble(ctx, { text: say1, who: 'mops', head: { x0: mx - 18, y0: fy - figH * 0.92, x1: mx + 18, y1: fy - figH * 0.6 }, W, H, px: TUNING.bubbleFont, maxW: cw - 32, small: true,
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
    else if (S.screen === 'play' && S.phase === 'pass') { S.cards = []; S.faces = { s: false, m: false }; drawPassScreen(); }
    else {
      drawTable();
      drawDeck(t);
      drawPile();
      drawFigures(t);
      drawHands(t);
      drawAnims();
      if (S.screen !== 'end') drawBubble();
      if (S.screen === 'play' && S.phase === 'suit') drawSuitPicker();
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
  // small hook for automated tests (read-only use, plus a way to set up a hand)
  const mk = (() => { let id = 1000; return ([s, n]) => ({ id: id++, s, n }); })();
  const api = { stop, _S: S, _L: () => L, _cardAt: (x, y) => cardAt(x, y), _playable: () => playableIds(), _deckActive: () => deckActive(),
    _newGame: (mode, first) => { S.mode = mode; newGame(first || 's'); },
    // set up a game: { s: [[suit, n], ...], m: [...], top: [suit, n], suit, draw: [[suit, n], ...] (the last is drawn first), turn }
    _setup: (o) => {
      const G = CE.newGame(rnd, ruleOpt('s'));
      G.hands.s = o.s.map(mk); G.hands.m = o.m.map(mk); G.pile = [mk(o.top)]; G.suit = o.suit || o.top[0];
      if (o.draw) G.draw = o.draw.map(mk);
      S.G = G; S.mode = o.mode || S.mode; S.turn = o.turn || 's'; S.screen = 'play'; S.anims = []; S.timers = []; S.flying = new Set(); S.busy = false; S.reveal = false; S.result = null; S.bubble = null;
      S.viewer = S.mode === 'mops' ? 's' : null; beginTurn();
    } };
  canvas.__ce = api;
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
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 30); ctx.fillStyle = '#2bc48a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1e2430'; ctx.stroke();
    ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('PLAY CRAZY EIGHTS', W / 2, by + bh / 2);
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
