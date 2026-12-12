import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
await p.goto("file:///workspace/ship-trip/leg1/leg1.html"); await p.waitForTimeout(300);
await p.evaluate(() => {
  window.__shipLeg.stop();
  const c = document.getElementById("leg"), ctx = c.getContext("2d"); c.width = 1200; c.height = 700; ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle = "#93a7c4"; ctx.fillRect(0, 0, 1200, 700);
  const sq = ["stand","walk","worry","scratch","lap","cheer","facepalm","sit"];
  sq.forEach((m, i) => { drawSquatch(ctx, 80 + i * 145, 300, 220, m); ctx.fillStyle="#000"; ctx.font="16px sans-serif"; ctx.fillText(m, 50 + i*145, 330); });
  const mo = ["stand","think","gloat","groan","rear","sit","talk left","walk"];
  mo.forEach((m, i) => { drawMops(ctx, 90 + i * 145, 640, 190, m); ctx.fillStyle="#000"; ctx.font="16px sans-serif"; ctx.fillText(m, 50 + i*145, 680); });
});
await p.screenshot({ path: "/workspace/ship-trip/leg1/shots/character-sheet.png" }); await b.close();
