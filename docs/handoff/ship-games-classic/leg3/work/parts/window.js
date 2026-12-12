    // Leg 3: Phobos shrinking behind (left); Mars growing ahead (right), big by the end
    const p = st.trip, base = Math.min(w.w, w.h);
    drawPhobos(ctx, w.x + w.w * lerp(0.16, 0.07, p), w.y + w.h * lerp(0.74, 0.8, p), base * lerp(0.2, 0.035, easeOut(p)), t);
    { const mr = base * lerp(0.2, 0.62, p * p * 0.35 + p * 0.65); drawBandedPlanet(ctx, "mars", w.x + w.w * 0.985 + mr * 0.25, w.y + w.h * lerp(0.5, 0.58, p), mr, Math.max(2, base * 0.009)); } // (the title screen's Mars)
