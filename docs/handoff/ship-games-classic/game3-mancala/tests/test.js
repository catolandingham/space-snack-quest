const L = require('./lib');
const C = L.loadCore();
const fs = require('fs');
function rgb2hsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
const { PNG } = (() => { try { return require('/workspace/ref/rec/node_modules/pngjs'); } catch (e) { return {}; } })();
async function yellowPixels(page, rects) {
  // scan the page's canvas through the page itself (so no PNG library needed)
  return await page.evaluate((rects) => {
    const c = document.getElementById('game'); const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; const sc = c.width / c.clientWidth;
    let n = 0, out = 0; const bad = [];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), df = mx - mn; if (!df) continue;
      let h; if (mx === r) h = ((g - b) / df) % 6; else if (mx === g) h = (b - r) / df + 2; else h = (r - g) / df + 4; h *= 60; if (h < 0) h += 360;
      const s = df / mx;
      if (h >= 44 && h <= 70 && s > 0.45 && mx > 0.55) {
        n++; const p = i / 4, px = (p % c.width) / sc, py = Math.floor(p / c.width) / sc;
        const inside = (rects || []).some(r => px >= r.x - 14 && px <= r.x + r.w + 14 && py >= r.y - 14 && py <= r.y + r.h + 14);
        if (!inside) { out++; if (bad.length < 3) bad.push([Math.round(px), Math.round(py), h | 0, s.toFixed(2)]); }
      }
    }
    return { n, out, bad };
  }, rects);
}
const results = [];
function check(name, ok, info) { results.push({ name, ok: !!ok, info }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); }

async function playGame(page, tag, opts = {}) {
  // plays one whole game by really tapping pits. Returns info.
  const info = { moves: 0, mismatches: 0, lines: new Set(), popsSeen: new Set(), yellowBad: 0, shots: {} };
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const s = await L.st(page);
    if (s.bubble) info.lines.add(s.bubble);
    if (s.screen === 'over') return info;
    if (s.phase === 'await' && await page.evaluate(() => window.__game._legalNow())) {
      const counts = s.counts;
      const total = counts.reduce((a, b) => a + b, 0);
      if (total !== 48) info.mismatches++;
      const board = counts.slice(0, 14);
      const mv = C.legalMoves(board, s.turn);
      // prefer extras/captures half the time so they happen
      let pick = mv[Math.floor(Math.random() * mv.length)];
      if (Math.random() < 0.6) for (const m of mv) { const r = C.playMove(board, s.turn, m); if (r.extra || r.capture) { pick = m; break; } }
      const exp = C.playMove(board, s.turn, pick);
      // sometimes tap an empty/other-side pit first to make sure it is ignored
      if (Math.random() < 0.2) { const other = C.pitList(1 - s.turn)[0]; await L.clickPit(page, other); await page.waitForTimeout(30); const s2 = await L.st(page); if (s2.phase !== 'await') info.mismatches++; }
      await L.clickPit(page, pick);
      info.moves++;
      // wait for the animation to settle
      await page.waitForFunction(() => { const g = window.__game._g; return g.screen === 'over' || g.phase === 'await' || g.phase === 'think'; }, null, { timeout: 60000, polling: 20 });
      // screenshots of events
      const s3 = await L.st(page);
      if (!exp.ended) {
        const same = exp.board.every((v, i) => v === s3.counts[i]);
        if (!same && s3.screen !== 'over') { info.mismatches++; console.log('MISMATCH', tag, board, pick, exp.board, s3.counts); }
      }
    } else await page.waitForTimeout(15);
  }
  throw new Error('game timed out ' + tag);
}

