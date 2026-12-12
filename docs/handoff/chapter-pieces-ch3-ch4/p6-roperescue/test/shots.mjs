// Pictures of every state, phone (390x844), iPad (1024x768) and phone sideways (844x390), plus contact sheets.
//   node test/shots.mjs  -> shots/<size>-NN-name.png, shots/contact-sheet-*.png
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const D = new URL('../shots/', import.meta.url).pathname; fs.mkdirSync(D, { recursive: true });
for (const f of fs.readdirSync(D)) if (/^(phone|ipad|sideways)-\d\d|^sheet-|^contact-sheet/.test(f)) fs.unlinkSync(D + f);
const FILE = 'file://' + new URL('../roperescue.html', import.meta.url).pathname;
const b = await chromium.launch();
const sizes = [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'sideways']];
const made = {};
for (const [vp, tag] of sizes) {
  made[tag] = [];
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true }); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => { window.SSQ_SEED = 21; });
  await p.goto(FILE); await p.waitForTimeout(300);
  let n = 0; const shot = async (name) => { await p.evaluate(() => __rr.step(1/60, 1)); const f = `${tag}-${String(++n).padStart(2, '0')}-${name}.png`; await p.screenshot({ path: D + f }); made[tag].push([f, name]); };
  await p.evaluate(() => __rr.manual(true));
  await shot('start');
  await p.evaluate(() => { window.__cr = TUNING.mops.catchRadius; TUNING.mops.catchRadius = 1; __rr.click('go'); __rr.step(1/60, 30); });
  await shot('standing-hint');
  await p.evaluate(() => { __rr.leap(1); __rr.step(1/60, 30); });
  await shot('bounding-up');
  await p.evaluate(() => { __rr.step(1/60, 90); });
  await shot('on-the-rope-coach');
  // finger: hold toward Mops
  const fp = await p.evaluate(() => { const S = __rr.S; return __rr.toScreen(S.mops.x, S.mops.y); });
  await p.mouse.move(fp.x, fp.y); await p.mouse.down();
  await p.evaluate(() => __rr.step(1/60, 150));
  await shot('finger-swinging');
  await p.evaluate(() => { for (let i = 0; i < 60 * 12; i++) { const S = __rr.S; const fp = __rr.U.finger; if (fp) { fp.fx = S.mops.x; fp.fy = S.mops.y; } __rr.step(1/60); } });
  await shot('climbing-higher');
  await p.mouse.up();
  await p.evaluate(() => { const S = __rr.S, m = S.mops; for (let i = 0; i < 90; i++) { if (S.sq.mode !== 'rope') break; __rr.step(1/60); } });
  await shot('mops-sees-hearts');
  // a free float with the dotted path
  await p.evaluate(() => { const c = __rr.core, q = __rr.S.sq; if (q.mode !== 'rope') return; q.om = q.om > 0 ? Math.max(q.om, 1.0) : Math.min(q.om, -1.0); __rr.step(1/60, 20); __rr.letGo(); __rr.step(1/60, 14); });
  await shot('floating-with-dots');
  await p.evaluate(() => { __rr.restart(); const q = __rr.S.sq; q.mode = 'fly'; q.x = 300; q.y = 300; q.vx = 20; q.vy = 0; __rr.step(1/60, 70); });
  await shot('landing-dust');
  // the catch and the win
  await p.evaluate(() => { TUNING.mops.catchRadius = window.__cr; __rr.restart(); });
  await p.evaluate(() => { __rr.autoplay('careful'); const S = __rr.S; for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) { __rr.step(1/60); if (S.stats.flyCatch) break; } });
  await p.evaluate(() => { const S = __rr.S; for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) __rr.step(1/60); __rr.stopAuto(); __rr.step(1/60, 6); });
  await shot('caught');
  await p.evaluate(() => __rr.step(1/60, 150));
  await shot('win-scene-lines');
  await p.evaluate(() => { for (let i = 0; i < 600 && !__rr.U.card; i++) __rr.step(1/60); __rr.step(1/60, 4); });
  await shot('win-card');
  // a loss: do nothing
  await p.evaluate(() => { __rr.restart(); const S = __rr.S; for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) { __rr.step(1/60); if (S.limit - S.t < 3) break; } });
  await shot('mops-nearly-gone');
  await p.evaluate(() => { const S = __rr.S; for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) __rr.step(1/60); __rr.step(1/60, 40); });
  await shot('mops-floats-off');
  await p.evaluate(() => { for (let i = 0; i < 400 && !__rr.U.card; i++) __rr.step(1/60); __rr.step(1/60, 4); });
  await shot('lose-card');
  console.log(tag, 'errors:', errs.length ? errs : 'none', 'smallest text px', await p.evaluate(() => __rr.U.textMin));
  await p.close();
}
for (const tag of ['phone', 'ipad', 'sideways']) {
  const list = made[tag]; const vp = sizes.find(s => s[1] === tag)[0];
  const cols = tag === 'phone' ? 7 : 4, cw = tag === 'phone' ? 230 : 380, chh = Math.round(cw * vp.height / vp.width);
  const rows = Math.ceil(list.length / cols);
  const html = `<html><body style="margin:0;background:#e2e5ed;font:600 14px system-ui"><div style="display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:10px;padding:10px">` +
    list.map(([f, nm]) => `<div><img src="${D + f}" style="width:${cw}px;height:${chh}px;display:block;border:1px solid #889"><div style="padding:3px 0">${nm}</div></div>`).join('') + '</div></body></html>';
  fs.writeFileSync(D + `sheet-${tag}.html`, html);
  const p = await b.newPage({ viewport: { width: cols * (cw + 10) + 10, height: rows * (chh + 34) + 20 } });
  await p.goto('file://' + D + `sheet-${tag}.html`); await p.waitForTimeout(500);
  await p.screenshot({ path: D + `contact-sheet-${tag}.png`, fullPage: true }); await p.close();
}
await b.close();
