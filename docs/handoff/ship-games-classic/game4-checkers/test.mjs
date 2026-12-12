import { chromium } from 'playwright';
import path from 'path';
const file = 'file://' + path.resolve('checkers.html');
const results = [];
const log = (...a) => { console.log(...a); results.push(a.join(' ')); };
const browser = await chromium.launch();
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function setup(vp, tag) {
  const page = await browser.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__minFont = 999; window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s, x, y) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font); if (m) window.__minFont = Math.min(window.__minFont, +m[1]);
      window.__texts.add(String(s)); return orig.apply(this, arguments);
    };
  });
  await page.goto(file);
  await sleep(400);
  return { page, errors, tag };
}
const S = (page, expr) => page.evaluate(expr);
async function tapXY(page, x, y) { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); await sleep(40); }
async function tapButton(page, id) {
  const b = await page.evaluate(id => { const c = document.getElementById('game').__checkers; return c._S.buttons.find(b => b.id === id); }, id);
  if (!b) throw new Error('no button ' + id);
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
async function cell(page, i) { return page.evaluate(i => document.getElementById('game').__checkers._cellXY(i), i); }
async function waitHumanTurn(page, timeout = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const st = await page.evaluate(() => { const S = document.getElementById('game').__checkers._S; return { scr: S.screen, busy: S.busy, anim: S.anims.length, turn: S.turn, mode: S.mode }; });
    if (st.scr !== 'play') return st;
    if (!st.busy && !st.anim && (st.mode === 'two' || st.turn === 1)) return st;
    await sleep(60);
  }
  throw new Error('timeout waiting for turn');
}
// pick a kid-like move inside the page, then play it with real taps
async function playOneMove(page, shotPrefix) {
  const mv = await page.evaluate(() => {
    const S = document.getElementById('game').__checkers._S;
    const moves = S.legal; const maxCap = Math.max(...moves.map(m => m.caps.length));
    const pool = moves.filter(m => m.caps.length === maxCap);
    return pool[Math.floor(Math.random() * pool.length)];
  });
  for (let k = 0; k < mv.path.length; k++) {
    const p = await cell(page, mv.path[k]);
    await tapXY(page, p.x, p.y);
    if (k === 0 && shotPrefix) await page.screenshot({ path: shotPrefix });
    await sleep(k === 0 ? 30 : 320);
  }
  return mv;
}
async function playToEnd(page, maxMoves = 400, shotAt = null) {
  let n = 0, multi = false;
  while (n < maxMoves) {
    const st = await waitHumanTurn(page, 15000);
    if (st.scr !== 'play') break;
    const mv = await playOneMove(page, n === 6 && shotAt ? shotAt : null);
    if (mv.caps.length > 1) multi = true;
    n++;
  }
  // wait for end card
  for (let i = 0; i < 60; i++) { if ((await S(page, () => document.getElementById('game').__checkers._S.screen)) === 'end') break; await sleep(100); }
  return { n, multi };
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]) {
  const { page, errors } = await setup(vp, tag);
  await page.screenshot({ path: `shots/${tag}-1-start.png` });
  // yellow check on start screen
  const yellowCount = async () => page.evaluate(() => {
    const c = document.getElementById('game'); const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 220 && g > 180 && b < 90 && r - b > 150) n++; }
    return n;
  });
  log(tag, 'start-screen yellow px:', await yellowCount());
  // --- vs Mops full game ---
  await tapButton(page, 'mode-mops');
  await sleep(300);
  // first touch: hints
  const st0 = await waitHumanTurn(page);
  const any = await cell(page, 63 - 8 * 0); // tap a light/empty spot on board
  await tapXY(page, any.x, any.y);
  await sleep(100);
  log(tag, 'yellow px with hints only (no selection):', await yellowCount());
  await page.screenshot({ path: `shots/${tag}-2-hints.png` });
  const t0 = Date.now();
  const r1 = await playToEnd(page, 400, `shots/${tag}-3-selected.png`);
  const scr = await S(page, () => document.getElementById('game').__checkers._S.screen);
  const res = await S(page, () => document.getElementById('game').__checkers._S.result);
  log(tag, 'vs Mops game ended:', scr, 'winner', res && res.winner, 'kid moves', r1.n, 'multi-jump seen', r1.multi, 'secs', ((Date.now() - t0) / 1000).toFixed(1));
  await sleep(600);
  await page.screenshot({ path: `shots/${tag}-4-endcard-mops.png` });
  const btns = await S(page, () => document.getElementById('game').__checkers._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  log(tag, 'end buttons:', JSON.stringify(btns));
  log(tag, btns.some(b => b.id === 'skip') ? 'FAIL: SKIP on the end card' : 'PASS: no SKIP on the end card');
  // waits: Enter/Space do nothing, 3 s passes
  await page.keyboard.press('Enter'); await page.keyboard.press(' '); await sleep(3000);
  log(tag, 'still on end card after Enter/Space/3s:', await S(page, () => document.getElementById('game').__checkers._S.screen));
  // switch to two players
  await tapButton(page, 'switch'); await sleep(300);
  log(tag, 'after switch mode:', await S(page, () => document.getElementById('game').__checkers._S.mode));
  await page.screenshot({ path: `shots/${tag}-5-two-player.png` });
  const r2 = await playToEnd(page, 500);
  const res2 = await S(page, () => document.getElementById('game').__checkers._S.result);
  log(tag, 'two-player ended:', await S(page, () => document.getElementById('game').__checkers._S.screen), 'winner', res2 && res2.winner, 'moves', r2.n);
  await sleep(600);
  await page.screenshot({ path: `shots/${tag}-6-endcard-two.png` });
  // play again keeps 2P, loser first
  await tapButton(page, 'again'); await sleep(200);
  const pa = await S(page, () => { const S = document.getElementById('game').__checkers._S; return { mode: S.mode, turn: S.turn }; });
  log(tag, 'play again: mode', pa.mode, 'first turn', pa.turn, 'expected loser', res2 && -res2.winner);

  // --- forced jump test ---
  const B = new Array(64).fill(0);
  B[5 * 8 + 2] = 1; B[4 * 8 + 3] = -1; B[6 * 8 + 7] = 1; B[0 * 8 + 1] = -1; B[0 * 8 + 7] = -1;
  await page.evaluate(B => document.getElementById('game').__checkers._setBoard(B, 1), B);
  const fj = await S(page, () => document.getElementById('game').__checkers._S.legal.map(m => m.path.join('>')));
  log(tag, 'forced jump legal moves (must jump ON):', JSON.stringify(fj));
  // tap the non-jumping piece -> should wiggle, Mops says must-jump line
  const pnj = await cell(page, 6 * 8 + 7); await tapXY(page, pnj.x, pnj.y); await sleep(150);
  log(tag, 'bubble after tapping wrong piece:', await S(page, () => document.getElementById('game').__checkers._S.bubble?.text));
  await page.screenshot({ path: `shots/${tag}-7-must-jump.png` });
  await page.evaluate(() => { TUNING.mustJump = false; });
  await page.evaluate(B => document.getElementById('game').__checkers._setBoard(B, 1), B);
  log(tag, 'legal moves with must jump OFF:', (await S(page, () => document.getElementById('game').__checkers._S.legal.length)));
  await page.evaluate(() => { TUNING.mustJump = true; });
  // multi-jump + kinging test: Squatch at r6c1, Mops at r5c2 and r3c4 -> double jump to r2c5 ; then king test
  const M = new Array(64).fill(0);
  M[6 * 8 + 1] = 1; M[5 * 8 + 2] = -1; M[3 * 8 + 2] = -1; M[0 * 8 + 7] = -1; M[2 * 8 + 1] = 0;
  await page.evaluate(B => document.getElementById('game').__checkers._setBoard(B, 1), M);
  for (const i of [6 * 8 + 1, 4 * 8 + 3]) { const p = await cell(page, i); await tapXY(page, p.x, p.y); await sleep(i === 49 ? 50 : 400); }
  await page.screenshot({ path: `shots/${tag}-8-midjump.png` });
  const p3 = await cell(page, 2 * 8 + 1); await tapXY(page, p3.x, p3.y); await sleep(500);
  const afterMJ = await S(page, () => { const S = document.getElementById('game').__checkers._S; return { at: S.board[2 * 8 + 1], caps: S.caps.s, b52: S.board[42], b26: S.board[26] }; });
  log(tag, 'double jump result:', JSON.stringify(afterMJ));
  const K = new Array(64).fill(0);
  K[1 * 8 + 2] = 1; K[3 * 8 + 0] = -1; K[6 * 8 + 5] = 1;
  await page.evaluate(B => document.getElementById('game').__checkers._setBoard(B, 1), K);
  for (const i of [1 * 8 + 2, 0 * 8 + 1]) { const p = await cell(page, i); await tapXY(page, p.x, p.y); await sleep(100); }
  await sleep(500);
  const kv = await S(page, () => document.getElementById('game').__checkers._S.board[1]);
  log(tag, 'kinging: value at top row =', kv, '(2 = king)', 'bubble:', await S(page, () => document.getElementById('game').__checkers._S.bubble?.text));
  await page.screenshot({ path: `shots/${tag}-9-king.png` });

  // fonts + errors
  log(tag, 'min font px used:', await S(page, () => window.__minFont));
  log(tag, 'texts drawn:', JSON.stringify(await S(page, () => [...window.__texts])));
  // SKIP mid-game
  await tapButton(page, 'skip'); await sleep(300);
  log(tag, 'after SKIP, onEnd result:', JSON.stringify(await S(page, () => window.__lastResult)));
  await page.screenshot({ path: `shots/${tag}-10-after-skip.png` });
  log(tag, 'console errors:', JSON.stringify(errors));
  await page.close();
}

// SKIP on start screen and on end card + BACK TO SHIP
{
  const { page, errors } = await setup({ width: 390, height: 844 }, 'phone');
  await tapButton(page, 'skip'); await sleep(200);
  log('skip on start screen ->', JSON.stringify(await S(page, () => window.__lastResult)));
  await page.reload(); await sleep(300);
  await tapButton(page, 'mode-mops'); await sleep(200);
  await tapButton(page, 'skip'); await sleep(200);
  log('skip during Mops thinking/play ->', JSON.stringify(await S(page, () => window.__lastResult)));
  await page.reload(); await sleep(300);
  await tapButton(page, 'mode-two'); await sleep(200);
  await playToEnd(page, 500);
  await sleep(600);
  await tapButton(page, 'back'); await sleep(200);
  log('BACK TO SHIP (two player) ->', JSON.stringify(await S(page, () => window.__lastResult)));
  log('console errors:', JSON.stringify(errors));
  await page.close();
}
await browser.close();
