// Full tap-driven test in headless Chromium: phone upright 390x844 (touch) and iPad sideways 1024x768 (touch, plus a mouse check).
// run from the game7-hidesnacks folder: node test/test.mjs
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
import fs from 'fs';
const file = 'file://' + path.resolve('hidesnacks.html');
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
  if (opts.fast) await page.evaluate(() => { for (const k of ['shotMs', 'afterKidShotMs', 'mopsThinkMs', 'afterMopsShotMs', 'overDelayMs']) TUNING[k] = Math.round(TUNING[k] * 0.25); });
  if (opts.level) await page.evaluate(l => { TUNING.mopsLevel = l; }, opts.level);
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__hs; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
async function tapXY(page, x, y) { await page.touchscreen.tap(x, y); await sleep(40); }
async function tapCell(page, g, k) { const c = await G(page, (h, a) => h._cell(a[0], a[1]), [g, k]); await tapXY(page, c.x, c.y); }
async function tapButton(page, id) {
  const b = await G(page, (g, id) => g._S.buttons.find(b => b.id === id), id);
  if (!b) throw new Error('no button ' + id);
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const hasButton = (page, id) => G(page, (g, id) => !!g._S.buttons.find(b => b.id === id), id);
const countPx = (page, kind) => page.evaluate(kind => {
  const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (kind === 'yellow' ? (r > 170 && g > 130 && b < 100 && r - b > 110 && g - b > 60) : (Math.abs(r - 184) < 10 && Math.abs(g - 100) < 10 && Math.abs(b - 46) < 10)) n++;
  }
  return n;
}, kind);
const yellowCount = page => countPx(page, 'yellow');
const yellowMax = async (page, n = 10) => { let m = 0; for (let i = 0; i < n; i++) { m = Math.max(m, await yellowCount(page)); await sleep(70); } return m; }; // (the pulsing ring fades in and out)
const st = page => G(page, g => ({ scr: g._S.screen, busy: g._S.busy, anim: g._S.anims.length, turn: g._S.turn, mode: g._S.mode, viewer: g._S.viewer, shotDone: g._S.shotDone, placing: g._S.placing, pass: g._S.pass }));
async function waitFor(page, pred, timeout = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const s = await st(page); if (pred(s)) return s; await sleep(30); }
  throw new Error('timeout; state ' + JSON.stringify(await st(page)));
}
const myTurn = s => s.scr !== 'play' || (!s.busy && !s.anim && !s.shotDone && (s.mode === 'two' || s.turn === 1));
// the next square to tap in the hold being aimed at: 'hit' = a crate square, 'miss' = an empty one, 'any'
const nextCell = (page, want) => G(page, (g, want) => {
  const S = g._S, b = S.boards[-S.turn], open = []; for (let k = 0; k < 64; k++) if (!b.shot[k]) open.push(k);
  const hits = open.filter(k => b.owner[k] >= 0), miss = open.filter(k => b.owner[k] < 0);
  const P = want === 'hit' ? hits : want === 'miss' ? (miss.length ? miss : hits) : open;
  return P[Math.floor(Math.random() * P.length)];
}, want);
const wantFor = (who, plan) => plan[who] || 'any';
// plays to the end by taps. plan: { 1: 'hit'|'miss'|'any', '-1': ... } (what each human side taps)
async function playToEnd(page, tag, plan, shots) {
  const stats = { taps: 0, yellowMyTurn: -1, yellowMops: 0, passScreens: 0, woodOnPass: 0, sinkShot: false, passShot: false, playShot: false };
  for (let n = 0; n < 400; n++) {
    let s = await waitFor(page, s => s.scr !== 'play' || myTurn(s) || s.shotDone);
    if (s.scr === 'pass') {
      stats.passScreens++;
      stats.woodOnPass += await countPx(page, 'wood');
      if (shots && !stats.passShot) { stats.passShot = true; await page.screenshot({ path: `shots/${tag}-pass.png` }); }
      await tapButton(page, 'imready'); await sleep(60); continue;
    }
    if (s.scr === 'place') { await tapButton(page, 'ready'); await sleep(60); continue; }
    if (s.scr !== 'play') break;
    if (s.shotDone) { await tapButton(page, 'done'); await sleep(60); continue; }
    if (stats.taps === 4 && stats.yellowMyTurn < 0) stats.yellowMyTurn = await yellowCount(page);
    if (shots && stats.taps === 8 && !stats.playShot) { stats.playShot = true; await sleep(250); await page.screenshot({ path: `shots/${tag}-play.png` }); }
    const before = await G(page, g => g._S.sunkBy[g._S.turn]);
    const k = await nextCell(page, wantFor(s.turn, plan));
    await tapCell(page, 'big', k); stats.taps++;
    if (s.mode === 'mops') { // while Mops plays, no yellow anywhere
      const s2 = await waitFor(page, s => s.scr !== 'play' || s.turn === -1, 8000).catch(() => null);
      if (s2 && s2.scr === 'play' && s2.turn === -1) { await sleep(20); stats.yellowMops += await yellowCount(page); }
    }
    if (shots && !stats.sinkShot) {
      await sleep(80);
      const after = await G(page, g => g._S.sunkBy[1] + g._S.sunkBy[-1]);
      if (after > 0 && before === 0 && (await G(page, g => g._S.labels.some(l => l.kind === 'sunk')))) { stats.sinkShot = true; await page.screenshot({ path: `shots/${tag}-sink.png` }); }
    }
  }
  await waitFor(page, s => s.scr === 'end', 8000);
  return stats;
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  log(`===== ${tag} ${vp.width}x${vp.height} =====`);
  const { page, errors } = await setup(vp, { fast: true });
  // ---- start screen ----
  await page.screenshot({ path: `shots/${tag}-1-start.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the start screen`);
  const startBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['mode-mops', 'mode-two', 'rules', 'skip'].every(id => startBtns.some(b => b.id === id)) && startBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: start has PLAY MOPS, 2 PLAYERS, HOW TO PLAY, SKIP, all >= 44px ${JSON.stringify(startBtns)}`);
  const Lc = await G(page, g => { const L = g._L(); return { big: L.big.cell, own: L.own.cell }; });
  log(`${tag}: big hold square ${Lc.big}px, small map square ${Lc.own}px`);
  check(Lc.big >= 44, `${tag}: every square you tap is >= 44px (${Lc.big})`);

  // ---- rules card from HOW TO PLAY ----
  await tapButton(page, 'rules'); await sleep(100);
  let R = await page.evaluate(() => { const r = document.getElementById('game').__shipRules; return { open: r.R.open, paused: r.P.paused, lp: r.R.linePx, close: r.R.closeRect, now: r.P.now() }; });
  check(R.open && R.paused && R.lp >= 14, `${tag}: HOW TO PLAY opens the rules card and pauses (words ${R.lp}px)`);
  if (tag === 'phone') await page.screenshot({ path: `shots/${tag}-rules.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the rules card`);
  await tapButton(page, 'skip').catch(() => {}); await sleep(300);
  check((await st(page)).scr === 'start' && !(await page.evaluate(() => window.__lastResult)), `${tag}: SKIP under the open rules card does nothing (the card waits for GOT IT)`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(100);
  check(!(await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: GOT IT closes the rules card`);

  // ---- vs Mops: hiding the crates ----
  await tapButton(page, 'mode-mops'); await sleep(150);
  let s = await st(page);
  check(s.scr === 'place' && s.mode === 'mops', `${tag}: PLAY MOPS goes to HIDE YOUR CRATES`);
  check((await G(page, g => g._S.bubble && g._S.bubble.text)) === "Hide 'em good, kiddo.", `${tag}: Mops's hiding line`);
  check((await yellowCount(page)) === 0, `${tag}: no yellow while hiding (before READY has waited 3 s)`);
  // pick a crate, move it to the top-left corner, turn it
  const lay0 = await G(page, g => g._S.layouts[1].map(c => ({ ...c })));
  const c0 = lay0[0];
  await tapCell(page, 'big', c0.r * 8 + c0.c); await sleep(60);
  check((await G(page, g => g._S.sel)) === 0, `${tag}: tapping a crate picks it`);
  if (tag === 'phone') await page.screenshot({ path: `shots/${tag}-2-placing-picked.png` });
  // find an empty square where it fits
  const target = await G(page, g => { const lay = g._S.layouts[1], HS = g._HS; for (let k = 0; k < 64; k++) { const cr = { ...lay[0], r: Math.floor(k / 8), c: k % 8 }; if (g._crateAt(k) < 0 && HS.fits(lay, 0, cr, 8)) return k; } return -1; });
  await tapCell(page, 'big', target); await sleep(60);
  const moved = await G(page, g => g._S.layouts[1][0]);
  check(moved.r * 8 + moved.c === target, `${tag}: tapping an empty square moves the picked crate there (${JSON.stringify(moved)})`);
  // turn it: if it can't turn where it is, the game looks for a nearby fit or wiggles
  const dir0 = moved.dir;
  await tapCell(page, 'big', moved.r * 8 + moved.c); await sleep(60);
  const turned = await G(page, g => g._S.layouts[1][0]);
  check(turned.dir !== dir0 || (await G(page, g => !!g._S.wiggle)), `${tag}: tapping the picked crate again turns it (${dir0} -> ${turned.dir})`);
  const okLayout = await G(page, g => { const lay = g._S.layouts[1]; return lay.every((c, i) => g._HS.fits(lay, i, c, 8)); });
  check(okLayout, `${tag}: crates never overlap or leave the hold`);
  const before = JSON.stringify(await G(page, g => g._S.layouts[1]));
  await tapButton(page, 'shuffle'); await sleep(60);
  check(JSON.stringify(await G(page, g => g._S.layouts[1])) !== before, `${tag}: SHUFFLE hides the crates somewhere new`);
  await page.screenshot({ path: `shots/${tag}-2-placing.png` });
  await sleep(3400);
  const pulse = await yellowMax(page);
  check(pulse > 0, `${tag}: after 3 s of waiting, READY gets the game's soft pulsing ring (${pulse} px)`);
  check((await st(page)).scr === 'place', `${tag}: hiding waits for READY (nothing moves on by itself)`);
  const placeBtns = await G(page, g => g._S.buttons.filter(b => ['ready', 'shuffle', 'skip', 'help'].includes(b.id)).map(b => [b.id, Math.round(b.w), Math.round(b.h)]));
  check(placeBtns.length === 4 && placeBtns.every(b => b[1] >= 44 && b[2] >= 44), `${tag}: READY, SHUFFLE, SKIP and ? all >= 44px ${JSON.stringify(placeBtns)}`);
  await tapButton(page, 'ready'); await sleep(150);
  s = await st(page);
  check(s.scr === 'play' && s.turn === 1, `${tag}: READY starts the game and Squatch taps first`);
  check((await G(page, g => g._S.bubble && g._S.bubble.text)) === 'Find my snacks, kiddo! Weeee-eenn-nnttt!', `${tag}: Mops's opening line`);
  const yTurn = await yellowCount(page);
  check(yTurn > 0, `${tag}: your turn: the approved yellow band round Mops's hold (${yTurn} px)`);
  // a square already tapped can't be tapped again
  const k1 = await nextCell(page, 'miss'); await tapCell(page, 'big', k1);
  await waitFor(page, s => s.turn === 1 && myTurn(s));
  const shots1 = await G(page, g => g._S.shots[1]);
  await tapCell(page, 'big', k1); await sleep(200);
  check((await G(page, g => g._S.shots[1])) === shots1, `${tag}: tapping a square twice does nothing (wiggle)`);
  // rules from "?" during play, pauses Mops
  await tapButton(page, 'help'); await sleep(80);
  R = await page.evaluate(() => { const r = document.getElementById('game').__shipRules; return { open: r.R.open, paused: r.P.paused, close: r.R.closeRect }; });
  check(R.open && R.paused, `${tag}: "?" during the game opens the rules card and pauses`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(80);
  // a whole game by taps: Squatch taps crates, so he wins
  const r1 = await playToEnd(page, tag + '-3', { 1: 'hit' }, true);
  const res1 = await G(page, g => g._S.result);
  log(`${tag}: vs Mops: ${JSON.stringify(r1)} result ${JSON.stringify(res1)}`);
  check(res1.winner === 1, `${tag}: vs Mops game won by Squatch`);
  check(r1.yellowMops === 0, `${tag}: no yellow while Mops takes his turn`);
  check(r1.sinkShot, `${tag}: "CRATE SUNK!" shows when a crate is sunk`);
  await sleep(600);
  await page.screenshot({ path: `shots/${tag}-4-endcard-youwin.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the end card`);
  const endBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['again', 'switch', 'back'].every(id => endBtns.some(b => b.id === id)) && !endBtns.some(b => b.id === 'skip') && endBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: end card has PLAY AGAIN, switch, BACK TO SHIP, no SKIP, all >= 44px`);
  await page.keyboard.press('Enter'); await page.keyboard.press(' '); await sleep(3000);
  check((await st(page)).scr === 'end', `${tag}: end card still waits after Enter, Space and 3 s`);

  // ---- switch to two players ----
  await tapButton(page, 'switch'); await sleep(150);
  s = await st(page);
  check(s.mode === 'two' && s.scr === 'pass' && s.pass.who === 1 && s.pass.kind === 'place', `${tag}: switch -> two players, starting with "PASS TO SQUATCH"`);
  check((await countPx(page, 'wood')) === 0, `${tag}: the pass screen hides every crate`);
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the pass screen at first`);
  await page.keyboard.press('Enter'); await sleep(3300);
  check((await st(page)).scr === 'pass', `${tag}: pass screen waits for I'M READY (Enter and 3 s do nothing)`);
  check((await yellowMax(page)) > 0, `${tag}: after 3 s I'M READY gets the soft pulsing ring`);
  await page.screenshot({ path: `shots/${tag}-5-pass.png` });
  await tapButton(page, 'imready'); await sleep(100);
  s = await st(page); check(s.scr === 'place' && s.placing === 1, `${tag}: I'M READY -> Squatch hides his crates`);
  await tapButton(page, 'ready'); await sleep(100);
  s = await st(page); check(s.scr === 'pass' && s.pass.who === -1 && s.pass.kind === 'place', `${tag}: then "PASS TO MOPS" to hide Mops's crates`);
  check((await countPx(page, 'wood')) === 0, `${tag}: Squatch's crates are hidden on the pass screen`);
  await tapButton(page, 'imready'); await sleep(100);
  s = await st(page); check(s.scr === 'place' && s.placing === -1, `${tag}: the Mops player hides his crates`);
  await tapButton(page, 'ready'); await sleep(100);
  s = await st(page); check(s.scr === 'pass' && s.pass.who === 1 && s.pass.kind === 'shoot', `${tag}: then "PASS TO SQUATCH" to start tapping`);
  await tapButton(page, 'imready'); await sleep(100);
  // one shot, then DONE waits; then the pass screen
  const kk = await nextCell(page, 'any'); await tapCell(page, 'big', kk);
  s = await waitFor(page, s => s.shotDone);
  await sleep(1500);
  check((await st(page)).shotDone && (await hasButton(page, 'done')), `${tag}: two players: after a tap, DONE waits (no auto pass)`);
  check((await yellowCount(page)) === 0, `${tag}: no yellow band once you have tapped`);
  if (tag === 'phone') await page.screenshot({ path: `shots/${tag}-6-two-done.png` });
  await tapButton(page, 'done'); await sleep(100);
  s = await st(page); check(s.scr === 'pass' && s.pass.who === -1 && s.pass.kind === 'shoot', `${tag}: DONE -> "PASS TO MOPS"`);
  check((await countPx(page, 'wood')) === 0, `${tag}: no crates visible while passing`);
  await tapButton(page, 'imready'); await sleep(100);
  s = await st(page); check(s.viewer === -1 && s.turn === -1, `${tag}: the Mops player now sees Squatch's hold to tap`);
  const r2 = await playToEnd(page, tag + '-7-two', { 1: 'miss', '-1': 'hit' }, tag === 'phone');
  const res2 = await G(page, g => g._S.result);
  log(`${tag}: two players: ${JSON.stringify(r2)} result ${JSON.stringify(res2)}`);
  check(res2.winner === -1 && r2.woodOnPass === 0 && r2.passScreens > 10, `${tag}: two-player game finished (Mops player won), a pass screen every turn (${r2.passScreens}), never a crate on them`);
  await sleep(500);
  await page.screenshot({ path: `shots/${tag}-8-endcard-two.png` });
  const title2 = await page.evaluate(() => [...window.__texts].includes('MOPS WINS!'));
  check(title2, `${tag}: two players end card says MOPS WINS!`);
  await sleep(500);
  await tapButton(page, 'again'); await sleep(100);
  s = await st(page);
  check(s.mode === 'two' && s.scr === 'pass' && s.pass.who === 1, `${tag}: PLAY AGAIN keeps two players and the loser (Squatch) goes first`);
  // SKIP from the pass screen
  await tapButton(page, 'skip'); await sleep(100);
  const sk = await page.evaluate(() => window.__lastResult);
  check(sk && sk.won === false && sk.passed === true && sk.points === 0, `${tag}: SKIP on the pass screen ends the game with { won: false, passed: true, points: 0 }`);
  const minFont = await page.evaluate(() => window.__minFont);
  check(minFont >= 14, `${tag}: smallest text ${minFont}px (>= 14)`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();
}

// ---- SKIP at any moment, and BACK TO SHIP ----
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  const moments = ['start', 'place', 'my-turn', 'shot-in-air', 'mops-turn', 'over', 'two-pass', 'two-place', 'two-done'];
  for (const when of moments) {
    const { page, errors } = await setup(vp, {});
    if (when !== 'start') {
      await tapButton(page, when.startsWith('two') ? 'mode-two' : 'mode-mops'); await sleep(80);
      if (when === 'two-place') { await tapButton(page, 'imready'); await sleep(60); }
      if (when === 'two-done') { for (const id of ['imready', 'ready', 'imready', 'ready', 'imready']) { await tapButton(page, id); await sleep(60); } await tapCell(page, 'big', 0); await waitFor(page, s => s.shotDone); }
      if (['my-turn', 'shot-in-air', 'mops-turn', 'over'].includes(when)) { await tapButton(page, 'ready'); await sleep(80); }
      if (when === 'shot-in-air') { await tapCell(page, 'big', 9); await sleep(60); }
      if (when === 'mops-turn') { await tapCell(page, 'big', 9); await waitFor(page, s => s.turn === -1); }
      if (when === 'over') {
        await page.evaluate(() => { TUNING.overDelayMs = 60000; });
        for (let i = 0; i < 40; i++) { const s = await waitFor(page, s => s.scr !== 'play' || myTurn(s), 20000); if (s.scr !== 'play') break; await tapCell(page, 'big', await nextCell(page, 'hit')); }
        await waitFor(page, s => s.scr === 'over');
      }
    }
    const sc = (await st(page)).scr;
    const hasSkip = await hasButton(page, 'skip');
    await tapButton(page, 'skip'); await sleep(150);
    const r = await page.evaluate(() => window.__lastResult);
    check(hasSkip && r && r.won === false && r.passed === true && r.points === 0 && errors.length === 0, `${tag}: SKIP during "${when}" (${sc}) -> onEnd ${JSON.stringify(r)}`);
    await page.close();
  }
  // BACK TO SHIP after a win reports it
  const { page } = await setup(vp, { fast: true });
  await tapButton(page, 'mode-mops'); await sleep(80); await tapButton(page, 'ready'); await sleep(80);
  await playToEnd(page, 'x', { 1: 'hit' }, false); await sleep(600);
  const res = await G(page, g => g._S.result);
  await tapButton(page, 'back'); await sleep(100);
  const r = await page.evaluate(() => window.__lastResult);
  check(r && r.won === true && r.passed === true && r.points === res.points && r.points === 150, `${tag}: BACK TO SHIP after a win -> ${JSON.stringify(r)} (100 + 10 a crate)`);
  await page.close();
}

// ---- a loss against Mops (hard, Squatch only taps empty squares) and the mouse on a desktop size ----
{
  const { page, errors } = await setup({ width: 390, height: 844 }, { fast: true, level: 'hard' });
  await tapButton(page, 'mode-mops'); await sleep(80); await tapButton(page, 'ready'); await sleep(80);
  let smug = false;
  page.on('console', () => {});
  const r = await playToEnd(page, 'phone-9-loss', { 1: 'miss' }, false);
  const res = await G(page, g => g._S.result);
  smug = await G(page, g => g._S.saidSmug); // (the bubble wraps its words into lines, so the flag is checked, not the drawn text)
  await sleep(600);
  await page.screenshot({ path: 'shots/phone-9-endcard-mopswins.png' });
  check(res.winner === -1 && res.points === 0, `phone: losing to Mops ends with MOPS WINS! and 0 points (${JSON.stringify(res)})`);
  check(smug, `phone: Mops's smug line showed when Squatch was down to his last crate`);
  check(errors.length === 0, `phone loss game: no page errors`);
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(file); await sleep(300);
  const b = await G(page, g => g._S.buttons.find(b => b.id === 'mode-mops'));
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(100);
  const c = await G(page, g => { const cr = g._S.layouts[1][0]; return g._cell('big', cr.r * 8 + cr.c); });
  await page.mouse.click(c.x, c.y); await sleep(80);
  const sel = await G(page, g => g._S.sel);
  const rb = await G(page, g => g._S.buttons.find(b => b.id === 'ready'));
  await page.mouse.click(rb.x + rb.w / 2, rb.y + rb.h / 2); await sleep(100);
  const cell = await G(page, g => g._cell('big', 27)); await page.mouse.click(cell.x, cell.y); await sleep(700);
  const shots = await G(page, g => g._S.shots[1]);
  await page.screenshot({ path: 'shots/desktop-mouse.png' });
  check(sel === 0 && shots === 1 && errors.length === 0, `desktop 1280x800 with a mouse: pick a crate, READY, tap a square (${shots} shot)`);
  await page.close();
}

await browser.close();
log(`TOTAL: ${passes} passed, ${fails} failed`);
fs.writeFileSync('test/test-log.txt', out.join('\n') + '\n');
process.exit(fails ? 1 : 0);
