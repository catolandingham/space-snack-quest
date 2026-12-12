import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const file = 'file://' + path.resolve('hidesnacks.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch();
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]) {
  const p = await b.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(file); await sleep(400);
  await p.screenshot({ path: `/tmp/hs-${tag}-start.png` });
  const G = (fn) => p.evaluate(fn);
  const bt = async id => { const r = await p.evaluate(id => document.getElementById('game').__hs._S.buttons.find(b => b.id === id), id); await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await sleep(80); };
  await bt('mode-mops'); await sleep(200);
  const c = await p.evaluate(() => { const g = document.getElementById('game').__hs; const cr = g._S.layouts[1][0]; return g._cell('big', cr.r * 8 + cr.c); });
  await p.touchscreen.tap(c.x, c.y); await sleep(200);
  await p.screenshot({ path: `/tmp/hs-${tag}-place.png` });
  await bt('ready'); await sleep(300);
  for (let i = 0; i < 6; i++) {
    const k = await p.evaluate(() => { const g = document.getElementById('game').__hs, b = g._S.boards[-1]; const ks = []; for (let k = 0; k < 64; k++) if (!b.shot[k]) ks.push(k); const hit = ks.find(k => b.owner[k] >= 0); return i => 0, (Math.random() < 0.5 ? hit : ks[Math.floor(Math.random() * ks.length)]); });
    const xy = await p.evaluate(k => document.getElementById('game').__hs._cell('big', k), k);
    await p.touchscreen.tap(xy.x, xy.y); await sleep(2400);
  }
  await p.screenshot({ path: `/tmp/hs-${tag}-play.png` });
  console.log(tag, errs);
  await p.close();
}
await b.close();
