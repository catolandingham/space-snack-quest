// Screenshots for THE END: node test/shots.mjs  -> shots/
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
const FILE = 'file://' + new URL('../theend.html', import.meta.url).pathname;
const OUT = new URL('../shots/', import.meta.url).pathname;
const b = await chromium.launch();
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'sideways']]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true });
  p.on('pageerror', e => console.log('ERR', String(e)));
  await p.goto(FILE); await p.waitForTimeout(400);
  await p.evaluate(() => __te.manual(true));
  let n = 0; const shot = async (name) => { await p.evaluate(() => __te.step(0, 1)); await p.screenshot({ path: OUT + `${tag}-${String(++n).padStart(2, '0')}-${name}.png` }); };
  const adv = (s) => p.evaluate((s) => __te.fast(1 / 60, Math.round(s * 60)), s);
  await adv(2.4); await shot('pic1-sing');
  await p.evaluate(() => { __te.stageTap(200, 380); }); await adv(0.4); await shot('pic1-tapped');
  await p.evaluate(() => __te.click('next')); await adv(3.3); await shot('pic2-mops-slip');
  await adv(2.5); await shot('pic2-after');
  await p.evaluate(() => __te.click('next')); await adv(1.5); await p.evaluate(() => { __te.stageTap(200, 160); __te.stageTap(120, 120); __te.stageTap(280, 200); }); await adv(0.4); await shot('pic3-menu');
  await p.evaluate(() => __te.click('next')); await adv(3.2); await shot('pic4-ship-landing');
  await adv(5.2); await shot('pic4-pretzels');
  await p.evaluate(() => __te.click('next')); await adv(5.5); await shot('pic5-note-rises');
  await adv(3.4); await shot('pic5-star');
  await p.evaluate(() => __te.click('next')); await adv(1); await shot('the-end');
  await p.evaluate(() => __te.click('credits')); await adv(3); await shot('credits-start');
  await adv(14); await shot('credits-cast');
  await adv(25); await shot('credits-later');
  await p.evaluate(() => { __te.fast(1 / 60, 60 * 200); }); await adv(1); await shot('credits-end-card');
  await p.close();
}
await b.close();
