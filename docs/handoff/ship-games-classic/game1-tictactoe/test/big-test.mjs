// Big Tic-tac-toe (nine boards) + the pick-screen switch, by taps in headless Chromium at 390x844, 1024x768 and 844x390.
// run from game1-tictactoe: node test/big-test.mjs   (the classic game's own test is ../audit/tests/ttt-full.js)
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const FILE = 'file:///workspace/ship-trip/game1-tictactoe/tictactoe.html';
fs.mkdirSync('shots', { recursive: true });
let pass = 0, fail = 0; const out = [];
const ok = (c, m) => { const l = (c ? 'PASS ' : 'FAIL ') + m; console.log(l); out.push(l); c ? pass++ : fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
async function open(w, h) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 2 });
  p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.addInitScript(() => { window.__fonts = new Set(); const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (...a) { window.__fonts.add(this.font); return ft.apply(this, a); }; });
  await p.goto(FILE); await sleep(400);
  return p;
}
const D = p => p.evaluate(() => { const d = window.__game.debug(), s = d.st; return { hits: d.hits.map(h => ({ id: h.id, x: h.x, y: h.y, w: h.w, h: h.h })), screen: s.screen, mode: s.mode, variant: s.variant, turn: s.turn, zoom: s.zoom, result: s.result,
  bs: s.bs && { cells: s.bs.cells.slice(), small: s.bs.small.slice(), next: s.bs.next, turn: s.bs.turn, winner: s.bs.winner, moves: s.bs.moves } }; });
