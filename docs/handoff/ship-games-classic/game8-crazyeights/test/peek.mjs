// quick look: node test/peek.mjs  -> /tmp/ce-*.png
import { chromium } from 'playwright';
import path from 'path';
const file = 'file://' + path.resolve('crazyeights.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch();
for (const [tag, vp] of [['phone', { width: 390, height: 844 }], ['ipad', { width: 1024, height: 768 }]]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
  p.on('pageerror', e => console.log('ERR', String(e))); p.on('console', m => { if (m.type() === 'error') console.log('CERR', m.text()); });
  await p.goto(file); await sleep(500);
  await p.screenshot({ path: `/tmp/ce-${tag}-start.png` });
  await p.evaluate(() => document.getElementById('game').__ce._newGame('mops', 's'));
  await sleep(2600);
  await p.screenshot({ path: `/tmp/ce-${tag}-hand.png` });
  await p.evaluate(() => document.getElementById('game').__ce._setup({ mode: 'mops', s: [['donut',3],['cookie',5],['icepop',9],['pickle',2],['donut',8],['cookie',1],['icepop',4],['pickle',7],['donut',10],['cookie',6],['icepop',2],['pickle',4],['donut',1],['cookie',9],['icepop',7],['pickle',10]], m: [['donut',2],['cookie',3],['pickle',5]], top: ['cookie', 4] }));
  await sleep(400);
  await p.screenshot({ path: `/tmp/ce-${tag}-big.png` });
  await b.contexts(); await p.close();
}
await b.close();
