// Pictures of every state, phone (390x844), iPad (1024x768) and phone sideways (844x390), plus contact sheets.
//   node test/shots.mjs  -> shots/<size>-NN-name.png, shots/contact-sheet-phone.png, -ipad.png, -sideways.png
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const D = new URL('../shots/', import.meta.url).pathname; fs.mkdirSync(D, { recursive: true });
const FILE = 'file://' + new URL('../zipriddles.html', import.meta.url).pathname;
const b = await chromium.launch();
const sizes = [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'sideways']];
const made = {};
for (const [vp, tag] of sizes) {
  made[tag] = [];
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true }); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  // a fixed deck so every state shows the same riddles: the echo, then a few
  await p.addInitScript(() => { window.SSQ_SEED = 21; window.SSQ_DECK = [0, 8, 18, 30, 40, 55, 60, 70, 3, 5, 9, 12, 14, 16, 20, 22]; });
  await p.goto(FILE); await p.waitForTimeout(300);
  let n = 0; const shot = async (name) => { const f = `${tag}-${String(++n).padStart(2, '0')}-${name}.png`; await p.screenshot({ path: D + f }); made[tag].push([f, name]); };
  const ev = (code) => p.evaluate(code);
  await ev(() => __zr.manual(true));
  await ev(() => __zr.step(1 / 60, 20)); await shot('zip-sees-squatch');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 20); }); await shot('mops-answers');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 20); }); await shot('zip-deal');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 20); }); await shot('zip-warns-loud');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 20); }); await shot('echo-zip-teases-himself');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 120); }); await shot('echo-riddle');
  await ev(() => { __zr.pick(__zr.S.choices.findIndex(c => c.ok)); __zr.step(1 / 60, 30); }); await shot('echo-right');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 60); }); await shot('riddle-2');
  await ev(() => { __zr.click('type'); const w = zrNorm(__zr.S.cur.a); for (const c of w.slice(0, 3)) __zr.core.typeKey(c); __zr.step(1 / 60, 5); }); await shot('typing');
  await ev(() => { for (const c of zrNorm(__zr.S.cur.a).slice(3)) __zr.core.typeKey(c); __zr.submit(); __zr.step(1 / 60, 30); }); await shot('typed-right-double');
  await ev(() => { __zr.next(); __zr.pick(__zr.S.choices.findIndex(c => !c.ok)); __zr.step(1 / 60, 60); }); await shot('wrong-strike-1');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 60 * 14); }); await shot('clock-low');
  await ev(() => { __zr.step(1 / 60, 60 * 8); __zr.step(1 / 60, 60); }); await shot('clock-ran-out-strike-2');
  await ev(() => { __zr.next(); __zr.pick(__zr.S.choices.findIndex(c => !c.ok)); __zr.step(1 / 60, 8); }); await shot('found-by-the-rover');
  await ev(() => { __zr.next(); __zr.step(1 / 60, 20); }); await shot('lose-card');
  await ev(() => { __zr.click('again'); __zr.stopAuto(); __zr.autoplay('sharp'); for (let i = 0; i < 60 * 600 && !__zr.U.card; i++) __zr.step(1 / 30); __zr.stopAuto(); __zr.step(1 / 60, 20); }); await shot('win-card');
  console.log(tag, 'errors:', errs.length ? errs : 'none', 'smallest text px', await p.evaluate(() => __zr.U.textMin));
  await p.close();
}
for (const tag of ['phone', 'ipad', 'sideways']) {
  const list = made[tag]; const vp = sizes.find(s => s[1] === tag)[0];
  const cols = tag === 'phone' ? 6 : 4, cw = tag === 'phone' ? 260 : tag === 'ipad' ? 380 : 440, chh = Math.round(cw * vp.height / vp.width);
  const rows = Math.ceil(list.length / cols);
  const html = `<html><body style="margin:0;background:#e2e5ed;font:600 14px system-ui"><div style="display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:10px;padding:10px">` +
    list.map(([f, n]) => `<div><img src="${D + f}" style="width:${cw}px;height:${chh}px;display:block;border:1px solid #889"><div style="padding:3px 0">${n}</div></div>`).join('') + '</div></body></html>';
  fs.writeFileSync(D + `sheet-${tag}.html`, html);
  const p = await b.newPage({ viewport: { width: cols * (cw + 10) + 10, height: rows * (chh + 34) + 20 } });
  await p.goto('file://' + D + `sheet-${tag}.html`); await p.waitForTimeout(500);
  await p.screenshot({ path: D + `contact-sheet-${tag}.png`, fullPage: true }); await p.close();
}
await b.close();
