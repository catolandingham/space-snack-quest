// quick look: node test/peek.mjs -> scratch pictures in /tmp/yacht-peek
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const D = '/tmp/yacht-peek'; fs.mkdirSync(D, { recursive: true });
const b = await chromium.launch();
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true }); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => { window.SSQ_SEED = 7; });
  await p.goto('file:///workspace/ship-trip/game12-yacht/yacht.html'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${D}/${tag}-start.png` });
  const tap = async id => { const r = await p.evaluate(id => document.getElementById('game').__ya._S.buttons.find(b => b.id === id), id); if (!r) throw new Error('no ' + id); await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(60); };
  await tap('mode-mops'); await p.waitForTimeout(300); await p.screenshot({ path: `${D}/${tag}-turn.png` });
  await tap('roll'); await p.waitForTimeout(250); await p.screenshot({ path: `${D}/${tag}-rolling.png` });
  await p.waitForTimeout(700); await tap('die-0'); await tap('die-1'); await p.waitForTimeout(200); await p.screenshot({ path: `${D}/${tag}-held.png` });
  await tap('roll'); await p.waitForTimeout(900); await tap('roll'); await p.waitForTimeout(900); await p.screenshot({ path: `${D}/${tag}-norolls.png` });
  await tap('cat-choice'); await p.waitForTimeout(2500); await p.screenshot({ path: `${D}/${tag}-mops.png` });
  console.log(tag, errs);
  await p.close();
}
await b.close();
