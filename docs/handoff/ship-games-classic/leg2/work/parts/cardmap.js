    // a little map: the gas stop, then Phobos, then Mars (pictures for kids who don't read yet); the ride flies the first gap
    const my = y + h * 0.3, r = Math.min(34, w * 0.07), t = performance.now() / 1000;
    drawGasStop(ctx, x + w * 0.18, my + r * 0.2, r * 0.9, t);
    drawPhobos(ctx, x + w * 0.5, my + r * 0.1, r * 0.95, t);
    drawBandedPlanet(ctx, "mars", x + w * 0.82, my, r * 1.05, 2.5);
    ctx.setLineDash([8, 9]); ctx.lineWidth = 4; ctx.strokeStyle = "#59657d";
    ctx.beginPath(); ctx.moveTo(x + w * 0.18 + r * 1.3, my); ctx.lineTo(x + w * 0.5 - r * 1.3, my); ctx.moveTo(x + w * 0.5 + r * 1.3, my); ctx.lineTo(x + w * 0.82 - r * 1.4, my); ctx.stroke(); ctx.setLineDash([]);
    { const k = r * 0.0055; drawRideShip(ctx, lerp(x + w * 0.18 + r * 1.3, x + w * 0.5 - r * 1.3, 0.5 + Math.sin(t * 2) * 0.15), my - r * 0.75, k, { flame: 0.5, t }); }