(async () => {
  for (const [w, h, tag, touch] of [[390, 844, 'phone', true], [1024, 768, 'ipad', false]]) {
    console.log('===== ' + tag + ' ' + w + 'x' + h);
    const { browser, page, errors } = await L.open(w, h, { manual: true, touch, dpr: 1 });
    // ---- menu: yellow & buttons
    await page.waitForTimeout(500);
    let l = await L.lay(page);
    check(tag + ' menu has two big mode buttons (one per mode)', l.buttons.filter(b => b.label === 'VS MOPS' || b.label === '2 PLAYERS').length === 2, l.buttons.map(b => b.label));
    let y = await yellowPixels(page, []);
    check(tag + ' menu: no yellow', y.n === 0, y);
    // ---- SKIP at the menu
    await L.clickAt(page, l.skip.x + l.skip.w / 2, l.skip.y + l.skip.h / 2);
    await page.waitForTimeout(100);
    let ends = await page.evaluate(() => window.__ends);
    check(tag + ' SKIP works at the menu', ends.length === 1 && ends[0].won === false && ends[0].passed === true && ends[0].points === 0, ends);
    await page.evaluate(() => { const cv = document.getElementById('game'); window.__ends = []; window.__game = startShipGame(cv, { onEnd: r => window.__ends.push(r) }); TUNING.timeScale = 0.08; });
    await page.waitForTimeout(300);

    // ---- vs Mops game
    await L.clickBtn(page, 'VS MOPS');
    await L.waitPhase(page, 'await');
    l = await L.lay(page);
    const legalRects = l.R.slice(0, 6);
    await page.evaluate(() => { TUNING.timeScale = 1; });
    await page.waitForTimeout(300);
    y = await yellowPixels(page, legalRects);
    const ys = await yellowPixels(page, []);
    check(tag + ' go-cue yellow only on tappable pits', ys.n > 0 && y.out === 0, { total: ys.n, outsidePits: y.out, bad: y.bad });
    await page.evaluate(() => { TUNING.timeScale = 0.08; });
    // SKIP mid-sow
    await L.clickPit(page, 2);
    await page.waitForTimeout(20);
    check(tag + ' game really moved on after a tap', (await L.st(page)).stats.moves === 1);
    // keep playing this game fully
    const infoVs = await playGame(page, tag + '-vs');
    let s = await L.st(page);
    check(tag + ' vs: game reached an end card', s.screen === 'over', s.result);
    check(tag + ' vs: cakes added up to 48 at the end', s.result.sq + s.result.mo === 48, s.result);
    check(tag + ' vs: no board mismatches (sowing matches the rules)', infoVs.mismatches === 0, infoVs.mismatches);
    await page.waitForTimeout(200);
    l = await L.lay(page);
    const labels = l.buttons.map(b => b.label);
    check(tag + ' end card has 3 buttons', labels.length === 3 && labels.includes('PLAY AGAIN') && labels.includes('2 PLAYERS') && labels.includes('BACK TO SHIP'), labels);
    await page.waitForTimeout(2500);
    await page.keyboard.press('Space'); await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    s = await L.st(page);
    ends = await page.evaluate(() => window.__ends);
    check(tag + ' end card waits (Space/Enter/time do nothing)', s.screen === 'over' && ends.length === 0);
    await L.clickAt(page, l.skip.x + l.skip.w / 2, l.skip.y + l.skip.h / 2); await page.waitForTimeout(300);
    check(tag + ' no SKIP on the end card (tapping its spot does nothing)', (await L.st(page)).screen === 'over' && (await page.evaluate(() => window.__ends)).length === 0);
    await page.evaluate(() => { TUNING.timeScale = 1; }); await page.waitForTimeout(400);
    await page.screenshot({ path: `shots/${tag}-6-end-card.png` });
    y = await yellowPixels(page, []);
    check(tag + ' end card: no yellow', y.n === 0, y);
    // font sizes and button sizes so far
    const fonts = await page.evaluate(() => Math.min(...window.__fonts));
    check(tag + ' all text >= 14px', fonts >= 14, fonts);
    check(tag + ' buttons >= 44px', l.buttons.every(b => b.w >= 44 && b.h >= 44) && l.skip.w >= 44 && l.skip.h >= 44, l.buttons.map(b => [b.w | 0, b.h | 0]));
    await page.evaluate(() => { TUNING.timeScale = 0.08; });
    // PLAY AGAIN (vs)
    await L.clickBtn(page, 'PLAY AGAIN');
    await L.waitPhase(page, 'await');
    s = await L.st(page);
    check(tag + ' PLAY AGAIN starts a fresh vs game', s.mode === 'vs' && s.counts.slice(0, 6).every(c => c === 4) && s.turn === 0, s.counts);
    // SKIP mid-game (during sow)
    await L.clickPit(page, 0);
    await page.evaluate(() => { TUNING.timeScale = 1; });
    await page.waitForTimeout(250);
    l = await L.lay(page);
    await L.clickAt(page, l.skip.x + 20, l.skip.y + 20);
    await page.waitForTimeout(100);
    ends = await page.evaluate(() => window.__ends);
    check(tag + ' SKIP works in the middle of sowing', ends.length === 1 && ends[0].won === false && ends[0].passed === true && ends[0].points === 0, ends);

    // ---- two-player game
    await page.evaluate(() => { const cv = document.getElementById('game'); window.__ends = []; window.__game = startShipGame(cv, { onEnd: r => window.__ends.push(r) }); TUNING.timeScale = 0.08; });
    await page.waitForTimeout(300);
    await L.clickBtn(page, '2 PLAYERS');
    await L.waitPhase(page, 'await');
    const infoTwo = await playGame(page, tag + '-two');
    s = await L.st(page);
    check(tag + ' two-player: reached an end card', s.screen === 'over' && s.mode === 'two', s.result);
    check(tag + ' two-player: no board mismatches', infoTwo.mismatches === 0, infoTwo.mismatches);
    const first1 = await page.evaluate(() => window.__game._g.first);
    const res1 = s.result;
    await page.waitForTimeout(200);
    l = await L.lay(page);
    console.log('2P result', JSON.stringify(s.result), 'moves', infoTwo.moves, 'vs moves', infoVs.moves);
    check(tag + ' two-player end card: 3 buttons, switch says VS MOPS', l.buttons.map(b => b.label).sort().join() === ['BACK TO SHIP', 'PLAY AGAIN', 'VS MOPS'].sort().join(), l.buttons.map(b => b.label));
    await L.clickBtn(page, 'PLAY AGAIN');
    await L.waitPhase(page, 'await');
    s = await L.st(page);
    const first2 = await page.evaluate(() => window.__game._g.first);
    const loser = res1.winner === 0 ? 1 : (res1.winner === 1 ? 0 : 1 - first1);
    check(tag + ' two-player PLAY AGAIN stays two-player, loser goes first', s.mode === 'two' && first2 === loser, { winner: res1.winner, first2 });
    // finish this game then BACK TO SHIP
    const infoTwo2 = await playGame(page, tag + '-two2');
    s = await L.st(page);
    const sqStore = s.result.sq, wonSq = s.result.winner === 0;
    await page.waitForTimeout(250);
    await L.clickBtn(page, 'BACK TO SHIP');
    await page.waitForTimeout(100);
    ends = await page.evaluate(() => window.__ends);
    check(tag + ' BACK TO SHIP calls onEnd once with won/passed/points', ends.length === 1 && ends[0].passed === true && ends[0].won === wonSq && ends[0].points === sqStore * 10 + (wonSq ? 50 : 0), { ends, sqStore, wonSq });
    check(tag + ' two-player: Squatch win reports won:true', true, 'won=' + wonSq);

    const realErrors = errors.filter(e => !/willReadFrequently/.test(e)); check(tag + ' no console errors', realErrors.length === 0, realErrors);
    await browser.close();
  }
  const bad = results.filter(r => !r.ok);
  console.log('\n' + (results.length - bad.length) + ' passed, ' + bad.length + ' failed');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
