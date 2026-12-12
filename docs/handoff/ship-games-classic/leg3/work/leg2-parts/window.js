    // Leg 2: the gas stop shrinking behind (left); ahead (right) Phobos grows, with Mars, far bigger and farther, rising beyond it
    const p = st.trip, base = Math.min(w.w, w.h);
    drawBandedPlanet(ctx, "mars", w.x + w.w * 0.985, w.y + w.h * lerp(0.3, 0.24, p), base * lerp(0.1, 0.2, p), Math.max(2, base * 0.008)); // (the title screen's Mars)
    drawGasStop(ctx, w.x + w.w * lerp(0.17, 0.08, p), w.y + w.h * lerp(0.7, 0.62, p), base * lerp(0.17, 0.03, easeOut(p)), t);
    drawPhobos(ctx, w.x + w.w * lerp(0.86, 0.8, p), w.y + w.h * lerp(0.7, 0.7, p), base * lerp(0.03, 0.2, p * p * 0.4 + p * 0.6), t);
