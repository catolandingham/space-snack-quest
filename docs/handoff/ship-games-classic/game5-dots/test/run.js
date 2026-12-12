const { chromium } = require('playwright-core');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../dots.html');
const SHOTS = path.resolve(__dirname, '../shots');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function session(browser, vp, label) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 600, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await page.goto(URL); await sleep(500);
  const tap = async (x, y) => { await page.mouse.click(x, y); await sleep(30); };
  const st = () => page.evaluate(() => dotsHandle.debug.state());
  const btns = () => page.evaluate(() => dotsHandle.debug.buttons());
  const btn = async id => (await btns()).find(b => b.id === id);
  const tapBtn = async id => { const b = await btn(id); if (!b) throw new Error('no button ' + id); await tap(b.x + b.w / 2, b.y + b.h / 2); };
  const lineXY = l => page.evaluate(l => dotsHandle.debug.lineMid(l), l);
  const shot = n => page.screenshot({ path: `${SHOTS}/${label}-${n}.png` });
  const tapLine = async l => { const p = await lineXY(l); await tap(p.x, p.y); };
  // choose a human move: close a box if possible, else safe
  const pickMove = async () => page.evaluate(() => {
    const s = dotsHandle.debug.state(), n = 4; // uses TUNING.boxes
    const nn = TUNING.boxes, g = DotsLogic.geo(nn); const free = []; for (let l = 0; l < g.L; l++) if (!s.drawn[l]) free.push(l);
    const cnt = s.cnt; const closes = l => g.lineBoxes[l].some(b => cnt[b] === 3), gives = l => g.lineBoxes[l].some(b => cnt[b] === 2);
    const a = free.filter(closes); if (a.length) return a[0]; const b = free.filter(l => !gives(l)); const p = b.length ? b : free; return p[Math.floor(Math.random() * p.length)];
  });
  return { page, ctx, errs, tap, st, btns, btn, tapBtn, lineXY, shot, tapLine, pickMove };
}

