    // the soup spill (PROPOSED; Gloop's soup, Chapter 2): an orange-brown puddle on the floor until Mops scrubs it
    const sp = spotRect(), sk = st.spot;
    if (!sk.clean) {
      const fade = sk.t >= 0 ? 1 - clamp(sk.t / TUNING.spotCleanSeconds, 0, 1) : 1;
      ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * fade;
      const cx = sp.x + sp.w / 2, cy = sp.y + sp.h / 2, rnd = seeded(5);
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, kk = 0.78 + (i === 14 ? 0.22 : rnd() * 0.3); const px = cx + Math.cos(a) * sp.w * 0.46 * kk, py = cy + Math.sin(a) * sp.h * 0.42 * kk; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath(); fillStroke(ctx, "#b5651d", 3);
      ell(ctx, cx - sp.w * 0.12, cy - sp.h * 0.08, sp.w * 0.1, sp.h * 0.12); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fill();
      for (const [dx, dy, rr] of [[0.18, 0.05, 0.06], [-0.25, 0.12, 0.05]]) { ell(ctx, cx + dx * sp.w, cy + dy * sp.h, rr * sp.w, rr * sp.w * 0.6); ctx.fillStyle = "#8a4a14"; ctx.fill(); } // (beans)
      ctx.restore();
    }
    if (sk.sparkle >= 0) { // the clean floor shines: white twinkles (never gold)
      const a = 1 - sk.sparkle / 1.2, cx = sp.x + sp.w / 2, cy = sp.y + sp.h / 2;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "#ffffff";
      for (const [dx, dy, k] of [[-0.25, -0.1, 1], [0.2, -0.3, 0.7], [0.05, 0.2, 0.85]]) {
        const x = cx + dx * sp.w, y = cy + dy * sp.h - sk.sparkle * 10, r = (8 + sk.sparkle * 8) * k;
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.22, y - r * 0.22); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.22, y + r * 0.22); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.22, y + r * 0.22); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.22, y - r * 0.22); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }
