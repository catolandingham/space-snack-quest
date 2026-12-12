// Win-rate check for Big Tic-tac-toe vs Mops, using the game's own engine and TUNING from tictactoe.html.
// node test/big-sim.mjs [games]  -> test/big-sim-results.txt.   Tuning runs (no file): LVL=normal MOPS_normal='{"seeWin":0.7}' KID=typical
import fs from 'fs';
const src = fs.readFileSync(new URL('../tictactoe.html', import.meta.url), 'utf8');
const eng = src.slice(src.indexOf('/* ===== BIG ENGINE START'), src.indexOf('/* ===== BIG ENGINE END'));
const tun = src.match(/const TUNING = \{[\s\S]*?\n\};/)[0];
const { BIG, TUNING } = new Function('const TTT_WINS=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];' + tun + eng + '; return { BIG, TUNING };')();
let seed = 777; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const KIDS = {
  typical: { seeWin: 0.8, seeBlock: 0.5, lookSend: 0.25 },  // the 10-11-year-old we tune for
  careful: { seeWin: 0.95, seeBlock: 0.8, lookSend: 0.6 },  // one who has played it a lot
  younger: { seeWin: 0.6, seeBlock: 0.3, lookSend: 0.05 },  // a younger brother or sister
};
const N = +process.argv[2] || 1000, tuneRun = !!(process.env.LVL || process.env.KID || Object.keys(process.env).some(k => k.startsWith('MOPS_')));
const out = [], log = s => { console.log(s); out.push(s); };
log(`Big Tic-tac-toe vs Mops, ${N} games per line, the kid goes first (TUNING.firstVsMops = '${TUNING.firstVsMops}').`);
for (const kn of (process.env.KID || Object.keys(KIDS).join(',')).split(',')) {
  log(`-- ${kn} kid ${JSON.stringify(KIDS[kn])}`);
  for (const lv of (process.env.LVL || 'easy,normal,hard').split(',')) {
    const L = process.env['MOPS_' + lv] ? { ...TUNING.bigLevels[lv], ...JSON.parse(process.env['MOPS_' + lv]) } : TUNING.bigLevels[lv];
    const n = lv === 'hard' ? Math.min(N, 300) : N; let w = 0, l = 0, t = 0, moves = 0; const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const s = BIG.newState('S');
      while (!s.winner) { const m = s.turn === 'S' ? BIG.kidMove(s, KIDS[kn], rnd) : BIG.mopsMove(s, L, rnd); BIG.play(s, m); }
      moves += s.moves; if (s.winner === 'S') w++; else if (s.winner === 'M') l++; else t++;
    }
    const pc = v => (100 * v / n).toFixed(1);
    log(`   ${lv.padEnd(6)} ${JSON.stringify(L)}: kid wins ${pc(w)}%, Mops ${pc(l)}%, ties ${pc(t)}%  (${n} games, ${(moves / n).toFixed(0)} moves a game, ${((Date.now() - t0) / n).toFixed(0)} ms a game)`);
  }
}
if (!tuneRun) fs.writeFileSync(new URL('./big-sim-results.txt', import.meta.url), out.join('\n') + '\n');
