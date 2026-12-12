/* =====================================================================
   THE REUNION DANCE: the rules (no drawing, no sound, no page). The page and the win-rate test both run this.
   A dance = rounds. Each round: the leader dances a string of moves (WATCH), then you copy it (YOUR TURN), both on the beat.
   ===================================================================== */
const RD_MOVES = ["left", "right", "up", "spin"];
const RD_MIRROR = { left: "right", right: "left", up: "up", spin: "spin" };

function rdMakeCore(T, rnd) {
  rnd = rnd || Math.random;
  const S = {
    t: 0, phase: "intro", d: 0, meter: T.meterStart, combo: 0, points: 0, rounds: [], events: [], endReason: "", endAt: 0,
    hearts: [], dancePoints: 0, doneAt: 0,
    stats: { hits: 0, perfects: 0, misses: 0, wrongs: 0, extras: 0, flops: 0 },
  };
  const emit = (type, o) => S.events.push(Object.assign({ type, t: S.t }, o || {}));
  const D = () => T.dances[S.d];
  const gw = () => T.goodWindowMs / 1000, pw = () => T.perfectWindowMs / 1000;

  // ---- plan one round: which slots, which moves ----
  function planRound(dn, i, base) {
    const beat = 60 / dn.bpm, bar = beat * dn.barBeats, slotLen = bar / dn.slots;
    const n = dn.steps[0] + Math.floor(rnd() * (dn.steps[1] - dn.steps[0] + 1));
    let slots = [];
    for (let tries = 0; tries < 200; tries++) {
      const idx = []; for (let k = 0; k < dn.slots; k++) idx.push(k);
      for (let k = idx.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [idx[k], idx[j]] = [idx[j], idx[k]]; }
      slots = idx.slice(0, Math.min(n, dn.slots)).sort((a, b) => a - b);
      if (dn.noAdjacent && slots.some((s, k) => k && s - slots[k - 1] < 2)) { if (tries < 199) continue; }
      break;
    }
    const steps = [];
    let prev = null, run = 0;
    for (const s of slots) {
      let m, guard = 0;
      do { m = dn.moves[Math.floor(rnd() * dn.moves.length)]; guard++; }
      while (guard < 30 && ((dn.noRepeat && m === prev) || (m === prev && run >= 2)));
      run = m === prev ? run + 1 : 1; prev = m;
      steps.push({ slot: s, move: m, callAt: base + s * slotLen, at: base + bar + s * slotLen, res: null, called: false });
    }
    return { i, callStart: base, ansStart: base + bar, end: base + 2 * bar, bar, beat, slotLen, steps, done: false };
  }
  function startDance() {
    const dn = D(), beat = 60 / dn.bpm, bar = beat * dn.barBeats, countIn = T.countInBeats * beat;
    S.t = 0; S.rounds = []; S.combo = 0; S.dancePoints = 0; S.meter = T.meterStart; S.hearts = [];
    for (let i = 0; i < dn.rounds; i++) S.rounds.push(planRound(dn, i, countIn + i * 2 * bar));
    S.phase = "play"; S.endAt = 0;
    S.danceEnd = S.rounds[S.rounds.length - 1].end + T.endHoldSeconds;
    emit("danceStart", { d: S.d });
  }
  function clampM() { S.meter = Math.max(0, Math.min(100, S.meter)); }
  function bumpPoints(n) { S.points += n; S.dancePoints += n; }
  function joy(delta) { S.meter += delta; clampM(); }
  function hit(step, kind, r) {
    step.res = kind; S.stats.hits++; S.combo++;
    if (kind === "perfect") S.stats.perfects++;
    joy(kind === "perfect" ? T.gainPerfect : T.gainGood);
    bumpPoints(kind === "perfect" ? T.pointsPerfect : T.pointsGood);
    if (S.combo % T.pointsComboEvery === 0) bumpPoints(T.pointsComboBonus);
    emit("hit", { kind, move: step.move, slot: step.slot, combo: S.combo });
  }
  function miss(step, kind) {
    step.res = kind; S.combo = 0;
    if (kind === "wrong") { S.stats.wrongs++; joy(-T.lossWrong); } else { S.stats.misses++; joy(-T.lossMiss); }
    emit(kind, { move: step.move, slot: step.slot });
    if (S.meter <= 0 && S.phase === "play") flop("joy");
  }
  function flop(reason) { S.phase = "lost"; S.endReason = reason; S.endAt = S.t; S.stats.flops++; emit("flop", { d: S.d }); }
  function finishDance() {
    const pass = S.meter >= T.passMeter;
    const hearts = S.meter >= 99 ? 3 : S.meter >= 90 ? 2 : pass ? 1 : 0;
    if (!pass) { flop("low"); return; }
    S.hearts[S.d] = hearts;
    bumpPoints(T.pointsDance + Math.round(S.meter) * 0 + hearts * T.pointsPerHeartLeft);
    S.doneAt = S.t;
    if (S.d >= T.dances.length - 1) {
      S.phase = "won"; S.endAt = S.t; bumpPoints(T.pointsWin); emit("win", { hearts });
    } else { S.phase = "between"; emit("danceDone", { d: S.d, hearts }); }
  }

  function update(dt) {
    if (S.phase !== "play") { S.t += dt; return; }
    S.t += dt;
    for (const r of S.rounds) {
      for (const st of r.steps) {
        if (!st.called && S.t >= st.callAt) { st.called = true; emit("call", { move: st.move, slot: st.slot, round: r.i }); }
        if (st.res === null && S.t > st.at + gw()) { miss(st, "miss"); if (S.phase !== "play") return; }
      }
      if (!r.done && S.t >= r.end) { r.done = true; emit("roundEnd", { round: r.i }); }
    }
    if (S.phase === "play" && S.t >= S.danceEnd) finishDance();
  }
  // a tap of `move` at game time tt. Returns { kind: "perfect"|"good"|"wrong"|"extra"|"free" }
  function tap(move, tt) {
    if (S.phase !== "play") return null;
    if (tt == null) tt = S.t;
    let best = null, bd = 9;
    for (const r of S.rounds) for (const st of r.steps) {
      if (st.res !== null) continue;
      const d = Math.abs(tt - st.at); if (d > gw()) continue;
      const match = st.move === move;
      const score = d + (match ? 0 : 1);
      if (score < bd) { bd = score; best = st; }
    }
    if (best) {
      const d = Math.abs(tt - best.at);
      if (best.move === move) { const kind = d <= pw() ? "perfect" : "good"; hit(best, kind); return { kind, move }; }
      miss(best, "wrong"); return { kind: "wrong", move };
    }
    const inAns = S.rounds.some((r) => tt >= r.ansStart - gw() && tt < r.end - gw() * 0.4);
    if (inAns) { S.stats.extras++; S.combo = 0; joy(-T.lossExtra); emit("extra", { move }); if (S.meter <= 0) flop("joy"); return { kind: "extra", move }; }
    return { kind: "free", move };
  }
  // sounds booked ahead: the beat's ticks, the music's hits and the leader's move tones, between two game times
  function soundsBetween(a, b) {
    const out = [], dn = D(); if (S.phase !== "play") return out;
    const beat = 60 / dn.bpm, half = beat / 2;
    for (let k = Math.ceil(a / half - 1e-9); k * half < b; k++) {
      const tt = k * half; if (tt < 0) continue;
      const cnt = tt < T.countInBeats * beat - 1e-6;
      out.push({ key: "b" + S.d + ":" + k, t: tt, kind: k % 2 === 0 ? (cnt ? "count" : (k / 2) % 4 === 0 ? "down" : "beat") : "off", bi: k });
    }
    for (const r of S.rounds) for (const st of r.steps) if (st.callAt >= a && st.callAt < b) out.push({ key: "c" + S.d + ":" + r.i + ":" + st.slot, t: st.callAt, kind: "tone", move: st.move });
    return out;
  }
  return { S, update, tap, soundsBetween, planRound,
    begin() { S.d = 0; S.points = 0; S.hearts = []; S.stats = { hits: 0, perfects: 0, misses: 0, wrongs: 0, extras: 0, flops: 0 }; S.pointsBase = 0; startDance(); },
    next() { if (S.phase !== "between") return false; S.d++; S.pointsBase = S.points; startDance(); return true; },
    // PLAY AGAIN after a flop: the dance you flopped on (retryFromFlopped) or the first dance
    again() { if (!T.retryFromFlopped) { S.d = 0; S.points = 0; S.hearts = []; S.pointsBase = 0; } else S.points = S.pointsBase || 0; S.endReason = ""; startDance(); },
    restartAll() { S.d = 0; S.points = 0; S.hearts = []; S.pointsBase = 0; S.endReason = ""; startDance(); },
  };
}
