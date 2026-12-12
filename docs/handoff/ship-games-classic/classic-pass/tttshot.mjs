// screenshots of tic-tac-toe, driving it by its own hit areas.  node tttshot.mjs <html> <outprefix> <steps.json>
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const [file, out, stepsArg] = process.argv.slice(2);
const steps = JSON.parse(fs.existsSync(stepsArg) ? fs.readFileSync(stepsArg, 'utf8') : stepsArg);
const sizes = (process.env.SIZES || '390x844,1024x768,844x390').split(',');
const b = await chromium.launch();
for (const sz of sizes) {
  const [w, h] = sz.split('x').map(Number);
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + file); await p.waitForTimeout(400);
  for (const [kind, arg] of steps) {
    if (kind === 'wait') await p.waitForTimeout(arg);
    else if (kind === 'eval') await p.evaluate(arg => new Function('d', 'return (' + arg + ')(d)')(window.__game.debug()), arg);
    else if (kind === 'tap') {
      const bt = await p.evaluate(arg => window.__game.debug().hits.find(x => x.id === arg), arg);
      if (!bt) { console.log(sz, 'no hit', arg, await p.evaluate(() => window.__game.debug().hits.map(x => x.id).join(','))); continue; }
      await p.touchscreen.tap(bt.x + bt.w / 2, bt.y + bt.h / 2); await p.waitForTimeout(60);
    } else if (kind === 'shot') await p.screenshot({ path: `${out}-${arg}-${sz}.png` });
  }
  console.log(sz, 'errors', errs);
  await p.close();
}
await b.close();
