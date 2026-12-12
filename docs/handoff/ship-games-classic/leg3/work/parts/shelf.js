  function drawShelf() {
    const { W, H } = L;
    ctx.fillStyle = "rgba(10,14,30,0.6)"; ctx.fillRect(0, 0, W, H);
    const n = SHIP_GAME_SLOTS.length, gap = 8;
    // twelve games and WALK AWAY. PROPOSED layout: on a phone (upright) one column of full-width rows that starts below SKIP, so every
    // row stays a big thumb target (about 50 px high); sideways (iPad, desktop) two columns of 6, with room to spare.
    const top = 6 + SS_SKIP.target + 10, bottom = 10;
    const cols = W < 640 ? 1 : 2, rows = Math.ceil(n / cols);
    const bh = Math.max(TUNING.minButtonPx, Math.min(64, Math.floor((H - top - bottom - (rows + 1) * gap - gap) / (rows + 1))));
    const bw = cols === 1 ? Math.min(W - 32, 400) : Math.min((W - 72) / 2, 380);
    const total = rows * (bh + gap) + gap + bh;
    const y0 = Math.max(top, top + (H - top - bottom - total) / 2), x0 = (W - (cols * bw + (cols - 1) * 24)) / 2;
    SHIP_GAME_SLOTS.forEach((g, i) => {
      const c = cols === 1 ? 0 : i % 2, rI = cols === 1 ? i : Math.floor(i / 2);
      const x = x0 + c * (bw + 24), y = y0 + rI * (bh + gap);
      button("game" + i, x, y, bw, bh, g.name, () => pickGame(i), {
        px: bh >= 58 ? 21 : 18, icon: (bx, by, w, h) => { rrPath(ctx, bx + 6, by + 6, h - 12, h - 12, 8); fillStroke(ctx, g.color, 3); drawGameIcon(ctx, g.icon, bx + h / 2, by + h / 2, (h - 12) * 0.3); },
      });
    });
    const wy = y0 + rows * (bh + gap) + gap, ww = Math.min(W - 48, 380) * 0.7;
    button("walkaway", (W - ww) / 2, wy, ww, bh, WORDS.walkAway, () => { st.phase = "cabin"; snd.tap(); }, { px: 20 });
  }
