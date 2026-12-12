// Win-rate simulation: a modelled 10-11-year-old against Mops on each level, using the game's own rules engine and TUNING.
// run from game11-morris: node test/sim.mjs [games]
import fs from 'fs';
const html = fs.readFileSync(new URL('../morris.html', import.meta.url), 'utf8');
const eng = html.slice(html.indexOf('const MM = (() => {'), html.indexOf('/* ===== ENGINE END'));
const tun = html.slice(html.indexOf('const TUNING = {'), html.indexOf('/* The pieces (PROPOSED ART)'));
const { MM, TUNING } = new Function(tun + eng + '; return { MM, TUNING };')();
let seed = +(process.env.SEED || 777); const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rng() * a.length)];
// The kid: makes a mill when he has one most of the time, blocks a mill Mops can make next move about half the time,
// otherwise plays any move. When he takes, he goes for a piece in one of Mops's two-in-a-rows about half the time.
const KID = { millChance: +(process.env.KID_MILL || 0.85), blockChance: +(process.env.KID_BLOCK || 0.5), smartTake: 0.5, twoChance: +(process.env.KID_TWO || 0.4) };
function kidMove(st) {
  const ms = MM.steps(st, 1, TUNING); if (!ms.length) return null;
  const withMill = ms.filter(s => MM.makesMill(MM.stepBoard(st.b, s, 1), s.to, 1));
  let s = null;
  if (withMill.length && rng() < KID.millChance) s = pick(withMill);
  if (!s) { const th = MM.liveThreats(st, -1, TUNING), blk = ms.filter(x => th.includes(x.to)); if (blk.length && rng() < KID.blockChance) s = pick(blk); }
  if (!s && rng() < KID.twoChance) { const tw = ms.filter(x => { const nb = MM.stepBoard(st.b, x, 1); return MM.threats(nb, 1).length > MM.threats(st.b, 1).length; }); if (tw.length) s = pick(tw); }
  if (!s) s = pick(ms);
  const nb = MM.stepBoard(st.b, s, 1), mill = !!MM.makesMill(nb, s.to, 1); let take = -1;
  if (mill) { const tk = MM.takeable(nb, -1, TUNING); if (tk.length) { const th = new Set(); for (const m of MM.MILLS) { const own = m.filter(q => nb[q] === -1).length, e = m.filter(q => !nb[q]).length; if (own === 2 && e === 1) m.forEach(q => nb[q] === -1 && th.add(q)); } const good = tk.filter(q => th.has(q)); take = good.length && rng() < KID.smartTake ? pick(good) : pick(tk); } }
  return { from: s.from, to: s.to, take, mill };
}
const games = +process.argv[2] || 600, out = [], lvls = process.env.LVL ? [process.env.LVL] : ['easy', 'normal', 'hard'];
out.push(`Kid model: ${JSON.stringify(KID)}; ${TUNING.squatchFirst ? 'kid goes first' : 'Mops goes first'}; flying ${TUNING.flying}. ${games} games per level.`);
for (const lvl of lvls) {
  const cfg = process.env.CFG ? JSON.parse(process.env.CFG) : TUNING.mops[lvl]; let kw = 0, mw = 0, ti = 0, plies = 0, why = {};
  for (let g = 0; g < games; g++) {
    let st = MM.initial(TUNING.piecesEach), side = TUNING.squatchFirst ? 1 : -1, res;
    for (;;) {
      res = MM.status(st, side, TUNING); if (res) break;
      const m = side === 1 ? kidMove(st) : MM.choose(st, -1, cfg, TUNING, rng);
      st = MM.apply(st, m, side); side = -side;
    }
    plies += st.plies; why[res.why] = (why[res.why] || 0) + 1;
    if (res.winner === 1) kw++; else if (res.winner === -1) mw++; else ti++;
  }
  // a game's length: about 3 s for each kid move and TUNING.mopsThinkMs + moveMs for each of Mops's
  const secs = (plies / games) / 2 * (3 + (TUNING.mopsThinkMs + TUNING.moveMs) / 1000);
  out.push(`${lvl.padEnd(6)} ${JSON.stringify(cfg)}: kid wins ${(100 * kw / games).toFixed(1)}%, Mops ${(100 * mw / games).toFixed(1)}%, ties ${(100 * ti / games).toFixed(1)}%; ${(plies / games).toFixed(1)} moves a game (about ${(secs / 60).toFixed(1)} min); ends ${JSON.stringify(why)}`);
}
console.log(out.join('\n'));
if (!process.env.LVL && !process.env.KID_MILL) fs.writeFileSync(new URL('./sim-results.txt', import.meta.url), out.join('\n') + '\n');
