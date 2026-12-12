/* =====================================================================
   ZIP'S RIDDLES: the rules (no drawing, no sound, no page). The page and the win-rate test both run this.
   Phases: intro (Zip sees Squatch, a few cards) -> [pre (the echo riddle's self-tease)] -> ask (the clock runs)
           -> result (Zip answers, NEXT) -> ... -> won / lost (then the end card).
   ===================================================================== */
function zrNorm(s) {
  s = String(s || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^(a|an|the|your) /, "");
  return s.replace(/ /g, "");
}
function zrMatches(r, typed) {
  const t = zrNorm(typed); if (!t) return false;
  const ok = [r.a].concat(r.alts || []).map(zrNorm);
  return ok.some((k) => k === t || (k + "s") === t || (k + "es") === t || (k === t.replace(/s$/, "") && t.length > 3));
}
// the riddles the last game used (so PLAY AGAIN does not give the same ones back)
let ZR_LAST = [];
function zrBuildDeck(T, bank, rnd, forced) {
  if (forced && forced.length) return forced.map((i) => bank[i]).filter(Boolean);
  const used = new Set(), deck = [], last = new Set(ZR_LAST);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (const lvl of T.deckLevels) {
    const all = bank.map((r, i) => i).filter((i) => bank[i].lvl === lvl && !used.has(i));
    let pool = all.filter((i) => !last.has(i)); if (!pool.length) pool = all; if (!pool.length) pool = bank.map((r, i) => i).filter((i) => !used.has(i));
    const i = shuffle(pool)[0]; used.add(i); deck.push(bank[i]);
  }
  ZR_LAST = deck.map((r) => bank.indexOf(r));
  return deck;
}
function zrMakeCore(T, bank, rnd, opts) {
  rnd = rnd || Math.random; opts = opts || {};
  const S = {
    t: 0, phase: "intro", introIdx: 0, deck: zrBuildDeck(T, bank, rnd, opts.deck), q: -1, cur: null, mode: "pick", choices: [], tiles: [], slots: [],
    timeLeft: T.riddleSeconds, strikes: 0, pretzels: 0, streak: 0, points: 0, events: [], res: null, endReason: "", endAt: 0,
    stats: { right: 0, wrong: 0, typedRight: 0, timeouts: 0, cooled: 0, asked: 0, lockups: 0 },
  };
  const emit = (type, o) => S.events.push(Object.assign({ type, t: S.t }, o || {}));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const canType = (r) => zrNorm(r.a).length <= T.maxTypeLetters;

  function nextIntro() {
    if (S.phase !== "intro") return;
    S.introIdx++;
    if (S.introIdx >= WORDS.intro.length) openRiddle(); else emit("intro", { i: S.introIdx });
  }
  function openRiddle() {
    S.q++; S.cur = S.deck[S.q];
    if (!S.cur) { S.phase = "lost"; S.endReason = "out"; S.endAt = S.t; emit("lose", { reason: "out" }); return; }
    S.mode = "pick"; S.slots = []; S.res = null; S.timeLeft = T.riddleSeconds; S.stats.asked++;
    const r = S.cur, ch = shuffle([{ text: r.show, ok: true }, { text: r.wrong[0], ok: false }, { text: r.wrong[1], ok: false }]);
    S.choices = ch; S.tiles = makeTiles(r);
    if (r.echo) { S.phase = "pre"; emit("pre", { echo: true }); } else { S.phase = "ask"; emit("ask", {}); }
  }
  function makeTiles(r) {
    const word = zrNorm(r.a), letters = word.split("");
    const nd = Math.max(0, Math.min(T.decoyLetters, T.maxTiles - letters.length));
    const abc = "abcdefghijklmnopqrstuvwxyz".split("").filter((c) => letters.indexOf(c) < 0);
    shuffle(abc);
    const all = letters.concat(abc.slice(0, nd));
    return shuffle(all).map((ch, i) => ({ ch, used: false, id: i }));
  }
  function preDone() { if (S.phase !== "pre") return; S.phase = "ask"; emit("ask", {}); }
  function update(dt) {
    S.t += dt;
    if (S.phase === "ask") {
      S.timeLeft -= dt;
      if (S.timeLeft <= 0) { S.timeLeft = 0; resolve(false, "timeout", 1); }
    }
  }
  function resolve(ok, how, typed) {
    if (S.phase !== "ask") return;
    const r = S.cur; S.phase = "result";
    const frac = Math.max(0, S.timeLeft / T.riddleSeconds);
    S.res = { ok, how, typed: !!typed && how === "typed", gained: 0, cooled: false, pick: S.res && S.res.pick, strikeNow: 0 };
    if (ok) {
      const gain = how === "typed" ? T.typedPretzels : 1;
      S.pretzels += gain; S.res.gained = gain; S.streak++; S.stats.right++; if (how === "typed") S.stats.typedRight++;
      S.points += gain * T.pointsPerPretzel + Math.round(T.pointsSpeedMax * frac);
      if (S.streak >= T.coolEvery && S.strikes > 0) { S.strikes--; S.streak = 0; S.res.cooled = true; S.stats.cooled++; }
      emit("right", { how, gain, cooled: S.res.cooled });
    } else {
      S.streak = 0; S.strikes++; S.res.strikeNow = S.strikes; if (how === "timeout") S.stats.timeouts++; else S.stats.wrong++;
      emit("wrong", { how, strikes: S.strikes });
    }
    if (S.pretzels >= T.pretzelsToWin) { S.res.final = "won"; }
    else if (S.strikes >= T.strikesToLose) { S.res.final = "lost"; emit("found", {}); }
  }
  function pick(i) {
    if (S.phase !== "ask" || S.mode !== "pick") return null;
    const c = S.choices[i]; if (!c) return null;
    S.res = { pick: i };
    resolve(c.ok, "pick"); return c.ok;
  }
  function toType() { if (S.phase !== "ask" || !canType(S.cur)) return false; S.mode = "type"; S.slots = []; S.tiles.forEach((t) => (t.used = false)); return true; }
  function toPick() { if (S.phase !== "ask") return false; S.mode = "pick"; return true; }
  const want = () => zrNorm(S.cur.a).length;
  // add a letter: from a tile (by id) or from the keyboard (by letter)
  function typeTile(id) {
    if (S.phase !== "ask" || S.mode !== "type") return false;
    const t = S.tiles.find((x) => x.id === id); if (!t || t.used || S.slots.length >= want()) return false;
    t.used = true; S.slots.push({ ch: t.ch, tile: t.id }); return true;
  }
  function typeKey(ch) {
    if (S.phase !== "ask") return false;
    if (S.mode !== "type") { if (!toType()) return false; }
    ch = String(ch).toLowerCase(); if (!/^[a-z]$/.test(ch) || S.slots.length >= want()) return false;
    const t = S.tiles.find((x) => !x.used && x.ch === ch);
    if (t) { t.used = true; S.slots.push({ ch, tile: t.id }); } else S.slots.push({ ch, tile: -1 });
    return true;
  }
  function back() {
    if (S.phase !== "ask" || S.mode !== "type" || !S.slots.length) return false;
    const s = S.slots.pop(); if (s.tile >= 0) { const t = S.tiles.find((x) => x.id === s.tile); if (t) t.used = false; } return true;
  }
  function typedWord() { return S.slots.map((s) => s.ch).join(""); }
  function submit() {
    if (S.phase !== "ask" || S.mode !== "type" || S.slots.length < want()) return null;
    const ok = zrMatches(S.cur, typedWord()); S.res = { pick: -1 };
    resolve(ok, ok ? "typed" : "pick", ok); return ok;
  }
  function next() {
    if (S.phase === "pre") return preDone();
    if (S.phase === "intro") return nextIntro();
    if (S.phase !== "result") return;
    const f = S.res && S.res.final;
    if (f === "won") return win();
    if (f === "lost") return lockup();
    openRiddle();
  }
  function win() {
    S.phase = "won"; S.endReason = "won"; S.endAt = S.t;
    S.points += T.pointsWin + (T.strikesToLose - S.strikes) * T.pointsPerSpareStrike;
    emit("win");
  }
  // The third strike: the rover sees him (the repo: CAPTURES.rover1). The one capture rule: the LOCKUP card, then the section restarts with the coins (pretzels) and points kept.
  function lockup() { S.phase = "lockup"; S.stats.lockups++; emit("lockup", {}); }
  function restartSection() { S.strikes = 0; S.streak = 0; S.res = null; openRiddle(); emit("restart", {}); }
  const start = () => {};
  return { S, restartSection, update, pick, toType, toPick, typeTile, typeKey, back, submit, next, typedWord, canType, start, want };
}
