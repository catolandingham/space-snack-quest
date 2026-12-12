import { chromium } from 'playwright';
import path from 'path';
const file = 'file://' + path.resolve('backgammon.html');
const b = await chromium.launch();
for (const [w, h, tag] of [[390, 844, 'phone'], [1024, 768, 'ipad']]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(file); await p.waitForTimeout(400);
  await p.screenshot({ path: `/tmp/bg-${tag}-start.png` });
  await p.evaluate(() => document.getElementById('game').__bg._newGame('mops', 1));
  await p.waitForTimeout(300);
  await p.screenshot({ path: `/tmp/bg-${tag}-roll.png` });
  await p.evaluate(() => document.getElementById('game').__bg._forceRoll(3, 1));
  let c = await p.evaluate(() => document.getElementById('game').__bg._spot('dice'));
  await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(800);
  c = await p.evaluate(() => document.getElementById('game').__bg._spot('p8'));
  await p.touchscreen.tap(c.x, c.y); await p.waitForTimeout(200);
  await p.screenshot({ path: `/tmp/bg-${tag}-sel.png` });
  console.log(tag, errs);
}
await b.close();
