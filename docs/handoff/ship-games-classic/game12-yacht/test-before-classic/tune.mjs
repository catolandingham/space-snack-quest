// quick: typical-kid win rate for some Mops settings. node test/tune.mjs
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const YA = new Function(rd('../src/part2-engine.js') + '; return YA;')();
const T = new Function(rd('../src/part1b-tuning.js') + '; return TUNING;')();
let seed = 777; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const kid = { smartKeep: 0.25, smartPick: 0.3, slip: 0.06 };
for (const lv of JSON.parse(process.argv[2])) {
  let w = 0; const N = 3000;
  for (let g = 0; g < N; g++) { const open = { s: T.categories.slice(), m: T.categories.slice() }, tot = { s: 0, m: 0 };
    for (let r = 0; r < T.rounds; r++) for (const [who, l] of [['s', kid], ['m', lv]]) { const t = YA.playTurn(open[who], l, rnd, T); open[who].splice(open[who].indexOf(t.cat), 1); tot[who] += t.pts; }
    if (tot.s > tot.m) w++; }
  console.log(JSON.stringify(lv), (100 * w / N).toFixed(1));
}
