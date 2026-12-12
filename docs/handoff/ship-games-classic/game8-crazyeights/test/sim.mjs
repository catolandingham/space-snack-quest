// Simulates thousands of games: a kid-like player (Squatch) against Mops at a TUNING level, using the file's own rules engine.
// usage: node test/sim.mjs [games] [level] [missPlay mistake save8 randomSuit]
import fs from 'fs';
const html = fs.readFileSync(new URL('../crazyeights.html', import.meta.url), 'utf8');
const eng = html.slice(html.indexOf('/* ===== ENGINE START'), html.indexOf('/* ===== ENGINE END'));
const tun = html.slice(html.indexOf('const TUNING'), html.indexOf('/* ---------------------- words'));
const { CE, TUNING } = new Function(tun + eng + '; return { CE, TUNING };')();
const N = +process.argv[2] || 4000, levelName = process.argv[3] || TUNING.mopsLevel;
let level = TUNING.mops[levelName];
if (process.argv[4]) level = { missPlay: +process.argv[4], mistake: +process.argv[5], save8: +process.argv[6], randomSuit: +process.argv[7], count: process.argv[8] === 'count' };
let seed = +(process.env.SEED || 2468) >>> 0; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
// The kid (10-11): the game shows him which cards fit (the yellow line), so he never misses one. Most of the time he plays
// any card that fits; sometimes he sticks with the snack he has most of; he likes to slam an 8 even when he doesn't have to;
// after an 8 he usually calls the snack he has most of.
const KID = { random: 0.55, early8: 0.35, smartSuit: 0.75 };
function kidChoose(G) {
  const P = CE.playable(G, 's'); if (!P.length) return null;
  const non8 = P.filter(c => c.n !== 8);
  let c;
  if (!non8.length || rnd() < KID.early8 * (P.length - non8.length > 0 ? 1 : 0)) c = P.find(x => x.n === 8) || P[0];
  else if (rnd() < KID.random) c = non8[Math.floor(rnd() * non8.length)];
  else { const cnt = s => G.hands.s.filter(x => x.s === s).length; c = non8.slice().sort((a, b) => cnt(b.s) - cnt(a.s))[0]; }
  return { card: c, suit: c.n === 8 ? CE.pickSuit(G, 's', { randomSuit: 1 - KID.smartSuit }, rnd, c) : null };
}
let kid = 0, mops = 0, tie = 0, turns = 0, draws = 0, maxHand = 0, bigHands = 0;
for (let g = 0; g < N; g++) {
  const first = TUNING.firstTurn === 'mops' ? 'm' : 's';
  const G = CE.newGame(rnd, { handSize: TUNING.handSize, maxNumber: TUNING.maxNumber, wild: TUNING.wild, reshuffle: TUNING.reshuffle, first });
  let side = first, n = 0, r = null, big = 0;
  while (!r && n < 2000) {
    const ch = side === 's' ? kidChoose(G) : CE.choose(G, 'm', level, rnd);
    if (ch) CE.play(G, side, ch.card, ch.suit);
    else { // classic: draw until a card fits (or the deck is empty: pass)
      for (let k = 0; k < 60; k++) {
        const d = CE.drawOne(G, side, rnd); if (side === 's') draws++;
        if (!d.card) break;
        if (d.fits) { const suit = d.card.n === 8 ? (side === 's' ? CE.pickSuit(G, 's', { randomSuit: 0.25 }, rnd, d.card) : CE.pickSuit(G, 'm', level, rnd, d.card)) : null; CE.play(G, side, d.card, suit); break; }
        if (!TUNING.drawUntilPlayable) break;
        if (side === 'm') { const c2 = CE.choose(G, 'm', { ...level, missPlay: 0 }, rnd); if (c2) { CE.play(G, 'm', c2.card, c2.suit); break; } } // (after a missed card he looks again)
      }
    }
    maxHand = Math.max(maxHand, G.hands.s.length); big = Math.max(big, G.hands.s.length);
    r = CE.result(G); side = CE.other(side); n++;
  }
  if (big > 14) bigHands++;
  if (r === 's') kid++; else if (r === 'm') mops++; else tie++;
  turns += n;
}
console.log(`level=${levelName} ${JSON.stringify(level)} games=${N}: kid wins ${(100 * kid / N).toFixed(1)}%, Mops ${(100 * mops / N).toFixed(1)}%, ties ${(100 * tie / N).toFixed(2)}%; turns per game ${(turns / N).toFixed(1)} (both sides), kid draws per game ${(draws / N).toFixed(1)}, biggest kid hand ${maxHand}, games with a kid hand over 14: ${(100 * bigHands / N).toFixed(1)}%`);
