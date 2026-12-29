/**
 * The small tag beside the outlined thing in a tap scene: "VERB · thing", right beside the dashed yellow outline.
 * The look is the piece pages' own (pieces/searchlight.html `label`): gold, dark 2 px edge, corners 14, 44 high,
 * 800 16 px dark words. It is only words: the thing itself is what is tapped.
 *
 * goalTag(ctx, text, thing, o): draws it and returns { x, y, w, h }. `thing` is the thing's box { x, y, w, h }.
 *   o.W, o.H     the screen, in the page's units
 *   o.scale      how much ship/fit.js shrinks the page (1 or less): the words stay 16 px on the real screen
 *   o.clear      boxes it may never cover (faces, signs, buttons); the thing itself is always one of them
 *   o.soft       boxes it keeps off when there is room (props)
 *   o.prefer     "below" or "above" (the first side it tries)
 * Every spot along the four sides is tried; the clear one nearest the middle of the preferred side wins.
 * If no spot is clear nothing is drawn and null comes back: the outline still shows, and no face is covered.
 */
(function () {
  const TAG_GAP = 10; // clear of the outline, which runs about 4 px outside the thing
  function overlap(a, b) {
    return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  }
  function goalTagPlace(w, h, r, o) {
    const gap = TAG_GAP / (o.scale || 1), edge = 8, cx = r.x + r.w / 2 - w / 2, cy = r.y + r.h / 2 - h / 2;
    const side = { below: r.y + r.h + gap, above: r.y - gap - h };
    const first = o.prefer === "above" ? "above" : "below", second = first === "above" ? "below" : "above";
    const spots = [];
    for (let d = 0; d <= r.w / 2 + w / 2; d += 6)
      for (const s of d ? [-1, 1] : [1]) {
        spots.push({ x: cx + s * d, y: side[first], cost: d });
        spots.push({ x: cx + s * d, y: side[second], cost: 60 + d });
      }
    for (let d = 0; d <= r.h / 2 + h / 2; d += 6)
      for (const s of d ? [-1, 1] : [1]) {
        spots.push({ x: r.x - gap - w, y: cy + s * d, cost: 90 + d });
        spots.push({ x: r.x + r.w + gap, y: cy + s * d, cost: 90 + d });
      }
    const hard = [r, ...(o.clear || [])].filter(Boolean), soft = (o.soft || []).filter(Boolean);
    let best = null;
    for (const p of spots) {
      const q = { x: p.x, y: p.y, w, h };
      // (a spot half off the screen slides back on, if that leaves it clear)
      q.x = Math.max(edge, Math.min(o.W - w - edge, q.x));
      if (q.y < edge || q.y + h > o.H - edge || hard.some((b) => overlap(q, b) > 0)) continue;
      const cost = p.cost + Math.abs(q.x - p.x) + soft.reduce((a, b) => a + overlap(q, b) / 20, 0);
      if (!best || cost < best.cost) best = { ...q, cost };
    }
    return best && { x: best.x, y: best.y, w, h };
  }
  function goalTag(ctx, text, thing, o) {
    const k = 1 / (o.scale || 1);
    ctx.save();
    ctx.font = "800 " + 16 * k + "px system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
    const w = Math.max(88 * k, ctx.measureText(text).width + 30 * k), h = 44 * k, q = goalTagPlace(w, h, thing, o);
    if (q) {
      ctx.beginPath();
      ctx.roundRect(q.x, q.y, w, h, 14 * k);
      ctx.fillStyle = "#ffcf33"; ctx.fill();
      ctx.lineWidth = 2 * k; ctx.strokeStyle = "#1e2430"; ctx.stroke();
      ctx.fillStyle = "#1e2430"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, q.x + w / 2, q.y + h / 2 + k);
    }
    ctx.restore();
    return q;
  }
  window.goalTag = goalTag;
})();
