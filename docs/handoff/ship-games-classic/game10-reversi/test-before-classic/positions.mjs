// Finds real positions (from random games, using the game's own engine) for the pass and end tests. Deterministic.
import fs from 'fs';
const html = fs.readFileSync(new URL('../reversi.html', import.meta.url), 'utf8');
const eng = html.slice(html.indexOf('const RV = (function'), html.indexOf('/* ---------- END ENGINE'));
const { RV } = new Function(eng + '; return { RV };')();
export function findPositions(N = 8) {
  let seed = 777; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const P = {};
  const need = ['mopsPasses', 'kidPasses', 'kidEndsWin', 'kidEndsLoss', 'kidEndsTie'];
  for (let g = 0; g < 20000 && need.some(n => !P[n]); g++) {
    const b = RV.newBoard(N); let side = 1;
    while (!RV.over(b, N)) {
      if (!RV.hasMove(b, N, side)) { side = -side; continue; }
      const moves = RV.legalMoves(b, N, side);
      if (side === 1) for (const m of moves) {
        const nb = b.slice(); RV.apply(nb, N, m.k, 1);
        const empties = nb.filter(v => !v).length;
        if (!P.mopsPasses && empties > 4 && !RV.hasMove(nb, N, -1) && RV.hasMove(nb, N, 1)) P.mopsPasses = { board: Array.from(b), turn: 1, k: m.k };
        if (RV.over(nb, N)) { const c = RV.count(nb); const key = c[1] > c[-1] ? 'kidEndsWin' : c[1] < c[-1] ? 'kidEndsLoss' : 'kidEndsTie'; if (!P[key]) P[key] = { board: Array.from(b), turn: 1, k: m.k, counts: c }; }
      }
      if (side === -1 && !P.kidPasses && moves.every(m => { const nb = b.slice(); RV.apply(nb, N, m.k, -1); return !RV.hasMove(nb, N, 1) && RV.hasMove(nb, N, -1); })) P.kidPasses = { board: Array.from(b), turn: -1 };
      const m = moves[Math.floor(rng() * moves.length)]; RV.apply(b, N, m.k, side); side = -side;
    }
  }
  return P;
}
if (process.argv[1].endsWith('positions.mjs')) { const P = findPositions(); for (const [k, v] of Object.entries(P)) console.log(k, v.k, v.counts ? JSON.stringify(v.counts) : '', v.board.filter(x => !x).length, 'empty'); }
