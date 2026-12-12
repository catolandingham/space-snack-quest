  } else if (kind === "reversi") { // Reversi: four discs, two white and two pink, crossed (no words)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { ell(ctx, (i - 0.5) * r * 0.95, (j - 0.5) * r * 0.95, r * 0.4, r * 0.4); ctx.fillStyle = (i + j) % 2 ? "#ff8fa0" : "#ffffff"; ctx.fill(); }
  } else if (kind === "morris") { // Nine Men's Morris: three nested squares joined at the middles, with two men on it
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    for (const k of [1, 0.64, 0.28]) ctx.strokeRect(-r * k, -r * k, 2 * r * k, 2 * r * k);
    ctx.beginPath(); for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { ctx.moveTo(a * r * 0.28, b * r * 0.28); ctx.lineTo(a * r, b * r); } ctx.stroke();
    ell(ctx, -r, -r, r * 0.22, r * 0.22); ctx.fillStyle = "#ffffff"; ctx.fill();
    ell(ctx, r * 0.64, 0, r * 0.22, r * 0.22); ctx.fillStyle = "#ff8fa0"; ctx.fill();
  } else if (kind === "yacht") { // Yacht: two dice
    for (const [dx, dy, rot, n] of [[-r * 0.42, r * 0.1, -0.25, 5], [r * 0.45, -r * 0.2, 0.2, 3]]) {
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); const d = r * 0.5;
      rrPath(ctx, -d, -d, 2 * d, 2 * d, d * 0.3); ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.fillStyle = "#0369a1"; const pips = n === 5 ? [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] : [[-1, -1], [0, 0], [1, 1]];
      for (const [px, py] of pips) { ell(ctx, px * d * 0.5, py * d * 0.5, d * 0.17, d * 0.17); ctx.fill(); }
      ctx.restore();
    }
