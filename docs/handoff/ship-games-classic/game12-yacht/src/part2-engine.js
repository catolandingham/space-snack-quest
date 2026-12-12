
/* ===== ENGINE START (rules and Mops's brain only, no drawing) =====
   Dice are numbers 1..6. A category id is a key of YA.CATS. score(cat, dice) -> points.
   These are the classic public-domain Yacht rules: 12 rows, no bonus, no extra boxes. */
const YA = (() => {
  const CATS = {
    ones:   { face: 1 }, twos: { face: 2 }, threes: { face: 3 }, fours: { face: 4 }, fives: { face: 5 }, sixes: { face: 6 },
    full:   {},   // three the same and two the same: add all five
    four:   {},   // four (or five) the same: add those four
    run:    {},   // five in a row (1-2-3-4-5 or 2-3-4-5-6): 30   (PROPOSED kid-sized merge of the two straights)
    little: {},   // 1-2-3-4-5: 30
    big:    {},   // 2-3-4-5-6: 30
    choice: {},   // anything: add all five
    yacht:  {},   // all five the same: 50
  };
  // what a category is "usually worth" when you play it sensibly; Mops's smart pick saves a category if today's roll is well under it
  const PAR = { ones: 2, twos: 5, threes: 8, fours: 11, fives: 14, sixes: 17, full: 14, four: 12, run: 15, little: 9, big: 9, choice: 22, yacht: 10 };
  function counts(d) { const c = [0, 0, 0, 0, 0, 0, 0]; for (const v of d) c[v]++; return c; }
  const sum = d => d.reduce((a, b) => a + b, 0);
  function score(cat, d, T) {
    T = T || {}; const c = counts(d), C = CATS[cat];
    if (C && C.face) return C.face * c[C.face];
    const has = (a) => a.every(v => c[v] === 1);
    switch (cat) {
      case 'full': { const k = c.filter(x => x > 0).sort(); return k.length === 2 && k[0] === 2 && k[1] === 3 ? sum(d) : 0; }
      case 'four': { for (let f = 1; f <= 6; f++) if (c[f] >= 4) return 4 * f; return 0; }
      case 'run': return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? (T.runPoints || 30) : 0;
      case 'little': return has([1, 2, 3, 4, 5]) ? (T.runPoints || 30) : 0;
      case 'big': return has([2, 3, 4, 5, 6]) ? (T.runPoints || 30) : 0;
      case 'choice': return sum(d);
      case 'yacht': return c.some(x => x === 5) ? (T.yachtPoints || 50) : 0;
    }
    return 0;
  }
  // every way k fresh dice can land, as sorted lists with their chance (k = 0..5)
  const OUT = [];
  for (let k = 0; k <= 5; k++) {
    const m = new Map();
    const rec = (a) => { if (a.length === k) { const key = a.slice().sort().join(''); m.set(key, (m.get(key) || 0) + 1); return; } for (let f = 1; f <= 6; f++) { a.push(f); rec(a); a.pop(); } };
    rec([]); const n = Math.pow(6, k);
    OUT.push([...m].map(([key, w]) => [key === '' ? [] : key.split('').map(Number), w / n]));
  }
  // the best category for these dice: raw = highest points now; smart = points minus what the category is usually worth
  function pickCat(d, open, smart, T) {
    let best = null, bv = -1e9;
    for (const cat of open) {
      const s = score(cat, d, T), v = smart && open.length > 1 ? s - PAR[cat] * (cat === 'yacht' && s === 0 ? 1.4 : 1) : s;
      if (v > bv || (v === bv && PAR[cat] < PAR[best])) { bv = v; best = cat; }
    }
    return best;
  }
  // every finished roll (252 of them, sorted) gets a number; every set of kept dice knows where the next roll can take it
  const FIN = [], FIX = new Map();
  (function rec(a, lo) { if (a.length === 5) { FIX.set(a.join(''), FIN.length); FIN.push(a.slice()); return; } for (let f = lo; f <= 6; f++) { a.push(f); rec(a, f); a.pop(); } })([], 1);
  const NEXT = new Map(); // kept (sorted string) -> [[finished index, chance], ...]
  function nextOf(key) {
    let r = NEXT.get(key); if (r) return r;
    const kept = key === '' ? [] : key.split('').map(Number), m = new Map();
    for (const [o, p] of OUT[5 - kept.length]) { const i = FIX.get(kept.concat(o).sort().join('')); m.set(i, (m.get(i) || 0) + p); }
    NEXT.set(key, r = [...m]); return r;
  }
  // smart keep: try every set of dice to keep and look ahead. Returns a mask (true = keep).
  // Each finished roll is worth its best row now minus what that row is usually worth (PAR), so he doesn't waste good rows.
  // ev (hard): with 2 rolls left he looks 2 rolls ahead (expected value over every way both rolls can land, choosing his best keep
  // in between); otherwise 1 roll ahead.
  function smartKeep(d, open, T, rollsLeft, ev) {
    const V = new Float64Array(FIN.length), last = open.length === 1;
    for (let i = 0; i < FIN.length; i++) { let v = -1e9; for (const cat of open) v = Math.max(v, score(cat, FIN[i], T) - (last ? 0 : PAR[cat])); V[i] = v; }
    const keepsOf = (dice) => { const seen = new Set(), out = []; for (let m = 0; m < 32; m++) { const kept = [], mask = []; for (let i = 0; i < 5; i++) { const k = !!(m & (1 << i)); mask.push(k); if (k) kept.push(dice[i]); } const key = kept.sort().join(''); if (!seen.has(key)) { seen.add(key); out.push([key, mask]); } } return out; };
    const evOf = (key, Vt) => { let v = 0; for (const [i, p] of nextOf(key)) v += p * Vt[i]; return v; };
    let Vnext = V;
    if (ev && rollsLeft >= 2) { // the value of each finished roll when one more roll is still to come: best keep, then the last roll
      const V1 = new Float64Array(FIN.length), memo = new Map();
      for (let i = 0; i < FIN.length; i++) { let b = V[i]; for (const [key] of keepsOf(FIN[i])) { let e = memo.get(key); if (e == null) { e = evOf(key, V); memo.set(key, e); } if (e > b) b = e; } V1[i] = b; }
      Vnext = V1;
    }
    let best = null, bv = -1e9;
    for (const [key, mask] of keepsOf(d)) { const v = evOf(key, Vnext); if (v > bv + 1e-9) { bv = v; best = mask; } }
    // keeping all five is right if what he has now is worth more than any re-roll
    let now = -1e9; for (const cat of open) now = Math.max(now, score(cat, d, T) - (last ? 0 : PAR[cat]));
    if (ev && now >= bv - 1e-9) return d.map(() => true);
    return best;
  }
  // the simple keep a kid (or a careless goat) uses: chase a run if one is open and 4 are in a row, else keep the most common face (higher on ties)
  function simpleKeep(d, open) {
    const c = counts(d);
    const runOpen = open.some(x => x === 'run' || x === 'little' || x === 'big');
    if (runOpen) for (const seq of [[2, 3, 4, 5], [1, 2, 3, 4], [3, 4, 5, 6]]) if (seq.every(v => c[v] >= 1)) { const used = {}; return d.map(v => seq.includes(v) && !used[v] ? (used[v] = 1) : false).map(Boolean); }
    let face = 6; for (let f = 6; f >= 1; f--) if (c[f] > c[face]) face = f;
    if (c[face] === 1) { // nothing doubled: keep the big ones for ANY / 6s / 5s
      const hi = open.includes('sixes') ? 6 : open.includes('fives') ? 5 : 0;
      return d.map(v => hi ? v === hi : v >= 5);
    }
    return d.map(v => v === face);
  }
  /* One player's decisions, step by step (the game uses these for Mops; the simulation uses them for everyone).
     lv = { smartKeep: chance of the look-ahead keep, smartPick: chance of the careful pick, slip: chance of a silly move } */
  function decideKeep(d, open, lv, rnd, T, rollsLeft) {
    if (rnd() < (lv.slip || 0)) { const m = d.map(() => rnd() < 0.5); return m; }   // a silly keep
    const m = rnd() < (lv.smartKeep || 0) ? smartKeep(d, open, T, rollsLeft == null ? 1 : rollsLeft, !!lv.ev) : simpleKeep(d, open);
    return m;
  }
  function decideStop(d, open, mask, lv, T) { // stop rolling when he would keep everything, or a great score is already there
    if (mask.every(Boolean)) return true;
    return open.some(c => (c === 'yacht' && score(c, d, T) > 0) || ((c === 'run' || c === 'little' || c === 'big') && score(c, d, T) > 0));
  }
  function decidePick(d, open, lv, rnd, T) {
    if (rnd() < (lv.slip || 0) * 0.5) return open[Math.floor(rnd() * open.length)];
    return pickCat(d, open, rnd() < (lv.smartPick || 0), T);
  }
  // a whole turn for a model player (simulation)
  function playTurn(open, lv, rnd, T) {
    let d = [1, 2, 3, 4, 5].map(() => 1 + Math.floor(rnd() * 6)), rolls = 1;
    while (rolls < 3) {
      const mask = decideKeep(d, open, lv, rnd, T, 3 - rolls);
      if (decideStop(d, open, mask, lv, T)) break;
      d = d.map((v, i) => mask[i] ? v : 1 + Math.floor(rnd() * 6)); rolls++;
    }
    const cat = decidePick(d, open, lv, rnd, T);
    return { cat, pts: score(cat, d, T), dice: d, rolls };
  }
  return { CATS, PAR, counts, score, pickCat, smartKeep, simpleKeep, decideKeep, decideStop, decidePick, playTurn };
})();
/* ===== ENGINE END ===== */
