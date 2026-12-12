// Win-rate simulation: a modelled 10-11-year-old against Mops on each level, using the game's own rules engine and TUNING.
// run from game10-reversi: node test/sim.mjs [games]
import fs from 'fs';
const html = fs.existsSync(new URL('../reversi.html', import.meta.url)) ? fs.readFileSync(new URL('../reversi.html', import.meta.url), 'utf8')
  : fs.readFileSync(new URL('../src/part1b-tuning.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../src/part2-engine.js', import.meta.url), 'utf8');
const eng = html.slice(html.indexOf('const RV = (function'), html.indexOf('/* ---------- END ENGINE'));
const tun = html.slice(html.indexOf('const TUNING = {'), html.indexOf('/* ---------------------- words'));
const { RV, TUNING } = new Function(tun + eng + '; return { RV, TUNING };')();
let seed = 12345; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// The kid: sees a corner and grabs it about half the time; otherwise usually goes for the move that flips the most
// cookies (the obvious "big flip"), and sometimes just taps any square that has the dashed line.
const KID = { corner: +(process.env.KID_CORNER || 0.5), greedy: +(process.env.KID_GREEDY || 0.6) };
function kidMove(b, N) {
  const moves = RV.legalMoves(b, N, 1); if (!moves.length) return -1;
  const corners = moves.filter(m => RV.isCorner(N, m.k));
  if (corners.length && rng() < KID.corner) return corners[Math.floor(rng() * corners.length)].k;
  if (rng() < KID.greedy) { const mx = Math.max(...moves.map(m => m.flips.length)); const top = moves.filter(m => m.flips.length === mx); return top[Math.floor(rng() * top.length)].k; }
  return moves[Math.floor(rng() * moves.length)].k;
}
function play(cfg) {
  const N = TUNING.boardSize, b = RV.newBoard(N); let side = TUNING.firstTurn === 'mops' ? -1 : 1, moves = 0;
  while (!RV.over(b, N)) {
    if (!RV.hasMove(b, N, side)) { side = -side; continue; }
    const k = side === 1 ? kidMove(b, N) : RV.mopsMove(b, N, -1, cfg, rng);
    RV.apply(b, N, k, side); moves++; side = -side;
  }
  const c = RV.count(b); return { d: c[1] - c[-1], c, moves };
}
const games = +process.argv[2] || 3000, out = [];
out.push(`Kid model: ${JSON.stringify(KID)} (corner = how often he grabs an open corner; greedy = otherwise how often he takes the biggest flip, else any legal square). Kid goes first (TUNING.firstTurn = '${TUNING.firstTurn}').`);
const levels = (process.env.LEVELS || 'easy,normal,hard').split(',');
for (const lvl of levels) {
  const cfg = process.env.CFG ? JSON.parse(process.env.CFG) : TUNING.mops[lvl]; const n = lvl === 'hard' ? Math.min(games, +(process.env.HARD_GAMES || 400)) : games;
  let w = 0, t = 0, mv = 0, kc = 0;
  for (let i = 0; i < n; i++) { const r = play(cfg); if (r.d > 0) w++; else if (r.d === 0) t++; mv += r.moves; kc += r.c[1]; }
  out.push(`${lvl.padEnd(6)} ${JSON.stringify(cfg)}: kid wins ${(100 * w / n).toFixed(1)}%, ties ${(100 * t / n).toFixed(1)}% (${n} games); about ${(mv / n / 2).toFixed(0)} moves each; kid ends with ${(kc / n).toFixed(0)} cookies on average.`);
}
console.log(out.join('\n'));
if (!process.env.KID_CORNER && !process.env.KID_GREEDY && !process.env.LEVELS && !process.env.CFG) fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
