const L = require('./lib');
(async () => {
  for (const [w, h, tag] of [[390, 844, 'phone'], [1024, 768, 'ipad']]) {
    const { browser, page, errors } = await L.open(w, h, { dpr: 2 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `shots/${tag}-1-menu.png` });
    await L.clickBtn(page, 'VS MOPS');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `shots/${tag}-2-dealing.png` });
    await L.waitPhase(page, 'await');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `shots/${tag}-3-your-turn.png` });
    // slow sow shot
    await L.clickPit(page, 2);
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `shots/${tag}-4-sowing.png` });
    console.log(tag, errors, JSON.stringify(await L.st(page)));
    await browser.close();
  }
})();
