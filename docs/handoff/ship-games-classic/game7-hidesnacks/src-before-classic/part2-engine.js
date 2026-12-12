
/* =====================================================================
   THE RULES ENGINE (no drawing): holds, crates, shots, and how Mops picks a square.
   A crate is { len, r, c, dir: 'h' | 'v' } (r, c = its top-left square). A square is r * N + c.
   ===================================================================== */
const HS = (function () {
  function cellsOf(cr, N) { const out = []; for (let i = 0; i < cr.len; i++) out.push(cr.dir === 'h' ? cr.r * N + cr.c + i : (cr.r + i) * N + cr.c); return out; }
  function inBounds(cr, N) { return cr.r >= 0 && cr.c >= 0 && (cr.dir === 'h' ? (cr.c + cr.len <= N && cr.r < N) : (cr.r + cr.len <= N && cr.c < N)); }
  // does crate `cr` fit in `layout` if it replaces crate number `idx` (idx -1 = a new crate)?
  function fits(layout, idx, cr, N) {
    if (!inBounds(cr, N)) return false;
    const mine = new Set(cellsOf(cr, N));
    for (let i = 0; i < layout.length; i++) if (i !== idx) for (const k of cellsOf(layout[i], N)) if (mine.has(k)) return false;
    return true;
  }
  function randomLayout(N, lens, rng) {
    rng = rng || Math.random;
    for (let tries = 0; tries < 200; tries++) {
      const out = []; let ok = true;
      for (const len of lens) {
        let placed = false;
        for (let k = 0; k < 300 && !placed; k++) {
          const dir = rng() < 0.5 ? 'h' : 'v';
          const cr = { len, dir, r: Math.floor(rng() * (dir === 'v' ? N - len + 1 : N)), c: Math.floor(rng() * (dir === 'h' ? N - len + 1 : N)) };
          if (fits(out, -1, cr, N)) { out.push(cr); placed = true; }
        }
        if (!placed) { ok = false; break; }
      }
      if (ok) return out;
    }
    throw new Error('no layout');
  }
  function newBoard(N, layout) {
    const owner = new Int8Array(N * N).fill(-1);
    layout.forEach((cr, i) => cellsOf(cr, N).forEach(k => { owner[k] = i; }));
    return { N, layout: layout.map(c => ({ ...c })), owner, shot: new Int8Array(N * N), hits: layout.map(() => 0), sunk: layout.map(() => false) };
  }
  // shot[k]: 0 = not tapped yet, 1 = miss, 2 = hit
  function fire(b, k) {
    if (b.shot[k]) return null;
    const o = b.owner[k];
    if (o < 0) { b.shot[k] = 1; return { k, hit: false, sunk: -1, all: false }; }
    b.shot[k] = 2; b.hits[o]++;
    let sunk = -1; if (b.hits[o] === b.layout[o].len) { b.sunk[o] = true; sunk = o; }
    return { k, hit: true, sunk, all: b.sunk.every(Boolean) };
  }
  // what the side tapping this hold knows: hits and misses, and the crates already sunk (they are shown when sunk)
  function view(b) {
    const sunkCells = new Uint8Array(b.N * b.N), remaining = [];
    b.layout.forEach((cr, i) => { if (b.sunk[i]) cellsOf(cr, b.N).forEach(k => { sunkCells[k] = 1; }); else remaining.push(cr.len); });
    return { N: b.N, shot: b.shot, sunkCells, remaining };
  }
  function unresolved(v) { const out = []; for (let k = 0; k < v.shot.length; k++) if (v.shot[k] === 2 && !v.sunkCells[k]) out.push(k); return out; }
  function open(v) { const out = []; for (let k = 0; k < v.shot.length; k++) if (!v.shot[k]) out.push(k); return out; }
  const pick = (a, rng) => a[Math.floor(rng() * a.length)];
  // the smart way: for each crate still hidden, every place it could still be; squares in more of those places are likelier.
  // While a hit is not yet finished off, only places that run through it count (more hits through it count far more).
  function density(v) {
    const N = v.N, w = new Float64Array(N * N), un = unresolved(v), unSet = new Set(un);
    const pass = (target) => {
      let any = false;
      for (const len of v.remaining) for (const dir of ['h', 'v']) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const cr = { len, dir, r, c }; if (!inBounds(cr, N)) continue;
        const cs = cellsOf(cr, N); let bad = false, cov = 0;
        for (const k of cs) { if (v.shot[k] === 1 || v.sunkCells[k]) { bad = true; break; } if (unSet.has(k)) cov++; }
        if (bad || (target && cov === 0)) continue;
        const wt = target ? Math.pow(30, cov) : 1;
        for (const k of cs) if (!v.shot[k]) { w[k] += wt; any = true; }
      }
      return any;
    };
    if (!(un.length && pass(true))) { w.fill(0); pass(false); }
    return w;
  }
  function smartShot(v, rng) {
    rng = rng || Math.random;
    const w = density(v); let best = -1, list = [];
    for (let k = 0; k < w.length; k++) if (!v.shot[k]) { if (w[k] > best + 1e-9) { best = w[k]; list = [k]; } else if (Math.abs(w[k] - best) <= 1e-9) list.push(k); }
    return list.length ? pick(list, rng) : pick(open(v), rng);
  }
  // the way a kid finishes off a hit: next to it (and along the line if two hits sit side by side)
  function followShot(v, rng, lineSense) {
    rng = rng || Math.random; if (lineSense == null) lineSense = 1;
    const N = v.N, un = unresolved(v); if (!un.length) return -1;
    const okk = (r, c) => r >= 0 && c >= 0 && r < N && c < N && !v.shot[r * N + c];
    if (rng() < lineSense) { // two hits in a row: try the ends of that line
      const ends = [];
      for (const k of un) {
        const r = Math.floor(k / N), c = k % N;
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N || v.shot[r2 * N + c2] !== 2 || v.sunkCells[r2 * N + c2]) continue;
          let a = [r, c]; while (a[0] - dr >= 0 && a[1] - dc >= 0 && v.shot[(a[0] - dr) * N + a[1] - dc] === 2 && !v.sunkCells[(a[0] - dr) * N + a[1] - dc]) a = [a[0] - dr, a[1] - dc];
          let b = [r2, c2]; while (b[0] + dr < N && b[1] + dc < N && v.shot[(b[0] + dr) * N + b[1] + dc] === 2 && !v.sunkCells[(b[0] + dr) * N + b[1] + dc]) b = [b[0] + dr, b[1] + dc];
          if (okk(a[0] - dr, a[1] - dc)) ends.push((a[0] - dr) * N + a[1] - dc);
          if (okk(b[0] + dr, b[1] + dc)) ends.push((b[0] + dr) * N + b[1] + dc);
        }
      }
      if (ends.length) return pick(ends, rng);
    }
    const nb = [];
    for (const k of un) { const r = Math.floor(k / N), c = k % N; for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (okk(r + dr, c + dc)) nb.push((r + dr) * N + c + dc); }
    return nb.length ? pick(nb, rng) : -1;
  }
  function randomShot(v, rng) { return pick(open(v), rng || Math.random); }
  // Mops: cfg = TUNING.mops[level]
  function mopsShot(v, cfg, rng) {
    rng = rng || Math.random;
    if (rng() < cfg.smartChance) return smartShot(v, rng);
    if (unresolved(v).length && rng() < cfg.followHitChance) { const f = followShot(v, rng, 0.8); if (f >= 0) return f; }
    return randomShot(v, rng);
  }
  return { cellsOf, inBounds, fits, randomLayout, newBoard, fire, view, unresolved, density, smartShot, followShot, randomShot, mopsShot };
})();
/* ---------- END ENGINE ---------- */
