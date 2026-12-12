// Full tap-driven test in headless Chromium: phone upright 390x844 (touch) and iPad sideways 1024x768 (touch), plus a desktop mouse check.
// run from the game10-reversi folder: node test/test.mjs
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
import fs from 'fs';
import { findPositions } from './positions.mjs';
const file = 'file://' + path.resolve('reversi.html');
const POS = findPositions();
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
let fails = 0, passes = 0; const check = (ok, what) => { if (!ok) fails++; else passes++; log(ok ? 'PASS' : 'FAIL', what); };

async function setup(vp, opts = {}) {
  const page = await browser.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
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
  if (opts.fast) await page.evaluate(() => { for (const k of ['dropMs', 'flipMs', 'flipStaggerMs', 'mopsThinkMs', 'mopsPassMs', 'overDelayMs']) TUNING[k] = Math.round(TUNING[k] * 0.3); });
  if (opts.level) await page.evaluate(l => { TUNING.mopsLevel = l; }, opts.level);
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__rv; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
async function tapXY(page, x, y) { await page.touchscreen.tap(x, y); await sleep(40); }
async function tapCell(page, k) { const c = await G(page, (h, k) => h._cell(k), k); await tapXY(page, c.x, c.y); }
async function tapButton(page, id) {
  const b = await G(page, (g, id) => g._S.buttons.find(b => b.id === id), id);
  if (!b) throw new Error('no button ' + id);
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const hasButton = (page, id) => G(page, (g, id) => !!g._S.buttons.find(b => b.id === id), id);
// yellow pixels (the gold #ffcf33 and the soft ring); `outside` = only count those outside the tray
const yellowCount = (page, outside) => page.evaluate(outside => {
  const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = c.width / c.getBoundingClientRect().width;
  const B = c.__rv._L().board, bx0 = (B.x - 8) * s, by0 = (B.y - 8) * s, bx1 = (B.x + B.cell * TUNING.boardSize + 8) * s, by1 = (B.y + B.cell * TUNING.boardSize + 8) * s;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > 170 && g > 130 && b < 100 && r - b > 110 && g - b > 60) {
      if (outside) { const p = i / 4, x = p % c.width, y = Math.floor(p / c.width); if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) continue; }
      n++;
    }
  }
  return n;
}, !!outside);
// the soft ring round one button: yellow pixels in a box just round it, read many times quickly (the ring breathes every 0.9 s)
const ringMax = (page, id) => page.evaluate(async id => {
  const c = document.getElementById('game'), s = c.width / c.getBoundingClientRect().width; let m = 0;
  for (let i = 0; i < 40; i++) {
    const b = c.__rv._S.buttons.find(b => b.id === id); if (!b) return -1;
    const x = Math.max(0, Math.floor((b.x - 18) * s)), y = Math.max(0, Math.floor((b.y - 18) * s)), w = Math.min(c.width - x, Math.ceil((b.w + 36) * s)), h = Math.min(c.height - y, Math.ceil((b.h + 36) * s));
    const d = c.getContext('2d').getImageData(x, y, w, h).data; let n = 0;
    for (let j = 0; j < d.length; j += 4) { const r = d[j], g = d[j + 1], bb = d[j + 2]; if (r > 170 && g > 130 && bb < 100 && r - bb > 110 && g - bb > 60) n++; }
    m = Math.max(m, n); await new Promise(r => setTimeout(r, 30));
  }
  return m;
}, id);
const yellowMax = async (page, n = 16) => { let m = 0; for (let i = 0; i < n; i++) { m = Math.max(m, await yellowCount(page)); await sleep(40 + Math.floor(Math.random() * 110)); } return m; }; // (the pulsing ring fades in and out)
const st = page => G(page, g => ({ scr: g._S.screen, busy: g._S.busy, anim: g._S.anims.length, turn: g._S.turn, mode: g._S.mode, passFor: g._S.passFor, moves: g._S.moves, legal: g._S.legal.length }));
async function waitFor(page, pred, timeout = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const s = await st(page); if (pred(s)) return s; await sleep(30); }
  throw new Error('timeout; state ' + JSON.stringify(await st(page)));
}
const ready = s => s.scr !== 'play' || s.passFor || (!s.busy && !s.anim && (s.mode === 'two' || s.turn === 1));
// a human's move: 'greedy' = the most flips, 'least' = the fewest, 'any'
const pickMove = (page, how) => G(page, (g, how) => {
  const L = g._S.legal.slice(); if (!L.length) return -1;
  if (how === 'any') return L[Math.floor(Math.random() * L.length)].k;
  L.sort((a, b) => how === 'greedy' ? b.flips.length - a.flips.length : a.flips.length - b.flips.length); return L[0].k;
}, how);
// plays to the end by taps. plan: { 1: how, '-1': how } for each human side
async function playToEnd(page, tag, plan, shots) {
  const stats = { moves: 0, yellowMyTurn: 0, yellowOutsideTray: 0, yellowMops: 0, passes: 0, flipShot: false, playShot: false, passShot: false, maxFlipAnims: 0 };
  for (let n = 0; n < 200; n++) {
    const s = await waitFor(page, ready);
    if (s.scr !== 'play') break;
    if (s.passFor) {
      stats.passes++;
      if (shots && !stats.passShot) { stats.passShot = true; await page.screenshot({ path: `shots/${tag}-pass.png` }); }
      await tapButton(page, 'pass'); await sleep(60); continue;
    }
    if (stats.moves % 5 === 2) { stats.yellowMyTurn = Math.max(stats.yellowMyTurn, await yellowCount(page)); stats.yellowOutsideTray += await yellowCount(page, true); }
    if (shots && stats.moves === 10 && !stats.playShot) { stats.playShot = true; await page.screenshot({ path: `shots/${tag}-play.png` }); }
    const k = await pickMove(page, plan[s.turn] || 'any');
    await tapCell(page, k); stats.moves++;
    const fa = await G(page, g => g._S.anims.filter(a => a.kind === 'flip').length); stats.maxFlipAnims = Math.max(stats.maxFlipAnims, fa);
    if (shots && !stats.flipShot && fa >= 2) { await sleep(90); stats.flipShot = true; await page.screenshot({ path: `shots/${tag}-flip.png` }); }
    if (s.mode === 'mops') { // while Mops plays, no yellow anywhere
      const s2 = await waitFor(page, s => s.scr !== 'play' || (s.turn === -1 && !s.anim), 8000).catch(() => null);
      if (s2 && s2.scr === 'play' && s2.turn === -1) stats.yellowMops += await yellowCount(page);
    }
  }
  await waitFor(page, s => s.scr === 'end', 10000);
  return stats;
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  log(`===== ${tag} ${vp.width}x${vp.height} =====`);
  const { page, errors } = await setup(vp, { fast: true, level: 'easy' });
  // ---- start screen ----
  await page.screenshot({ path: `shots/${tag}-1-start.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the start screen`);
  const startBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['mode-mops', 'mode-two', 'rules', 'skip'].every(id => startBtns.some(b => b.id === id)) && startBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: start has PLAY MOPS, 2 PLAYERS, HOW TO PLAY, SKIP, all >= 44px ${JSON.stringify(startBtns)}`);
  const cell = await G(page, g => g._L().board.cell);
  check(cell >= 44, `${tag}: every square you tap is >= 44px (${cell})`);
  await sleep(3300);
  check((await st(page)).scr === 'start' && (await yellowCount(page)) === 0, `${tag}: the start screen waits (3 s, still no yellow)`);

  // ---- rules card from HOW TO PLAY ----
  await tapButton(page, 'rules'); await sleep(100);
  let R = await page.evaluate(() => { const r = document.getElementById('game').__shipRules; return { open: r.R.open, paused: r.P.paused, lp: r.R.linePx, close: r.R.closeRect }; });
  check(R.open && R.paused && R.lp >= 14, `${tag}: HOW TO PLAY opens the rules card and pauses (words ${R.lp}px)`);
  await page.screenshot({ path: `shots/${tag}-rules.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the rules card`);
  await page.keyboard.press('Enter'); await page.keyboard.press(' ');
  await tapButton(page, 'skip').catch(() => {}); await sleep(300);
  check((await st(page)).scr === 'start' && !(await page.evaluate(() => window.__lastResult)) && (await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: SKIP, Enter and Space under the open rules card do nothing (the card waits for GOT IT)`);
  check(R.close.w >= 44 && R.close.h >= 44, `${tag}: GOT IT is >= 44px (${Math.round(R.close.w)}x${Math.round(R.close.h)})`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(100);
  check(!(await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: GOT IT closes the rules card`);

  // ---- vs Mops ----
  await tapButton(page, 'mode-mops'); await sleep(200);
  let s = await st(page);
  check(s.scr === 'play' && s.mode === 'mops' && s.turn === 1 && s.legal === 4, `${tag}: PLAY MOPS starts the game, Squatch first, 4 squares he may use`);
  check((await G(page, g => g._S.bubble && g._S.bubble.text)) === 'Your move, kiddo. Weeee-eenn-nnttt!', `${tag}: Mops's opening line`);
  check(await page.evaluate(() => [...window.__texts].some(t => t.startsWith('Trap'))), `${tag}: the one short line shows under the tray at the start`);
  await page.screenshot({ path: `shots/${tag}-2-play-start.png` });
  const y0 = await yellowCount(page), y0out = await yellowCount(page, true);
  check(y0 > 0 && y0out === 0, `${tag}: your turn: the approved yellow band round the 4 squares you may use, and no yellow anywhere else (${y0} px in the tray, ${y0out} outside)`);
  // a square you can't use: nothing happens but a wiggle
  await tapCell(page, 0); await sleep(120);
  check((await st(page)).moves === 0 && (await G(page, g => !!g._S.wiggle && g._S.wiggle.k === 0)), `${tag}: tapping a square you can't use does nothing (short red edge)`);
  await tapCell(page, 27); await sleep(120);
  check((await st(page)).moves === 0, `${tag}: tapping a square that already has a cookie does nothing`);
  // the first move: the cookie drops in and the trapped one flips
  const k1 = await pickMove(page, 'greedy');
  await page.evaluate(() => { window.__dm = TUNING.dropMs; TUNING.dropMs = 400; });
  await tapCell(page, k1); await sleep(30);
  await page.evaluate(() => { TUNING.dropMs = window.__dm; });
  const anims = await G(page, g => g._S.anims.map(a => a.kind));
  check(anims.includes('drop') && anims.includes('flip'), `${tag}: a move drops the cookie in and flips the trapped one (${anims.join(',')})`);
  check((await yellowCount(page)) === 0, `${tag}: the yellow band goes away as soon as you've moved`);
  // "?" during Mops's think: the rules card pauses him
  await waitFor(page, s => s.turn === -1 && !s.anim);
  await tapButton(page, 'help'); await sleep(60);
  const mv = (await st(page)).moves; await sleep(1500);
  R = await page.evaluate(() => { const r = document.getElementById('game').__shipRules; return { open: r.R.open, paused: r.P.paused, close: r.R.closeRect }; });
  check(R.open && R.paused && (await st(page)).moves === mv, `${tag}: "?" during the game opens the rules card, and Mops waits while it is open`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(60);
  await waitFor(page, s => s.moves > mv, 5000).then(() => check(true, `${tag}: after GOT IT, Mops takes his turn`)).catch(() => check(false, `${tag}: after GOT IT, Mops takes his turn`));
  // a whole game by taps (easy Mops, Squatch takes the biggest flip each time)
  const r1 = await playToEnd(page, tag + '-3', { 1: 'greedy' }, true);
  const res1 = await G(page, g => g._S.result);
  log(`${tag}: vs Mops: ${JSON.stringify(r1)} result ${JSON.stringify(res1)}`);
  check(res1.counts[1] + res1.counts[-1] <= 64 && res1.winner === Math.sign(res1.counts[1] - res1.counts[-1]), `${tag}: vs Mops game played to the end by taps; the winner has more cookies (${res1.counts[1]} to ${res1.counts[-1]})`);
  check(r1.yellowMops === 0, `${tag}: no yellow while Mops takes his turn`);
  check(r1.yellowMyTurn > 0 && r1.yellowOutsideTray === 0, `${tag}: on your turns the yellow is only round the squares in the tray`);
  check(r1.flipShot, `${tag}: cookies flip one after another (up to ${r1.maxFlipAnims} at once)`);
  await sleep(600);
  await page.screenshot({ path: `shots/${tag}-4-endcard-mops.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the end card (no yellow outline on any button)`);
  const endBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['again', 'switch', 'back'].every(id => endBtns.some(b => b.id === id)) && !endBtns.some(b => b.id === 'skip') && endBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: end card has PLAY AGAIN, switch, BACK TO SHIP, no SKIP, all >= 44px`);
  const title1 = res1.winner === 1 ? 'YOU WIN!' : res1.winner === -1 ? 'MOPS WINS!' : "IT'S A TIE!";
  check(await page.evaluate(t => [...window.__texts].includes(t), title1), `${tag}: end card says ${title1}`);
  await page.keyboard.press('Enter'); await page.keyboard.press(' '); await sleep(3000);
  check((await st(page)).scr === 'end' && !(await page.evaluate(() => window.__lastResult)), `${tag}: end card still waits after Enter, Space and 3 s`);
  check((await yellowMax(page)) === 0, `${tag}: no pulsing ring on the end card either`);

  // ---- switch to two players ----
  await page.evaluate(() => { window.__texts.clear(); });
  await tapButton(page, 'switch'); await sleep(150);
  s = await st(page);
  check(s.mode === 'two' && s.scr === 'play' && s.turn === 1, `${tag}: switch -> two players, Squatch first`);
  const k2 = await pickMove(page, 'any'); await tapCell(page, k2);
  s = await waitFor(page, s => !s.busy && !s.anim);
  check(s.turn === -1 && s.scr === 'play', `${tag}: two players: after Squatch's move it is the Mops player's turn (no auto move)`);
  await sleep(1200);
  check((await st(page)).moves === 1, `${tag}: two players: nobody moves for the Mops player (waits 1.2 s)`);
  const yM = await yellowCount(page);
  check(yM > 0 && (await yellowCount(page, true)) === 0, `${tag}: two players: the Mops player gets the yellow band round his squares (${yM} px)`);
  if (tag === 'phone') await page.screenshot({ path: `shots/${tag}-5-two-mops-turn.png` });
  const r2 = await playToEnd(page, tag + '-6-two', { 1: 'least', '-1': 'greedy' }, tag === 'phone');
  const res2 = await G(page, g => g._S.result);
  log(`${tag}: two players: ${JSON.stringify(r2)} result ${JSON.stringify(res2)}`);
  check(res2.mode === 'two' && res2.winner === Math.sign(res2.counts[1] - res2.counts[-1]), `${tag}: two-player game finished by taps (${res2.counts[1]} to ${res2.counts[-1]})`);
  await sleep(500);
  await page.screenshot({ path: `shots/${tag}-7-endcard-two.png` });
  const title2 = res2.winner === 1 ? 'SQUATCH WINS!' : res2.winner === -1 ? 'MOPS WINS!' : "IT'S A TIE!";
  check(await page.evaluate(t => [...window.__texts].includes(t), title2), `${tag}: two players end card says ${title2}`);
  check(await page.evaluate(() => [...window.__texts].includes('PLAY MOPS')), `${tag}: after a 2-player game the switch button says PLAY MOPS`);
  await tapButton(page, 'again'); await sleep(150);
  s = await st(page);
  const wantFirst = res2.winner ? -res2.winner : -1;
  check(s.mode === 'two' && s.scr === 'play' && s.turn === wantFirst, `${tag}: PLAY AGAIN keeps two players and whoever lost goes first (${wantFirst === 1 ? 'Squatch' : 'Mops'})`);
  await tapButton(page, 'skip'); await sleep(100);
  const sk = await page.evaluate(() => window.__lastResult);
  check(sk && sk.won === false && sk.passed === true && sk.points === 0, `${tag}: SKIP in a 2-player game ends with { won: false, passed: true, points: 0 }`);
  const minFont = await page.evaluate(() => window.__minFont);
  check(minFont >= 14, `${tag}: smallest text ${minFont}px (>= 14)`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();
}

// ---- passing: Mops has no move; Squatch has no move; the Mops player has no move (2 players) ----
let s;
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  { // Squatch's move leaves Mops with no move: Mops says so, then it is Squatch's turn again
    const { page, errors } = await setup(vp, {});
    await tapButton(page, 'mode-mops'); await sleep(100);
    await G(page, (g, p) => g._setBoard(p.board, p.turn), POS.mopsPasses); await sleep(100);
    await tapCell(page, POS.mopsPasses.k);
    await waitFor(page, s => !s.anim && s.busy && s.turn === -1, 5000);
    const said = await G(page, g => g._S.bubble && g._S.bubble.text);
    check(said === 'No moves? Your turn, kiddo.', `${tag}: when Mops has no move he says "${said}"`);
    if (tag === 'phone') await page.screenshot({ path: `shots/${tag}-8-mops-passes.png` });
    s = await waitFor(page, s => s.turn === 1 && !s.busy, 5000);
    check(s.scr === 'play' && s.legal > 0 && !s.passFor, `${tag}: after Mops's pass it is Squatch's turn again, with the yellow band (${await yellowCount(page)} px)`);
    check(errors.length === 0, `${tag}: no page errors in the Mops pass`);
    await page.close();
  }
  { // Mops's move leaves Squatch with no move: PASS waits for a tap
    const { page, errors } = await setup(vp, {});
    await tapButton(page, 'mode-mops'); await sleep(100);
    await G(page, (g, p) => g._setBoard(p.board, p.turn), POS.kidPasses);
    s = await waitFor(page, s => s.passFor === 1 && !s.anim, 6000);
    check(s.passFor === 1 && (await hasButton(page, 'pass')), `${tag}: when Squatch has no move, NO MOVES! and a green PASS button show`);
    check((await G(page, g => g._S.bubble && g._S.bubble.text)) === "Ha! You're stuck, kiddo!", `${tag}: Mops: "Ha! You're stuck, kiddo!"`);
    check((await yellowCount(page)) === 0, `${tag}: no yellow on PASS before it has waited 3 s (no yellow outline)`);
    const pb = await G(page, g => g._S.buttons.find(b => b.id === 'pass'));
    check(pb.w >= 44 && pb.h >= 44, `${tag}: PASS is >= 44px (${Math.round(pb.w)}x${Math.round(pb.h)})`);
    await page.keyboard.press('Enter'); await page.keyboard.press(' '); await sleep(3400);
    check((await st(page)).passFor === 1, `${tag}: PASS waits for a tap (Enter, Space and 3 s do nothing)`);
    const ring = await ringMax(page, 'pass');
    check(ring > 0, `${tag}: after 3 s PASS gets the soft pulsing ring (${ring} px)`);
    await page.screenshot({ path: `shots/${tag}-9-squatch-pass.png` });
    await tapButton(page, 'pass'); await sleep(100);
    s = await st(page);
    check(!s.passFor && (s.turn === -1 || s.scr !== 'play'), `${tag}: PASS hands the turn to Mops`);
    check(errors.length === 0, `${tag}: no page errors in Squatch's pass`);
    await page.close();
  }
  { // two players: the Mops player has no move -> PASS for him
    const { page, errors } = await setup(vp, {});
    await tapButton(page, 'mode-two'); await sleep(100);
    await G(page, (g, p) => g._setBoard(p.board, p.turn), POS.mopsPasses); await sleep(100);
    await tapCell(page, POS.mopsPasses.k);
    s = await waitFor(page, s => s.passFor === -1 && !s.anim, 5000);
    check(s.passFor === -1 && (await hasButton(page, 'pass')), `${tag}: two players: the Mops player with no move gets PASS`);
    await sleep(1500); check((await st(page)).passFor === -1, `${tag}: two players: PASS waits`);
    await tapButton(page, 'pass'); await sleep(100);
    s = await st(page); check(s.turn === 1 && !s.passFor && s.legal > 0, `${tag}: two players: after PASS it is Squatch's turn`);
    check(errors.length === 0, `${tag}: no page errors in the 2-player pass`);
    await page.close();
  }
  // ---- the last move: win (BACK TO SHIP reports it), loss, tie ----
  for (const [key, want, title] of [['kidEndsWin', 1, 'YOU WIN!'], ['kidEndsLoss', -1, 'MOPS WINS!'], ['kidEndsTie', 0, "IT'S A TIE!"]]) {
    const P = POS[key]; if (!P) { check(false, `${tag}: no position found for ${key}`); continue; }
    const { page, errors } = await setup(vp, {});
    await tapButton(page, 'mode-mops'); await sleep(100);
    await G(page, (g, p) => g._setBoard(p.board, p.turn), P); await sleep(80);
    await tapCell(page, P.k);
    s = await waitFor(page, s => s.scr === 'over', 5000);
    check(s.scr === 'over', `${tag}: the last cookie ends the game (${key})`);
    await sleep(1000);
    check((await st(page)).scr === 'over', `${tag}: the full tray stays up for a beat before the end card`);
    await waitFor(page, s => s.scr === 'end', 5000); await sleep(600);
    const res = await G(page, g => g._S.result);
    check(res.winner === want && (await page.evaluate(t => [...window.__texts].includes(t), title)), `${tag}: ${title} (${res.counts[1]} to ${res.counts[-1]})`);
    const said = await G(page, g => g._S.bubble.text);
    const wantLine = want === 1 ? 'More cookies than me. Good game, kiddo.' : want === -1 ? 'Weeee-eenn-nnttt! All frosting, all mine!' : "A tie? Let's call it snack time.";
    check(said === wantLine, `${tag}: Mops's end line "${said}"`);
    if (tag === 'phone' || want === 1) await page.screenshot({ path: `shots/${tag}-10-end-${key}.png` });
    await tapButton(page, 'back'); await sleep(100);
    const r = await page.evaluate(() => window.__lastResult);
    const pts = (want === 1 ? 100 : want === 0 ? 50 : 0) + res.counts[1];
    check(r && r.won === (want === 1) && r.passed === true && r.points === pts, `${tag}: BACK TO SHIP -> ${JSON.stringify(r)} (expected ${pts} points)`);
    check(errors.length === 0, `${tag}: no page errors (${key})`);
    await page.close();
  }
}

// ---- SKIP at any moment ----
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  const moments = ['start', 'my-turn', 'flipping', 'mops-thinking', 'mops-passing', 'squatch-pass', 'over', 'two-turn', 'two-pass', 'fidget'];
  for (const when of moments) {
    const { page, errors } = await setup(vp, {});
    if (when !== 'start') {
      await tapButton(page, when.startsWith('two') ? 'mode-two' : 'mode-mops'); await sleep(80);
      if (when === 'flipping') { await tapCell(page, await pickMove(page, 'greedy')); await sleep(20); }
      if (when === 'mops-thinking') { await tapCell(page, await pickMove(page, 'greedy')); await waitFor(page, s => s.turn === -1 && !s.anim); }
      if (when === 'mops-passing' || when === 'two-pass') { await G(page, (g, p) => g._setBoard(p.board, p.turn), POS.mopsPasses); await sleep(60); await tapCell(page, POS.mopsPasses.k); await waitFor(page, s => s.turn === -1 && !s.anim); }
      if (when === 'squatch-pass') { await G(page, (g, p) => g._setBoard(p.board, p.turn), POS.kidPasses); await waitFor(page, s => s.passFor === 1); }
      if (when === 'over') { await page.evaluate(() => { TUNING.overDelayMs = 60000; }); await G(page, (g, p) => g._setBoard(p.board, p.turn), POS.kidEndsWin); await sleep(60); await tapCell(page, POS.kidEndsWin.k); await waitFor(page, s => s.scr === 'over'); }
      if (when === 'two-turn') { await tapCell(page, await pickMove(page, 'any')); await waitFor(page, s => s.turn === -1 && !s.anim); }
      if (when === 'fidget') { await sleep(6300); }
    }
    const sc = await st(page);
    const hasSkip = await hasButton(page, 'skip');
    await tapButton(page, 'skip'); await sleep(150);
    const r = await page.evaluate(() => window.__lastResult);
    check(hasSkip && r && r.won === false && r.passed === true && r.points === 0 && errors.length === 0, `${tag}: SKIP during "${when}" (${sc.scr}${sc.passFor ? ', pass' : ''}) -> onEnd ${JSON.stringify(r)}`);
    await page.close();
  }
}

// ---- a loss against hard Mops by real taps (slips off; Squatch takes the biggest flip), and the mouse on a desktop size ----
{
  const { page, errors } = await setup({ width: 390, height: 844 }, { fast: true, level: 'hard' });
  const hc = await page.evaluate(() => TUNING.mops.hard);
  check(hc.depth >= 4 && hc.randomChance === 0 && hc.giftChance === 0, `hard Mops uses real lookahead: alpha-beta ${hc.depth} moves deep, endgame solved at ${hc.solveAt} empty squares, no random moves or slips ${JSON.stringify(hc)}`);
  await tapButton(page, 'mode-mops'); await sleep(80);
  const r = await playToEnd(page, 'phone-11-hard', { 1: 'greedy' }, false);
  const res = await G(page, g => g._S.result);
  await sleep(600);
  await page.screenshot({ path: 'shots/phone-11-endcard-hard.png' });
  log(`hard: ${JSON.stringify(r)} result ${JSON.stringify(res)}`);
  check(res.winner === -1, `phone: hard Mops (real lookahead, no slips) beats a Squatch who always takes the biggest flip, by real taps (${res.counts[1]} to ${res.counts[-1]}), smug line said: ${await G(page, g => g._S.saidSmug)}`);
  check(errors.length === 0, `phone hard game: no page errors`);
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(file); await sleep(300);
  const b = await G(page, g => g._S.buttons.find(b => b.id === 'mode-mops'));
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(150);
  const k = await G(page, g => g._S.legal[0].k), c = await G(page, (g, k) => g._cell(k), k);
  await page.mouse.click(c.x, c.y); await sleep(2200);
  const mv = await G(page, g => g._S.moves);
  await page.screenshot({ path: 'shots/desktop-mouse.png' });
  check(mv === 2 && errors.length === 0, `desktop 1280x800 with a mouse: PLAY MOPS, click a square, Mops answers (${mv} moves)`);
  await page.close();
}

await browser.close();
log(`TOTAL: ${passes} passed, ${fails} failed`);
fs.writeFileSync('test/test-log.txt', out.join('\n') + '\n');
process.exit(fails ? 1 : 0);
