/* =====================================================================
   ROPE RESCUE: the rules (no drawing, no sound, no page). The page and the win-rate test both run this.
   The field is 400 x 600 units. A rail across the top; three ropes hang from it; Phobos's ground at the bottom.
   Squatch is tracked by his HANDS (the point that holds the rope); his body hangs below them.
   Three ways he can be: "ground" (standing), "rope" (hanging and swinging on a rope), "fly" (floating free).
   ===================================================================== */
const RR_FIELD = { w: 400, h: 600 };
const RR_GROUND = 540;      // the ground line (his feet stand here)
const RR_HAND = 29;         // how far his hands are above his feet when he is standing (field units)

function rrMakeCore(T, rnd) {
  rnd = rnd || Math.random;
  const M = T.mops, g = T.gravity;
  const ropes = T.ropes.map((r, i) => ({ ax: r[0], ay: T.railY, len: r[1], th: (rnd() - 0.5) * 0.05, om: 0, i }));
  const S = {
    t: 0, phase: "intro", points: 0, endReason: "", endAt: 0, events: [], ropes,
    // the middle rope is the one to start on
    sq: { mode: "ground", x: T.ropes[1][0], y: RR_GROUND - RR_HAND, vx: 0, vy: 0, rope: -1, th: 0, om: 0, r: 0, cool: { rope: -1, until: 0 }, fromRope: -1, leapT: 0, face: 1, air: 0 },
    in: { dx: 0, dy: 0 },
    mops: { x: 0, y: 0, vx: 0, vy: 0, ox: 0, oy: 0, f: -1, sees: false, seenFor: 0, seenCount: 0, sawAt: -9, tumble: 0 },
    ph1: rnd() * Math.PI * 2, ph2: rnd() * Math.PI * 2,
    limit: 0, stats: { hops: 0, leaps: 0, falls: 0, bonks: 0, climbed: 0, flyCatch: false, maxSwing: 0, grabs: 0 },
    winAt: 0, catchPos: null,
  };
  // how far he has floated up after t seconds (he eases into full speed)
  const rise = (t) => M.rise * (M.easeStart * t + (1 - M.easeStart) * (t < M.easeSeconds ? (t * t) / (2 * M.easeSeconds) : t - M.easeSeconds / 2));
  S.limit = (M.y0 - M.escapeY) / M.rise + (1 - M.easeStart) * M.easeSeconds / 2;
  const emit = (type, o) => S.events.push(Object.assign({ type, t: S.t }, o || {}));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Mops's path through the sky (before he paddles toward Squatch). Same every time for the same seed.
  function mopsBase(t) {
    const grow = 1 + 0.35 * Math.min(1, t / S.limit);
    return { x: M.cx + M.ax * grow * Math.sin(M.wx * t + S.ph1), y: M.y0 - rise(t) + M.ay * Math.sin(M.wy * t + S.ph2) };
  }
  function mopsAt(t) { const b = mopsBase(t); return { x: b.x + S.mops.ox, y: b.y + S.mops.oy }; }
  const hands = () => ({ x: S.sq.x, y: S.sq.y });
  function ropeTip(r) { return { x: r.ax + r.len * Math.sin(r.th), y: r.ay + r.len * Math.cos(r.th) }; }
  function setHandsOnRope() { const q = S.sq, r = ropes[q.rope]; q.x = r.ax + q.r * Math.sin(q.th); q.y = r.ay + q.r * Math.cos(q.th); }

  { const b0 = mopsBase(0); S.mops.x = b0.x; S.mops.y = b0.y; }
  function start() {
    S.phase = "play"; S.t = 0;
    const b = mopsBase(0); S.mops.x = b.x; S.mops.y = b.y;
    emit("start");
  }

  // ---- what he can do ----
  // Tap a rope's end while standing: he bounds up to it.
  function leap(i) {
    const q = S.sq; if (S.phase !== "play" || q.mode !== "ground") return false;
    i = clamp(i | 0, 0, ropes.length - 1); const tip = ropeTip(ropes[i]), Tl = T.leapSeconds;
    q.vx = (tip.x - q.x) / Tl; q.vy = (tip.y - q.y) / Tl - 0.5 * g * Tl;
    q.mode = "fly"; q.fromRope = -1; q.cool = { rope: -1, until: 0 }; q.face = q.vx >= 0 ? 1 : -1; q.leapT = S.t; S.stats.leaps++;
    emit("leap", { rope: i });
    return true;
  }
  function letGo() {
    const q = S.sq; if (S.phase !== "play" || q.mode !== "rope") return false;
    const r = ropes[q.rope], sp = q.r * q.om;
    q.vx = sp * Math.cos(q.th); q.vy = -sp * Math.sin(q.th);
    r.th = q.th; r.om = q.om * q.r / r.len;
    q.mode = "fly"; q.fromRope = q.rope; q.cool = { rope: q.rope, until: S.t + T.grabCoolSeconds }; q.rope = -1; q.leapT = S.t - 9; q.face = q.vx >= 0 ? 1 : -1;
    emit("release", { speed: Math.hypot(q.vx, q.vy) });
    return true;
  }
  function grab(i, atHands) {
    const q = S.sq, r = ropes[i];
    const dx = q.x - r.ax, dy = q.y - r.ay, d = Math.hypot(dx, dy);
    const th = Math.atan2(dx, dy), len = clamp(d, T.minRope, r.len);
    // keep only the speed along the swing; the rest is absorbed by the rope
    const tx = Math.cos(th), ty = -Math.sin(th);
    const vt = q.vx * tx + q.vy * ty;
    q.mode = "rope"; q.rope = i; q.th = clamp(th, -T.maxAngle, T.maxAngle); q.r = len; q.om = clamp(vt / len, -T.maxSpin, T.maxSpin);
    setHandsOnRope();
    if (q.fromRope >= 0 && q.fromRope !== i) { S.stats.hops++; S.points += T.pointsHop; emit("hop", { rope: i }); }
    q.fromRope = -1; S.stats.grabs++;
    emit("grab", { rope: i, speed: Math.abs(vt) });
  }
  // the nearest rope his hands touch (a rope is a line from the rail to its swinging end)
  function ropeTouch(x, y, t) {
    let best = -1, bd = 1e9;
    for (const r of ropes) {
      if (S.sq.cool.rope === r.i && t < S.sq.cool.until) continue;
      const ex = Math.sin(r.th), ey = Math.cos(r.th), dx = x - r.ax, dy = y - r.ay;
      const s = dx * ex + dy * ey, perp = Math.abs(dx * ey - dy * ex);
      if (s < T.minRope - 8 || s > r.len + 12) continue;
      if (perp <= T.grabRadius && perp < bd) { bd = perp; best = r.i; }
    }
    return best;
  }

  // ---- the prediction (used for the dotted path he sees, and by the pretend player) ----
  // Where would his hands go if he let go now? Returns { pts:[[x,y],...], kind:"catch"|"rope"|"land"|"none", rope, t, mops }
  function predictRelease(maxT, mopsAtFn) {
    const q = S.sq; let x, y, vx, vy;
    if (q.mode === "rope") { const sp = q.r * q.om; x = q.x; y = q.y; vx = sp * Math.cos(q.th); vy = -sp * Math.sin(q.th); }
    else if (q.mode === "fly") { x = q.x; y = q.y; vx = q.vx; vy = q.vy; }
    else return { pts: [], kind: "none" };
    const pts = [[x, y]], h = 1 / 30, mf = mopsAtFn || mopsAt;
    const cool = q.mode === "rope" ? { rope: q.rope, until: S.t + T.grabCoolSeconds } : q.cool;
    const rs = ropes.map((r) => ({ ax: r.ax, ay: r.ay, len: r.len, th: q.mode === "rope" && r.i === q.rope ? q.th : r.th, i: r.i }));
    for (let t = 0; t < maxT; t += h) {
      vy += g * h; vx *= 1 - T.airDrag * h; vy *= 1 - T.airDrag * h; x += vx * h; y += vy * h;
      if (y < T.ceilingY) { y = T.ceilingY; vy = Math.abs(vy) * 0.3; }
      x = clamp(x, T.wallX, RR_FIELD.w - T.wallX);
      pts.push([x, y]);
      const m = mf(S.t + t + h);
      if (Math.hypot(x - m.x, y - m.y) <= M.catchRadius) return { pts, kind: "catch", t: t + h, mops: m };
      if (y >= RR_GROUND - RR_HAND) return { pts, kind: "land", t: t + h };
      for (const r of rs) {
        if (cool.rope === r.i && S.t + t < cool.until) continue;
        const ex = Math.sin(r.th), ey = Math.cos(r.th), dx = x - r.ax, dy = y - r.ay, s = dx * ex + dy * ey, perp = Math.abs(dx * ey - dy * ex);
        if (s >= T.minRope - 8 && s <= r.len + 12 && perp <= T.grabRadius) return { pts, kind: "rope", rope: r.i, t: t + h };
      }
    }
    return { pts, kind: "none", t: maxT };
  }

  // ---- one step of time ----
  function update(dt) {
    if (S.phase === "intro") return;
    S.t += dt;
    const q = S.sq;
    // the ropes sway by themselves (the one he holds follows him)
    for (const r of ropes) {
      if (q.mode === "rope" && q.rope === r.i) { r.th = q.th; r.om = q.om * q.r / r.len; continue; }
      const wind = Math.sin(S.t * 0.7 + r.i * 2.1) * 0.012;
      r.om += (-(g / (0.62 * r.len)) * Math.sin(r.th) - 0.22 * r.om + wind) * dt; r.th += r.om * dt;
    }
    if (S.phase === "play") {
      stepMops(dt);
      stepSquatch(dt);
      // being found by Mops is the same everywhere: hearts, and he paddles over
      const m = S.mops, h = hands();
      if (S.phase === "play" && Math.hypot(h.x - m.x, h.y - m.y) <= M.catchRadius) caught();
      else if (S.phase === "play" && m.y <= M.escapeY) { S.phase = "lost"; S.endReason = "gone"; S.endAt = S.t; emit("lose"); }
    } else {
      // the end scenes: Mops carries on drifting up if he got away
      if (S.phase === "lost") { S.in.dx = 0; S.in.dy = 0; stepMops(dt, true); if (q.mode === "fly") flyStep(dt); else if (q.mode === "rope") stepSquatch(dt); }
    }
  }
  function caught() {
    const q = S.sq; S.catchPos = { x: q.x, y: q.y, mode: q.mode, mx: S.mops.x, my: S.mops.y };
    S.stats.flyCatch = q.mode === "fly";
    S.phase = "won"; S.endReason = "won"; S.endAt = S.t;
    const left = Math.max(0, S.limit - S.t);
    S.points += T.pointsWin + Math.round(left) * T.pointsPerSecondLeft + (S.stats.flyCatch ? T.pointsLeapCatch : 0);
    emit("win", { fly: S.stats.flyCatch });
  }
  function stepMops(dt, afterLose) {
    const m = S.mops, q = S.sq, b = mopsBase(S.t), pb = mopsBase(S.t - 0.05);
    // does he see Squatch? (his cone points the way he drifts; anything very close counts whichever way he faces)
    const vxb = b.x - pb.x; if (Math.abs(vxb) > 0.01) m.f = vxb > 0 ? 1 : -1;
    const dx = q.x - m.x, dy = (q.y + 14) - (m.y - 8), d = Math.hypot(dx, dy);
    let sees = false;
    if (!afterLose) {
      const ang = Math.abs(Math.atan2(dy, dx * m.f));         // angle from the way he faces
      sees = d <= M.closeSight || (d <= M.sightLength && ang <= M.sightHalfAngle);
    }
    if (sees && !m.sees) { m.seenCount++; m.sawAt = S.t; emit("seen"); }
    m.sees = sees; m.seenFor = sees ? m.seenFor + dt : 0;
    // felt consequence: he paddles over to Squatch (a little); when he loses sight he drifts back to his path
    if (sees && d > 1) { m.ox += (dx / d) * M.paddle * dt; m.oy += (dy / d) * M.paddle * dt; const o = Math.hypot(m.ox, m.oy); if (o > M.paddleMax) { m.ox *= M.paddleMax / o; m.oy *= M.paddleMax / o; } }
    else { const k = Math.exp(-M.settle * dt); m.ox *= k; m.oy *= k; }
    if (afterLose) m.oy -= (50 + 120 * (S.t - S.endAt)) * dt;   // he gets away: faster and faster
    const px = m.x, py = m.y; m.x = b.x + m.ox; m.y = b.y + m.oy; m.vx = (m.x - px) / Math.max(dt, 1e-4); m.vy = (m.y - py) / Math.max(dt, 1e-4);
    m.tumble = Math.sin(S.t * 1.3) * 0.45;
  }
  function flyStep(dt) {
    const q = S.sq;
    q.vx += T.airSteer * S.in.dx * dt * (S.phase === "play" ? 1 : 0);
    q.vy += g * dt; q.vx *= 1 - T.airDrag * dt; q.vy *= 1 - T.airDrag * dt;
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.vx > 5) q.face = 1; else if (q.vx < -5) q.face = -1;
    if (q.y < T.ceilingY) { q.y = T.ceilingY; if (q.vy < -30) { S.stats.bonks++; emit("bonk"); } q.vy = Math.abs(q.vy) * 0.3; }
    if (q.x < T.wallX) { q.x = T.wallX; q.vx = Math.abs(q.vx) * 0.3; } if (q.x > RR_FIELD.w - T.wallX) { q.x = RR_FIELD.w - T.wallX; q.vx = -Math.abs(q.vx) * 0.3; }
    if (q.y >= RR_GROUND - RR_HAND && q.vy > 0) {
      const sp = Math.hypot(q.vx, q.vy);
      q.y = RR_GROUND - RR_HAND; q.mode = "ground"; q.vx = q.vy = 0; q.rope = -1; S.stats.falls++; emit("land", { speed: sp });
    }
  }
  function stepSquatch(dt) {
    const q = S.sq, inp = S.in;
    if (q.mode === "ground") return;
    if (q.mode === "fly") {
      flyStep(dt);
      if (q.mode === "fly") { const i = ropeTouch(q.x, q.y, S.t); if (i >= 0) grab(i); }
      return;
    }
    // on a rope
    const r = ropes[q.rope];
    const climb = clamp(inp.dy, -1, 1), nr = clamp(q.r - T.climbSpeed * climb * dt, T.minRope, r.len);
    if (nr !== q.r) {
      if (T.climbBoost) q.om *= clamp(q.r / nr, 0.97, 1.03) ** T.climbBoost;
      if (nr < q.r) S.stats.climbed += q.r - nr;
      q.r = nr;
    }
    const acc = -(g / q.r) * Math.sin(q.th) + (T.push * clamp(inp.dx, -1, 1)) / q.r - T.ropeDamping * q.om;
    q.om = clamp(q.om + acc * dt, -T.maxSpin, T.maxSpin); q.th += q.om * dt;
    if (q.th > T.maxAngle) { q.th = T.maxAngle; if (q.om > 0) q.om *= -0.25; }
    if (q.th < -T.maxAngle) { q.th = -T.maxAngle; if (q.om < 0) q.om *= -0.25; }
    // the side posts of the hangar: the swing stops there (a soft bump)
    { const sx = r.ax + q.r * Math.sin(q.th); if (sx > RR_FIELD.w - T.wallX) { q.th = Math.asin(clamp((RR_FIELD.w - T.wallX - r.ax) / q.r, -1, 1)); if (q.om > 0) q.om *= -0.3; }
      else if (sx < T.wallX) { q.th = Math.asin(clamp((T.wallX - r.ax) / q.r, -1, 1)); if (q.om < 0) q.om *= -0.3; } }
    setHandsOnRope();
    if (Math.abs(q.th) > S.stats.maxSwing) S.stats.maxSwing = Math.abs(q.th);
    if (Math.abs(q.om) > 0.01) q.face = q.om > 0 ? 1 : -1;
    // the ceiling is the rail
    if (q.y < T.ceilingY) { q.r = Math.max(T.minRope, q.r - 1); setHandsOnRope(); }
  }
  // finger input: where is the finger, relative to his hands, in field units (null = no finger)
  function setFinger(fx, fy) {
    if (fx == null) { S.in.dx = 0; S.in.dy = 0; return; }
    const h = hands(), dz = 14, full = 46;
    const f = (d) => (Math.abs(d) < dz ? 0 : Math.sign(d) * Math.min(1, (Math.abs(d) - dz) / (full - dz)));
    S.in.dx = f(fx - h.x); S.in.dy = f(h.y - fy);
  }
  function setKeys(dx, dy) { S.in.dx = dx; S.in.dy = dy; }
  return { S, ropes, start, update, leap, letGo, setFinger, setKeys, predictRelease, mopsAt, mopsBase, ropeTip, hands, grab };
}
