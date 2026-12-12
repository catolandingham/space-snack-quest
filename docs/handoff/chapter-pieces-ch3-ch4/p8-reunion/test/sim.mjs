// Win-rate check: runs the game's own rules (src/core.js) and TUNING with pretend players.  node test/sim.mjs [runs]  -> test/sim-results.txt
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const lib = new Function(rd('../src/tuning.js') + rd('../src/core.js') + rd('../src/kid.js') + '; return { TUNING, rdMakeCore, rdMakeKid, RD_KIDS };')();
const NN = +process.argv[2] || 1000;
const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// one whole evening: a first try through the four dances; if a dance flops, the kid may press PLAY AGAIN (it restarts that dance)
export function run(prof, seed, T, retries) {
  const rnd = seeded(seed), core = lib.rdMakeCore(T, rnd); let kid = lib.rdMakeKid(core, T, rnd, prof, (m, t) => core.tap(m, t));
  core.begin(); const flops = [0, 0, 0, 0]; let tries = 0, secs = 0;
  for (let guard = 0; guard < 400 && core.S.phase !== 'won'; guard++) {
    if (core.S.phase === 'lost') { flops[core.S.d]++; if (!retries || tries >= retries) return { won: false, d: core.S.d, flops, pts: core.S.points, secs }; tries++; core.again(); kid = lib.rdMakeKid(core, T, rnd, prof, (m, t) => core.tap(m, t)); continue; }
    if (core.S.phase === 'between') { core.next(); continue; }
    for (let i = 0; i < 60 * 400 && core.S.phase === 'play'; i++) { kid(1 / 60); core.update(1 / 60); secs += 1 / 60; }
  }
  return { won: core.S.phase === 'won', d: core.S.d, flops, pts: core.S.points, secs, tries, hearts: core.S.hearts.slice() };
}
if (process.argv[1] && process.argv[1].endsWith('sim.mjs')) {
  const out = [`Reunion Dance win-rate simulation, ${NN} evenings per player (60 for the masher and the idle player)`, 'FIRST TRY = all four dances with no flop.  WITH PLAY AGAIN = he may press PLAY AGAIN up to 10 times (it restarts the flopped dance).', ''];
  for (const k of ['typical', 'sharp', 'rough', 'masher', 'idle']) {
    const N = (k === 'masher' || k === 'idle') ? 60 : NN;
    let w = 0, w2 = 0, pts = 0, secs = 0, tries = 0; const lost = [0, 0, 0, 0], hearts = [];
    for (let s = 1; s <= N; s++) { const r = run(lib.RD_KIDS[k], s, lib.TUNING, 0); if (r.won) { w++; pts += r.pts; secs += r.secs; } else lost[r.d]++; const r2 = run(lib.RD_KIDS[k], s + 100000, lib.TUNING, 10); if (r2.won) { w2++; tries += r2.tries; } }
    const l = `${k.padEnd(8)} first try ${(w / N * 100).toFixed(1)}%  (flopped on dance 1/2/3/4: ${lost.map(x => (x / N * 100).toFixed(0) + '%').join(' / ')})  avg ${w ? (secs / w).toFixed(0) : '-'} s, ${w ? Math.round(pts / w) : '-'} pts  |  with PLAY AGAIN ${(w2 / N * 100).toFixed(1)}% finish, avg ${w2 ? (tries / w2).toFixed(1) : '-'} replays`;
    out.push(l); console.log(l);
  }
  out.push('', 'Target: about 6 in 10 for the typical player on a first try.');
  fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
}
