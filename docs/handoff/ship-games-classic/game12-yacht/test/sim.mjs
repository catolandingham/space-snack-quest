// Win-rate check for Yacht with a model of a 10-11-year-old. Uses the game's own engine (src/part2-engine.js)
// and the game's own TUNING (src/part1b-tuning.js).   node test/sim.mjs [games]  -> test/sim-results.txt
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const YA = new Function(rd('../src/part2-engine.js') + '; return YA;')();
const TUNING = new Function(rd('../src/part1b-tuning.js') + '; return TUNING;')();
let seed = 12345; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
const N = +process.argv[2] || 4000;
// The kid (a typical 10-11-year-old with the would-score numbers in front of him):
//  - 1 time in 4 he thinks ahead about which dice to keep; otherwise he keeps his most common number (or chases a run);
//  - 3 times in 10 he saves a row for later; otherwise he takes the biggest number on the sheet;
//  - 6% of moves are silly (a mis-tap, a hunch).
const KIDS = {
  typical: { smartKeep: 0.25, smartPick: 0.3, slip: 0.06 },
  practised: { smartKeep: 0.8, smartPick: 0.8, slip: 0.02 },
  younger: { smartKeep: 0, smartPick: 0, slip: 0.25 },
};
function game(kid, mops, T) {
  const open = { s: T.categories.slice(), m: T.categories.slice() }, tot = { s: 0, m: 0 }; let yachts = 0;
  for (let r = 0; r < T.rounds; r++) for (const [who, lv] of [['s', kid], ['m', mops]]) {
    const t = YA.playTurn(open[who], lv, rnd, T); open[who].splice(open[who].indexOf(t.cat), 1); tot[who] += t.pts; if (t.cat === 'yacht' && t.pts) yachts++;
  }
  return { w: tot.s > tot.m ? 1 : tot.s < tot.m ? -1 : 0, s: tot.s, m: tot.m, yachts };
}
const out = []; const log = s => { console.log(s); out.push(s); };
log(`Yacht simulation: ${N} games per line, rows ${JSON.stringify(TUNING.categories)}, ${TUNING.rounds} rounds. Kid models: ${JSON.stringify(KIDS)}`);
const res = {};
for (const [kn, kid] of Object.entries(KIDS).filter(([k]) => !process.env.KID || k === process.env.KID)) for (const lvn of (process.env.LVL ? [process.env.LVL] : ['easy', 'normal', 'hard'])) {
  const lv = process.env['MOPS_' + lvn] ? JSON.parse(process.env['MOPS_' + lvn]) : TUNING.mops[lvn]; let w = 0, t = 0, s = 0, m = 0;
  for (let i = 0; i < N; i++) { const g = game(kid, lv, TUNING); if (g.w > 0) w++; if (g.w === 0) t++; s += g.s; m += g.m; }
  res[kn + '/' + lvn] = w / N;
  log(`${kn.padEnd(9)} vs Mops ${lvn.padEnd(6)} ${JSON.stringify(lv)}: kid wins ${(100 * w / N).toFixed(1)}%, ties ${(100 * t / N).toFixed(1)}%  (avg kid ${(s / N).toFixed(1)}, Mops ${(m / N).toFixed(1)})`);
}
// two equal players: who goes first barely matters
{ let w = 0; for (let i = 0; i < N; i++) if (game(KIDS.typical, KIDS.typical, TUNING).w > 0) w++; log(`typical kid vs typical kid (first player wins): ${(100 * w / N).toFixed(1)}%`); }
if (!process.env.KID && !process.env.LVL) fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
