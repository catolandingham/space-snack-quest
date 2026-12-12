// Win-rate check: runs the game's own rules (src/core.js) and TUNING with pretend players.  node test/sim.mjs [runs]
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const lib = new Function(rd('../src/tuning.js') + rd('../src/core.js') + rd('../src/kid.js') + '; return { TUNING, rrMakeCore, rrMakeKid, RR_KIDS };')();
const N = +process.argv[2] || 2000;
export function run(T, prof, n, seed0 = 1) {
  let seed = seed0; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let wins = 0, pts = 0, dur = 0, fly = 0; const st = { hops: 0, leaps: 0, falls: 0, grabs: 0 };
  for (let g = 0; g < n; g++) {
    const core = lib.rrMakeCore(T, rnd), kid = lib.rrMakeKid(core, T, rnd, prof);
    core.start(); const dt = 1 / 60;
    for (let i = 0; i < 60 * 120 && core.S.phase === 'play'; i++) { kid(dt); core.update(dt); }
    const S = core.S; if (S.phase === 'won') { wins++; if (S.stats.flyCatch) fly++; }
    pts += S.points; dur += S.t; for (const k in st) st[k] += S.stats[k];
  }
  return { win: wins / n, fly: fly / Math.max(1, wins), pts: pts / n, secs: dur / n, hops: st.hops / n, leaps: st.leaps / n, falls: st.falls / n, grabs: st.grabs / n };
}
if (process.argv[1] && process.argv[1].endsWith('sim.mjs')) {
  const out = [];
  for (const [k, p] of Object.entries(lib.RR_KIDS)) {
    const r = run(lib.TUNING, p, N, 7);
    const line = `${k.padEnd(8)} wins ${(r.win * 100).toFixed(1)}%  (Mops floated off ${((1 - r.win) * 100).toFixed(1)}%)  avg ${r.secs.toFixed(1)} s, ${r.pts.toFixed(0)} pts, caught in mid-air ${(r.fly * 100).toFixed(0)}% of wins, rope hops ${r.hops.toFixed(1)}, leaps from the ground ${r.leaps.toFixed(1)}, landings ${r.falls.toFixed(1)}`;
    console.log(line); out.push(line);
  }
  fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), `Rope Rescue win-rate simulation, ${N} runs per player (first tries, no learning)\n` + out.join('\n') + '\n');
}
