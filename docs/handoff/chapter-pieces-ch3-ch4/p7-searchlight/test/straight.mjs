// a kid who just walks straight to the gate without ever hiding: how often does that work? node test/straight.mjs
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + path.resolve('searchlight.html')); await p.waitForTimeout(200);
const r = await p.evaluate(() => {
  const g = document.getElementById('game').__sl, S = g._S; g._pause(); const res = {};
  for (let st = 0; st < 3; st++) {
    let ok = 0, n = 0; const lt0s = st === 0 ? Array.from({ length: 40 }, (_, i) => i * 0.5) : [0];
    for (const lt0 of lt0s) {
      g._load(st); g._setLt(lt0); const e = LOT[st].exit; g._walkTo(e.x + e.w / 2, e.y + e.h - 6);
      let t = 0; while (t < 30 && S.state === 'play') { g._step(1 / 30); t += 1 / 30; }
      n++; if (S.state === 'clear' || S.state === 'won') ok++;
    }
    res[st] = [ok, n];
  }
  return res;
});
console.log('straight walkers that made it (of tries):', JSON.stringify(r));
await b.close();
