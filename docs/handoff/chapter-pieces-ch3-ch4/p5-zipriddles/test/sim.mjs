// Win-rate check: runs the game's own rules (src/core.js) and TUNING with pretend players.  node test/sim.mjs [runs]
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const lib = new Function(rd('../src/tuning.js').replace('const WORDS', 'var WORDS') + rd('../src/core.js') + rd('../src/kid.js') + '; return { TUNING, RIDDLES, WORDS, zrMakeCore, zrMakeKid, ZR_KIDS };')();
const N = +process.argv[2] || 3000;
export function run(T, prof, n, seed0 = 1) {
  let seed = seed0; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let clean = 0, cleared = 0, le2 = 0, lock = 0, wins = 0, pts = 0, dur = 0, asked = 0, right = 0, wrong = 0, to = 0, typed = 0;
  for (let g = 0; g < n; g++) {
    const core = lib.zrMakeCore(T, lib.RIDDLES, rnd), kid = lib.zrMakeKid(core, T, rnd, prof);
    const dt = 1 / 30;
    for (let i = 0; i < 30 * 600 && core.S.phase !== 'won' && core.S.phase !== 'lost'; i++) { if (core.S.phase === 'lockup') core.restartSection(); kid(dt); core.update(dt); }
    const S = core.S; if (S.phase === 'won') { cleared++; if (S.stats.lockups === 0) { wins++; clean++; } if (S.stats.lockups <= 2) le2++; } lock += S.stats.lockups;
    pts += S.points; dur += S.t; asked += S.stats.asked; right += S.stats.right; wrong += S.stats.wrong; to += S.stats.timeouts; typed += S.stats.typedRight;
  }
  return { win: wins / n, cleared: cleared / n, le2: le2 / n, lock: lock / n, pts: pts / n, secs: dur / n, asked: asked / n, right: right / n, wrong: wrong / n, to: to / n, typed: typed / n };
}
if (process.argv[1] && process.argv[1].endsWith('sim.mjs')) {
  const out = [];
  for (const [k, p] of Object.entries(lib.ZR_KIDS)) {
    const r = run(lib.TUNING, p, N, 7);
    const line = `${k.padEnd(8)} wins (never caught, first try: the old win rate) ${(r.win * 100).toFixed(1)}%  cleared at all ${(r.cleared * 100).toFixed(1)}%  cleared with 2 lockups or fewer ${(r.le2 * 100).toFixed(1)}%  lockups/game ${r.lock.toFixed(2)}  avg ${r.secs.toFixed(0)} s, ${r.pts.toFixed(0)} pts, riddles asked ${r.asked.toFixed(1)}, right ${r.right.toFixed(1)} (typed ${r.typed.toFixed(1)}), wrong ${r.wrong.toFixed(1)}, clock ran out ${r.to.toFixed(2)}`;
    console.log(line); out.push(line);
  }
  fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), `Zip's Riddles win-rate simulation, ${N} runs per player (first tries, no learning)\n` + out.join('\n') + '\n');
}
