// Simulates thousands of games: a kid-like player (Squatch) against Mops at a TUNING level, using the file's own rules engine.
// usage: node test/sim.mjs [games] [level] [layout] [mistakeChance wildChance noise]
import fs from 'fs';
const html = fs.readFileSync(new URL('../backgammon.html', import.meta.url), 'utf8');
const eng = html.slice(html.indexOf('/* ===== ENGINE START'), html.indexOf('/* ===== ENGINE END'));
const tun = html.slice(html.indexOf('const TUNING'), html.indexOf('/* ---------------------- words'));
const { BG, TUNING } = new Function(tun + eng + '; return { BG, TUNING };')();
const N = +process.argv[2] || 2000, levelName = process.argv[3] || TUNING.mopsLevel, layout = process.argv[4] || TUNING.layout;
let level = TUNING.mops[levelName];
if (process.argv[5]) level = { mistakeChance: +process.argv[5], wildChance: +process.argv[6], noise: +process.argv[7], missHitChance: +(process.argv[8] || 0) };
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
// The kid: rolls and plays a whole turn. Half the time he just moves something that looks fine (any legal turn);
// otherwise he goes for the obvious: knock a piece off, make a pair (safe spot), get pieces home, avoid lone pieces near Mops.
function kidPick(p, rem) {
  const F = BG.finals(p, 1, rem);
  if (!F.length) return null;
  if (rnd() < KID_RANDOM) return F[Math.floor(rnd() * F.length)];
  let best = -1e9, pick = F[0];
  for (const f of F) {
    const s = f.pos.s, m = f.pos.m;
    let v = f.seq.filter(x => x.hit).length * 6 + s[0] * 3 + m[25] * 2;
    for (let k = 1; k <= 24; k++) { if (s[k] >= 2) v += 1.5; if (s[k] === 1) v -= 1.2; }
    v -= BG.pips(s) * 0.05;
    v += rnd() * 3;
    if (v > best) { best = v; pick = f; }
  }
  return pick;
}
const KID_RANDOM = 0.35;
let kidWins = 0, gammons = 0, turns = 0, hits = 0;
for (let g = 0; g < N; g++) {
  let p = BG.initial(layout), side = TUNING.firstTurn === 'mops' ? -1 : 1, n = 0;
  const tot = BG.total(p.s);
  while (n < 1000) {
    const a = 1 + Math.floor(rnd() * 6), b = 1 + Math.floor(rnd() * 6), rem = BG.diceList(a, b);
    if (side === 1) { const f = kidPick(p, rem); if (f) { hits += f.seq.filter(x => x.hit).length; p = f.pos; } }
    else { const seq = BG.choose(p, -1, rem, level, rnd); for (const mv of seq) p = BG.apply(p, -1, mv); }
    n++;
    const [me, op] = BG.sides(p, side);
    if (me[0] === tot) { if (side === 1) { kidWins++; if (op[0] === 0) gammons++; } break; }
    side = -side;
  }
  turns += n;
}
console.log(`level=${levelName} ${JSON.stringify(level)} layout=${layout} games=${N}: kid wins ${(100 * kidWins / N).toFixed(1)}%  (gammons ${(100 * gammons / N).toFixed(1)}%), turns per game ${(turns / N).toFixed(1)} (both sides), kid hits per game ${(hits / N).toFixed(2)}`);
