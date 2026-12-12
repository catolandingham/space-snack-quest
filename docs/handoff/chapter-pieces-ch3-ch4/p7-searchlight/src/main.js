/* ===== THE PIECE =====
   startPiece(canvas, { onEnd }) -> onEnd({ won, passed: true, points }) exactly once.
   Words on screen: all PROPOSED unless marked (WORDS.md). */
const WORDS = {
  mopsIntro1: "Gate's past the lights. Stay hidden, kiddo.",
  mopsIntro2: "When a light comes, hop in a can!",
  mopsWin: "That's my kiddo!",
  secShout: "SECURITY!",                                                         // the repo's sSec shout (20-ch2.js)
  lostYou: "They lost you.",                                                     // the repo's own (25-capture.js lostYou)
  causeLight: "The searchlight found Squatch on the dock. Security caught him.",  // the repo's CAPTURES.light4.cause
  causeGate: "The gate bot saw Squatch on the dock. Security caught him.",        // the repo's CAPTURES.gate4.cause
  jokeLight: ["WOOKIE?! IN THE LIGHT!", "...Must be a big dog. Resuming sweep."], // the repo's CAPTURES.light4.joke (the bot's two lines)
  jokeGate: ["Say CHEESE! Proof of a Wookiee!", "...Photo is blurry. Back to my gate."], // the repo's CAPTURES.gate4.joke
  timeUp: "Dock patrol! Curfew! Fur on the dock!",                               // PROPOSED: the stretch clock is the piece's own (not in the core), so no LOCKUP card
  neverCaught: SS_NEVER_CAUGHT,                                                  // the repo's "Never caught! +250"
  next: "NEXT", go: "GO", tryAgain: "TRY AGAIN", ok: "OK",
  hide: "HIDE", comeOut: "COME OUT", sing: "SING", skip: "SKIP",
  winTitle: "MADE IT!",
  time: "Time", caught: "Lockups", points: "Points", best: "Best", stretch: "Stretch",
  playAgain: "PLAY AGAIN", backToStory: "BACK TO THE STORY",
  botName: "Port bot", gate: "GATE", port: "PORT", dockA: "DOCK A", dockB: "DOCK B",
};

