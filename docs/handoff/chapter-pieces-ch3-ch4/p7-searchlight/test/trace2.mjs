import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + path.resolve('searchlight.html')); await p.waitForTimeout(200);
const r = await p.evaluate(() => {
  const g = document.getElementById('game').__sl, S = g._S; g._pause(); g._start(); S.stretch = 0; S.state = 'clear'; S.clearT = 0; S.loadedNext = false; while (S.state !== 'play') g._step(1/30);
  const out = [];
  for (let t = 0; t <= 2.0; t += 0.25) { const c = g._lightPos(0, t); out.push([t, Math.round(c.x), Math.round(c.y), g._inPool(0, c, 227, 560, 4)]); }
  return { stretch: S.stretch, lt: S.lt, out, pos: [S.sq.x, S.sq.y] };
});
console.log(JSON.stringify(r));
await b.close();
