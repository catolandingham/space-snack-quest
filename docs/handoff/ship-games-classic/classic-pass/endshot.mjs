// quick look: open a game at a size, force an end card via a hook, screenshot. usage: node endshot.mjs file.html W H out.png "js to run"
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
const [file, w, h, out, js] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', e => errs.push(String(e)));
await p.goto('file://' + file); await p.waitForTimeout(400);
if (js) { await p.evaluate(js); }
await p.waitForTimeout(+(process.env.WAIT || 1500));
await p.screenshot({ path: out }); console.log('errors', errs); await b.close();
