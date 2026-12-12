import { chromium } from "/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const O = "/workspace/ship-trip/leg3/work/smoke/";
const b = await chromium.launch();
for (const [tag, vp, touch] of [["phone", { width: 390, height: 844 }, true], ["ipad", { width: 1024, height: 768 }, false]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()));
  const tap = async (x, y) => { touch ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y); await sleep(80); };
  const dbg = () => p.evaluate(() => window.__shipLeg.debug());
  const tb = async (id) => { const d = await dbg(); const x = d.buttons.find((q) => q.id === id); if (x) await tap(x.x + x.w / 2, x.y + x.h / 2); return !!x; };
  await p.goto("file:///workspace/ship-trip/leg3/leg3.html");
  await sleep(300); await p.screenshot({ path: O + tag + "-1.png" });
  await sleep(1500); await p.screenshot({ path: O + tag + "-2.png" });
  await sleep(1800); await p.screenshot({ path: O + tag + "-3card.png" });
  await tb("ok"); await sleep(400); await p.screenshot({ path: O + tag + "-4cabin.png" });
  let d = await dbg(); const m = d.rects.mops; await tap(m.x + m.w * 0.7, m.y + m.h * 0.5); await sleep(2500);
  await p.screenshot({ path: O + tag + "-5talk.png" });
  for (let i = 0; i < 7; i++) { await tap(d.W * 0.5, d.H * 0.66); await sleep(500); }
  d = await dbg(); await tap(d.rects.spot.x + d.rects.spot.w / 2, d.rects.spot.y + d.rects.spot.h / 2); await sleep(3000); await p.screenshot({ path: O + tag + "-6rover.png" });
  await sleep(1000); await p.screenshot({ path: O + tag + "-6b.png" });
  d = await dbg(); await tap(d.rects.barrel.x + d.rects.barrel.w / 2, d.rects.barrel.y + d.rects.barrel.h / 2); await sleep(2600); await p.screenshot({ path: O + tag + "-7barrel.png" });
  await sleep(3000);
  d = await dbg(); await tap(d.rects.shelf.x + 10, d.rects.shelf.y + d.rects.shelf.h / 2); await sleep(2500); await p.screenshot({ path: O + tag + "-8shelf.png" });
  await tb("walkaway"); await sleep(300);
  await tb("doneplaying"); await sleep(3500); await p.screenshot({ path: O + tag + "-9landing.png" });
  await sleep(3500); await p.screenshot({ path: O + tag + "-10arrived.png" });
  d = await dbg(); console.log(tag, d.phase, d.talked, JSON.stringify(d.spot), errs);
}
await b.close();
