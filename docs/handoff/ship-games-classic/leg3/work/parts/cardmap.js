    // a little map: Phobos, then Mars (pictures for kids who don't read yet); Zip's ship flies the gap
    const my = y + h * 0.3, r = Math.min(34, w * 0.07), t = performance.now() / 1000;
    drawPhobos(ctx, x + w * 0.24, my + r * 0.1, r * 0.95, t);
    drawBandedPlanet(ctx, "mars", x + w * 0.76, my, r * 1.35, 2.5);
    ctx.setLineDash([8, 9]); ctx.lineWidth = 4; ctx.strokeStyle = "#59657d";
    ctx.beginPath(); ctx.moveTo(x + w * 0.24 + r * 1.3, my); ctx.lineTo(x + w * 0.76 - r * 1.7, my); ctx.stroke(); ctx.setLineDash([]);
    drawZipShip(ctx, lerp(x + w * 0.24 + r * 1.5, x + w * 0.76 - r * 1.9, 0.5 + Math.sin(t * 2) * 0.15), my - r * 0.85, r * 0.0105, { flame: 0.5, t });