async function tap(p, id) { const d = await D(p); const h = d.hits.find(x => x.id === id); if (!h) throw new Error('no hit ' + id + ' in ' + d.hits.map(x => x.id)); await p.touchscreen.tap(h.x + h.w / 2, h.y + h.h / 2); await sleep(80); }
async function waitFor(p, fn, ms = 8000) { const t = Date.now(); while (Date.now() - t < ms) { const d = await D(p); if (fn(d)) return d; await sleep(60); } throw new Error('timeout ' + JSON.stringify(await D(p)).slice(0, 400)); }
const yellow = p => p.evaluate(() => { const c = document.getElementById('shipCanvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 200 && g > 170 && b < 110) n++; } return n; });

for (const [w, h, tag] of [[390, 844, 'phone'], [1024, 768, 'ipad'], [844, 390, 'land']]) {
  let p = await open(w, h), d = await D(p);
  // ---- the pick screen: CLASSIC / BIG switch ----
  const vc = d.hits.find(x => x.id === 'varClassic'), vb = d.hits.find(x => x.id === 'varBig');
  ok(d.variant === 'classic' && vc && vb, `${tag}: the start screen has CLASSIC and BIG · 9 BOARDS; classic is chosen to begin with`);
  ok([vc, vb].every(b => b.w >= 44 && b.h >= 44), `${tag}: both switch buttons at least 44px (${Math.round(vb.w)}x${vb.h})`);
  const others = d.hits.filter(x => ['pickMops', 'pickTwo', 'rules', 'skip'].includes(x.id));
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  ok(others.every(o => !overlap(o, vc) && !overlap(o, vb)) && [vc, vb].every(b => b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h), `${tag}: the switch is on screen and covers no other button`);
  ok((await yellow(p)) === 0, `${tag}: no yellow on the start screen`);
  await tap(p, 'varBig'); d = await D(p);
  ok(d.variant === 'big' && (await p.evaluate(() => document.getElementById('shipCanvas').__shipRules.R.lines[0])) === '9 small boards make one big board.', `${tag}: tapping BIG picks Big Tic-tac-toe, and HOW TO PLAY now shows its rules`);
  await p.screenshot({ path: `shots/big-${tag}-1-pick.png` });
  // ---- vs Mops: first move anywhere ----
  await tap(p, 'pickMops'); d = await waitFor(p, d => d.screen === 'play');
  const boards = d.hits.filter(x => /^board\d$/.test(x.id));
  ok(d.bs && boards.length === 9 && boards.every(b => b.w >= 44 && b.h >= 44), `${tag}: first move: all 9 boards are where to go, each a big tap target (${Math.round(boards[0].w)}px)`);
  ok((await yellow(p)) > 100, `${tag}: the boards you may play in get the approved yellow band`);
  await p.screenshot({ path: `shots/big-${tag}-2-all-boards.png` });
  await tap(p, 'board4'); await sleep(350); d = await D(p);
  const cells = d.hits.filter(x => /^bcell\d+$/.test(x.id));
  ok(d.zoom === 4 && cells.length === 9 && cells.every(c => c.w >= 44 && c.h >= 44), `${tag}: tap a board: it comes up close, 9 squares each at least 44px (${Math.round(cells[0].w)}px)`);
  ok(!!d.hits.find(x => x.id === 'allBoards' && x.h >= 44), `${tag}: ALL BOARDS button to go back (44px tall)`);
  await p.screenshot({ path: `shots/big-${tag}-3-close-up.png` });
  await tap(p, 'allBoards'); await sleep(350); d = await D(p);
  ok(d.zoom === -1 && d.hits.filter(x => /^board\d$/.test(x.id)).length === 9, `${tag}: ALL BOARDS goes back to every board`);
  await tap(p, 'board4'); await sleep(350);
  await tap(p, 'bcell40'); d = await D(p);   // the middle square of the middle board
  ok(d.bs.cells[40] === 'S' && d.zoom === -1 && d.bs.next === 4, `${tag}: playing the middle square of the middle board sends Mops to the middle board (classic rule)`);
  d = await waitFor(p, d => d.turn === 'S' && d.bs.moves === 2, 6000);
  const mm = d.bs.cells.findIndex((v, i) => v === 'M');
  ok(mm >= 36 && mm <= 44, `${tag}: Mops played in the middle board (square ${mm % 9})`);
  // sent to one board: it comes up close by itself
  d = await waitFor(p, d => d.zoom >= 0, 3000).catch(() => null); await sleep(350); d = await D(p);
  ok(d && d.zoom === mm % 9 && d.hits.some(x => /^bcell/.test(x.id)) && d.hits.filter(x => /^bcell/.test(x.id)).every(x => Math.floor(+x.id.slice(5) / 9) === mm % 9), `${tag}: Mops sent you to board ${mm % 9}: it comes up by itself, and only its squares can be tapped`);
  await tap(p, 'allBoards'); await sleep(350); d = await D(p);
  ok(d.hits.filter(x => /^board\d$/.test(x.id)).map(x => +x.id.slice(5)).join() === String(mm % 9), `${tag}: on ALL BOARDS only that board has the band`);
  ok(p.errs.length === 0, `${tag}: no page errors ${p.errs}`);
  // ---- a finished board: free choice ----
  await p.evaluate(() => { const s = window.__game.debug().st, b = s.bs; b.cells.fill(null); b.small.fill(null); for (const i of [0, 1, 2]) b.cells[i] = 'M'; b.small[0] = 'M'; b.cells[13] = 'S'; b.next = 1; b.turn = 'S'; s.turn = 'S'; s.zoom = -1; b.moves = 4; });
  await sleep(100); await tap(p, 'board1'); await sleep(350); await tap(p, 'bcell9'); // square 0 of board 1 sends Mops to board 0 (finished) -> free choice for Mops
  d = await D(p); ok(d.bs.next === -1, `${tag}: sent to a finished board: the next player may play in any open board`);
  d = await waitFor(p, d => d.turn === 'S', 6000);
  const prevM = d.bs.cells.map((v, i) => v === 'M' ? i : -1).filter(i => i > 2);
  ok(prevM.length === 1 && prevM[0] >= 9, `${tag}: Mops took his free choice in an open board (square ${prevM[0]})`);
  await p.close();

  // ---- a win: 3 small boards in a row ----
  p = await open(w, h); await tap(p, 'varBig'); await tap(p, 'pickMops'); await waitFor(p, d => d.screen === 'play');
  await p.evaluate(() => { const s = window.__game.debug().st, b = s.bs; b.cells.fill(null); b.small.fill(null);
    for (const i of [0, 4, 8]) { b.cells[i] = 'S'; b.cells[9 + i] = 'S'; } b.small[0] = 'S'; b.small[1] = 'S'; b.cells[18] = 'S'; b.cells[19] = 'S'; b.cells[30] = 'M'; b.cells[31] = 'M'; b.cells[40] = 'M'; b.cells[50] = 'M'; b.next = 2; b.turn = 'S'; s.turn = 'S'; s.zoom = -1; b.moves = 12; });
  await sleep(100); await tap(p, 'board2'); await sleep(350); await tap(p, 'bcell20');
  d = await waitFor(p, d => d.screen === 'card', 6000);
  ok(d.result === 'S', `${tag}: winning the third board in a row wins the game: YOU WIN!`);
  await sleep(500); await p.screenshot({ path: `shots/big-${tag}-4-win.png` });
  d = await D(p);
  ok(['again', 'switch', 'back'].every(id => d.hits.some(x => x.id === id)) && !d.hits.some(x => x.id === 'skip'), `${tag}: end card keeps PLAY AGAIN, the switch and BACK TO SHIP (no SKIP)`);
  const eb = d.hits.filter(x => ['again', 'switch', 'back'].includes(x.id));
  ok(eb.every(b => b.y >= 0 && b.y + b.h <= h && b.w >= 44 && b.h >= 44), `${tag}: the end-card buttons are on screen and big enough`);
  await tap(p, 'again'); d = await waitFor(p, d => d.screen === 'play');
  ok(d.variant === 'big' && d.bs && d.bs.moves === 0, `${tag}: PLAY AGAIN keeps Big Tic-tac-toe`);
  await p.close();

  // ---- two players ----
  p = await open(w, h); await tap(p, 'varBig'); await tap(p, 'pickTwo'); await waitFor(p, d => d.screen === 'play');
  await tap(p, 'board0'); await sleep(350); await tap(p, 'bcell4'); // S: board 0, square 4 -> M goes to board 4
  d = await waitFor(p, d => d.zoom === 4, 3000); await sleep(350);
  await tap(p, 'bcell36'); d = await D(p);
  ok(d.bs.cells[4] === 'S' && d.bs.cells[36] === 'M' && d.bs.next === 0, `${tag}: 2 players: both play by tapping; Mops's square sends Squatch back to board 0`);
  const fonts = await p.evaluate(() => [...window.__fonts].map(f => parseFloat(f.match(/(\d+(\.\d+)?)px/)[1])));
  ok(Math.min(...fonts) >= 14, `${tag}: smallest words ${Math.min(...fonts)}px (>= 14)`);
  ok(await p.evaluate(() => TUNING.sound === false && typeof SHIP_AC !== 'undefined' && SHIP_AC === null), `${tag}: sound is off by default (no sound made after taps)`);
  ok(p.errs.length === 0, `${tag}: no page errors ${p.errs}`);
  await p.close();
}

// ---- the brains ----
{
  const p = await open(390, 844);
  const r = await p.evaluate(() => {
    const out = {};
    // hard Mops takes a small-board win that also wins the game
    let s = BIG.newState('M'); s.small[0] = 'M'; s.small[1] = 'M'; s.cells[18] = 'M'; s.cells[19] = 'M'; s.next = 2;
    let t = performance.now(); out.winMove = BIG.mopsMove(s, TUNING.bigLevels.hard); out.ms1 = performance.now() - t;
    // hard Mops blocks Squatch's game-winning board
    s = BIG.newState('M'); s.small[0] = 'S'; s.small[1] = 'S'; s.cells[18] = 'S'; s.cells[19] = 'S'; s.cells[50] = 'M'; s.next = 2;
    { const m = BIG.mopsMove(s, TUNING.bigLevels.hard); BIG.play(s, m); out.block = BIG.legal(s).some(x => { const u = BIG.play(s, x); const w = s.winner === 'S'; BIG.undo(s, u); return w; }) ? -1 : 1; }
    // a free-choice position early in the game: how long hard thinks
    s = BIG.newState('S'); BIG.play(s, 40); BIG.play(s, 36); BIG.play(s, 0); s.next = -1;
    t = performance.now(); out.free = BIG.mopsMove(s, TUNING.bigLevels.hard); out.ms2 = performance.now() - t;
    out.freeLegal = BIG.legal(s).indexOf(out.free) >= 0;
    // the classic board's hard level never loses: it blocks
    out.classicBlock = tttPickMops(['S', 'S', null, null, 'M', null, null, null, null], 'hard');
    return out;
  });
  ok(r.winMove === 20, `hard Mops (Big) takes the square that wins the game (${r.winMove}, ${r.ms1.toFixed(0)} ms)`);
  ok(r.block === 1, `hard Mops (Big) leaves you no square that wins the game at once (blocks it or sends you elsewhere)`);
  ok(r.freeLegal && r.ms2 < 3000, `hard Mops (Big) thinks about a free choice in ${r.ms2.toFixed(0)} ms and picks a legal square`);
  ok(r.classicBlock === 2, `hard Mops (classic) blocks your three in a row`);
  await p.close();
}
await browser.close();
const line = `BIG TIC-TAC-TOE TEST: ${pass} passed, ${fail} failed`; console.log(line); out.push(line);
fs.writeFileSync('test/big-test-log.txt', out.join('\n') + '\n');
process.exit(fail ? 1 : 0);
