
/* =====================================================================
   THE RULES ENGINE (no drawing): the tray, legal squares, flipping, and how Mops picks a square.
   The tray is an Int8Array of N*N: 0 = empty, 1 = Squatch (chocolate), -1 = Mops (frosting). A square is r * N + c.
   ===================================================================== */
const RV = (function () {
  const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  function newBoard(N) { // the standard start: two of each in the middle, crossed
    const b = new Int8Array(N * N), h = N / 2;
    b[(h - 1) * N + h - 1] = -1; b[h * N + h] = -1; b[(h - 1) * N + h] = 1; b[h * N + h - 1] = 1;
    return b;
  }
  // the cookies that would flip if `side` put one on square k: [{ k, d }] (d = how far along its line, 1 = next to it)
  function flipsFor(b, N, k, side) {
    if (b[k]) return [];
    const r = (k / N) | 0, c = k % N, out = [];
    for (const [dr, dc] of DIRS) {
      const run = []; let rr = r + dr, cc = c + dc, d = 1;
      while (rr >= 0 && cc >= 0 && rr < N && cc < N && b[rr * N + cc] === -side) { run.push({ k: rr * N + cc, d }); rr += dr; cc += dc; d++; }
      if (run.length && rr >= 0 && cc >= 0 && rr < N && cc < N && b[rr * N + cc] === side) for (const x of run) out.push(x);
    }
    return out;
  }
  function legalMoves(b, N, side) { const out = []; for (let k = 0; k < N * N; k++) if (!b[k]) { const f = flipsFor(b, N, k, side); if (f.length) out.push({ k, flips: f }); } return out; }
  function hasMove(b, N, side) { for (let k = 0; k < N * N; k++) if (!b[k] && flipsFor(b, N, k, side).length) return true; return false; }
  // puts the cookie down and flips; returns the flipped cookies nearest first (null if k is not allowed)
  function apply(b, N, k, side) {
    const f = flipsFor(b, N, k, side); if (!f.length) return null;
    b[k] = side; for (const x of f) b[x.k] = side;
    return f.sort((a, q) => a.d - q.d);
  }
  function count(b) { let a = 0, m = 0; for (let i = 0; i < b.length; i++) { if (b[i] === 1) a++; else if (b[i] === -1) m++; } return { 1: a, '-1': m }; }
  function isCorner(N, k) { const r = (k / N) | 0, c = k % N, e = N - 1; return (r === 0 || r === e) && (c === 0 || c === e); }
  function over(b, N) { return !hasMove(b, N, 1) && !hasMove(b, N, -1); }
  // how good a square is to own: corners best; the squares touching an EMPTY corner worst; edges good
  function cornerOf(N, r, c) { const e = N - 1; return [r < N / 2 ? 0 : e, c < N / 2 ? 0 : e]; }
  function sqWeight(b, N, k) {
    const r = (k / N) | 0, c = k % N, e = N - 1;
    const er = r === 0 || r === e, ec = c === 0 || c === e, nr = r === 1 || r === e - 1, nc = c === 1 || c === e - 1;
    if (er && ec) return 100;
    const [cr, cc] = cornerOf(N, r, c), cornerEmpty = !b[cr * N + cc];
    if (nr && nc) return cornerEmpty ? -45 : 5;                       // the diagonal square next to a corner
    if ((er && nc) || (ec && nr)) return cornerEmpty ? -20 : 8;       // the edge square next to a corner
    if (er || ec) return 10;
    if (nr || nc) return -3;
    return 1;
  }
  function evaluate(b, N, side) { // from `side`'s point of view
    if (over(b, N)) { const c = count(b); const d = c[side] - c[-side]; return d > 0 ? 10000 + d : d < 0 ? -10000 + d : 0; }
    let pos = 0; for (let k = 0; k < N * N; k++) if (b[k]) pos += b[k] * sqWeight(b, N, k);
    pos *= side;
    const mob = legalMoves(b, N, side).length - legalMoves(b, N, -side).length;
    return pos + 6 * mob;
  }
  function negamax(b, N, side, depth, alpha, beta) {
    if (depth === 0 || over(b, N)) return evaluate(b, N, side);
    const moves = legalMoves(b, N, side);
    if (!moves.length) return -negamax(b, N, -side, depth - 1, -beta, -alpha); // a pass
    moves.sort((p, q) => sqWeight(b, N, q.k) - sqWeight(b, N, p.k));
    let best = -Infinity;
    for (const m of moves) {
      const nb = b.slice(); apply(nb, N, m.k, side);
      const v = -negamax(nb, N, -side, depth - 1, -beta, -alpha);
      if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
    }
    return best;
  }
  const pick = (a, rng) => a[Math.floor(rng() * a.length)];
  // Mops: cfg = TUNING.mops[level]. Returns a square, or -1 if he has no move.
  function mopsMove(b, N, side, cfg, rng) {
    rng = rng || Math.random;
    const moves = legalMoves(b, N, side); if (!moves.length) return -1;
    if (rng() < (cfg.giftChance || 0)) { // the believable slip: the square right next to an empty corner (it hands you that corner later)
      const gifts = moves.filter(m => sqWeight(b, N, m.k) < -10); if (gifts.length) return pick(gifts, rng).k;
    }
    if (rng() < (cfg.randomChance || 0)) return pick(moves, rng).k;
    // real lookahead (hard): alpha-beta search `depth` moves deep; with solveAt or fewer empty squares left he searches right to the end
    let empties = 0; for (let i = 0; i < b.length; i++) if (!b[i]) empties++;
    const depth = (cfg.depth || 1) > 1 && empties <= (cfg.solveAt || 0) ? empties : (cfg.depth || 1);
    let best = -Infinity, list = [];
    for (const m of moves) {
      let v;
      if (depth <= 1) v = sqWeight(b, N, m.k) + 2 * m.flips.length + (cfg.noise || 0) * (rng() * 2 - 1);
      else { const nb = b.slice(); apply(nb, N, m.k, side); v = -negamax(nb, N, -side, depth - 1, -Infinity, Infinity); }
      if (v > best + 1e-9) { best = v; list = [m.k]; } else if (Math.abs(v - best) <= 1e-9) list.push(m.k);
    }
    return pick(list, rng);
  }
  return { newBoard, flipsFor, legalMoves, hasMove, apply, count, isCorner, over, sqWeight, evaluate, mopsMove };
})();
/* ---------- END ENGINE ---------- */
