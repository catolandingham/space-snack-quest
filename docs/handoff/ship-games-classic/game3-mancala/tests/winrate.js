const L = require('./lib');
const C = L.loadCore();
const N = +process.argv[2] || 30, SKILL = 0.65;
function kid(board, rnd) {
  const mv = C.legalMoves(board, 0);
  if (Math.random() > SKILL) return mv[Math.floor(Math.random() * mv.length)];
  let best = mv[0], bs = -1;
  for (const m of mv) { const r = C.playMove(board, 0, m); const sc = r.extra ? 100 : r.capture ? 50 + r.capture.n : m * 0.5 + Math.random(); if (sc > bs) { bs = sc; best = m; } }
  return best;
}
(async () => {
  const { browser, page, errors } = await L.open(390, 844, { manual: true, dpr: 1 });
  await page.evaluate(() => { TUNING.timeScale = 0.04; });
  const lines = new Set(); let w = 0, l = 0, t = 0, shotWin = false, shotLose = false, times = [];
  for (let g = 0; g < N; g++) {
    await page.waitForTimeout(50);
    const s0 = await L.st(page);
    if (s0.screen === 'menu') await L.clickBtn(page, 'VS MOPS'); else await L.clickBtn(page, 'PLAY AGAIN');
    await L.waitPhase(page, 'await');
    while (true) {
      const s = await L.st(page);
      if (s.bubble) lines.add(s.bubble);
      if (s.screen === 'over') break;
      if (s.phase === 'await' && await page.evaluate(() => window.__game._legalNow())) { await L.clickPit(page, kid(s.counts)); }
      else await page.waitForTimeout(8);
    }
    const s = await L.st(page);
    const r = s.result; if (r.winner === 0) w++; else if (r.winner === 1) l++; else t++;
    if (r.winner === 0 && !shotWin) { shotWin = true; await page.waitForTimeout(100); await page.screenshot({ path: 'shots/phone-7a-win-card.png' }); }
    if (r.winner === 1 && !shotLose) { shotLose = true; await page.waitForTimeout(100); await page.screenshot({ path: 'shots/phone-7b-lose-card.png' }); }
    await page.waitForTimeout(250);
  }
  console.log(`browser games: ${N}  kid wins ${w} (${(100 * w / N).toFixed(0)}%), ties ${t}, losses ${l}`);
  console.log('lines seen:', [...lines]);
  console.log('errors', errors);
  await browser.close();
})();
