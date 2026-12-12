
/* ===== ENGINE START (rules only, no drawing) =====
   A position is { s, m }: s[k] = Squatch pieces on HIS spot k, m[k] = Mops pieces on HIS OWN spot k.
   Each side counts its own spots 24 down to 1 and goes home past 1. k = 25 is the bar, k = 0 is home (borne off).
   Squatch's spot k is Mops's spot 25 - k. Side 1 = Squatch, side -1 = Mops.
   A move is { from, to, die, hit }. */
const BG = (() => {
  const LAYOUTS = {
    standard: [[24, 2], [13, 5], [8, 3], [6, 5]],
    short: [[24, 2], [13, 3], [8, 2], [6, 3]],
    quick: [[13, 3], [8, 3], [6, 3]],
  };
  // how many of the 36 rolls hit a lone piece this far away (plain direct shots)
  const SHOTS = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3];
  function initial(layout) {
    const s = new Array(26).fill(0), m = new Array(26).fill(0);
    for (const [k, n] of (LAYOUTS[layout] || LAYOUTS.standard)) { s[k] += n; m[k] += n; }
    return { s, m };
  }
  const clone = p => ({ s: p.s.slice(), m: p.m.slice() });
  const sides = (p, side) => side === 1 ? [p.s, p.m] : [p.m, p.s];
  const key = p => p.s.join(',') + '|' + p.m.join(',');
  const total = a => a.reduce((x, y) => x + y, 0);
  function allHome(me) { for (let k = 7; k <= 25; k++) if (me[k]) return false; return true; }
  function singleMoves(p, side, d) {
    const [me, op] = sides(p, side), out = [];
    if (me[25] > 0) { // on the bar: must come back in first
      const to = 25 - d;
      if (op[25 - to] < 2) out.push({ from: 25, to, die: d, hit: op[25 - to] === 1 });
      return out;
    }
    const home = allHome(me);
    let highest = 0; for (let k = 24; k >= 1; k--) if (me[k]) { highest = k; break; }
    for (let k = 24; k >= 1; k--) {
      if (!me[k]) continue;
      const to = k - d;
      if (to >= 1) { if (op[25 - to] < 2) out.push({ from: k, to, die: d, hit: op[25 - to] === 1 }); }
      else if (home && (to === 0 || k === highest)) out.push({ from: k, to: 0, die: d, hit: false });
    }
    return out;
  }
  function apply(p, side, mv) {
    const q = clone(p), [me, op] = sides(q, side);
    me[mv.from]--; me[mv.to]++;
    if (mv.to >= 1 && op[25 - mv.to] === 1) { op[25 - mv.to] = 0; op[25]++; }
    return q;
  }
  const remKey = rem => rem.slice().sort().join('');
  // the most dice that can still be played from here (memoised)
  function makeDepth(side) {
    const memo = new Map();
    function depth(p, rem) {
      if (!rem.length) return 0;
      const k = key(p) + '/' + remKey(rem);
      if (memo.has(k)) return memo.get(k);
      let best = 0; const tried = new Set();
      outer: for (let i = 0; i < rem.length; i++) {
        const d = rem[i]; if (tried.has(d)) continue; tried.add(d);
        const rest = rem.slice(0, i).concat(rem.slice(i + 1));
        for (const mv of singleMoves(p, side, d)) {
          const v = 1 + depth(apply(p, side, mv), rest);
          if (v > best) best = v;
          if (best === rem.length) break outer;
        }
      }
      memo.set(k, best);
      return best;
    }
    return depth;
  }
  // the moves allowed right now: you must use as many dice as you can, and the bigger die if only one fits
  function firstMoves(p, side, rem) {
    const depth = makeDepth(side), ml = depth(p, rem);
    if (!ml) return [];
    let out = []; const tried = new Set();
    for (let i = 0; i < rem.length; i++) {
      const d = rem[i]; if (tried.has(d)) continue; tried.add(d);
      const rest = rem.slice(0, i).concat(rem.slice(i + 1));
      for (const mv of singleMoves(p, side, d)) if (1 + depth(apply(p, side, mv), rest) === ml) out.push(mv);
    }
    if (ml === 1 && rem.length === 2 && rem[0] !== rem[1]) {
      const big = Math.max(rem[0], rem[1]);
      if (out.some(m => m.die === big)) out = out.filter(m => m.die === big);
    }
    return out;
  }
  // every different way the whole turn can end, with one move list for each
  function finals(p, side, rem) {
    const depth = makeDepth(side), ml = depth(p, rem);
    if (!ml) return [];
    const out = [], seen = new Set(), visited = new Set();
    function rec(pos, r, seq) {
      if (seq.length === ml) { const k = key(pos); if (!seen.has(k)) { seen.add(k); out.push({ seq, pos }); } return; }
      const vk = key(pos) + '/' + remKey(r);
      if (visited.has(vk)) return; visited.add(vk);
      const tried = new Set();
      for (let i = 0; i < r.length; i++) {
        const d = r[i]; if (tried.has(d)) continue; tried.add(d);
        const rest = r.slice(0, i).concat(r.slice(i + 1));
        for (const mv of singleMoves(pos, side, d)) {
          const np = apply(pos, side, mv);
          if (seq.length + 1 + depth(np, rest) < ml) continue;
          rec(np, rest, seq.concat(mv));
        }
      }
    }
    rec(p, rem, []);
    if (ml === 1 && rem.length === 2 && rem[0] !== rem[1]) {
      const big = Math.max(rem[0], rem[1]), b = out.filter(f => f.seq[0].die === big);
      if (b.length) return b;
    }
    return out;
  }
  function pips(me) { let s = 0; for (let k = 1; k <= 25; k++) s += k * me[k]; return s; }
  function maxK(me) { for (let k = 25; k >= 1; k--) if (me[k]) return k; return 0; }
  const contact = p => maxK(p.s) + maxK(p.m) > 25;
  function feat(me, op, blotW) {
    let s = 0;
    if (maxK(me) + maxK(op) <= 25) return me[0] * 2;   // a pure race: only speed matters
    let run = 0;
    for (let k = 1; k <= 24; k++) {
      if (me[k] >= 2) { s += k <= 6 ? 3.5 : k <= 9 ? 2.5 : k <= 18 ? 1 : 1.5; run++; if (run >= 2) s += run * 1.2; }
      else run = 0;
      if (me[k] > 3) s -= (me[k] - 3) * 0.6;
    }
    if (op[25]) { let closed = 0; for (let k = 1; k <= 6; k++) if (me[k] >= 2) closed++; s += op[25] * (4 + closed * 2); }
    if (blotW) for (let k = 1; k <= 24; k++) if (me[k] === 1) {
      let shots = 0;
      for (let j = 1; j <= 25; j++) if (op[j]) { const dist = j - (25 - k); if (dist >= 1 && dist <= 12) shots += SHOTS[dist]; }
      if (shots) s -= blotW * Math.min(36, shots) / 36 * (6 + (25 - k) * 0.55);
    }
    return s;
  }
  function evaluate(p, side) {
    const [me, op] = sides(p, side);
    return (pips(op) - pips(me)) + feat(me, op, 1) - feat(op, me, 0.25);
  }
  // Mops picks his whole turn. level = { missHitChance, mistakeChance, wildChance, noise }
  function choose(p, side, rem, level, rnd) {
    rnd = rnd || Math.random;
    let F = finals(p, side, rem);
    if (!F.length) return [];
    // a believable mistake: he doesn't spot the chance to knock you off
    if (level.missHitChance && rnd() < level.missHitChance) { const nh = F.filter(f => !f.seq.some(m => m.hit)); if (nh.length) F = nh; }
    if (F.length === 1) return F[0].seq;
    let noise = 0;
    if (rnd() < level.mistakeChance) {
      if (rnd() < level.wildChance) return F[Math.floor(rnd() * F.length)].seq;
      noise = level.noise;
    }
    let best = -Infinity, pick = F[0];
    for (const f of F) { const v = evaluate(f.pos, side) + (noise ? (rnd() * 2 - 1) * noise : 0); if (v > best) { best = v; pick = f; } }
    return pick.seq;
  }
  const diceList = (a, b) => a === b ? [a, a, a, a] : [a, b];
  return { LAYOUTS, initial, clone, sides, key, total, singleMoves, apply, firstMoves, finals, pips, contact, evaluate, choose, diceList };
})();
/* ===== ENGINE END ===== */
