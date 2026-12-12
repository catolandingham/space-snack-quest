// quick look: start, then a few moves, screenshots to shots/peek-*.png
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const file = 'file://' + path.resolve('morris.html');
const b = await chromium.launch(); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]) {
  const p = await b.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 }); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(file); await sleep(300);
  await p.screenshot({ path: `shots/peek-${tag}-start.png` });
  await p.evaluate(() => document.getElementById('game').__mm._newGame('mops', 1)); await sleep(300);
  await p.screenshot({ path: `shots/peek-${tag}-place.png` });
  for (let k = 0; k < 6; k++) {
    await p.waitForFunction(() => document.getElementById('game').__mm._human(), null, { timeout: 8000 });
    const c = await p.evaluate(() => { const g = document.getElementById('game').__mm, b = g._S.st.b; const e = [0, 1, 2, 9, 21, 3, 4, 5].find(i => !b[i]); return g._pt(e); });
    await p.touchscreen.tap(c.x, c.y); await sleep(100);
  }
  await sleep(900);
  await p.screenshot({ path: `shots/peek-${tag}-mid.png` });
  console.log(tag, errs, await p.evaluate(() => { const S = document.getElementById('game').__mm._S; return { st: S.st, taking: S.taking, turn: S.turn }; }));
  await p.close();
}
await b.close();
