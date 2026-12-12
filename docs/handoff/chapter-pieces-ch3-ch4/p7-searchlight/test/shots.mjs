// screenshots of every moment, phone (390x844), iPad sideways (1024x768) and phone sideways (844x390): node test/shots.mjs [only-tag]
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch();
const G = (p, f) => p.evaluate(`(() => { const g = document.getElementById('game').__sl, S = g._S; ${f} })()`);
const toStretch = (n) => `g._pause(); g._start(); if (${n} > 0) { S.stretch = ${n} - 1; S.state = 'clear'; S.clearT = 0; S.loadedNext = false; while (S.state !== 'play') g._step(1/30); } S.mopsLeaveT = 99;`;
const run = (sec) => `for (let i = 0; i < ${Math.round(sec * 30)}; i++) g._step(1/30);`;
const moments = {
  '01-intro': ``,
  '02-intro2': `g._pause(); S.introStep = 1; g._draw();`,
  '03-play1': `${toStretch(0)} S.lt = 2.0; S.sq.x = 160; S.sq.y = 560; S.sq.walking = true; g._draw();`,
  '04-hidden': `${toStretch(0)} S.lt = 2.4; S.sq.x = 322; S.sq.y = 340; g._goHide(3); ${run(0.6)} S.lt = 0.6; g._draw();`,
  '05-hop': `${toStretch(0)} S.sq.x = 322; S.sq.y = 340; g._goHide(3); ${run(0.12)} g._draw();`,
  '06-spotted': `${toStretch(0)} S.lt = 1.0; const p = g._lightPos(0, S.lt); S.sq.x = p.x; S.sq.y = p.y + 10; ${run(0.25)} g._draw();`,
  '07-caught': `${toStretch(0)} S.lt = 1.0; const p = g._lightPos(0, S.lt); S.sq.x = p.x; S.sq.y = p.y + 10; ${run(1.2)} S.shake = 0; S.flash = 0; g._draw();`,
  '08-play2': `${toStretch(1)} S.lt = 3; S.sq.x = 200; S.sq.y = 600; g._draw();`,
  '09-play3': `${toStretch(2)} ${run(1)} S.sq.x = 150; S.sq.y = 420; g._draw();`,
  '10-sing': `${toStretch(2)} S.sq.x = 214; S.sq.y = 430; g._goHide(2); ${run(0.5)} g._sing(); ${run(2.6)} g._draw();`,
  '11-botseen': `${toStretch(2)} ${run(0.2)} const B = S.bot; S.sq.x = B.x + Math.cos(B.face) * 150; S.sq.y = B.y + Math.sin(B.face) * 150; ${run(0.3)} g._draw();`,
  '12-botcaught': `${toStretch(2)} ${run(0.2)} const B = S.bot; S.sq.x = B.x + Math.cos(B.face) * 150; S.sq.y = B.y + Math.sin(B.face) * 150; ${run(1.6)} S.shake = 0; S.flash = 0; g._draw();`,
  '13-clear': `${toStretch(0)} S.sq.x = 210; S.sq.y = 60; g._step(1/30); ${run(0.3)} g._draw();`,
  '14-win': `${toStretch(2)} S.sq.x = 178; S.sq.y = 60; g._step(1/30); ${run(1)} g._draw();`,
  '15-wincard': `${toStretch(2)} S.time = 41; S.catches = 1; S.points = 600; S.sq.x = 178; S.sq.y = 60; g._step(1/30); S.endStep = 1; g._draw();`,
  '16-last-catch': `${toStretch(1)} S.catches = 2; S.lt = 0; const p = g._lightPos(0, S.lt); S.sq.x = p.x; S.sq.y = p.y + 10; ${run(1.2)} S.shake = 0; S.flash = 0; g._draw();`,
};
const only = process.argv[2];
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  if (only && only !== tag) continue;
  const p = await b.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  for (const [name, code] of Object.entries(moments)) {
    await p.goto('file://' + path.resolve('searchlight.html')); await p.waitForTimeout(150);
    if (code) await G(p, code);
    await p.waitForTimeout(30);
    await p.screenshot({ path: `shots/${tag}-${name}.png` });
  }
  console.log(tag, 'errors', JSON.stringify(errs));
  await p.close();
}
await b.close();
