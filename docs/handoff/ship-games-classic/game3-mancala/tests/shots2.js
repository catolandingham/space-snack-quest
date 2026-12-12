const L = require('./lib');
const C = L.loadCore();
(async () => {
  for (const [w, h, tag] of [[390, 844, 'phone'], [1024, 768, 'ipad']]) {
    const { browser, page, errors } = await L.open(w, h, { manual: true, dpr: 2 });
    await page.evaluate(() => { TUNING.timeScale = 0.35; });
    await L.clickBtn(page, '2 PLAYERS');
    await L.waitPhase(page, 'await');
    const got = {};
    const t0 = Date.now();
    let nShots = 0;
    while (Date.now() - t0 < 150000 && Object.keys(got).length < 4) {
      const s = await L.st(page);
      const popTxt = await page.evaluate(() => window.__game._g.pops.map(p => p.text).join());
      if (popTxt.includes('AGAIN') && !got.again) { await page.waitForTimeout(150); await page.screenshot({ path: `shots/${tag}-5a-extra-turn.png` }); got.again = 1; }
      if (popTxt.includes('SNATCH') && !got.cap) { await page.waitForTimeout(200); await page.screenshot({ path: `shots/${tag}-5b-capture.png` }); got.cap = 1; }
      if (s.turn === 1 && s.phase === 'await' && !got.mopsTurn) { await page.waitForTimeout(300); await page.screenshot({ path: `shots/${tag}-5c-two-player-mops-turn.png` }); got.mopsTurn = 1; }
      if (s.screen === 'over') { await page.waitForTimeout(500); await page.screenshot({ path: `shots/${tag}-6b-end-card-2p.png` }); got.end = 1; break; }
      if (s.phase === 'await' && await page.evaluate(() => window.__game._legalNow())) {
        const mv = C.legalMoves(s.counts, s.turn); let pick = mv[Math.floor(Math.random() * mv.length)];
        for (const m of mv) { const r = C.playMove(s.counts, s.turn, m); if (r.extra || r.capture) { pick = m; break; } }
        await L.clickPit(page, pick);
      } else await page.waitForTimeout(25);
    }
    console.log(tag, got, errors);
    await browser.close();
  }
})();
