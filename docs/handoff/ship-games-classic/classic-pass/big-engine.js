/* ===== BIG ENGINE START (Big Tic-tac-toe, Dec 11 2026: nine small boards make one big board; the classic "ultimate" rules) =====
   cells: 81 (board b = 0..8, cell c = 0..8, index b*9+c), each null, 'S' or 'M'. small[b]: null (open), 'S' / 'M' (won), 'T' (full, nobody won).
   The square you play in sends the other player to the board in the same spot. If that board is finished, they may play in any open board.
   Win 3 small boards in a row to win. Every board finished and no 3 in a row: a tie. */
const BIG = (() => {
  const LN = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const other = w => w === 'S' ? 'M' : 'S';
  function newState(first) { return { cells: Array(81).fill(null), small: Array(9).fill(null), next: -1, turn: first || 'S', winner: null, line: null, last: -1, moves: 0 }; }
  function smallResult(cells, b) {
    const o = b * 9;
    for (const l of LN) { const a = cells[o + l[0]]; if (a && a === cells[o + l[1]] && a === cells[o + l[2]]) return a; }
    for (let i = 0; i < 9; i++) if (!cells[o + i]) return null;
    return 'T';
  }
  function bigResult(small) {
    for (const l of LN) { const a = small[l[0]]; if ((a === 'S' || a === 'M') && a === small[l[1]] && a === small[l[2]]) return { who: a, line: l }; }
    for (let b = 0; b < 9; b++) if (!small[b]) return null;
    return { who: 'tie', line: null };
  }
  // the boards the player to move may play in
  function openBoards(s) {
    if (s.winner) return [];
    if (s.next >= 0 && !s.small[s.next]) return [s.next];
    const out = []; for (let b = 0; b < 9; b++) if (!s.small[b]) out.push(b); return out;
  }
  function legal(s) {
    const out = [];
    for (const b of openBoards(s)) for (let c = 0; c < 9; c++) if (!s.cells[b * 9 + c]) out.push(b * 9 + c);
    return out;
  }
  // plays move m for s.turn; returns an undo record
  function play(s, m) {
    const who = s.turn, b = (m / 9) | 0, c = m % 9;
    const u = { m, small: s.small[b], next: s.next, winner: s.winner, line: s.line, last: s.last };
    s.cells[m] = who;
    const r = smallResult(s.cells, b); if (r) s.small[b] = r;
    if (r) { const big = bigResult(s.small); if (big) { s.winner = big.who; s.line = big.line; } }
    s.next = s.small[c] ? -1 : c; s.turn = other(who); s.last = m; s.moves++;
    return u;
  }
  function undo(s, u) {
    const b = (u.m / 9) | 0;
    s.cells[u.m] = null; s.small[b] = u.small; s.next = u.next; s.winner = u.winner; s.line = u.line; s.last = u.last; s.turn = other(s.turn); s.moves--;
  }
  const clone = s => ({ ...s, cells: s.cells.slice(), small: s.small.slice() });
  // cells in board b where `who` would complete 3 in a row
  function smallWins(s, b, who) {
    const o = b * 9, out = [];
    if (s.small[b]) return out;
    for (const l of LN) {
      let mine = 0, free = -1, nf = 0;
      for (const i of l) { const v = s.cells[o + i]; if (v === who) mine++; else if (!v) { free = i; nf++; } }
      if (mine === 2 && nf === 1 && out.indexOf(free) < 0) out.push(free);
    }
    return out;
  }
  /* ---- the score of a position for `me` (the hard Mops's judgement) ---- */
  const BW = [1.4, 1, 1.4, 1, 1.75, 1, 1.4, 1, 1.4]; // corners and the middle board count more (they are in more lines)
  function evaluate(s, me) {
    const op = other(me);
    if (s.winner === me) return 100000; if (s.winner === op) return -100000; if (s.winner === 'tie') return 0;
    let v = 0;
    for (let b = 0; b < 9; b++) {
      const r = s.small[b];
      if (r === me) v += 100 * BW[b]; else if (r === op) v -= 100 * BW[b];
      else if (!r) { // lines inside an open board
        const o = b * 9;
        for (const l of LN) {
          let a = 0, d = 0; for (const i of l) { const x = s.cells[o + i]; if (x === me) a++; else if (x === op) d++; }
          if (!d && a) v += (a === 2 ? 9 : 1) * BW[b]; else if (!a && d) v -= (d === 2 ? 9 : 1) * BW[b];
        }
      }
    }
    for (const l of LN) { // lines of small boards
      let a = 0, d = 0, dead = false; for (const i of l) { const x = s.small[i]; if (x === me) a++; else if (x === op) d++; else if (x === 'T') dead = true; }
      if (dead) continue;
      if (!d && a) v += a === 2 ? 260 : 40; else if (!a && d) v -= d === 2 ? 260 : 40;
    }
    if (s.next < 0 && !s.winner) v += s.turn === me ? 30 : -30; // a free choice is worth something
    return v;
  }
  function ordered(s) { // try moves that win a small board first (faster pruning)
    const ms = legal(s), who = s.turn, win = [], rest = [];
    for (const m of ms) { const b = (m / 9) | 0; (smallWins(s, b, who).indexOf(m % 9) >= 0 ? win : rest).push(m); }
    return win.concat(rest);
  }
  let nodes = 0;
  function negamax(s, depth, alpha, beta, me) {
    nodes++;
    if (s.winner || depth === 0) { const e = evaluate(s, s.turn); return s.winner && s.winner !== 'tie' ? e - (s.moves) : e; }
    const ms = ordered(s); if (!ms.length) return 0;
    let best = -Infinity;
    for (const m of ms) {
      const u = play(s, m); const v = -negamax(s, depth - 1, -beta, -alpha, me); undo(s, u);
      if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
    }
    return best;
  }
  // the best move by alpha-beta search `depth` moves ahead (ties broken at random)
  function searchMove(s0, depth, rnd) {
    rnd = rnd || Math.random; const s = clone(s0); nodes = 0;
    const ms = ordered(s); let best = -Infinity, out = [];
    for (const m of ms) {
      const u = play(s, m); const v = -negamax(s, depth - 1, -Infinity, Infinity, s0.turn); undo(s, u);
      if (v > best + 1e-9) { best = v; out = [m]; } else if (Math.abs(v - best) <= 1e-9) out.push(m);
    }
    return out[Math.floor(rnd() * out.length)];
  }
  // a kid's move (also the easy and normal Mops): o = { seeWin, seeBlock, lookSend }
  //  seeWin: chance he spots a square that wins a small board (or the game); seeBlock: chance he blocks the other's 3 in a small board;
  //  lookSend: chance he avoids sending the other player to a board they can win right away (or to a free choice)
  function kidMove(s, o, rnd) {
    rnd = rnd || Math.random; const pick = a => a[Math.floor(rnd() * a.length)];
    const ms = legal(s), who = s.turn, op = other(who);
    const wins = ms.filter(m => smallWins(s, (m / 9) | 0, who).indexOf(m % 9) >= 0);
    if (wins.length && rnd() < o.seeWin) {
      const gameWins = wins.filter(m => { const u = play(s, m); const w = s.winner === who; undo(s, u); return w; });
      return pick(gameWins.length ? gameWins : wins);
    }
    const blocks = ms.filter(m => smallWins(s, (m / 9) | 0, op).indexOf(m % 9) >= 0);
    if (blocks.length && rnd() < o.seeBlock) return pick(blocks);
    if (rnd() < (o.lookSend || 0)) {
      const safe = ms.filter(m => { const c = m % 9; if (s.small[c]) return false; return !smallWins(s, c, op).length || (c === ((m / 9) | 0) && false); });
      if (safe.length) return pick(safe);
    }
    return pick(ms);
  }
  // Mops's move at a level: { search: depth } = the real lookahead; otherwise he thinks like a kid ({ seeWin, seeBlock, lookSend })
  function mopsMove(s, lv, rnd) {
    if (lv.search) {
      const n = legal(s).length, d = n > 20 ? lv.search - 1 : n <= 6 ? lv.search + 1 : lv.search; // (a free choice has many moves: one less ahead there)
      return searchMove(s, Math.max(1, d), rnd);
    }
    return kidMove(s, lv, rnd);
  }
  return { LN, newState, smallResult, bigResult, openBoards, legal, play, undo, clone, smallWins, evaluate, searchMove, kidMove, mopsMove, get nodes() { return nodes; } };
})();
/* ===== BIG ENGINE END ===== */
