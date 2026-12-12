// Win-rate simulation: a modelled 10-11-year-old against Mops on each level, using the game's own rules engine and TUNING.
// run from game7-hidesnacks: node test/sim.mjs [games]
import fs from 'fs';
const html = fs.readFileSync(new URL('../hidesnacks.html', import.meta.url), 'utf8');
const eng = html.slice(html.indexOf('const HS = (function'), html.indexOf('/* ---------- END ENGINE'));
const tun = html.slice(html.indexOf('const TUNING = {'), html.indexOf('/* ---------------------- words'));
const { HS, TUNING } = new Function(tun + eng + '; return { HS, TUNING };')();
let seed = 12345; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// The kid: taps next to a hit he hasn't finished most of the time (and along the line about 6 times in 10 when two hits line up);
// otherwise any square that is still open. Hides his crates with SHUFFLE (random).
const KID = { followHitChance: +(process.env.KID_FOLLOW || 0.8), lineSense: +(process.env.KID_LINE || 0.6) };
function kidShot(v) {
  if (HS.unresolved(v).length && rng() < KID.followHitChance) { const f = HS.followShot(v, rng, KID.lineSense); if (f >= 0) return f; }
  return HS.randomShot(v, rng);
}
function shotsToFinish(shooter) {
  const N = TUNING.gridSize, b = HS.newBoard(N, HS.randomLayout(N, TUNING.crates, rng));
  for (let n = 1; n <= N * N; n++) { const r = HS.fire(b, shooter(HS.view(b))); if (r && r.all) return n; }
  return N * N;
}
const games = +process.argv[2] || 4000, out = [];
const kidShots = []; for (let i = 0; i < games; i++) kidShots.push(shotsToFinish(kidShot));
const avg = a => (a.reduce((s, x) => s + x, 0) / a.length).toFixed(1);
out.push(`Kid model: ${JSON.stringify(KID)}; kid taps first (TUNING.firstTurn = '${TUNING.firstTurn}'). ${games} games per level.`);
out.push(`Kid needs ${avg(kidShots)} taps on average to find all 5 crates.`);
for (const lvl of (process.env.LVL ? [process.env.LVL] : ['easy', 'normal', 'hard'])) {
  const cfg = process.env.CFG ? JSON.parse(process.env.CFG) : TUNING.mops[lvl]; let kw = 0; const ms = [], len = [];
  for (let i = 0; i < games; i++) {
    const k = kidShots[i], m = shotsToFinish(v => HS.mopsShot(v, cfg, rng)); ms.push(m);
    const kidFirst = TUNING.firstTurn !== 'mops', kidWins = kidFirst ? k <= m : k < m;
    if (kidWins) kw++; len.push(Math.min(k, m));
  }
  out.push(`${lvl.padEnd(6)} ${JSON.stringify(cfg)}: kid wins ${(100 * kw / games).toFixed(1)}%; Mops needs ${avg(ms)} taps; a game lasts about ${avg(len)} taps each.`);
}
console.log(out.join('\n'));
if (!process.env.KID_FOLLOW && !process.env.CFG && !process.env.LVL) fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
