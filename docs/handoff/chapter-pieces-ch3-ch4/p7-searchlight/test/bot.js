// The pretend player, run inside the page. kid = { rt, blunder, look, err, margin, patience, singProb, seed }. Returns the run's numbers.
window.__runBot = function (kid, maxSec) {
  const g = document.getElementById('game').__sl, S = g._S, T = TUNING;
  let seed = kid.seed || 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g._pause(); g._start(); if (kid.startAt) { S.stretch = kid.startAt - 1; S.state = 'clear'; S.clearT = 0; S.loadedNext = false; while (S.state !== 'play') g._step(1 / 30); }
  if (!kid.startAt) g._setLt(rnd() * 30); // the lights have been sweeping while Mops talked
  const dt = 1 / 30; let nextDecide = 0, simT = 0, waited = 0; const perStretch = [0, 0, 0];
  const goalOf = () => { const e = LOT[S.stretch].exit; return [e.x + e.w / 2, e.y + e.h - 6]; };
  const posAlong = (path, x, y, t) => { let m = T.walkSpeed * t; for (const [px, py] of path) { const d = Math.hypot(px - x, py - y); if (d >= m) return [x + (px - x) * m / d, y + (py - y) * m / d]; m -= d; x = px; y = py; } return [x, y]; };
  const pathLen = (path, x, y) => { let L = 0; for (const [px, py] of path) { L += Math.hypot(px - x, py - y); x = px; y = py; } return L; };
  // is standing at (px,py) at time t (seconds from now) unsafe, in the kid's own judgement?
  function badAt(p, t, futBot, k, noBot) {
    const D = LOT[S.stretch];
    for (let i = 0; i < D.lights.length; i++) {
      const lt = D.lights[i], c0 = g._lightPos(i, S.lt + t), c = { x: c0.x + (kid._nx || 0) * (1 + t * 0.5), y: c0.y + (kid._ny || 0) * 0.3 };
      if (g._inPool(i, c, p[0], p[1], T.lightPad + kid.err * lt.rx - kid.margin)) return true;
    }
    if (S.bot && futBot && !noBot) {
      const f = futBot[Math.min(futBot.length - 1, k)], H = T.botConeHalf * (1 - kid.err * 0.6) + kid.margin / 300, Ln = T.botConeLen * (1 - kid.err * 0.2) + kid.margin;
      if (Math.hypot(p[0] - f.x, p[1] - f.y) < T.botFeel + 8 + kid.margin) return true;
      if (g._botSeesAs({ x: f.x, y: f.y, face: f.face, mode: f.mode }, p[0], p[1], H, Ln)) return true;
    }
    return false;
  }
  // walking this path (starting after `delay` seconds, then standing `after` seconds at the end), is any moment unsafe within `horizon`?
  function pathUnsafe(path, sx, sy, delay, horizon, futBot, after) {
    const total = pathLen(path, sx, sy) / T.walkSpeed + (after || 0);
    const H = Math.min(horizon + (S.bot ? 1.0 : 0), delay + total);
    for (let t = 0; t <= H; t += 0.1) { const p = t < delay ? [sx, sy] : posAlong(path, sx, sy, t - delay); if (badAt(p, t, futBot, Math.round(t / 0.1), false)) { if (t <= horizon || futBot) return true; } }
    return false;
  }
  function decide() {
    const q = S.sq, [gx, gy] = goalOf(), look = kid.look * (0.7 + rnd() * 0.6); kid._nx = (rnd() - 0.5) * 2 * (kid.pnoise || 0); kid._ny = (rnd() - 0.5) * 2 * (kid.pnoise || 0);
    const fut = S.bot ? g._futureBot(look + 3, 0.1) : null;
    const hidden = q.pose === 'hidden', hopping = q.pose === 'hopin' || q.pose === 'hopout';
    if (hopping) return;
    const hot = !hidden && (S.meters.some((m) => m > 0.01) || (S.bot && S.bot.meter > 0.01));
    const delay = hidden ? T.hopOutSec : 0;
    const goalPath = g._findPath(q.x, q.y, gx, gy);
    const impatient = waited > kid.patience && rnd() < 0.4;
    // 1. the way to the gate is safe for the next stretch of time: go (or blunder on)
    if (!hot && (!pathUnsafe(goalPath, q.x, q.y, delay, look, fut, 0) || rnd() < kid.blunder || impatient)) { waited = 0; if (hidden) g._toggleHide(); g._walkTo(gx + (rnd() - 0.5) * 30, gy + (rnd() - 0.5) * 8); return; }
    // 2. singing from the can (stretch 3): the bot looks away
    if (hidden && S.stretch === 2 && S.singCool <= 0 && S.singT < 0 && S.bot && S.bot.mode === 'watch' && rnd() < kid.singProb) { g._sing(); waited = 0; return; }
    if (hidden && S.singT >= 0) return;
    const here = Math.hypot(gx - q.x, gy - q.y);
    const stayOk = hidden || (!hot && !badAt([q.x, q.y], 0, fut, 0) && !pathUnsafe([[q.x, q.y]], q.x, q.y, 0, look + 0.6, fut, look + 0.6));
    // candidates: the cans, and (when in the open) spots to step to
    const cands = [];
    S.cans.forEach((c, i) => { if (hidden && q.can === i) return; const f = { x: c.x, y: c.y + 22 }, path = g._findPath(q.x, q.y, f.x, f.y); if (path.length) cands.push({ path, can: i, end: [c.x, c.y], tail: T.hopInSec + 0.05 }); });
    if (!hidden && !stayOk) for (const r of [26, 50, 80, 120]) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r; if (g._blockedAt(x, y)) continue; const path = g._findPath(q.x, q.y, x, y); if (path.length) cands.push({ path, end: [x, y], tail: 0.8 }); }
    let best = null, bs = 1e9;
    for (const c of cands) {
      const prog = Math.hypot(gx - c.end[0], gy - c.end[1]), len = pathLen(c.path, q.x, q.y);
      if (stayOk && (c.can == null || prog > here - 15)) continue; // already fine here: only move on to a can that is further along
      if (pathUnsafe(c.path, q.x, q.y, delay, 99, fut, c.tail)) continue;
      const score = (stayOk ? prog + len * 0.5 : len / T.walkSpeed * 100 + prog * 0.15); if (score < bs) { bs = score; best = c; }
    }
    const halt = () => { if (!hidden && q.path.length) g._walkTo(q.x, q.y); };
    if (best) { if (stayOk && rnd() < 0.5) { halt(); waited += kid.rt; return; } waited = 0; if (best.can != null) g._goHide(best.can); else g._walkTo(best.end[0], best.end[1]); return; }
    if (stayOk) { halt(); waited += kid.rt; return; }
    // nothing safe: hide in the nearest can, or run for it
    const ci = g._nearestCan(); if (ci >= 0 && rnd() > kid.blunder) g._goHide(ci); else g._walkTo(gx, gy);
  }
  while (simT < maxSec && S.state !== 'won') {
    if (S.state === 'play' && S.sec) { // security is coming: a kid who sees SEC runs to the nearest can in time, most of the time
      if (!S.sec.plan) S.sec.plan = { at: simT + kid.rt * (0.8 + rnd() * 0.8), hide: rnd() > (kid.secBlunder == null ? 0.2 : kid.secBlunder), done: false };
      if (S.sec.plan.hide && !S.sec.plan.done && simT >= S.sec.plan.at) { S.sec.plan.done = true; const ci = g._nearestCan(); if (ci >= 0) g._goHide(ci); }
    }
    else if (S.state === 'play') { if (simT >= nextDecide) { decide(); nextDecide = simT + kid.rt * (0.7 + rnd() * 0.6); } }
    else if (S.state === 'caught') {
      perStretch[S.stretch]++; kid.err *= 0.8; kid.blunder *= 0.85; kid.margin += 2;
      (window.__catchLog = window.__catchLog || []).push([S.stretch, S.caughtBy.by, Math.round(S.sq.x), Math.round(S.sq.y), +S.lt.toFixed(2)]);
      while (S.caughtStep !== 1) g._step(dt); g._draw(); const b = S.buttons.find((b) => b.id === 'again'); b.fn(); nextDecide = simT + kid.rt; waited = 0; continue;
    }
    g._step(dt); simT += dt;
  }
  return { won: S.state === 'won', state: S.state, time: +S.time.toFixed(1), catches: S.catches, setbacks: S.setbacks, stretch: S.stretch, perStretch, points: S.points, by: S.stats.caughtBy };
};
