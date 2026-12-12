
/* ===== ENGINE START (rules only, no drawing) =====
   24 dots on three squares, numbered across then down:
     0-----------1-----------2
     |   3-------4-------5   |
     |   |   6---7---8   |   |
     9--10--11       12-13--14
     |   |  15--16--17   |   |
     |  18------19------20   |
     21---------22----------23
   A state: { b: 24 numbers (1 = Squatch, -1 = Mops, 0 = empty), hand: { 1: n, -1: n } (still to place), quiet, plies }.
   A move: { from (-1 = put down from the hand), to, take (-1 = none), mill (true if it made a mill) }. */
const MM = (() => {
  const POS = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3],
    [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
  const MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
    [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
  const ADJ = POS.map(() => []), OF = POS.map(() => []);
  MILLS.forEach((m, i) => { m.forEach(p => OF[p].push(i)); for (let k = 0; k < 2; k++) { ADJ[m[k]].push(m[k + 1]); ADJ[m[k + 1]].push(m[k]); } });
  const T0 = () => (typeof TUNING !== 'undefined' ? TUNING : {});
  function initial(n) { return { b: new Array(24).fill(0), hand: { 1: n, '-1': n }, quiet: 0, plies: 0 }; }
  function count(b, side) { let n = 0; for (let i = 0; i < 24; i++) if (b[i] === side) n++; return n; }
  function total(st, side) { return count(st.b, side) + st.hand[side]; }
  function flying(st, side, T) { T = T || T0(); return !!T.flying && st.hand[side] === 0 && count(st.b, side) <= T.flyAt; }
  function placing(st, side) { return st.hand[side] > 0; }
  // the mill (as a list of 3 dots) that dot p is in for its owner, or null
  function millAt(b, p) { const s = b[p]; if (!s) return null; for (const i of OF[p]) { const m = MILLS[i]; if (b[m[0]] === s && b[m[1]] === s && b[m[2]] === s) return m; } return null; }
  function inMill(b, p) { return !!millAt(b, p); }
  // would `side` landing on `to` make a mill (b already has `from` emptied)?
  function makesMill(b, to, side) { for (const i of OF[to]) { const m = MILLS[i]; let ok = true; for (const q of m) if (q !== to && b[q] !== side) { ok = false; break; } if (ok) return m; } return null; }
  // the pieces of `victim` that may be taken
  function takeable(b, victim, T) {
    T = T || T0(); const all = []; for (let i = 0; i < 24; i++) if (b[i] === victim) all.push(i);
    if (!T.millPiecesSafe) return all;
    const free = all.filter(p => !inMill(b, p)); return free.length ? free : all;
  }
  // where `side` can go: [{ from, to }]
  function steps(st, side, T) {
    T = T || T0(); const b = st.b, out = [];
    if (st.hand[side] > 0) { for (let i = 0; i < 24; i++) if (!b[i]) out.push({ from: -1, to: i }); return out; }
    const fly = flying(st, side, T);
    for (let p = 0; p < 24; p++) {
      if (b[p] !== side) continue;
      if (fly) { for (let i = 0; i < 24; i++) if (!b[i]) out.push({ from: p, to: i }); }
      else for (const q of ADJ[p]) if (!b[q]) out.push({ from: p, to: q });
    }
    return out;
  }
  // a step's board (no take yet), and the mill it makes
  function stepBoard(b, s, side) { const nb = b.slice(); if (s.from >= 0) nb[s.from] = 0; nb[s.to] = side; return nb; }
  // every whole move, takes included
  function moves(st, side, T) {
    T = T || T0(); const out = [];
    for (const s of steps(st, side, T)) {
      const nb = stepBoard(st.b, s, side), mill = !!makesMill(nb, s.to, side);
      const tk = mill ? takeable(nb, -side, T) : [];
      if (tk.length) for (const t of tk) out.push({ from: s.from, to: s.to, take: t, mill: true });
      else out.push({ from: s.from, to: s.to, take: -1, mill });
    }
    return out;
  }
  function apply(st, m, side) {
    const b = st.b.slice(); if (m.from >= 0) b[m.from] = 0; b[m.to] = side; if (m.take >= 0) b[m.take] = 0;
    const hand = { 1: st.hand[1], '-1': st.hand[-1] }; if (m.from < 0) hand[side]--;
    const placed = hand[1] === 0 && hand[-1] === 0;
    return { b, hand, quiet: m.mill || !placed ? 0 : st.quiet + 1, plies: st.plies + 1 };
  }
  // before `side` moves: { winner: 1 | -1 | 0 (tie), why } or null (play on)
  function status(st, side, T) {
    T = T || T0();
    if (total(st, side) <= T.loseAt) return { winner: -side, why: 'pieces' };
    if (total(st, -side) <= T.loseAt) return { winner: side, why: 'pieces' };
    if (!steps(st, side, T).length) return { winner: -side, why: 'stuck' };
    if (st.quiet >= T.drawAfterQuietMoves || st.plies >= T.drawAfterTotalMoves) return { winner: 0, why: 'draw' };
    return null;
  }
  // the empty dots where `side` would make a mill by landing there (any of its pieces could get there or not; just the shape)
  function threats(b, side) { const out = new Set(); for (const m of MILLS) { let own = 0, e = -1; for (const q of m) { if (b[q] === side) own++; else if (!b[q]) e = q; } if (own === 2 && e >= 0) out.add(e); } return [...out]; }
  // threats `side` can really reach next move
  function liveThreats(st, side, T) { const out = new Set(); for (const s of steps(st, side, T)) if (makesMill(stepBoard(st.b, s, side), s.to, side)) out.add(s.to); return [...out]; }

  /* ---- Mops's brain ---- */
  function score(st, side, T) {
    let v = 0;
    for (const s of [side, -side]) {
      const sg = s === side ? 1 : -1, b = st.b; let x = total(st, s) * 100;
      for (const m of MILLS) { let own = 0, emp = 0; for (const q of m) { if (b[q] === s) own++; else if (!b[q]) emp++; } if (own === 2 && emp === 1) x += 14; if (own === 3) x += 8; }
      if (st.hand[s] === 0 && !flying(st, s, T)) { let mob = 0, blocked = 0; for (let p = 0; p < 24; p++) if (b[p] === s) { let f = 0; for (const q of ADJ[p]) if (!b[q]) f++; mob += f; if (!f) blocked++; } x += mob * 3 - blocked * 6; }
      v += sg * x;
    }
    return v;
  }
  function nega(st, side, depth, a, bt, T) {
    const s = status(st, side, T);
    if (s) return s.winner === 0 ? 0 : s.winner === side ? 100000 + depth : -100000 - depth;
    if (depth <= 0) return score(st, side, T);
    const ms = moves(st, side, T); ms.sort((x, y) => (y.mill ? 1 : 0) - (x.mill ? 1 : 0));
    let best = -Infinity;
    for (const m of ms) {
      const v = -nega(apply(st, m, side), -side, depth - 1, -bt, -a, T);
      if (v > best) best = v; if (v > a) a = v; if (a >= bt) break;
    }
    return best;
  }
  function choose(st, side, cfg, T, rnd) {
    T = T || T0(); rnd = rnd || Math.random; cfg = cfg || { depth: 2 };
    const ms = moves(st, side, T); if (!ms.length) return null;
    const pick = a => a[Math.floor(rnd() * a.length)];
    if (rnd() < (cfg.mistakeChance || 0)) {
      if (rnd() >= (cfg.missMillChance || 0)) { // a goat moment, but he still sees his own mill, or a block
        const mill = ms.filter(m => m.mill); if (mill.length) return pick(mill);
        const opp = liveThreats(st, -side, T), blk = ms.filter(m => opp.includes(m.to)); if (blk.length) return pick(blk);
      }
      return pick(ms);
    }
    let best = -Infinity, list = [];
    for (const m of ms) {
      const v = -nega(apply(st, m, side), -side, (cfg.depth || 1) - 1, -Infinity, Infinity, T);
      if (v > best + 1e-9) { best = v; list = [m]; } else if (Math.abs(v - best) < 1e-9) list.push(m);
    }
    return pick(list);
  }
  return { POS, MILLS, ADJ, initial, count, total, flying, placing, millAt, inMill, makesMill, takeable, steps, stepBoard, moves, apply, status, threats, liveThreats, score, choose };
})();
/* ===== ENGINE END ===== */
