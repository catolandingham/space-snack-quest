// Win-rate check for the classic (one board) game vs Mops at each level, using the game's own brain and TUNING.
// node test/classic-sim.mjs [games] -> test/classic-sim-results.txt   (kid models as in onespot/ttt-sim.js)
import fs from 'fs';
const s = fs.readFileSync(new URL('../tictactoe.html', import.meta.url), 'utf8');
const brain = s.slice(s.indexOf('const TTT_WINS'), s.indexOf('/* ===== BIG ENGINE START'));
const tun = s.match(/const TUNING = \{[\s\S]*?\n\};/)[0];
const api = new Function(tun + brain + ';return {TUNING,tttWinner,tttEmpty,tttFindWin,tttRand,tttBestMoves,tttPickMops};')();
function kid(b, p) { const w = api.tttFindWin(b, 'S'); if (w.length && Math.random() < p.seeWin) return api.tttRand(w); const bl = api.tttFindWin(b, 'M'); if (bl.length && Math.random() < p.seeBlock) return api.tttRand(bl); if (Math.random() < p.smart) return api.tttRand(api.tttBestMoves(b, 'S')); return api.tttRand(api.tttEmpty(b)); }
function game(k, lv) { const b = Array(9).fill(null); let t = 'S'; for (;;) { const c = t === 'S' ? kid(b, k) : api.tttPickMops(b, lv); b[c] = t; const w = api.tttWinner(b); if (w) return w.who; if (!api.tttEmpty(b).length) return 'T'; t = t === 'S' ? 'M' : 'S'; } }
const kids = { typical: { seeWin: 0.9, seeBlock: 0.6, smart: 0.25 }, careful: { seeWin: 1, seeBlock: 0.9, smart: 0.6 }, beginner: { seeWin: 0.7, seeBlock: 0.4, smart: 0.1 } };
const N = +process.argv[2] || 20000, out = [], log = x => { console.log(x); out.push(x); };
log(`Classic tic-tac-toe vs Mops, ${N} games per line, the kid goes first.`);
for (const [kn, k] of Object.entries(kids)) { log(`-- ${kn} kid ${JSON.stringify(k)}`); for (const lv of ['easy', 'normal', 'hard']) { const r = { S: 0, M: 0, T: 0 }; for (let i = 0; i < N; i++) r[game(k, lv)]++; const pc = v => (100 * v / N).toFixed(1); log(`   ${lv.padEnd(6)} ${JSON.stringify(api.TUNING.levels[lv])}: kid wins ${pc(r.S)}%, Mops ${pc(r.M)}%, ties ${pc(r.T)}%`); } }
fs.writeFileSync(new URL('./classic-sim-results.txt', import.meta.url), out.join('\n') + '\n');
