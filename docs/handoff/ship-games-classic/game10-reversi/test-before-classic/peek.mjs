import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const file = 'file://' + path.resolve('reversi.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]) {
  const page = await browser.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.log('ERR', e)); page.on('console', m => m.type() === 'error' && console.log('CERR', m.text()));
  await page.goto(file); await sleep(300);
  await page.screenshot({ path: `/tmp/rv-${tag}-start.png` });
  const G = fn => page.evaluate(new Function('return (' + fn + ')(document.getElementById("game").__rv)'));
  const b = await G(g => g._S.buttons.find(b => b.id === 'mode-mops')); await page.touchscreen.tap(b.x + b.w / 2, b.y + b.h / 2); await sleep(300);
  await page.screenshot({ path: `/tmp/rv-${tag}-play0.png` });
  for (let i = 0; i < 6; i++) {
    for (let w = 0; w < 100; w++) { const ok = await G(g => g._S.screen === 'play' && !g._S.busy && !g._S.anims.length && g._S.turn === 1); if (ok) break; await sleep(50); }
    const c = await G(g => { const m = g._S.legal[0]; return g._cell(m.k); }); await page.touchscreen.tap(c.x, c.y); await sleep(200);
    if (i === 3) await page.screenshot({ path: `/tmp/rv-${tag}-flip.png` });
  }
  await sleep(2500); await page.screenshot({ path: `/tmp/rv-${tag}-play6.png` });
  await page.close();
}
await browser.close();
