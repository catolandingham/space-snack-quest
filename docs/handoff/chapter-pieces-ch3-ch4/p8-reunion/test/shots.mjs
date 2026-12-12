// Screenshots for Reunion Dance: node test/shots.mjs  -> shots/
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
const FILE = 'file://' + new URL('../reunion.html', import.meta.url).pathname;
const OUT = new URL('../shots/', import.meta.url).pathname;
const b = await chromium.launch();
const sets = [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'sideways']];
for (const [vp, tag] of sets) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true });
  p.on('pageerror', e => console.log('ERR', String(e)));
  await p.addInitScript(() => { window.SSQ_SEED = 5; });
  await p.goto(FILE); await p.waitForTimeout(300);
  await p.evaluate(() => __rd.manual(true));
  let n = 0; const shot = async (name) => { await p.evaluate(() => __rd.step(0, 1)); await p.screenshot({ path: OUT + `${tag}-${String(++n).padStart(2, '0')}-${name}.png` }); };
  const step = (s) => p.evaluate((s) => { for (let i = 0; i < Math.round(s * 60); i++) __rd.step(1 / 60); }, s);
  await step(0.3); await shot('intro');
  await p.evaluate(() => __rd.click('go')); await step(1.0); await shot('countin');
  // run to the first call
  await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[0].steps[1].callAt + 0.2) __rd.step(1 / 60); }); await shot('watch-guide');
  await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[0].ansStart + 0.05) __rd.step(1 / 60); }); await shot('your-turn');
  await p.evaluate(() => { const S = __rd.S, r = S.rounds[0]; for (const st of r.steps) { while (S.t < st.at - 0.01) __rd.step(1 / 60); __rd.tap(st.move, st.at); __rd.step(1 / 60); } }); await step(0.12); await shot('hits');
  await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[1].ansStart + 0.6) __rd.step(1 / 60); __rd.tap('spin'); __rd.step(1 / 60); }); await shot('miss-wrong');
  await p.evaluate(() => { __rd.autoplay('sharp'); const S = __rd.S; for (let i = 0; i < 60 * 80 && S.phase === 'play'; i++) __rd.step(1 / 60); __rd.step(1 / 60, 3); }); await shot('between');
  await p.evaluate(() => __rd.click('next')); await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[0].steps[2].callAt + 0.2) __rd.step(1 / 60); }); await shot('dance2-call');
  await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[0].ansStart + 0.2) __rd.step(1 / 60); }); await shot('dance2-turn');
  // dance 3 and 4
  for (let d = 2; d < 4; d++) {
    await p.evaluate(() => { const S = __rd.S; for (let i = 0; i < 60 * 80 && S.phase === 'play'; i++) __rd.step(1 / 60); if (S.phase === 'between') __rd.click('next'); });
    await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[0].steps[2].callAt + 0.15) __rd.step(1 / 60); }); await shot('dance' + (d + 1) + '-call');
    await p.evaluate(() => { const S = __rd.S; while (S.t < S.rounds[0].ansStart + 0.1 + S.rounds[0].bar / 2) __rd.step(1 / 60); }); await shot('dance' + (d + 1) + '-turn');
  }
  await p.evaluate(() => { const S = __rd.S; for (let i = 0; i < 60 * 80 && S.phase === 'play'; i++) __rd.step(1 / 60); __rd.step(1 / 60, 150); }); await shot('win-scene');
  await p.evaluate(() => { __rd.step(1 / 60, 200); }); await shot('win-card');
  // a flop
  await p.evaluate(() => { __rd.click('again'); __rd.stopAuto(); __rd.autoplay('idle'); const S = __rd.S; for (let i = 0; i < 60 * 80 && S.phase === 'play'; i++) __rd.step(1 / 60); __rd.step(1 / 60, 120); }); await shot('lose-card');
  await p.close();
}
await b.close();
