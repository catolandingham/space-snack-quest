// Full tap-driven test in headless Chromium: phone upright 390x844 (touch) and iPad sideways 1024x768 (touch), plus a mouse check.
// run from the game11-morris folder: node test/test.mjs
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
import fs from 'fs';
const file = 'file://' + path.resolve('morris.html');
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
let fails = 0, passes = 0; const check = (ok, what) => { if (!ok) fails++; else passes++; log(ok ? 'PASS' : 'FAIL', what); };

async function setup(vp, opts = {}) {
  const page = await browser.newPage({ viewport: vp, hasTouch: !opts.mouse, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__minFont = 999; window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font); if (m && this.canvas && this.canvas.id === 'game') window.__minFont = Math.min(window.__minFont, +m[1]);
      window.__texts.add(String(s)); return orig.apply(this, arguments);
    };
  });
  await page.goto(file);
  await sleep(400);
  if (opts.fast) await page.evaluate(() => { for (const k of ['mopsThinkMs', 'moveMs', 'flyMs', 'millFlashMs', 'takeMs', 'mopsTakeDelayMs', 'endCardDelayMs']) TUNING[k] = Math.round(TUNING[k] * 0.3); });
  if (opts.tune) await page.evaluate(t => { for (const [k, v] of Object.entries(t)) { if (k.includes('.')) { const [a, b, c] = k.split('.'); TUNING[a][b][c] = v; } else TUNING[k] = v; } }, opts.tune);
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__mm; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
async function tapXY(page, x, y, mouse) { if (mouse) await page.mouse.click(x, y); else await page.touchscreen.tap(x, y); await sleep(40); }
async function tapPoint(page, i, mouse) { const c = await G(page, (g, i) => g._pt(i), i); await tapXY(page, c.x, c.y, mouse); }
async function tapButton(page, id) {
  const b = await G(page, (g, id) => g._S.buttons.find(b => b.id === id), id);
  if (!b) throw new Error('no button ' + id);
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const hasButton = (page, id) => G(page, (g, id) => !!g._S.buttons.find(b => b.id === id), id);
const yellowCount = page => page.evaluate(() => {
  const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 170 && g > 130 && b < 100 && r - b > 110 && g - b > 60) n++; }
  return n;
});
const st = page => G(page, g => { const S = g._S; return { scr: S.screen, turn: S.turn, busy: S.busy, anim: S.anims.length, taking: S.taking, mode: S.mode, sel: S.sel, hand: { 1: S.st.hand[1], m: S.st.hand[-1] }, first: S.first, human: g._human() }; });
async function waitFor(page, pred, timeout = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const s = await st(page); if (pred(s)) return s; await sleep(25); }
  throw new Error('timeout; state ' + JSON.stringify(await st(page)));
}
// the move a side would play: 'smart' (Mops's own brain, 2 ahead, no mistakes) or 'random'
const pickMove = (page, side, how) => G(page, (g, a) => {
  const MM = g._MM, st = g._S.st;
  if (a.how === 'smart') return MM.choose(st, a.side, { depth: 2, mistakeChance: 0 }, TUNING);
  const ms = MM.moves(st, a.side, TUNING); return ms[Math.floor(Math.random() * ms.length)];
}, { side, how });
// plays one whole move by taps (pick, go, take), checking the bands and the chip on the way
async function playMove(page, m, stats, mouse) {
  if (m.from >= 0) {
    if (!stats.movableSeen) { const mv = await G(page, g => g._movable()); stats.movableSeen = mv.includes(m.from); }
    await tapPoint(page, m.from, mouse);
    const s = await st(page); if (s.sel !== m.from) throw new Error('pick failed ' + JSON.stringify(s) + JSON.stringify(m));
    if (!stats.targetsSeen) { const tg = await G(page, g => g._targets(g._S.sel)); stats.targetsSeen = tg.includes(m.to) && (await yellowCount(page)) > 0; }
    stats.picks++;
  }
  await tapPoint(page, m.to, mouse); stats.taps++;
  if (m.mill && m.take >= 0) {
    await waitFor(page, s => s.taking && s.human, 5000);
    stats.mills++;
    if (!stats.takeSeen) {
      await sleep(60);
      const tk = await G(page, g => g._canTake()), y = await yellowCount(page), chip = await page.evaluate(() => window.__texts.has('MILL! TAKE ONE.'));
      stats.takeSeen = tk.includes(m.take) && y > 0 && chip;
      if (stats.shotTake) await page.screenshot({ path: stats.shotTake });
    }
    await tapPoint(page, m.take, mouse);
  }
}
// plays to the end by taps. how: { 1: 'smart'|'random', '-1': ... } for each side a person plays
async function playToEnd(page, how, tag) {
  const stats = { taps: 0, picks: 0, mills: 0, yellowMops: 0, mopsTurns: 0, movableSeen: false, targetsSeen: false, takeSeen: false, shotTake: tag ? `shots/${tag}-take.png` : null, slideShot: false, movesPlayed: 0 };
  for (let n = 0; n < 400; n++) {
    const s = await waitFor(page, s => s.scr !== 'play' || s.human, 20000);
    if (s.scr !== 'play') break;
    if (tag && !stats.slideShot && s.hand[1] === 0 && s.hand.m === 0) { stats.slideShot = true; await sleep(100); await page.screenshot({ path: `shots/${tag}-slide.png` }); }
    const m = await pickMove(page, s.turn, how[s.turn] || 'random');
    await playMove(page, m, stats); stats.movesPlayed++;
    if (s.mode === 'mops') { // while Mops plays, no yellow anywhere
      const s2 = await waitFor(page, s => s.scr !== 'play' || (s.turn === -1 && s.busy && !s.anim), 8000).catch(() => null);
      if (s2 && s2.scr === 'play') { stats.mopsTurns++; if (stats.mopsTurns % 3 === 1) stats.yellowMops += await yellowCount(page); }
    }
  }
  await waitFor(page, s => s.scr === 'end', 10000);
  return stats;
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  log(`===== ${tag} ${vp.width}x${vp.height} =====`);
  // Mops makes only random moves here, and the test player plays well: so Squatch wins and every part of the game shows up
  const { page, errors } = await setup(vp, { fast: true, tune: { 'mops.normal.mistakeChance': 1, 'mops.normal.missMillChance': 1 } });
  await page.screenshot({ path: `shots/${tag}-1-start.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the start screen`);
  const startBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['mode-mops', 'mode-two', 'rules', 'skip'].every(id => startBtns.some(b => b.id === id)) && startBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: start has PLAY MOPS, 2 PLAYERS, HOW TO PLAY, SKIP, all >= 44px ${JSON.stringify(startBtns)}`);

  // ---- rules card from HOW TO PLAY ----
  await tapButton(page, 'rules'); await sleep(100);
  let R = await page.evaluate(() => { const r = document.getElementById('game').__shipRules; return { open: r.R.open, paused: r.P.paused, lp: r.R.linePx, close: r.R.closeRect, card: r.R.cardRect }; });
  check(R.open && R.paused && R.lp >= 14, `${tag}: HOW TO PLAY opens the rules card and pauses (words ${R.lp}px)`);
  check(R.card.y >= 0 && R.card.y + R.card.h <= vp.height && R.close.w >= 44 && R.close.h >= 44, `${tag}: the rules card fits the screen and GOT IT is >= 44px`);
  await page.screenshot({ path: `shots/${tag}-rules.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the rules card`);
  await tapButton(page, 'skip').catch(() => {}); await sleep(300);
  check((await st(page)).scr === 'start' && !(await page.evaluate(() => window.__lastResult)), `${tag}: SKIP under the open rules card does nothing (the card waits for GOT IT)`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(100);
  check(!(await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: GOT IT closes the rules card`);

  // ---- vs Mops ----
  await tapButton(page, 'mode-mops'); await sleep(150);
  let s = await st(page);
  check(s.scr === 'play' && s.mode === 'mops' && s.turn === 1 && s.hand[1] === 9 && s.hand.m === 9, `${tag}: PLAY MOPS starts a game, 9 pieces each, Squatch first`);
  check((await G(page, g => g._S.bubble && g._S.bubble.text)) === 'Three in a row, kiddo. Weeee-eenn-nnttt!', `${tag}: Mops's opening line`);
  const Lc = await G(page, g => { const L = g._L(); const bx = [...Array(24).keys()].map(i => g._box(i)); return { step: L.step, minW: Math.min(...bx.map(b => b.w)), minH: Math.min(...bx.map(b => b.h)) }; });
  check(Lc.minW >= 44 && Lc.minH >= 44, `${tag}: every dot's tap area is >= 44px (${Math.round(Lc.minW)}x${Math.round(Lc.minH)})`);
  const y0 = await yellowCount(page);
  check(y0 > 0, `${tag}: placing: the approved yellow band round every empty dot (${y0} px)`);
  await page.screenshot({ path: `shots/${tag}-2-place.png` });
  await sleep(1500);
  s = await st(page); check(s.scr === 'play' && s.turn === 1 && s.hand[1] === 9, `${tag}: the game waits for Squatch's tap (nothing moves on by itself)`);
  // first piece
  await tapPoint(page, 0); await sleep(40);
  s = await st(page); check(s.hand[1] === 8 && (await G(page, g => g._S.st.b[0])) === 1, `${tag}: tapping an empty dot puts a piece there`);
  await waitFor(page, s => s.human);
  const before = await G(page, g => JSON.stringify(g._S.st));
  await tapPoint(page, 0); await sleep(150);
  check((await G(page, g => JSON.stringify(g._S.st))) === before, `${tag}: tapping a taken dot does nothing (a wiggle)`);
  // "?" during Mops's turn: everything stops
  const e9 = await G(page, g => [9, 10, 11, 12, 13, 14].find(i => !g._S.st.b[i]));
  await tapPoint(page, e9); await sleep(20);
  await tapButton(page, 'help'); await sleep(60);
  const frozen = await G(page, g => JSON.stringify(g._S.st)); await sleep(1500);
  R = await page.evaluate(() => { const r = document.getElementById('game').__shipRules; return { open: r.R.open, paused: r.P.paused, close: r.R.closeRect }; });
  check(R.open && R.paused && (await G(page, g => JSON.stringify(g._S.st))) === frozen, `${tag}: "?" during Mops's turn opens the rules card, and Mops waits`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(80);
  const r1 = await playToEnd(page, { 1: 'smart' }, tag + '-3');
  const res1 = await G(page, g => g._S.result);
  log(`${tag}: vs Mops: ${JSON.stringify(r1)} result ${JSON.stringify(res1)}`);
  check(res1.winner === 1 && res1.won === true, `${tag}: a whole game against Mops by taps, won by Squatch (${res1.why})`);
  check(r1.mills > 0 && r1.takeSeen, `${tag}: a mill shows "MILL! TAKE ONE." and bands only round the pieces you may take`);
  check(r1.picks > 0 && r1.movableSeen && r1.targetsSeen, `${tag}: sliding: the pieces that can move are banded, a touched piece shows where it can go`);
  check(r1.mopsTurns > 3 && r1.yellowMops === 0, `${tag}: no yellow while Mops takes his turn (${r1.mopsTurns} turns)`);
  await sleep(500);
  await page.screenshot({ path: `shots/${tag}-4-endcard-youwin.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the end card`);
  check(await page.evaluate(() => window.__texts.has('YOU WIN!')), `${tag}: the end card says YOU WIN!`);
  const endBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['again', 'switch', 'back'].every(id => endBtns.some(b => b.id === id)) && !endBtns.some(b => b.id === 'skip') && endBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: end card has PLAY AGAIN, switch, BACK TO SHIP, no SKIP, all >= 44px`);
  await page.keyboard.press('Enter'); await page.keyboard.press(' '); await sleep(3000);
  check((await st(page)).scr === 'end' && !(await page.evaluate(() => window.__lastResult)), `${tag}: end card still waits after Enter, Space and 3 s`);

  // ---- switch to two players ----
  await tapButton(page, 'switch'); await sleep(150);
  s = await st(page);
  check(s.mode === 'two' && s.scr === 'play' && s.turn === 1, `${tag}: switch -> two players, Squatch first`);
  await tapPoint(page, 4); await waitFor(page, s => s.human);
  s = await st(page);
  check(s.turn === -1 && s.human, `${tag}: two players: then it's the Mops player's turn, and he taps too`);
  check((await yellowCount(page)) > 0, `${tag}: two players: the Mops player gets the yellow bands on his turn`);
  await page.screenshot({ path: `shots/${tag}-5-two-player.png` });
  // the Mops player plays well, Squatch at random: Mops wins
  const r2 = await playToEnd(page, { 1: 'random', '-1': 'smart' }, tag === 'phone' ? tag + '-6-two' : null);
  const res2 = await G(page, g => g._S.result);
  log(`${tag}: two players: ${JSON.stringify(r2)} result ${JSON.stringify(res2)}`);
  check(res2.winner === -1 && res2.won === false, `${tag}: two-player game finished by taps, the Mops player won`);
  check(await G(page, g => g._S.said.slide === 1), `${tag}: two players: Mops still talks ("All placed. Now we slide!")`);
  await sleep(400);
  await page.screenshot({ path: `shots/${tag}-7-endcard-two.png` });
  check(await page.evaluate(() => window.__texts.has('MOPS WINS!')), `${tag}: two players end card says MOPS WINS!`);
  await sleep(300);
  await tapButton(page, 'again'); await sleep(100);
  s = await st(page);
  check(s.mode === 'two' && s.scr === 'play' && s.first === 1 && s.turn === 1, `${tag}: PLAY AGAIN keeps two players and the loser (Squatch) goes first`);
  await playToEnd(page, { 1: 'smart', '-1': 'random' }, null);
  const res3 = await G(page, g => g._S.result);
  check(res3.winner === 1 && await page.evaluate(() => window.__texts.has('SQUATCH WINS!')), `${tag}: two players: Squatch can win too (SQUATCH WINS!)`);
  await sleep(500); await tapButton(page, 'again'); await sleep(100);
  s = await st(page);
  check(s.mode === 'two' && s.first === -1 && s.turn === -1 && s.human, `${tag}: after Squatch wins, PLAY AGAIN: the Mops player (who lost) goes first`);
  await tapButton(page, 'skip'); await sleep(100);
  const sk = await page.evaluate(() => window.__lastResult);
  check(sk && sk.won === false && sk.passed === true && sk.points === 0, `${tag}: SKIP in a two-player game ends with { won: false, passed: true, points: 0 }`);
  const minFont = await page.evaluate(() => window.__minFont);
  check(minFont >= 14, `${tag}: smallest text ${minFont}px (>= 14)`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();
}

// ---- flying: down to 3 pieces, a piece can go to any empty dot ----
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  const { page, errors } = await setup(vp, { fast: true });
  await tapButton(page, 'mode-mops'); await sleep(100);
  await G(page, g => { const S = g._S, b = new Array(24).fill(0); [0, 1, 9].forEach(i => b[i] = 1); [3, 4, 22, 23, 15, 17].forEach(i => b[i] = -1); S.st = { b, hand: { 1: 0, '-1': 0 }, quiet: 0, plies: 30 }; S.bubble = null; });
  await sleep(100);
  const tg = await G(page, g => g._targets(9));
  check(tg.length === 15, `${tag}: flying: with 3 pieces, a touched piece can go to any of the ${tg.length} empty dots`);
  await sleep(150);
  check(await page.evaluate(() => window.__texts.has('3 LEFT: FLY!')), `${tag}: flying: the "3 LEFT: FLY!" sign shows`);
  await tapPoint(page, 9); await sleep(80);
  await page.screenshot({ path: `shots/${tag}-8-flying.png` });
  await tapPoint(page, 20); await sleep(30);
  const a = await G(page, g => g._S.anims.map(a => a.fly));
  await waitFor(page, s => !s.anim || s.turn === -1);
  check((await G(page, g => g._S.st.b[20])) === 1 && a[0] === true, `${tag}: flying: the piece hops from the edge to the far side`);
  await page.evaluate(() => { TUNING.flying = false; });
  await G(page, g => { const S = g._S, b = new Array(24).fill(0); [0, 1, 9].forEach(i => b[i] = 1); [3, 4, 22, 23, 15, 17].forEach(i => b[i] = -1); S.st = { b, hand: { 1: 0, '-1': 0 }, quiet: 0, plies: 30 }; S.turn = 1; S.busy = false; S.timers = []; S.anims = []; S.sel = -1; });
  const tg2 = await G(page, g => g._targets(9));
  check(tg2.length === 2, `${tag}: with TUNING.flying off, the same piece can only slide (${tg2.length} dots)`);
  check(errors.length === 0, `${tag}: flying: no page errors ${JSON.stringify(errors)}`);
  await page.close();
}

// ---- the draw rule, a loss, BACK TO SHIP ----
{
  const { page, errors } = await setup({ width: 390, height: 844 }, { fast: true, tune: { drawAfterTotalMoves: 12 } });
  await tapButton(page, 'mode-mops'); await sleep(80);
  for (let k = 0; k < 6; k++) {
    await waitFor(page, s => s.scr !== 'play' || s.human, 10000); if ((await st(page)).scr !== 'play') break;
    const e = await G(page, g => { const m = g._MM.moves(g._S.st, 1, TUNING).filter(m => !m.mill); return m[Math.floor(Math.random() * m.length)].to; });
    await tapPoint(page, e);
    if (await G(page, g => g._S.taking)) { const t = await G(page, g => g._canTake()[0]); await tapPoint(page, t); }
  }
  await waitFor(page, s => s.scr === 'end', 10000);
  const r = await G(page, g => g._S.result);
  await sleep(300);
  await page.screenshot({ path: 'shots/phone-9-endcard-tie.png' });
  check(r.winner === 0 && r.why === 'draw' && await page.evaluate(() => window.__texts.has('TIE!')), `draw rule (TUNING.drawAfterTotalMoves): the game ends in a TIE! card (${JSON.stringify(r)})`);
  check(errors.length === 0, 'tie game: no page errors');
  await page.close();
}
{
  const { page, errors } = await setup({ width: 390, height: 844 }, { fast: true, tune: { mopsLevel: 'hard', 'mops.hard.mistakeChance': 0 } });
  await tapButton(page, 'mode-mops'); await sleep(80);
  await playToEnd(page, { 1: 'random' }, null);
  const res = await G(page, g => g._S.result);
  await sleep(500);
  await page.screenshot({ path: 'shots/phone-10-endcard-mopswins.png' });
  check(res.winner === -1 && res.won === false && await page.evaluate(() => window.__texts.has('MOPS WINS!')), `phone: losing to hard Mops ends with MOPS WINS! (${JSON.stringify(res)})`);
  await tapButton(page, 'back'); await sleep(100);
  const r = await page.evaluate(() => window.__lastResult);
  check(r && r.won === false && r.passed === true && r.points === res.points, `phone: BACK TO SHIP after a loss -> ${JSON.stringify(r)}`);
  check(errors.length === 0, 'loss game: no page errors');
  await page.close();
}
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  const { page } = await setup(vp, { fast: true, tune: { 'mops.normal.mistakeChance': 1, 'mops.normal.missMillChance': 1 } });
  await tapButton(page, 'mode-mops'); await sleep(80);
  await playToEnd(page, { 1: 'smart' }, null); await sleep(600);
  const res = await G(page, g => g._S.result), took = await G(page, g => g._S.taken[1]);
  await tapButton(page, 'back'); await sleep(100);
  const r = await page.evaluate(() => window.__lastResult);
  check(r && r.won === true && r.passed === true && r.points === res.points && r.points === 100 + 10 * took, `${tag}: BACK TO SHIP after a win -> ${JSON.stringify(r)} (100 + 10 for each of the ${took} pieces taken)`);
  await page.close();
}

// ---- SKIP at any moment ----
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  const moments = ['start', 'placing', 'piece-dropping', 'mops-thinking', 'taking', 'sliding-picked', 'flying', 'over', 'two-players', 'rules-open'];
  for (const when of moments) {
    const { page, errors } = await setup(vp, {});
    if (when !== 'start' && when !== 'rules-open') {
      await tapButton(page, when === 'two-players' ? 'mode-two' : 'mode-mops'); await sleep(80);
      if (when === 'piece-dropping') { await tapPoint(page, 0); await sleep(30); }
      if (when === 'mops-thinking') { await tapPoint(page, 0); await waitFor(page, s => s.turn === -1 && s.busy && !s.anim); }
      if (when === 'taking' || when === 'over') {
        await G(page, g => { const S = g._S, b = new Array(24).fill(0); [0, 1].forEach(i => b[i] = 1); [9, 21, 4, 22].forEach(i => b[i] = -1); S.st = { b, hand: { 1: 1, '-1': 0 }, quiet: 0, plies: 20 }; });
        if (when === 'over') await page.evaluate(() => { TUNING.loseAt = 3; TUNING.endCardDelayMs = 60000; });
        await tapPoint(page, 2);
        await waitFor(page, s => s.taking);
        if (when === 'over') { await tapPoint(page, 4); await waitFor(page, s => s.scr === 'over'); }
      }
      if (when === 'sliding-picked' || when === 'flying') {
        await G(page, (g, fly) => { const S = g._S, b = new Array(24).fill(0); (fly ? [0, 1, 9] : [0, 1, 9, 10]).forEach(i => b[i] = 1); [3, 4, 22, 23].forEach(i => b[i] = -1); S.st = { b, hand: { 1: 0, '-1': 0 }, quiet: 0, plies: 30 }; }, when === 'flying');
        await tapPoint(page, 9); await sleep(40);
      }
    }
    if (when === 'rules-open') { await tapButton(page, 'rules'); await sleep(60); }
    const sc = (await st(page)).scr;
    const hasSkip = await hasButton(page, 'skip');
    await tapButton(page, 'skip'); await sleep(150);
    const r = await page.evaluate(() => window.__lastResult);
    if (when === 'rules-open') check(hasSkip && !r, `${tag}: SKIP while the rules card is open does nothing (the card waits)`);
    else check(hasSkip && r && r.won === false && r.passed === true && r.points === 0 && errors.length === 0, `${tag}: SKIP during "${when}" (${sc}) -> onEnd ${JSON.stringify(r)}`);
    await page.close();
  }
}

// ---- the mouse on a desktop size ----
{
  const { page, errors } = await setup({ width: 1280, height: 800 }, { mouse: true });
  const b = await G(page, g => g._S.buttons.find(b => b.id === 'mode-mops'));
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(100);
  await tapPoint(page, 0, true); await sleep(80);
  const placed = await G(page, g => g._S.st.b[0]);
  await waitFor(page, s => s.human && s.turn === 1, 8000);
  await page.screenshot({ path: 'shots/desktop-mouse.png' });
  check(placed === 1 && errors.length === 0, `desktop 1280x800 with a mouse: PLAY MOPS, click a dot, the piece goes down, Mops answers`);
  await page.close();
}

await browser.close();
log(`TOTAL: ${passes} passed, ${fails} failed`);
fs.writeFileSync('test/test-log.txt', out.join('\n') + '\n');
process.exit(fails ? 1 : 0);
