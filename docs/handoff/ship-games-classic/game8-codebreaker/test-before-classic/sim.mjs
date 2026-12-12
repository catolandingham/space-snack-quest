// Win-rate check for Code Breaker with a model of a 10-11-year-old solver. Uses the game's own engine (src/part2-engine.js)
// and the game's own TUNING (src/part1b-tuning.js).   node test/sim.mjs  -> test/sim-results.txt
import fs from 'fs';
const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const CB = new Function(rd('../src/part2-engine.js') + '; return CB;')();
const TUNING = new Function(rd('../src/part1b-tuning.js') + '; return TUNING;')();
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const ALL = CB.allCodes(TUNING.slots, TUNING.colors), NC = ALL.length;
const idx = c => ALL.findIndex(x => x.every((v, i) => v === c[i]));
const SC = new Uint8Array(NC * NC); // score table: exact*8 + part
for (let a = 0; a < NC; a++) for (let b = 0; b < NC; b++) { const s = CB.score(ALL[a], ALL[b]); SC[a * NC + b] = s[0] * 8 + s[1]; }
const NOREP = [...Array(NC).keys()].filter(i => CB.repeats(ALL[i]) === 0), EVERY = [...Array(NC).keys()];
// The kid: each guess after the first,
//  - with chance `full` checks EVERY clue so far (careful thinking), otherwise only the last `mem` clues (kids forget older rows);
//  - with chance `fuzzy` checks them only roughly (off by one dot is "close enough");
//  - with chance `noRepeat` avoids using a light twice in one guess (kids seldom do);
//  - with chance `slip` ignores the clues (a mis-tap, a hunch). Among the guesses that pass, picks any.
function kidSolve(code, kid, maxG) {
  const hist = [];
  for (let g = 1; g <= maxG; g++) {
    let base = rnd() < kid.noRepeat ? NOREP : EVERY, guess;
    if (g === 1 || rnd() < kid.slip) guess = pick(base);
    else {
      const use = rnd() < kid.full ? hist : hist.slice(-kid.mem), tol = rnd() < kid.fuzzy ? 1 : 0;
      const fits = c => use.every(h => { const s = SC[c * NC + h.g]; return Math.abs((s >> 3) - (h.fb >> 3)) + Math.abs((s & 7) - (h.fb & 7)) <= tol; });
      let pool = base.filter(fits); if (!pool.length) pool = EVERY.filter(fits);
      guess = pool.length ? pick(pool) : pick(EVERY);
    }
    const fb = SC[code * NC + guess];
    if (fb >> 3 === TUNING.slots) return g;
    hist.push({ g: guess, fb });
  }
  return 0;
}
const KIDS = {
  typical: { full: 0.25, mem: 1, fuzzy: 0.5, slip: 0.08, noRepeat: 0.7 },  // the 10-11-year-old we tune for
  careful: { full: 0.6, mem: 2, fuzzy: 0.2, slip: 0.04, noRepeat: 0.3 },   // a kid who has played it a lot
  younger: { full: 0.1, mem: 1, fuzzy: 0.7, slip: 0.12, noRepeat: 0.8 },   // a younger brother or sister
};
const N = +process.env.N || 4000, out = [];
const log = s => { console.log(s); out.push(s); };
log(`Code Breaker win-rate simulation, ${N} games per line. The game's TUNING: ${TUNING.guesses} guesses, ${TUNING.slots} lights from ${TUNING.colors}.`);
for (const [kname, kid] of Object.entries(KIDS)) {
  log(`-- ${kname} kid ${JSON.stringify(kid)}`);
  for (const level of ['easy', 'normal', 'hard']) {
    const o = TUNING.mops[level], maxG = TUNING.guesses + (o.extraGuesses || 0);
    const sol = []; for (let i = 0; i < N; i++) sol.push(kidSolve(idx(CB.pickCode(o, TUNING.slots, TUNING.colors, rnd)), kid, 16));
    const rate = m => (100 * sol.filter(g => g && g <= m).length / N).toFixed(1);
    const solved = sol.filter(g => g && g <= maxG), avg = (solved.reduce((a, b) => a + b, 0) / solved.length).toFixed(1);
    log(`   ${level.padEnd(6)} ${maxG} guesses: kid wins ${rate(maxG)}%  (avg ${avg} guesses when he cracks it) | with 8:${rate(8)} 9:${rate(9)} 10:${rate(10)} 11:${rate(11)} 12:${rate(12)}`);
  }
}
fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
