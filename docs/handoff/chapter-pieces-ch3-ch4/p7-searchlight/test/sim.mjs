// The pretend players: many runs with kids of mixed skill. node test/sim.mjs [runs] [startAt]
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path'; import fs from 'fs';
const runs = +(process.argv[2] || 200), startAt = +(process.argv[3] || 0);
const bot = fs.readFileSync(path.resolve('test/bot.js'), 'utf8');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + path.resolve('searchlight.html')); await p.waitForTimeout(200);
const K = { rt: [0.4, 0.8], blunder: [0.08, 0.3], look: [0.3, 0.8], err: [-0.05, 0.35], margin: [0, 8], patience: [2, 5], singProb: [0.3, 0.9], pnoise: [15, 55] };
const res = [];
for (let i = 0; i < runs; i++) {
  const r = (a) => a[0] + Math.random() * (a[1] - a[0]);
  const kid = { rt: r(K.rt), blunder: r(K.blunder), look: r(K.look), err: r(K.err), margin: r(K.margin), patience: r(K.patience), singProb: r(K.singProb), pnoise: r(K.pnoise), seed: 1 + Math.floor(Math.random() * 1e6), secBlunder: +(process.env.SECB || 0.2), startAt };
  await p.reload(); await p.addScriptTag({ content: bot });
  res.push(Object.assign({ kid }, await p.evaluate((k) => window.__runBot(k, 400), kid)));
}
const fin = res.filter((r) => r.won), avg = (f) => (res.reduce((a, r) => a + f(r), 0) / res.length).toFixed(2);
const le2 = res.filter((r) => r.won && r.setbacks <= 2).length, none = res.filter((r) => r.won && r.setbacks === 0).length;
const out = [`runs ${runs}  cleared ${(100 * fin.length / runs).toFixed(1)}%  (no lose state any more: a lockup or the clock restarts the stretch)`,
  `WIN-RATE PROXY: cleared with 2 setbacks (lockups or clock) or fewer (the old three-chance rule) ${(100 * le2 / runs).toFixed(1)}%   no setback at all ${(100 * none / runs).toFixed(1)}%`,
  `avg setbacks ${avg((r) => r.setbacks)}  avg lockups ${avg((r) => r.catches)}  per stretch ${[0, 1, 2].map((k) => avg((r) => r.perStretch[k])).join(' / ')}`,
  `avg time (cleared) ${(fin.reduce((a, r) => a + r.time, 0) / Math.max(1, fin.length)).toFixed(1)}s  timeouts ${res.filter((r) => !r.won).length}`,
  `sightings by: light ${res.reduce((a, r) => a + r.by.light, 0)} bot ${res.reduce((a, r) => a + r.by.bot, 0)} bump ${res.reduce((a, r) => a + r.by.bump, 0)} clock ${res.reduce((a, r) => a + (r.by.time || 0), 0)}`];
console.log(out.join('\n'));
if (!startAt) fs.writeFileSync('test/sim-results.txt', out.join('\n') + '\n');
await b.close();
