
/* ===== ENGINE START (rules only, no drawing) =====
   A code is an array of colour numbers 0..5, one per slot. score(code, guess) -> [right spot, right colour wrong spot]. */
const CB = (() => {
  function score(code, guess) {
    let exact = 0; const cc = [0, 0, 0, 0, 0, 0, 0, 0], gc = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < code.length; i++) { if (code[i] === guess[i]) exact++; else { cc[code[i]]++; gc[guess[i]]++; } }
    let part = 0; for (let c = 0; c < 8; c++) part += Math.min(cc[c], gc[c]);
    return [exact, part];
  }
  const cache = {};
  function allCodes(slots, colors) {
    const k = slots + 'x' + colors; if (cache[k]) return cache[k];
    const out = [], n = Math.pow(colors, slots);
    for (let i = 0; i < n; i++) { const c = []; let v = i; for (let s = 0; s < slots; s++) { c.push(v % colors); v = Math.floor(v / colors); } out.push(c); }
    return (cache[k] = out);
  }
  // how many colours repeat in a code (0 = all different)
  function repeats(code) { return code.length - new Set(code).size; }
  // Mops picks his code. o = { noRepeatChance, minRepeats, maxRepeats }: first, with chance noRepeatChance, a code with no colour twice;
  // otherwise a code whose number of repeats is between minRepeats and maxRepeats (repeats = slots minus different colours).
  function pickCode(o, slots, colors, rnd) {
    rnd = rnd || Math.random; o = o || {};
    const noRep = rnd() < (o.noRepeatChance || 0);
    const min = noRep ? 0 : (o.minRepeats || 0), max = noRep ? 0 : (o.maxRepeats == null ? slots - 1 : o.maxRepeats);
    const pool = allCodes(slots, colors).filter(c => { const r = repeats(c); return r >= min && r <= max; });
    return pool[Math.floor(rnd() * pool.length)].slice();
  }
  function consistent(code, history) { for (const h of history) { const s = score(code, h.guess); if (s[0] !== h.fb[0] || s[1] !== h.fb[1]) return false; } return true; }

  /* ---- Mops cracks a code (Brian, Dec 11 2026: classic two-sided game, Mops guesses too) ----
     Works on code numbers 0..N-1 (N = colors^slots) and a score table built the first time it is needed.
     o = { smart, full, mem, fuzzy, slip, noRepeat }:
       smart: true = the real thing: only guesses that fit EVERY clue, chosen by Knuth's minimax (the guess that leaves
              the fewest codes in the worst case; first guess two-and-two, e.g. heart heart square square). Cracks any code in 5 or fewer.
       otherwise he thinks like a kid: with chance `full` he checks every clue so far, else only the last `mem` clues;
              with chance `fuzzy` "off by one dot" is close enough; with chance `noRepeat` he won't use a light twice;
              with chance `slip` he ignores the clues. */
  let T = null, TN = 0, TS = 0, TC = 0, EVERY = [], NOREP = [];
  function table(slots, colors) {
    if (T && TS === slots && TC === colors) return T;
    const all = allCodes(slots, colors); TN = all.length; TS = slots; TC = colors; T = new Uint8Array(TN * TN);
    for (let a = 0; a < TN; a++) for (let b = a; b < TN; b++) { const s = score(all[a], all[b]); T[a * TN + b] = T[b * TN + a] = s[0] * 8 + s[1]; }
    EVERY = [...Array(TN).keys()]; NOREP = EVERY.filter(c => repeats(all[c]) === 0);
    return T;
  }
  const codeIndex = (code, colors) => code.reduce((v, c, i) => v + c * Math.pow(colors, i), 0);
  // hist = [{ g: code number, fb: right*8 + near }]; returns a code number
  function guessIndex(hist, o, slots, colors, rnd) {
    rnd = rnd || Math.random; const S = table(slots, colors), N = TN, all = allCodes(slots, colors);
    const pick = a => a[Math.floor(rnd() * a.length)];
    const every = EVERY;
    if (o.smart) {
      if (!hist.length) return codeIndex([0, 0, 1, 1].slice(0, slots).concat(Array(Math.max(0, slots - 4)).fill(2)), colors);
      const cand = every.filter(c => hist.every(h => S[c * N + h.g] === h.fb));
      if (cand.length <= 2) return cand[0];
      const isCand = new Uint8Array(N); cand.forEach(c => isCand[c] = 1);
      let best = -1, bestWorst = Infinity, bestIsCand = false; const cnt = new Int32Array(64);
      for (let g = 0; g < N; g++) {
        cnt.fill(0); let worst = 0;
        for (const c of cand) { const k = S[g * N + c]; if (++cnt[k] > worst) worst = cnt[k]; }
        if (worst < bestWorst || (worst === bestWorst && isCand[g] && !bestIsCand)) { best = g; bestWorst = worst; bestIsCand = !!isCand[g]; }
      }
      return best;
    }
    const base = rnd() < (o.noRepeat || 0) ? NOREP : every;
    if (!hist.length || rnd() < (o.slip || 0)) return pick(base);
    const use = rnd() < (o.full || 0) ? hist : hist.slice(-(o.mem || 1)), tol = rnd() < (o.fuzzy || 0) ? 1 : 0;
    const fits = c => use.every(h => { const s = S[c * N + h.g]; return Math.abs((s >> 3) - (h.fb >> 3)) + Math.abs((s & 7) - (h.fb & 7)) <= tol; });
    let pool = base.filter(fits); if (!pool.length) pool = every.filter(fits);
    return pool.length ? pick(pool) : pick(every);
  }
  // the game's form: history = [{ guess: [..], fb: [right, near] }]; returns a guess as an array of colours
  function mopsGuess(history, o, slots, colors, rnd) {
    const hist = history.map(h => ({ g: codeIndex(h.guess, colors), fb: h.fb[0] * 8 + h.fb[1] }));
    return allCodes(slots, colors)[guessIndex(hist, o || {}, slots, colors, rnd)].slice();
  }
  return { score, allCodes, repeats, pickCode, consistent, table, codeIndex, guessIndex, mopsGuess };
})();
/* ===== ENGINE END ===== */
