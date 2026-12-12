import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path'; import fs from 'fs';
const bot = fs.readFileSync(path.resolve('test/bot.js'), 'utf8');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + path.resolve('searchlight.html')); await p.waitForTimeout(200);
const stretch = +(process.argv[2] || 1), n = +(process.argv[3] || 30);
const out = [];
for (let i = 0; i < n; i++) {
  await p.reload(); await p.addScriptTag({ content: bot });
  const rr = (a) => a[0] + Math.random() * (a[1] - a[0]); const kid = { rt: rr([0.35,0.65]), blunder: rr([0.05,0.2]), look: rr([0.4,1.0]), err: rr([-0.05,0.3]), margin: rr([0,10]), patience: rr([2.5,6]), singProb: rr([0.3,0.9]), pnoise: rr([5,35]), seed: 7 + i, startAt: stretch - 1 };
  const r = await p.evaluate((k) => { const r = window.__runBot(k, 120); r.log = window.__catchLog; return r; }, kid);
  out.push(r);
}
const cl = out.flatMap((r) => (r.log || []).filter((l) => l[0] === stretch - 1));
console.log('stretch', stretch, 'clean crossings', out.filter((r) => r.perStretch[stretch - 1] === 0).length + '/' + n, 'catches per run', (cl.length / n).toFixed(2));
console.log(cl.slice(0, 25).map((l) => l.join(',')).join('  |  '));
await b.close();
