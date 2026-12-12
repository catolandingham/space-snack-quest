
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
  return { score, allCodes, repeats, pickCode, consistent };
})();
/* ===== ENGINE END ===== */
