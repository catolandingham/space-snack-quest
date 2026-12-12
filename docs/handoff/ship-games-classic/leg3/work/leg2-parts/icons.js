  } else if (kind === "eights") { // Crazy Eights: a fanned pair of cards, an 8 drawn as two rings (no words)
    for (const [dx, rot] of [[-r * 0.28, -0.25], [r * 0.28, 0.2]]) {
      ctx.save(); ctx.translate(dx, 0); ctx.rotate(rot); rrPath(ctx, -r * 0.42, -r * 0.62, r * 0.84, r * 1.24, r * 0.12); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(r * 0.28, 0); ctx.rotate(0.2); ctx.strokeStyle = "#db2777"; ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.17, 0, Math.PI * 2); ctx.moveTo(r * 0.22, r * 0.2); ctx.arc(0, r * 0.2, r * 0.22, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  } else if (kind === "code") { // Code Breaker: a row of four pegs over two small marker dots
    for (let i = 0; i < 4; i++) { ell(ctx, (i - 1.5) * r * 0.5, -r * 0.2, r * 0.19, r * 0.19); ctx.fillStyle = ["#ffffff", "#ff8fa0", "#8fdcff", "#ffffff"][i]; ctx.fill(); }
    for (let i = 0; i < 2; i++) { ell(ctx, (i - 0.5) * r * 0.5, r * 0.5, r * 0.1, r * 0.1); ctx.fillStyle = "#ffffff"; ctx.fill(); }
  } else if (kind === "hide") { // Hide the Snacks: a little grid with one snack crate in it
    ctx.beginPath(); for (let i = -1; i <= 1; i += 2) { ctx.moveTo(i * r / 3, -r); ctx.lineTo(i * r / 3, r); ctx.moveTo(-r, i * r / 3); ctx.lineTo(r, i * r / 3); } ctx.stroke();
    rrPath(ctx, r * 0.4, r * 0.4, r * 0.55, r * 0.5, 2); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = "#8b5a2b"; ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.beginPath(); ctx.moveTo(r * 0.4, r * 0.58); ctx.lineTo(r * 0.95, r * 0.58); ctx.stroke();
