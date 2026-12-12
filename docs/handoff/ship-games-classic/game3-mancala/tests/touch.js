const L = require('./lib');
(async () => {
  // real touch taps on a phone-sized screen, standalone (auto-start) page
  const { chromium } = require('/workspace/ref/rec/node_modules/playwright');
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errs = []; page.on('console', m => m.type() === 'error' && errs.push(m.text())); page.on('pageerror', e => errs.push(e.message));
  await page.goto(L.URL); await page.waitForFunction(() => window.__game); await page.waitForTimeout(400);
  await page.evaluate(() => { TUNING.timeScale = 0.1; });
  let l = await L.lay(page); let b = l.buttons.find(b => b.label === 'VS MOPS');
  await page.touchscreen.tap(b.x + b.w / 2, b.y + b.h / 2);
  await L.waitPhase(page, 'await');
  l = await L.lay(page); const r = l.R[3];
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await page.waitForFunction(() => window.__game._g.stats.moves >= 1);
  console.log('touch tap moved a pit: ok');
  // skip by touch -> standalone card appears
  l = await L.lay(page); await page.touchscreen.tap(l.skip.x + 20, l.skip.y + 20);
  await page.waitForSelector('#standalone-card'); console.log('standalone card text:', (await page.textContent('#standalone-card')).replace(/\s+/g, ' '));
  await page.click('#standalone-card button'); await page.waitForFunction(() => !document.getElementById('standalone-card')); await page.waitForTimeout(300);
  l = await L.lay(page); console.log('restart ok, buttons', l.buttons.map(b => b.label)); console.log('errors', errs);
  await browser.close();
})();
