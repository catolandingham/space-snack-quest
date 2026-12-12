// Win-rate check for Code Breaker vs Mops (classic two-sided game, Dec 11 2026): the kid cracks Mops's code, then Mops cracks
// the kid's code; fewer guesses wins; if neither cracks it, the most lights in the right spot in one row wins; same = tie.
// Uses the game's own engine (src/part2-engine.js) and TUNING (src/part1b-tuning.js).   node test/sim.mjs  -> test/sim-results.txt
// Env overrides for tuning runs (no file written): N=games  LVL=easy,normal  MOPS_normal='{"full":0.3,...}'  KID=typical
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const CB = new Function(rd('../src/part2-engine.js') + '; return CB;')();
const TUNING = new Function(rd('../src/part1b-tuning.js') + '; return TUNING;')();
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const S = TUNING.slots, C = TUNING.colors, ALL = CB.allCodes(S, C), NC = ALL.length, SC = CB.table(S, C);
const NOREP = [...Array(NC).keys()].filter(i => CB.repeats(ALL[i]) === 0);
// one side cracks `code` (a code number) thinking like `o` (the same model as Mops's, see the engine).
// Returns the match score: guesses used; not cracked = maxG + 1, less a tenth for each light in the right spot in the best row
// (the game's tie-break: when nobody cracks it, the most lights in the right spot in one row wins)
function solve(code, o, maxG) {
  const hist = []; let best = 0;
  for (let g = 1; g <= maxG; g++) {
    const guess = CB.guessIndex(hist, o, S, C, rnd), fb = SC[code * NC + guess];
    if (fb >> 3 === S) return g;
    best = Math.max(best, fb >> 3); hist.push({ g: guess, fb });
  }
  return maxG + 1 - best / 10;
}
// The kid (a 10-11-year-old), guessing: the same knobs as Mops's kid-like levels.
// The kid's own code: with chance `codeNoRepeat` no light twice (kids seldom repeat), otherwise any code.
const KIDS = {
  typical: { full: 0.25, mem: 1, fuzzy: 0.5, slip: 0.08, noRepeat: 0.7, codeNoRepeat: 0.7 },  // the 10-11-year-old we tune for
  careful: { full: 0.6, mem: 2, fuzzy: 0.2, slip: 0.04, noRepeat: 0.3, codeNoRepeat: 0.4 },   // a kid who has played it a lot
  younger: { full: 0.1, mem: 1, fuzzy: 0.7, slip: 0.12, noRepeat: 0.8, codeNoRepeat: 0.9 },   // a younger brother or sister
};
const N = +process.env.N || 3000, out = [], tuneRun = !!(process.env.LVL || process.env.KID || Object.keys(process.env).some(k => k.startsWith('MOPS_')));
const log = s => { console.log(s); out.push(s); };
const levels = (process.env.LVL || 'easy,normal,hard').split(','), kids = process.env.KID ? process.env.KID.split(',') : Object.keys(KIDS);
log(`Code Breaker vs Mops win-rate simulation, ${N} matches per line. ${TUNING.guesses} guesses each, ${S} lights from ${C}; the kid cracks first, then Mops.`);
for (const kname of kids) {
  const kid = KIDS[kname];
  log(`-- ${kname} kid ${JSON.stringify(kid)}`);
  for (const lv of levels) {
    const o = process.env['MOPS_' + lv] ? { ...TUNING.mops[lv], ...JSON.parse(process.env['MOPS_' + lv]) } : TUNING.mops[lv], maxG = TUNING.guesses;
    let w = 0, l = 0, t = 0, ks = 0, ms = 0;
    for (let i = 0; i < N; i++) {
      const mCode = CB.codeIndex(CB.pickCode(o, S, C, rnd), C);
      const kCode = rnd() < kid.codeNoRepeat ? NOREP[Math.floor(rnd() * NOREP.length)] : Math.floor(rnd() * NC);
      const a = solve(mCode, kid, maxG), b = solve(kCode, o, maxG);
      ks += a; ms += b; if (a < b) w++; else if (b < a) l++; else t++;
    }
    const pc = v => (100 * v / N).toFixed(1);
    log(`   ${lv.padEnd(6)} kid wins ${pc(w)}%, Mops ${pc(l)}%, ties ${pc(t)}%  (avg guesses: kid ${(ks / N).toFixed(2)}, Mops ${(ms / N).toFixed(2)}; 10.6-11 = not cracked)`);
  }
}
if (!tuneRun) fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