// AUDIT 2026-12-10: the game's sound button rules. startPiece(canvas, { onEnd, sound }): sound false (or a function that
// returns false) keeps the piece silent, as the game's speaker button says; left out (opened on its own) it plays after the first tap.
function ssSoundAllowed(o) { const v = o && o.sound; try { return typeof v === "function" ? !!v() : v !== false; } catch (e) { return false; } }
function startPiece(canvas, opts) {
  opts = opts || {};
  const ctx = canvas.getContext("2d");
  const WW = TUNING.world.w, WH = TUNING.world.h;
  const S = {
    state: "intro", introStep: 0, stretch: 0, catches: 0, points: 0, time: 0, t: 0, lt: 0,
    sq: null, bot: null, things: [], blockers: [], walkRects: [], sightRects: [], grid: null, cans: [],
    meters: [], caughtT: 0, caughtLine: "", caughtStep: 0, caughtBy: null, clearT: 0, endStep: 0, result: null,
    mopsLeaveT: -1, shake: 0, flash: 0, floats: [], buttons: [], pressed: null, ended: false, singT: -1, singCool: 0, notes: [],
    keys: {}, drag: null, best: 0, sec: null, lostT: 0, shoutT: 0, setbacks: 0, stretchCleared: 0, lastWalkStep: 0, lineN: 0, winT: 0,
    stats: { caughtBy: { light: 0, bot: 0, bump: 0, time: 0 } },
  };
  try { S.best = +(localStorage.getItem("ssq-searchlight-best") || 0); } catch (e) { S.best = 0; }
  let L = null, dpr = 1, raf = 0, lastNow = 0, running = true;

  /* ---------- sound (Web Audio, made in code, only after the first tap) ---------- */
  let AC = null;
  function audio() { if (!ssSoundAllowed(opts)) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === "suspended") AC.resume(); return AC; }
  function tone(f, dur, type, vol, f2, delay) {
    if (!AC || S.ended || !ssSoundAllowed(opts)) return; const t0 = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, hp) {
    if (!AC || S.ended || !ssSoundAllowed(opts)) return; const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp || 800;
    src.buffer = b; g.gain.value = vol || 0.06; src.connect(f); f.connect(g); g.connect(AC.destination); src.start();
  }
  const SND = {
    tap: () => tone(660, 0.06, "triangle", 0.08),
    step: () => noise(0.04, 0.025, 2400),
    hop: () => { tone(260, 0.12, "sine", 0.1, 420); },
    lid: () => { tone(180, 0.1, "square", 0.05, 90); noise(0.08, 0.06, 1200); },
    out: () => { tone(420, 0.1, "sine", 0.09, 240); },
    huh: () => { tone(420, 0.1, "triangle", 0.1); tone(560, 0.14, "triangle", 0.1, null, 0.1); },
    whir: () => tone(300, 0.18, "sawtooth", 0.03, 520),
    alarm: () => { for (let k = 0; k < 4; k++) tone(k % 2 ? 620 : 880, 0.16, "square", 0.07, null, k * 0.17); },
    click: () => { noise(0.05, 0.09, 3000); tone(1400, 0.05, "square", 0.05); },
    note: (k) => { [392, 440, 523, 587][k % 4] && tone([392, 440, 523, 587][k % 4], 0.3, "triangle", 0.1); },
    beep: () => { tone(880, 0.07, "square", 0.04); tone(660, 0.09, "square", 0.04, null, 0.09); },
    clear: () => { [523, 659, 784].forEach((f, k) => tone(f, 0.16, "triangle", 0.1, null, k * 0.09)); },
    win: () => { [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.22, "triangle", 0.11, null, k * 0.12)); },
    lose: () => { [392, 330, 262].forEach((f, k) => tone(f, 0.28, "sawtooth", 0.06, null, k * 0.2)); },
  };

  /* ---------- the dock ---------- */
  function footRect(th) { const [w, d] = SL_FOOT[th.kind]; return { x: th.x - w / 2, y: th.y - d / 2, w, h: d }; }
  const WALL_Y = 100; // the top wall: only the gate door can be walked into
  function loadStretch(n) {
    const D = LOT[n];
    S.stretch = n;
    S.cans = D.cans.map((c, i) => Object.assign({ i }, c));
    S.things = D.things.map((t) => Object.assign({}, t));
    S.blockers = S.things.map(footRect).concat(S.cans.map((c) => ({ x: c.x - 23, y: c.y - 8, w: 46, h: 16 })));
    S.walkRects = S.blockers.slice();
    S.sightRects = S.blockers.concat([{ x: 0, y: 0, w: WW, h: WALL_Y - 4 }]);
    buildGrid();
    resetPlayers();
  }
  function resetPlayers() {
    const D = LOT[S.stretch];
    S.sq = { x: D.start[0], y: D.start[1], pose: "stand", poseT: 0, path: [], walking: false, can: -1, goHide: -1, after: null, fromX: 0, fromY: 0 };
    S.lt = 0; S.stretchT = 0; S.singT = -1; S.singCool = 0; S.notes = [];
    S.meters = D.lights.map(() => 0); S.lightMark = -1; S.lightAlarm = -1;
    if (D.bot) { const f = firstFace(D.bot); S.bot = { x: D.bot.post[0], y: D.bot.post[1], face: f, mode: "watch", step: 0, phase: 0, t: 0, meter: 0, listenT: 0, mark: null, alarm: false, walkT: 0, glance: 0 }; }
    else S.bot = null;
    S.drag = null; S.keys = {}; S.sec = null; S.shoutT = 0;
  }
  function firstFace(B) { const r = B.rounds[0]; if (r.sweep) return r.sweep[0]; return r.look; }

  /* ---------- the lights: where each lit patch is at time t (a pure function, so the pretend player can look ahead) ---------- */
  function routeLegs(route) {
    if (route._legs) return route._legs;
    const P = route.pts, n = P.length, legs = [];
    const add = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); legs.push({ a, b, len, move: len / route.speed, dur: len / route.speed + (route.wait || 0) }); };
    if (route.loop) for (let i = 0; i < n; i++) add(P[i], P[(i + 1) % n]);
    else { for (let i = 0; i < n - 1; i++) add(P[i], P[i + 1]); for (let i = n - 1; i > 0; i--) add(P[i], P[i - 1]); }
    route._legs = legs; route._cycle = legs.reduce((s, l) => s + l.dur, 0);
    return legs;
  }
  function lightPos(lt, t) {
    const R = lt.route, legs = routeLegs(R); let tt = ((t + (lt.t0 || 0)) % R._cycle + R._cycle) % R._cycle;
    for (const l of legs) { if (tt < l.dur) { const k = Math.min(1, tt / l.move); return { x: l.a[0] + (l.b[0] - l.a[0]) * k, y: l.a[1] + (l.b[1] - l.a[1]) * k }; } tt -= l.dur; }
    return { x: legs[0].a[0], y: legs[0].a[1] };
  }
  // is a standing Squatch at (px,py) inside the lit patch at (cx,cy)? the drawn patch is exactly this (less the small fair edge)
  function inPool(lt, c, px, py, pad) {
    pad = pad == null ? TUNING.lightPad : pad;
    const dx = (px - c.x) / Math.max(1, lt.rx - pad), dy = (py - 8 - c.y) / Math.max(1, lt.ry - pad);
    return dx * dx + dy * dy < 1;
  }

  /* ---------- geometry ---------- */
  const angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  function rayRect(ox, oy, dx, dy, r) {
    let t0 = 0, t1 = Infinity;
    for (const [o, d, lo, hi] of [[ox, dx, r.x, r.x + r.w], [oy, dy, r.y, r.y + r.h]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; }
      let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity;
    }
    return t0;
  }
  function rayHit(ox, oy, a, len) { let best = len; const dx = Math.cos(a), dy = Math.sin(a); for (const r of S.sightRects) { const t = rayRect(ox, oy, dx, dy, r); if (t < best) best = t; } return best; }
  const botEye = (B) => ({ x: B.x, y: B.y - 2 });
  const botBlind = (B) => B.mode === "toCan" || B.mode === "listen";
  // the one sight test for the bot: the drawn cone is exactly this
  function botSees(B, px, py, half, len) {
    if (!B || botBlind(B)) return false;
    const e = botEye(B), dx = px - e.x, dy = py - e.y, d = Math.hypot(dx, dy);
    if (d > (len || TUNING.botConeLen)) return false;
    const a = Math.atan2(dy, dx);
    if (Math.abs(angDiff(a, B.face)) > (half || TUNING.botConeHalf)) return false;
    return rayHit(e.x, e.y, a, d) >= d - 0.01;
  }
  function conePoly(B) {
    const e = botEye(B), N = 64, P = [[e.x, e.y]];
    for (let k = 0; k <= N; k++) { const a = B.face - TUNING.botConeHalf + (2 * TUNING.botConeHalf * k) / N, d = rayHit(e.x, e.y, a, TUNING.botConeLen); P.push([e.x + Math.cos(a) * d, e.y + Math.sin(a) * d]); }
    return P;
  }

  /* ---------- walking: a grid path round the things ---------- */
  const CELL = 10, GW = Math.ceil(WW / CELL), GH = Math.ceil(WH / CELL);
  function blockedAt(x, y) {
    const r = TUNING.footRadius, D = LOT[S.stretch], ex = D.exit;
    if (x < 8 || x > WW - 8 || y > WH - 6) return true;
    if (y < WALL_Y + 4) { if (!(x > ex.x + 10 && x < ex.x + ex.w - 10 && y > 20)) return true; }
    for (const b of S.walkRects) if (x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) return true;
    return false;
  }
  function buildGrid() { const g = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) g[j * GW + i] = blockedAt(i * CELL + CELL / 2, j * CELL + CELL / 2) ? 1 : 0; S.grid = g; }
  function segFree(ax, ay, bx, by) { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 4); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (blockedAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false; } return true; }
  function nearestFree(x, y) {
    if (!blockedAt(x, y)) return [x, y];
    for (let r = 4; r < 200; r += 4) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!blockedAt(px, py)) return [px, py]; }
    return null;
  }
  function findPath(sx, sy, tx, ty) {
    const goal = nearestFree(tx, ty); if (!goal) return [];
    if (segFree(sx, sy, goal[0], goal[1])) return [goal];
    const si = Math.max(0, Math.min(GW - 1, Math.floor(sx / CELL))), sj = Math.max(0, Math.min(GH - 1, Math.floor(sy / CELL)));
    const gi = Math.max(0, Math.min(GW - 1, Math.floor(goal[0] / CELL))), gj = Math.max(0, Math.min(GH - 1, Math.floor(goal[1] / CELL)));
    const N = GW * GH, gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N), open = [];
    const h = (i, j) => Math.hypot(i - gi, j - gj);
    const s0 = sj * GW + si; gs[s0] = 0; open.push([h(si, sj), s0]);
    let found = -1, guard = 0;
    while (open.length && guard++ < 6000) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      const [, c] = open.splice(bi, 1)[0]; if (closed[c]) continue; closed[c] = 1;
      const ci = c % GW, cj = (c - ci) / GW; if (ci === gi && cj === gj) { found = c; break; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        const nk = nj * GW + ni; if (S.grid[nk] && nk !== s0) continue;
        if (di && dj && (S.grid[cj * GW + ni] || S.grid[nj * GW + ci])) continue;
        const ng = gs[c] + (di && dj ? 1.414 : 1); if (ng < gs[nk]) { gs[nk] = ng; from[nk] = c; open.push([ng + h(ni, nj), nk]); }
      }
    }
    if (found < 0) return [];
    const pts = []; for (let c = found; c >= 0 && c !== s0; c = from[c]) { const ci = c % GW, cj = (c - ci) / GW; pts.push([ci * CELL + CELL / 2, cj * CELL + CELL / 2]); }
    pts.reverse(); pts[pts.length - 1] = goal;
    const out = []; let ax = sx, ay = sy, k = 0;
    while (k < pts.length) { let far = k; for (let m = pts.length - 1; m > k; m--) if (segFree(ax, ay, pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); [ax, ay] = pts[far]; k = far + 1; }
    return out;
  }

  /* ---------- Squatch: walking, hiding ---------- */
  const open = () => S.sq.pose === "stand" || S.sq.pose === "hopin" || S.sq.pose === "hopout"; // can the lights and the bot see him?
  const canFront = (c) => ({ x: c.x, y: c.y + 22 });
  function walkTo(x, y) {
    const q = S.sq; q.goHide = -1;
    if (q.pose === "hidden" || q.pose === "hopin") { q.after = { walk: [x, y] }; if (q.pose === "hidden") startHopOut(); return; }
    if (q.pose === "hopout") { q.after = { walk: [x, y] }; return; }
    q.path = findPath(q.x, q.y, x, y);
  }
  function goHide(ci) {
    const q = S.sq, c = S.cans[ci]; if (!c) return;
    if (q.pose === "hidden") { if (q.can === ci) return; q.after = { hide: ci }; startHopOut(); return; }
    if (q.pose === "hopin") return;
    if (q.pose === "hopout") { q.after = { hide: ci }; return; }
    q.goHide = ci; const f = canFront(c);
    if (Math.hypot(q.x - f.x, q.y - f.y) <= TUNING.hopReach) { startHopIn(ci); return; }
    q.path = findPath(q.x, q.y, f.x, f.y);
  }
  function nearestCan() {
    const q = S.sq; let best = -1, bd = 1e9;
    S.cans.forEach((c, i) => { const f = canFront(c), d = Math.hypot(q.x - f.x, q.y - f.y) + (f.y > q.y + 30 ? 40 : 0); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function startHopIn(ci) {
    const q = S.sq; q.pose = "hopin"; q.poseT = 0; q.can = ci; q.goHide = -1; q.path = []; q.fromX = q.x; q.fromY = q.y; q.after = null; S.drag = null; SND.hop();
  }
  function startHopOut() { const q = S.sq; if (q.pose !== "hidden") return; q.pose = "hopout"; q.poseT = 0; q.path = []; SND.out(); }
  function toggleHide() {
    const q = S.sq;
    if (q.pose === "hidden") { q.after = null; startHopOut(); }
    else if (q.pose === "stand") { const ci = nearestCan(); if (ci >= 0) goHide(ci); }
    else if (q.pose === "hopin") q.after = { out: true };
  }
  function hideIndex() { return S.sq.pose === "hidden" || S.sq.pose === "hopin" ? S.sq.can : -1; }
  function sing() {
    const q = S.sq; if (S.stretch !== 2 || q.pose !== "hidden" || S.singCool > 0 || S.state !== "play") return false;
    S.singT = 0; S.singCool = TUNING.singCooldownSec; S.noteN = 0; SND.note(0); return true;
  }

  /* ---------- the gate bot's rounds ---------- */
  function turnToward(B, a, dt, rate) { const d = angDiff(a, B.face), m = (rate || TUNING.botTurnRate) * dt; if (Math.abs(d) <= m) { B.face = a; return true; } B.face += Math.sign(d) * m; return false; }
  function botRounds(B, dt, ext) {
    const D = LOT[S.stretch].bot, post = D.post; B.walkT = 0;
    const can = (ext && ext.can) || S.cans[S.sq.can] || null;
    if (B.mode === "toCan" || B.mode === "listen") {
      const c = ext && ext.canPos ? ext.canPos : null; // the can he is listening to
      if (B.mode === "toCan") {
        const dx = c.x - B.x, dy = c.y - B.y, d = Math.hypot(dx, dy), stop = TUNING.botListenDist;
        turnToward(B, Math.atan2(dy, dx), dt, 5);
        if (d <= stop + 0.5) { B.mode = "listen"; B.listenT = TUNING.botListenSec; }
        else { const m = Math.min(d - stop, TUNING.botSpeed * dt); B.x += (dx / d) * m; B.y += (dy / d) * m; B.walkT = 1; }
      } else { turnToward(B, Math.atan2(c.y - B.y, c.x - B.x), dt, 5); B.listenT -= dt; if (B.listenT <= 0) B.mode = "return"; }
      return;
    }
    if (B.mode === "return") {
      const dx = post[0] - B.x, dy = post[1] - B.y, d = Math.hypot(dx, dy);
      if (d < 0.5) { B.x = post[0]; B.y = post[1]; B.mode = "watch"; B.step = 0; B.phase = 0; B.t = 0; return; }
      const a = Math.atan2(dy, dx); turnToward(B, a, dt, 4);
      const m = Math.min(d, TUNING.botSpeed * dt); B.x += (dx / d) * m; B.y += (dy / d) * m; B.walkT = 1; return;
    }
    // watching from the post
    const st = D.rounds[B.step], next = () => { B.step = (B.step + 1) % D.rounds.length; B.phase = 0; B.t = 0; };
    if (st.look != null) { if (B.phase === 0) { if (turnToward(B, st.look, dt)) B.phase = 1; return; } B.t += dt; if (B.t >= st.sec) next(); }
    else if (st.sweep) { if (B.phase === 0) { if (turnToward(B, st.sweep[0], dt)) B.phase = 1; return; } B.t += dt; const k = Math.min(1, B.t / st.sec); B.face = st.sweep[0] + (st.sweep[1] - st.sweep[0]) * k; if (k >= 1) next(); }
  }
  function canPosOf() { const c = S.cans[S.sq.can] || S.cans[0]; return { x: c.x, y: c.y + 4 }; }
  function botStep(dt) { botRounds(S.bot, dt, { canPos: canPosOf() }); }

  /* ---------- one step of play ---------- */
  function stepPlay(dt) {
    S.time += dt; S.lt += dt; S.stretchT += dt;
    const q = S.sq, D = LOT[S.stretch], B = S.bot;
    // hopping in and out
    if (q.pose === "hopin") {
      q.poseT += dt; const c = S.cans[q.can], k = Math.min(1, q.poseT / TUNING.hopInSec);
      q.x = q.fromX + (c.x - q.fromX) * k; q.y = q.fromY + (c.y + 4 - q.fromY) * k;
      if (k >= 1) { q.pose = "hidden"; S.hidOnce = true; q.x = c.x; q.y = c.y + 4; SND.lid(); S.meters = S.meters.map(() => 0); if (B) B.meter = 0;
        if (q.after) { const a = q.after; q.after = null; if (a.out) startHopOut(); } }
    } else if (q.pose === "hopout") {
      q.poseT += dt;
      if (q.poseT >= TUNING.hopOutSec) { const c = S.cans[q.can]; q.pose = "stand"; q.x = c.x; q.y = c.y + 22; q.can = -1; if (q.after) { const a = q.after; q.after = null; if (a.walk) q.path = findPath(q.x, q.y, a.walk[0], a.walk[1]); else if (a.hide != null) goHide(a.hide); } }
    }
    let moved = false;
    if (q.pose === "stand") {
      const kx = (S.keys.right ? 1 : 0) - (S.keys.left ? 1 : 0), ky = (S.keys.down ? 1 : 0) - (S.keys.up ? 1 : 0);
      if (kx || ky) {
        q.path = []; q.goHide = -1; const n = Math.hypot(kx, ky), m = TUNING.walkSpeed * dt;
        const nx = q.x + (kx / n) * m, ny = q.y + (ky / n) * m;
        if (!blockedAt(nx, q.y)) q.x = nx; if (!blockedAt(q.x, ny)) q.y = ny; moved = true;
      } else if (q.path.length) {
        let m = TUNING.walkSpeed * dt;
        while (m > 0 && q.path.length) {
          const [tx, ty] = q.path[0], dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy);
          if (d <= m) { q.x = tx; q.y = ty; m -= d; q.path.shift(); } else { q.x += (dx / d) * m; q.y += (dy / d) * m; m = 0; }
        }
        moved = true;
      }
      if (q.goHide >= 0) { const f = canFront(S.cans[q.goHide]); if (Math.hypot(q.x - f.x, q.y - f.y) <= TUNING.hopReach && (!q.path.length || Math.hypot(q.x - f.x, q.y - f.y) < 8)) startHopIn(q.goHide); else if (!q.path.length) q.goHide = -1; }
    }
    q.walking = moved;
    if (moved && S.t - S.lastWalkStep > 0.26) { S.lastWalkStep = S.t; SND.step(); }
    // the song
    if (S.singT >= 0) {
      S.singT += dt; const nn = Math.floor(S.singT / 0.4);
      if (nn > (S.noteN || 0) - 0 && S.singT < TUNING.singSec) { S.noteN = nn; SND.note(nn); S.notes.push({ x: S.cans[q.can] ? S.cans[q.can].x : q.x, y: (S.cans[q.can] ? S.cans[q.can].y : q.y) - 90, t: 0, k: nn }); }
      if (S.singT >= TUNING.singSec) S.singT = -1;
      if (B && B.mode === "watch" && S.singT >= TUNING.singDelaySec && S.singT >= 0) { B.mode = "toCan"; B.mark = "?"; SND.huh(); }
      else if (B && B.mode === "listen") B.listenT = Math.max(B.listenT, 1.2);
    }
    if (S.singCool > 0) S.singCool -= dt;
    S.notes.forEach((n) => (n.t += dt)); S.notes = S.notes.filter((n) => n.t < 1.3);
    // the bot
    if (B) {
      const wasMode = B.mode; botStep(dt);
      if (wasMode !== B.mode && B.mode === "return") B.mark = null;
      if (B.mode === "listen") B.mark = "?"; if (B.mode === "watch" || B.mode === "return") { if (B.mark === "?" && B.meter <= 0) B.mark = null; }
    }
    // being seen
    let caughtBy = null;
    const lights = D.lights, openNow = open();
    lights.forEach((lt, i) => {
      const c = lightPos(lt, S.lt), inside = openNow && inPool(lt, c, q.x, q.y);
      if (inside) { if (S.meters[i] === 0) { SND.huh(); S.lightMark = i; } S.meters[i] += dt / TUNING.spotSec; if (S.meters[i] >= 1) caughtBy = caughtBy || { by: "light", i }; }
      else S.meters[i] = Math.max(0, S.meters[i] - dt / TUNING.forgetSec);
    });
    if (B) {
      const e = botEye(B), see = openNow && botSees(B, q.x, q.y);
      if (Math.hypot(q.x - B.x, q.y - B.y) < TUNING.botFeel && q.pose !== "hidden") caughtBy = caughtBy || { by: "bump" };
      if (see) { if (B.meter === 0) SND.huh(); B.meter += dt / TUNING.botSpotSec; B.mark = "?"; if (B.meter >= 1) caughtBy = caughtBy || { by: "bot" }; }
      else B.meter = Math.max(0, B.meter - dt / TUNING.forgetSec);
      if (!see && B.meter <= 0 && B.mode !== "listen") B.mark = null;
    }
    if (S.sec) { // security (the repo's qSec): in from the side; hidden (in a can) he gets away, reached: the LOCKUP card
      const r = ssSecStep(S.sec, dt, q.x, q.y, q.pose === "hidden" || q.pose === "hopin", { speed: TUNING.secSpeed, reach: TUNING.secReach, leaveSpeed: TUNING.secLeaveSpeed, midX: WW / 2, minX: -50, maxX: WW + 50 });
      if (r === "caught") return caught(S.sec.c);
      if (r === "lost") { S.sec = null; S.lostT = 2.5; S.lightAlarm = -1; if (B) { B.alarm = false; B.mark = null; } }
      S.meters = S.meters.map(() => 0); if (B) B.meter = 0;
    } else if (caughtBy && caughtBy.by !== "time") return sighted(caughtBy);
    if (!S.sec && S.stretchT >= TUNING.stretchSec[S.stretch]) return caught({ by: "time" });
    // the gate
    const ex = D.exit; if (q.pose === "stand" && q.x >= ex.x && q.x <= ex.x + ex.w && q.y >= ex.y && q.y <= ex.y + ex.h + 0) return S.stretch === 2 ? winRun() : clearStretch();
  }
  // somebody sees Squatch: they shout, security walks in from the side, and he has time to hide (the repo: sighting, then security, then the lockup card)
  function sighted(c) {
    const q = S.sq, B = S.bot;
    S.stats.caughtBy[c.by]++;
    S.sec = ssSecNew(c.by === "light" ? "light4" : "gate4", q.x < WW / 2 ? WW + 30 : -30, Math.min(WH - 30, q.y + 30)); S.sec.c = c;
    S.shoutT = 2.4; S.shake = 0.3; S.flash = 0.6; SND.alarm();
    if (c.by === "light") S.lightAlarm = c.i;
    if (B && (c.by === "bot" || c.by === "bump")) { B.mark = "!"; B.alarm = true; B.face = Math.atan2(q.y - B.y, q.x - B.x); B.mode = "watch"; }
  }
  function caught(c) { // security reached him (a LOCKUP), or the stretch clock ran out (a plain restart)
    const q = S.sq;
    S.state = "caught"; S.caughtT = 0; S.caughtStep = 0; S.caughtBy = c; S.sec = null; S.setbacks++;
    if (c.by !== "time") S.catches++;
    q.pose = "stand"; q.path = []; q.after = null; q.goHide = -1; S.drag = null; S.keys = {};
    S.shake = 0.45; SND.alarm();
    S.caughtLine = WORDS.timeUp;
  }
  function clearStretch() {
    S.state = "clear"; S.clearT = 0; S.points += TUNING.pointsPerStretch; S.stretchCleared = S.stretch + 1;
    S.sq.path = []; S.drag = null; S.keys = {};
    S.floats.push({ text: "+" + TUNING.pointsPerStretch, x: S.sq.x, y: S.sq.y - 70, t: 0 });
    SND.clear();
  }
  function winRun() {
    S.state = "won"; S.endStep = 0; S.sq.path = []; S.drag = null; S.keys = {}; S.stretchCleared = 3;
    S.points += TUNING.pointsPerStretch;
    const bonus = Math.max(0, Math.round((TUNING.parSec - S.time) * TUNING.timeBonusPerSec));
    S.timeBonus = bonus; S.points += bonus; if (S.catches === 0) S.points += TUNING.neverCaughtBonus;
    S.newBest = S.points > S.best; if (S.newBest) { S.best = S.points; try { localStorage.setItem("ssq-searchlight-best", String(S.best)); } catch (e) {} }
    S.result = { won: true, passed: true, points: S.points };
    SND.win();
  }
  function loseRun() {
    S.state = "lost"; S.endStep = 1;
    S.result = { won: false, passed: true, points: S.points };
    SND.lose();
  }
  function restartAll() {
    S.catches = 0; S.points = 0; S.time = 0; S.stretchCleared = 0; S.setbacks = 0; S.sec = null; S.lostT = 0; S.floats = []; S.result = null; S.timeBonus = 0; S.newBest = false;
    S.stats = { caughtBy: { light: 0, bot: 0, bump: 0, time: 0 } }; S.flash = 0; S.lightAlarm = -1;
    loadStretch(0); S.state = "play"; S.mopsLeaveT = -1;
  }
  function finish(res) {
    if (S.ended) return; S.ended = true; running = false; cancelAnimationFrame(raf); detach();
    if (AC) { try { AC.close(); } catch (e) {} AC = null; }
    if (typeof opts.onEnd === "function") opts.onEnd(res);
  }
  const skip = () => finish({ won: false, passed: true, points: 0 });

  /* ---------- frame ---------- */
  function update(dt) {
    S.t += dt;
    if (S.lostT > 0) S.lostT -= dt; if (S.shoutT > 0) S.shoutT -= dt;
    if (S.shake > 0) S.shake -= dt; if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
    S.floats.forEach((f) => (f.t += dt)); S.floats = S.floats.filter((f) => f.t < 1.2);
    if (S.mopsLeaveT >= 0 && S.mopsLeaveT < TUNING.mopsLeaveSec) S.mopsLeaveT += dt;
    if (S.state === "intro") S.lt += dt; // the lights sweep while Mops talks, so the first look teaches
    if (S.state === "play") stepPlay(dt);
    else if (S.state === "caught") { S.caughtT += dt; if (S.caughtT > 0.6) S.caughtStep = 1; }
    else if (S.state === "won") S.winT += dt;
    else if (S.state === "clear") {
      S.clearT += dt; const a = TUNING.clearPauseSec, f = TUNING.fadeSec;
      if (S.clearT >= a + f && !S.loadedNext) { S.loadedNext = true; loadStretch(S.stretch + 1); }
      if (S.clearT >= a + 2 * f) { S.state = "play"; S.loadedNext = false; }
    }
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - (lastNow || now)) / 1000)); lastNow = now;
    update(dt); draw();
    raf = requestAnimationFrame(loop);
  }

  /* ---------- layout ---------- */
  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = Math.max(200, r.width || window.innerWidth), H = Math.max(200, r.height || window.innerHeight);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const land = W > H * 1.05, hud = TUNING.hudH, ctrl = land ? 8 : TUNING.controlsH;
    const sideRoom = land ? 2 * (TUNING.bigButton + 40) : 12;
    const availW = W - sideRoom, availH = H - hud - ctrl;
    const sc = Math.max(0.2, Math.min(availW / WW, availH / WH));
    const ww = WW * sc, wh = WH * sc, wx = (W - ww) / 2, wy = hud + Math.max(0, (availH - wh) / 2);
    const bb = TUNING.bigButton;
    const hide = land ? { x: W - bb - 24, y: H - bb - 24, w: bb, h: bb } : { x: W - bb - 14, y: H - ctrl / 2 - bb / 2 + 4, w: bb, h: bb };
    ctx.save(); ctx.font = "800 14px " + SS_FONT; const sw = Math.max(TUNING.skipBtn, Math.ceil(ctx.measureText(WORDS.skip).width) + 32); ctx.restore();
    const skipR = land ? { x: 12, y: H - TUNING.skipBtn - 12, w: sw, h: TUNING.skipBtn } : { x: 12, y: H - TUNING.skipBtn - 14, w: sw, h: TUNING.skipBtn };
    const singR = land ? { x: 24, y: H - TUNING.skipBtn - 12 - 14 - bb, w: bb, h: bb } : { x: hide.x - bb - 14, y: hide.y, w: bb, h: bb };
    L = { W, H, land, sc, wx, wy, ww, wh, hide, sing: singR, skipR, ctrl };
  }
  const toScreen = (x, y) => ({ x: L.wx + x * L.sc, y: L.wy + y * L.sc });
  const toWorld = (x, y) => ({ x: (x - L.wx) / L.sc, y: (y - L.wy) / L.sc });

  /* ---------- drawing ---------- */
  function worldText(s, x, y, px, col, wt) { if (px * L.sc < 14) return; ctx.font = (wt || 800) + " " + px + "px " + SS_FONT; ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
  function text(s, x, y, px, col, wt, align) { ctx.font = (wt || 800) + " " + px + "px " + SS_FONT; ctx.fillStyle = col; ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
  function squatchMood() {
    const q = S.sq;
    if (S.state === "caught") return "worry";
    if (S.state === "clear" || S.state === "won") return "cheer";
    if (q.pose === "hopin" || q.pose === "hopout") return "worry";
    const m = S.meters.reduce((a, b) => Math.max(a, b), S.bot ? S.bot.meter : 0);
    if (m > 0.05) return q.walking ? "walk worry" : "worry";
    return q.walking ? "walk" : "idle";
  }
  function lightsNow() { const D = LOT[S.stretch]; return D.lights.map((lt) => Object.assign({ lt }, lightPos(lt, S.lt))); }
  function draw() {
    const { W, H, sc } = L;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, W, H);
    if (L.wx > 4) {
      ctx.fillStyle = "#6e3a2c"; ctx.fillRect(0, L.wy, W, L.wh);
      ctx.fillStyle = "rgba(255,255,255,.05)"; for (let k = 0; k < 14; k++) { const x = ((k * 173) % Math.max(1, W)), y = L.wy + ((k * 97) % Math.max(1, L.wh)); ctx.beginPath(); ctx.ellipse(x, y, 22 * sc, 6 * sc, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.save();
    let sx = 0, sy = 0; if (S.shake > 0) { sx = (Math.random() - 0.5) * 10 * S.shake; sy = (Math.random() - 0.5) * 10 * S.shake; }
    ctx.translate(L.wx + sx, L.wy + sy); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.rect(0, 0, WW, WH); ctx.clip();
    const n = S.stretch + 1, D = LOT[S.stretch], q = S.sq, B = S.bot;
    drawGround(ctx, n, WW, WH, worldText, S.t);
    // dusk: the dock is dim, and the lit patches show the floor in full colour
    { const top = 100, ls = lightsNow(); ctx.fillStyle = "rgba(14,10,40,.52)"; ctx.fillRect(0, top, WW, WH - top);
      ctx.save(); ctx.beginPath(); ls.forEach((l) => { ctx.moveTo(l.x + l.lt.rx, l.y); ctx.ellipse(l.x, l.y, l.lt.rx, l.lt.ry, 0, 0, Math.PI * 2); }); ctx.clip(); drawGround(ctx, n, WW, WH, worldText, S.t); ctx.restore(); }
    // the go-here: the gate patch
    if (S.state === "play" || S.state === "intro") {
      const x = D.exit; ssRR(ctx, x.x, x.y, x.w, x.h, 14); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fill();
      goBox(ctx, x.x + 4, x.y + 4, x.w - 8, x.h - 8, S.t, 520);
      // the first can on stretch 1 is the other "go here": hop in there first (only until he has hidden once)
      if (S.stretch === 0 && !S.hidOnce) { const c = D.cans[0]; ssRR(ctx, c.x - 40, c.y + 4, 80, 36, 12); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fill(); goBox(ctx, c.x - 36, c.y + 8, 72, 28, S.t, 520); }
    }
    const lights = lightsNow(), caughtNow = S.state === "caught";
    // the lit patches (under everything that stands on the ground)
    lights.forEach((l, i) => { const heat = Math.min(1, S.meters[i]), alarm = caughtNow && S.lightAlarm === i; drawPool(ctx, l.x, l.y, l.lt.rx, l.lt.ry, heat, alarm, S.t); });
    // the bot's sight cone: Chapter 1's own look (ssDrawCone, shared/piece-common.js); the lit patches above are the searchlights (lights, not sight cones)
    if (B && !botBlind(B) && !caughtNow) {
      const P = conePoly(B), e = botEye(B), q0 = S.sq;
      ssDrawCone(ctx, { x: e.x, y: e.y, a: B.face, half: TUNING.botConeHalf, len: TUNING.botConeLen, kind: "robot" },
        { px: q0.x, py: q0.y - 26, S: TUNING.squatchSize, inside: !!(open() && botSees(B, q0.x, q0.y)), tucked: q0.pose === "hidden" || q0.pose === "hopin", path: (c) => { P.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } });
    }
    // things, towers, cans, people, back to front
    const items = [];
    S.things.forEach((th) => items.push({ y: th.y + SL_FOOT[th.kind][1] / 2, d: () => drawThing(ctx, th, worldText) }));
    const heads = [];
    D.lights.forEach((lt, i) => {
      const l = lights[i], a = Math.atan2(l.y - lt.tower[1], l.x - lt.tower[0]), dx = l.x - lt.tower[0], dy = l.y - lt.tower[1], dd = Math.hypot(dx, dy) || 1;
      items.push({ y: lt.tower[1], d: () => { const h = drawTower(ctx, lt.tower[0], lt.tower[1], { heat: S.meters[i], alarm: caughtNow && S.lightAlarm === i, ax: dx / dd, ay: dy / dd }); heads[i] = h; } });
    });
    const hiding = hideIndex();
    S.cans.forEach((c) => {
      // the can: lid lifts while he hops; wobbles when a light is over it with him inside
      let lidUp = 0, rock = 0;
      if (q.can === c.i) { if (q.pose === "hopin") lidUp = Math.sin(Math.min(1, q.poseT / TUNING.hopInSec) * Math.PI); else if (q.pose === "hopout") lidUp = Math.sin(Math.min(1, q.poseT / TUNING.hopOutSec) * Math.PI); }
      if (hiding === c.i || (q.pose === "hopout" && q.can === c.i)) lights.forEach((l) => { if (Math.abs(l.x - c.x) < l.lt.rx && Math.abs(l.y - c.y) < l.lt.ry + 20) rock = 0.5 + 0.5 * Math.sin(S.t * 9); });
      const inFront = q.can === c.i && (q.pose === "hopin" ? q.poseT / TUNING.hopInSec < 0.5 : q.pose === "hopout" ? q.poseT / TUNING.hopOutSec > 0.5 : false);
      items.push({ y: c.y + 6, d: () => drawCan(ctx, c.x, c.y, { hid: q.can === c.i && (q.pose === "hidden" || q.pose === "hopin" && q.poseT >= TUNING.hopInSec * 0.9), lidUp, rock }) });
    });
    if (S.sec) items.push({ y: S.sec.y, d: () => ssSecDraw(ctx, S.sec, TUNING.squatchSize / 62) });
    if (B) items.push({ y: B.y, d: () => drawGateBot(ctx, B.x, B.y, { face: B.face, blind: botBlind(B), alarm: B.alarm && caughtNow, heat: B.meter, moving: B.walkT > 0, step: S.t * 9 }, worldText) });
    // Mops
    if (S.state === "intro" || (S.mopsLeaveT >= 0 && S.mopsLeaveT < TUNING.mopsLeaveSec && S.stretch === 0)) {
      const k = S.mopsLeaveT < 0 ? 0 : S.mopsLeaveT / TUNING.mopsLeaveSec, mx = D.start[0] + 44 - k * 200;
      items.push({ y: D.start[1] - 2, d: () => drawMops(ctx, mx, D.start[1] - 2, TUNING.squatchSize, k > 0 ? "walk" : "talk") });
    }
    if (S.state === "won" && S.stretch === 2) { const m = mopsWinPos(); items.push({ y: m.y, d: () => drawMops(ctx, m.x, m.y, TUNING.squatchSize, "talk right") }); }
    // Squatch (hidden = not drawn: nobody peeks out of a can)
    if (q.pose !== "hidden") {
      let dx = q.x, dy = q.y, key = q.y, lift = 0;
      if (q.pose === "hopin" || q.pose === "hopout") {
        const c = S.cans[q.can], p = q.pose === "hopin" ? Math.min(1, q.poseT / TUNING.hopInSec) : 1 - Math.min(1, q.poseT / TUNING.hopOutSec);
        dx = q.pose === "hopin" ? q.x : c.x; dy = q.pose === "hopin" ? q.y : c.y + 4 + (22 - 4) * (1 - p);
        lift = 46 * Math.sin(Math.min(1, p) * Math.PI) * (p > 0.5 ? 1.0 : 1.0);
        const sink = p > 0.5 ? (p - 0.5) * 2 : 0; // the second half of the hop: dropping behind the rim
        key = p < 0.5 ? c.y + 20 : c.y - 2; if (p >= 0.5) lift = 46 * Math.sin(p * Math.PI) - sink * 60;
      }
      items.push({ y: key, d: () => drawSquatch(ctx, dx, dy - lift, TUNING.squatchSize, squatchMood()) });
    }
    items.sort((a, b) => a.y - b.y).forEach((it) => it.d());
    // the beams (in the air)
    lights.forEach((l, i) => { const h = heads[i]; if (h) drawBeam(ctx, h.x, h.y, l.x, l.y, l.lt.rx, l.lt.ry, Math.min(1, S.meters[i]), caughtNow && S.lightAlarm === i); });
    // notes of the song
    S.notes.forEach((nt) => { ctx.globalAlpha = Math.max(0, 1 - nt.t / 1.3); ctx.lineWidth = 4; ctx.strokeStyle = SL_INK; ctx.font = "900 26px " + SS_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const nx = nt.x + (nt.k % 2 ? 18 : -18) + Math.sin(nt.t * 4) * 5, ny = nt.y - nt.t * 36; ctx.strokeText("\u266A", nx, ny); ctx.fillStyle = "#ffffff"; ctx.fillText("\u266A", nx, ny); ctx.globalAlpha = 1; });
    // marks: "?" and "!" over whoever is watching
    D.lights.forEach((lt, i) => {
      const h = heads[i]; if (!h) return;
      if (caughtNow && S.lightAlarm === i) markBubble(h.x + 26, h.y - 22, "!", "#e5533d", 1);
      else if (S.meters[i] > 0.01) markBubble(h.x + 26, h.y - 22, "?", "#ff8a3d", S.meters[i]);
    });
    if (B) {
      const hx = B.x + (S.sq.x < B.x ? -30 : 30), hy = B.y - 112;
      if (B.mark === "!" || (caughtNow && S.caughtBy && (S.caughtBy.by === "bot" || S.caughtBy.by === "bump"))) markBubble(hx, hy, "!", "#e5533d", 1);
      else if (B.mode === "listen" || B.mode === "toCan") markBubble(hx, hy, "\u266A?", "#8fdcff", 0);
      else if (B.meter > 0.01) markBubble(hx, hy, "?", "#ff8a3d", B.meter);
    }
    for (const f of S.floats) { ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2); ctx.lineWidth = 5; ctx.strokeStyle = SL_INK; ctx.font = "900 24px " + SS_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.strokeText(f.text, f.x, f.y - f.t * 30); text(f.text, f.x, f.y - f.t * 30, 24, "#2bc48a", 900); ctx.globalAlpha = 1; }
    if (S.flash > 0) { ctx.fillStyle = "rgba(255,255,255," + (0.8 * S.flash).toFixed(3) + ")"; ctx.fillRect(0, 0, WW, WH); }
    ctx.restore();
    if (L.wx > 4) { ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = SL_INK; ctx.strokeRect(L.wx - 2, L.wy - 2, L.ww + 4, L.wh + 4); ctx.restore(); }
    if (S.state === "clear") {
      const a = TUNING.clearPauseSec, f = TUNING.fadeSec, t = S.clearT, k = t < a ? 0 : t < a + f ? (t - a) / f : Math.max(0, 1 - (t - a - f) / f);
      if (k > 0) { ctx.fillStyle = "rgba(21,26,44," + k.toFixed(3) + ")"; ctx.fillRect(L.wx, L.wy, L.ww, L.wh); }
    }
    drawHud();
    drawControlsAndCards();
  }
  function mopsWinPos() { const e = LOT[2].exit; return { x: e.x - 40, y: e.y + e.h + 44 }; }
  function markBubble(x, y, s, col, heat) {
    ctx.save();
    const r = 16; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = SL_INK; ctx.stroke();
    if (heat > 0 && s === "?") { ctx.beginPath(); ctx.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, heat)); ctx.lineWidth = 4; ctx.strokeStyle = "#e5533d"; ctx.stroke(); }
    ctx.font = "900 " + (s.length > 1 ? 16 : 22) + "px " + SS_FONT; ctx.fillStyle = s === "!" ? "#ffffff" : SL_INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y + 1);
    ctx.restore();
  }
  function drawHud() {
    const { W } = L, h = TUNING.hudH;
    ctx.fillStyle = "#1e2430"; ctx.fillRect(0, 0, W, h);
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(W, h); ctx.lineWidth = 2; ctx.strokeStyle = "#2b3a67"; ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const x = 12 + k * 40, y = 12, done = k < S.stretchCleared, cur = k === S.stretch && !done;
      ssRR(ctx, x, y, 32, 32, 10); ctx.fillStyle = done ? "#2bc48a" : cur ? "#ffffff" : "#2b3a67"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = done || cur ? "#ffffff" : "#59657d"; ctx.stroke();
      text(String(k + 1), x + 16, y + 17, 17, done ? "#ffffff" : cur ? SL_INK : "#8fdcff", 900);
    }
    const lim = TUNING.stretchSec[S.stretch], left = Math.max(0, Math.ceil(lim - (S.stretchT || 0))), warn = left <= TUNING.warnSec && (S.state === "play" || S.state === "caught");
    text("0:" + String(left).padStart(2, "0"), W / 2, h / 2 + 1, 22, warn ? "#ff8a7a" : "#ffffff", 900);
    { const k = Math.max(0, Math.min(1, 1 - (S.stretchT || 0) / lim)); ctx.fillStyle = "#2b3a67"; ctx.fillRect(0, h - 5, W, 5); ctx.fillStyle = warn ? "#e5533d" : "#8fdcff"; ctx.fillRect(0, h - 5, W * k, 5); }
  }
  function bubbleOver(who, wx, wy, headH, textS, avoid) {
    const a = toScreen(wx - 16, wy - headH), b = toScreen(wx + 16, wy - headH * 0.55);
    const bot = who === "bot";
    const o = { text: textS, who: bot ? null : who, name: bot ? WORDS.botName : undefined, color: bot ? "#59657d" : undefined, nameInk: bot ? "#ffffff" : undefined, head: { x0: a.x, y0: a.y, x1: b.x, y1: b.y }, W: L.W, H: L.H, px: TUNING.bubblePx, maxW: Math.min(340, L.W - 24), minY: TUNING.hudH + 34 };
    if (avoid) {
      const s0 = toScreen(avoid.x - 20, avoid.y - TUNING.squatchSize - 6), s1 = toScreen(avoid.x + 20, avoid.y + 4), feet = toScreen(wx, wy + 8);
      o.at = (w, h) => {
        const x = Math.max(6, Math.min(L.W - 6 - w, (a.x + b.x) / 2 - w / 2)), up = Math.max(TUNING.hudH + 34, a.y - h - 24);
        const hits = (y) => s1.x > x && s0.x < x + w && s1.y > y - 26 && s0.y < y + h;
        if (!hits(up)) return { x, y: up };
        const down = Math.min(feet.y + 34, L.wy + L.wh - h - 6); return { x, y: hits(down) ? up : down };
      };
    }
    return ssBubble(ctx, o);
  }
  function btn(id, r, label, kind, px, fn) { S.buttons.push({ id, x: r.x, y: r.y, w: r.w, h: r.h, fn }); ssDrawBtn(ctx, r, label, { kind, px: px || TUNING.buttonPx, pressed: S.pressed === id }); }
  function nextRect(w) {
    w = w || 150; const h = 52;
    if (L.land) { const mx = L.wx + L.ww, room = L.W - mx; return { x: mx + Math.max(12, (room - w) / 2), y: L.wy + L.wh / 2 - h / 2, w: Math.min(w, room - 24), h }; }
    return { x: L.W / 2 - w / 2, y: L.H - L.ctrl / 2 - h / 2 + 4, w, h };
  }
  function drawControlsAndCards() {
    S.buttons = [];
    const D = LOT[S.stretch];
    if (S.state === "intro") {
      const st = D.start; bubbleOver("mops", st[0] + 44 + 16, st[1] - 2, TUNING.squatchSize * 1.25, S.introStep === 0 ? WORDS.mopsIntro1 : WORDS.mopsIntro2);
      const r = nextRect(); btn(S.introStep === 0 ? "next" : "go", r, S.introStep === 0 ? WORDS.next : WORDS.go, "go", 20, () => {
        if (S.introStep === 0) S.introStep = 1; else { S.state = "play"; S.mopsLeaveT = 0; }
      });
      pulseIfWaiting(r);
    } else if (S.state === "caught" && S.caughtStep === 1 && S.caughtBy.by !== "time") {
      const c = S.caughtBy, light = c.by === "light", J = light ? WORDS.jokeLight : WORDS.jokeGate;
      const r = ssLockupCard(ctx, L.W, L.H, { cause: light ? WORDS.causeLight : WORDS.causeGate, label: WORDS.tryAgain, pressed: S.pressed === "again",
        lines: [[WORDS.botName, J[0], "#59657d", "#ffffff"], [WORDS.botName, J[1], "#59657d", "#ffffff"]] });
      S.buttons.push({ id: "again", x: r.x, y: r.y, w: r.w, h: r.h, fn: () => { resetPlayers(); S.state = "play"; } });
      pulseIfWaiting(r);
    } else if (S.state === "caught" && S.caughtStep === 1) { // the stretch clock ran out: no lockup, the stretch starts again
      const wx = D.exit.x + D.exit.w / 2, wy = D.exit.y + 40;
      bubbleOver("bot", wx, wy, 60, S.caughtLine, S.sq);
      const r = nextRect(190);
      btn("again", r, WORDS.tryAgain, "go", 20, () => { resetPlayers(); S.state = "play"; });
      pulseIfWaiting(r);
    } else if (S.state === "won" && S.endStep === 0 && S.winT > 0.5) {
      const m = mopsWinPos(); bubbleOver("mops", m.x + 6, m.y, TUNING.squatchSize * 1.25, WORDS.mopsWin);
      const r = nextRect(); btn("next", r, WORDS.next, "go", 20, () => { S.endStep = 1; }); pulseIfWaiting(r);
    }
    if (S.state === "play" && S.sec && S.shoutT > 0) { const B = S.bot, c = S.sec.c; if (c.by === "light") { const lt = D.lights[c.i]; bubbleOver("bot", Math.max(60, Math.min(WW - 60, lt.tower[0])), lt.tower[1] - 128, 40, WORDS.secShout, S.sq); } else if (B) bubbleOver("bot", B.x, B.y, 120, WORDS.secShout, S.sq); }
    if (S.state === "play" && S.lostT > 0) ssToast(ctx, L.W, TUNING.hudH + 10, WORDS.lostYou, Math.min(1, S.lostT));
    const showSkip = !(S.state === "won" && S.endStep === 1);
    if (S.state === "play" || S.state === "intro") {
      const b = L.hide, q = S.sq, inCan = q.pose === "hidden" || q.pose === "hopin";
      S.buttons.push({ id: "hide", x: b.x, y: b.y, w: b.w, h: b.h, fn: () => { if (S.state === "play") toggleHide(); } });
      ssDrawBtn(ctx, b, "", { kind: "plain", rad: 20, pressed: inCan || S.pressed === "hide", fill: "#ffffff" });
      ctx.save(); ctx.beginPath(); ctx.rect(b.x + 6, b.y + 4, b.w - 12, b.h - 22); ctx.clip(); ctx.translate(b.x + b.w / 2, b.y + b.h - 26); ctx.scale(0.5, 0.5); ctx.translate(-0, 0); drawCan(ctx, 0, 0, { hid: inCan }); ctx.restore();
      text(inCan ? WORDS.comeOut : WORDS.hide, b.x + b.w / 2, b.y + b.h - 13, 14, SL_INK, 800);
      if (S.stretch === 2 && S.state === "play") {
        const s = L.sing, ready = q.pose === "hidden" && S.singCool <= 0;
        S.buttons.push({ id: "sing", x: s.x, y: s.y, w: s.w, h: s.h, fn: () => { if (S.state === "play") sing(); } });
        ssDrawBtn(ctx, s, "", { kind: ready ? "go" : "plain", rad: 20, pressed: S.pressed === "sing", fill: ready ? undefined : "#cfd6e0" });
        text("\u266A", s.x + s.w / 2, s.y + s.h / 2 - 10, 38, ready ? "#ffffff" : "#8a93a3", 900);
        text(WORDS.sing, s.x + s.w / 2, s.y + s.h - 13, 14, ready ? "#ffffff" : "#59657d", 800);
        if (ready) pulseIfWaiting(s, "sing");
      }
    }
    if (showSkip) { const r = L.skipR; S.buttons.push({ id: "skip", x: r.x, y: r.y, w: r.w, h: r.h, fn: skip }); ssDrawSkip(ctx, r, WORDS.skip); }
    if (S.state === "won" && S.endStep === 1) drawEndCard();
  }
  let waitSince = 0, waitKey = "";
  function pulseIfWaiting(r, key) { const k = (key || "") + S.state + S.introStep + S.caughtStep + S.endStep + S.stretch + S.catches; if (k !== waitKey && !key) { waitKey = k; waitSince = S.t; } if (key) { if (S.sq.pose === "hidden" && S.singCool <= 0) { if (!S._singWait) S._singWait = S.t; if (S.t - S._singWait > 3) ssPulseRing(ctx, r, S.t - S._singWait); } else S._singWait = 0; return; } if (S.t - waitSince > 3) ssPulseRing(ctx, r, S.t - waitSince); }
  function drawEndCard() {
    const { W, H } = L, won = S.state === "won";
    ctx.fillStyle = "rgba(10,14,30,0.6)"; ctx.fillRect(0, 0, W, H);
    const nRows = won ? 4 : 3, avail = H - TUNING.hudH - 16;
    const never = won && S.catches === 0; // round 5: only leave room for the "Never caught" line when it shows (it left an empty strip under BACK TO THE STORY)
    const tall = 92 + (never ? 44 : 0) + nRows * 34 + 6 + 2 * 52 + 10 + 24;
    const compact = tall > avail;
    const rowH = compact ? 26 : 34, cw = Math.min(W - 28, compact ? 520 : 380);
    const ch = compact ? 20 + 34 + (never ? 36 : 6) + nRows * rowH + 14 + 52 + 18 : tall;
    const cx = (W - cw) / 2, cy = Math.max(TUNING.hudH + 8, TUNING.hudH + 8 + (avail - ch) / 2);
    ssRR(ctx, cx, cy, cw, ch, 22); ctx.fillStyle = "#1e2430"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    text(WORDS.winTitle, W / 2, cy + (compact ? 36 : 40), SS_ENDTITLE, "#ffffff", 900);
    let y = cy + (compact ? 70 : 82);
    if (won && S.catches === 0) { text(WORDS.neverCaught, W / 2, y + (compact ? 0 : 6), compact ? 18 : 22, "#2bc48a", 900); y += compact ? 30 : 44; } // the repo's tally line; Chapter 1's stars are a find tally, not a rating
    const row = (a, b) => { text(a, cx + 34, y, 18, "#8fdcff", 700, "left"); text(b, cx + cw - 34, y, 18, "#ffffff", 800, "right"); y += rowH; };
    const t = Math.floor(S.time);
    if (won) { row(WORDS.time, Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0")); row(WORDS.caught, String(S.catches)); row(WORDS.points, S.points.toLocaleString("en-US")); row(WORDS.best, S.best.toLocaleString("en-US")); }
    else { row(WORDS.stretch, (S.stretch + 1) + " / 3"); row(WORDS.points, S.points.toLocaleString("en-US")); row(WORDS.best, S.best.toLocaleString("en-US")); }
    let r1, r2;
    if (compact) { const bw = (cw - 60) / 2; r1 = { x: cx + 24, y, w: bw, h: 52 }; r2 = { x: cx + 36 + bw, y, w: bw, h: 52 }; }
    else { y += 6; const bw = cw - 48; r1 = { x: cx + 24, y, w: bw, h: 52 }; r2 = { x: cx + 24, y: y + 62, w: bw, h: 52 }; }
    btn("again", r1, WORDS.playAgain, "go", 20, () => restartAll());
    btn("back", r2, WORDS.backToStory, "plain", compact ? 16 : 18, () => finish(S.result));
  }
  /* ---------- input ---------- */
  function pos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hitButton(p) { for (let k = S.buttons.length - 1; k >= 0; k--) { const b = S.buttons[k]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; } return null; }
  function inWorld(p) { return p.x >= L.wx && p.x <= L.wx + L.ww && p.y >= L.wy && p.y <= L.wy + L.wh; }
  // a tap on a can (a generous box, at least 44 px wide on screen) means "go hide in that one"
  function canAt(w) {
    const half = Math.max(30, 22 / L.sc);
    for (const c of S.cans) if (Math.abs(w.x - c.x) <= half && w.y >= c.y - 76 && w.y <= c.y + 46) return c.i;
    return -1;
  }
  let lastPathAt = 0;
  function onDown(e) {
    if (S.ended) return; e.preventDefault(); audio();
    const p = pos(e), b = hitButton(p);
    if (b) { S.pressed = b.id; SND.tap(); const fn = b.fn; setTimeout(() => { S.pressed = null; }, 120); fn(); return; }
    if (S.state === "play" && inWorld(p)) {
      const w = toWorld(p.x, p.y), ci = canAt(w);
      if (ci >= 0) { goHide(ci); S.drag = null; return; }
      S.drag = { id: e.pointerId }; walkTo(w.x, w.y); lastPathAt = S.t;
    }
  }
  function onMove(e) {
    if (!S.drag || S.drag.id !== e.pointerId || S.state !== "play") return;
    if (S.t - lastPathAt < 0.08) return; lastPathAt = S.t;
    const p = pos(e); if (!inWorld(p)) return; const w = toWorld(p.x, p.y); walkTo(w.x, w.y);
  }
  function onUp(e) { if (S.drag && S.drag.id === e.pointerId) S.drag = null; }
  const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  function onKey(e) {
    if (S.ended) return; const k = KEYS[e.code];
    if (k) { e.preventDefault(); audio(); if (S.state === "play") { if (S.sq.pose === "hidden") startHopOut(); S.keys[k] = true; } return; }
    if ((e.code === "Space" || e.code === "KeyH") && S.state === "play") { e.preventDefault(); audio(); if (!e.repeat) toggleHide(); return; }
    if (e.code === "KeyM" && S.state === "play") { e.preventDefault(); audio(); if (!e.repeat) sing(); return; }
    if (e.code === "Space" || e.code === "Enter") e.preventDefault(); // never skips a card
  }
  function onKeyUp(e) { const k = KEYS[e.code]; if (k) S.keys[k] = false; }
  function onBlur() { S.keys = {}; S.drag = null; }
  canvas.addEventListener("pointerdown", onDown); window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onUp);
  window.addEventListener("keydown", onKey); window.addEventListener("keyup", onKeyUp); window.addEventListener("resize", resize); window.addEventListener("blur", onBlur);
  function detach() {
    canvas.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp);
    window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("resize", resize); window.removeEventListener("blur", onBlur);
  }

  /* ---------- go ---------- */
  resize(); loadStretch(0); draw();
  raf = requestAnimationFrame(loop);
  const api = {
    stop: () => { running = false; cancelAnimationFrame(raf); detach(); if (AC) { try { AC.close(); } catch (e) {} AC = null; } },
    // for the tests and the pretend-player
    _S: S, _L: () => L, _toScreen: toScreen, _step: (dt) => update(dt), _draw: draw, _pause: () => { running = false; cancelAnimationFrame(raf); },
    _lightPos: (i, t) => lightPos(LOT[S.stretch].lights[i], t), _inPool: (i, c, x, y, pad) => inPool(LOT[S.stretch].lights[i], c, x, y, pad),
    // the bot as it will be, step by step (a copy; the real one is left alone)
    _futureBot: (sec, dt) => { const B = S.bot; if (!B) return []; const save = Object.assign({}, B), cp = canPosOf(); const out = []; const c = Object.assign({}, B);
      for (let t = 0; t < sec; t += dt) { botRounds(c, dt, { canPos: cp }); out.push({ x: c.x, y: c.y, face: c.face, mode: c.mode }); } return out; },
    _botSeesAs: (st, px, py, half, len) => botSees(Object.assign({}, S.bot, st), px, py, half, len),
    _botSees: (px, py) => botSees(S.bot, px, py),
    _walkTo: walkTo, _goHide: goHide, _toggleHide: toggleHide, _sing: sing, _findPath: findPath, _blockedAt: blockedAt, _cone: () => conePoly(S.bot), _nearestCan: nearestCan,
    _load: (n) => { loadStretch(n); S.state = "play"; S.mopsLeaveT = 99; }, _setLt: (t) => { S.lt = t; },
    _start: () => { if (S.state === "intro") { S.state = "play"; S.mopsLeaveT = 0; } },
  };
  canvas.__sl = api;
  return api;
}

/* ---------- opened on its own: play the piece; our own onEnd shows a small "done" card ---------- */
(function standalone() {
  const canvas = document.getElementById("game");
  if (!canvas || window.SSQ_EMBEDDED) return;
  function run() { startPiece(canvas, { onEnd: (r) => { window.__lastResult = r; (window.__results = window.__results || []).push(r); showDone(r); } }); }
  function showDone(r) {
    const ctx = canvas.getContext("2d"), b = canvas.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1), W = b.width, H = b.height;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, W, H);
    ctx.font = "900 26px " + SS_FONT; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("BACK TO THE STORY", W / 2, H / 2 - 70);
    const bw = 260, bh = 56, bx = (W - bw) / 2, by = H / 2 - 10;
    ssDrawBtn(ctx, { x: bx, y: by, w: bw, h: bh }, "PLAY SEARCHLIGHT SNEAK", { kind: "go", px: 18 });
    function tap(e) { const p = canvas.getBoundingClientRect(), x = e.clientX - p.left, y = e.clientY - p.top; if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) { canvas.removeEventListener("pointerdown", tap); run(); } }
    canvas.addEventListener("pointerdown", tap);
  }
  run();
})();
