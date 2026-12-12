// quick look: node test/peek.mjs -> pictures in shots/peek
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const D = new URL('../shots/peek/', import.meta.url).pathname; fs.mkdirSync(D, { recursive: true });
const b = await chromium.launch();
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'side']]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true }); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => { window.SSQ_SEED = 5; });
  await p.goto('file://' + new URL('../roperescue.html', import.meta.url).pathname); await p.waitForTimeout(400);
  await p.screenshot({ path: `${D}/${tag}-1intro.png` });
  await p.evaluate(() => { __rr.manual(true); __rr.click('go'); __rr.step(1/60, 20); });
  await p.screenshot({ path: `${D}/${tag}-2ground.png` });
  await p.evaluate(() => { __rr.leap(1); __rr.step(1/60, 90); });
  await p.screenshot({ path: `${D}/${tag}-3rope.png` });
  await p.evaluate(() => { __rr.autoplay('careful'); __rr.step(1/60, 60 * 3); });
  await p.screenshot({ path: `${D}/${tag}-4mid.png` });
  await p.evaluate(() => { for (let i = 0; i < 60 * 80 && !(__rr.U.card); i++) __rr.step(1/60); });
  await p.screenshot({ path: `${D}/${tag}-5end.png` });
  console.log(tag, errs, await p.evaluate(() => [__rr.S.phase, __rr.S.endReason, __rr.U.textMin]));
  await p.close();
}
await b.close();
