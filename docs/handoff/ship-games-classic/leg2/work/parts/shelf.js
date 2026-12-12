  function drawShelf() {
    const { W, H } = L;
    ctx.fillStyle = "rgba(10,14,30,0.6)"; ctx.fillRect(0, 0, W, H);
    const n = SHIP_GAME_SLOTS.length, gap = 10;
    // nine games and WALK AWAY: one column when it fits at a comfortable size, otherwise two columns (iPad and desktop sideways)
    const fitBh = Math.floor((H - 40 - (n + 1) * gap - gap) / (n + 1));
    const cols = fitBh >= 52 || W < 640 ? 1 : 2;
    const rows = Math.ceil(n / cols);
    const bh = Math.max(TUNING.minButtonPx, Math.min(62, cols === 1 ? fitBh : Math.floor((H - 40 - (rows + 1) * gap - gap) / (rows + 1))));
    const bw = cols === 1 ? Math.min(W - 48, 380) : Math.min((W - 72) / 2, 360);
    const total = rows * (bh + gap) + bh + gap * 2;
    const y0 = Math.max(16, (H - total) / 2), x0 = (W - (cols * bw + (cols - 1) * 24)) / 2;
    SHIP_GAME_SLOTS.forEach((g, i) => {
      const c = cols === 1 ? 0 : i % 2, rI = cols === 1 ? i : Math.floor(i / 2);
      const x = x0 + c * (bw + 24), y = y0 + rI * (bh + gap);
      button("game" + i, x, y, bw, bh, g.name, () => pickGame(i), {
        px: bh >= 58 ? 21 : 19, icon: (bx, by, w, h) => { rrPath(ctx, bx + 7, by + 7, h - 14, h - 14, 8); fillStroke(ctx, g.color, 3); drawGameIcon(ctx, g.icon, bx + h / 2, by + h / 2, (h - 14) * 0.3); },
      });
    });
    const wy = y0 + rows * (bh + gap) + gap, ww = Math.min(W - 48, 380) * 0.7;
    button("walkaway", (W - ww) / 2, wy, ww, bh, WORDS.walkAway, () => { st.phase = "cabin"; snd.tap(); }, { px: 20 });
  }