(async () => {
  const browser = await chromium.launch();
  for (const [label, vp] of [['phone', { width: 390, height: 844 }], ['ipad', { width: 1024, height: 768 }]]) {
    console.log('=== ' + label);
    const S = await session(browser, vp, label);
    await S.shot('1-start');
    let b = await S.btns();
    ok(b.every(x => x.w >= 44 && x.h >= 44), 'start buttons >= 44px: ' + JSON.stringify(b.map(x => [x.id, Math.round(x.w), Math.round(x.h)])));
    ok(b.every(x => x.x >= 0 && x.y >= 0 && x.x + x.w <= vp.width && x.y + x.h <= vp.height), 'start buttons inside screen');
    ok(!!(b.find(x => x.id === 'skip') && b.find(x => x.id === 'ai') && b.find(x => x.id === 'two')), 'start has skip + two mode buttons');
    // --- vs Mops
    await S.tapBtn('ai'); await sleep(600);
    let s = await S.st(); ok(s.phase === 'play' && s.mode === 'ai', 'vs Mops game started');
    let extra = false, sawBubble = false, shotsMid = false, moves = 0, t0 = Date.now();
    while (s.phase !== 'over' && Date.now() - t0 < 120000) {
      s = await S.st();
      if (s.bubble) sawBubble = true;
      if (s.phase === 'play' && s.turn === 1 && !s.mopsAt) {
        const before = s.score[1], l = await S.pickMove(); await S.tapLine(l); moves++; await sleep(40);
        const a = await S.st(); if (a.score[1] > before && a.turn === 1 && a.phase === 'play') extra = true;
        if (!shotsMid && a.free < 28 && a.free > 10) { shotsMid = true; await S.shot('2-midgame'); }
      } else await sleep(80);
    }
    await sleep(300);
    s = await S.st(); ok(s.phase === 'over', 'vs Mops game reached the end card (score ' + s.score[1] + '-' + s.score[2] + ', ' + moves + ' taps)');
    ok(extra, 'extra turn after completing a box (Squatch moved again)');
    ok(sawBubble, 'Mops spoke at least once');
    await S.shot('3-endcard');
    b = await S.btns();
    const ids = b.map(x => x.id).filter(i => i !== 'help').sort().join(',');
    ok(ids === 'again,back,switch', 'end card buttons (no SKIP): ' + ids);
    ok(b.every(x => x.w >= 44 && x.h >= 44), 'end buttons >= 44px');
    await sleep(2500); s = await S.st(); ok(s.phase === 'over', 'end card waits (still there after 2.5s)');
    await S.page.keyboard.press('Space'); await S.page.keyboard.press('Enter'); await sleep(300);
    s = await S.st(); ok(s.phase === 'over', 'Space/Enter do not skip end card');
    // switch -> two players
    await S.tapBtn('switch'); await sleep(300); s = await S.st(); ok(s.mode === 'two' && s.phase === 'play', 'switch goes to two players');
    // play two-player: alternate taps, both sides
    await S.shot('4-twoplayer-start');
    t0 = Date.now(); let turnsSeen = new Set(), extra2 = false;
    while (s.phase !== 'over' && Date.now() - t0 < 60000) {
      s = await S.st(); if (s.phase === 'play') {
        turnsSeen.add(s.turn); const before = s.score[s.turn], who = s.turn, l = await S.pickMove(); await S.tapLine(l); await sleep(20);
        const a = await S.st(); if (a.score[who] > before && a.turn === who && a.phase === 'play') extra2 = true;
      } else await sleep(80);
    }
    await sleep(1500); s = await S.st();
    ok(s.phase === 'over' && turnsSeen.size === 2, 'two-player game reached end (both turns used) ' + s.score);
    ok(extra2, 'two-player extra turn works');
    await S.shot('5-twoplayer-end');
    // play again keeps two players
    await S.tapBtn('again'); await sleep(300); s = await S.st(); ok(s.mode === 'two' && s.phase === 'play', 'play again keeps two players; loser first (turn ' + s.turn + ')');
    // SKIP mid game
    await S.page.evaluate(() => { window.skipResult = null; });
    // restart standalone handle with a custom onEnd to capture SKIP
    await S.tapBtn('skip'); await sleep(300);
    const r = await S.page.evaluate(() => window.lastOnEnd);
    ok(r && r.won === false && r.passed === true && r.points === 0, 'SKIP mid-game calls onEnd {won:false,passed:true,points:0}: ' + JSON.stringify(r));
    // SKIP on start screen + on end card
    await S.page.click('#restart'); await sleep(300);
    await S.tapBtn('skip'); await sleep(200); ok((await S.page.evaluate(() => window.lastOnEnd)).points === 0, 'SKIP works on start screen');
    // back to ship from end card reports
    await S.page.click('#restart'); await sleep(300); await S.tapBtn('ai'); await sleep(300);
    // finish quickly by playing (human vs mops) then BACK TO SHIP
    t0 = Date.now(); s = await S.st();
    while (s.phase !== 'over' && Date.now() - t0 < 120000) { s = await S.st(); if (s.phase === 'play' && s.turn === 1 && !s.mopsAt) await S.tapLine(await S.pickMove()); else await sleep(80); }
    await sleep(300); await S.tapBtn('back'); await sleep(200);
    const r2 = await S.page.evaluate(() => window.lastOnEnd); ok(r2 && r2.passed === true && typeof r2.won === 'boolean' && typeof r2.points === 'number', 'BACK TO SHIP reports ' + JSON.stringify(r2));
    ok(S.errs.length === 0, 'no console errors/warnings ' + JSON.stringify(S.errs));
    await S.ctx.close();
  }
  await browser.close();
  console.log(fails.length ? '\nFAILED: ' + fails.length : '\nALL PASSED'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
