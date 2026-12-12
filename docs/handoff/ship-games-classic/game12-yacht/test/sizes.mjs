import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
const b = await chromium.launch();
for (const vp of [{ width: 390, height: 844 }, { width: 1024, height: 768 }]) {
  const p = await b.newPage({ viewport: vp });
  await p.goto('file:///workspace/ship-trip/game12-yacht/yacht.html'); await p.waitForTimeout(300);
  console.log(await p.evaluate(() => { const g = document.getElementById('game').__ya; g._newGame('mops', 1); const L = g._L(); return JSON.stringify({ rowH: L.rowH, bw: L.bw, die: L.die, roll: L.roll, sheet: L.sheet, tray: L.tray }); }));
  await p.close();
}
await b.close();
