import { chromium } from "/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
for (const [tag, vp, touch] of [["phone", { width: 390, height: 844 }, true], ["ipad", { width: 1024, height: 768 }, false]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()));
  await p.goto("file:///workspace/ship-trip/leg2/leg2.html");
  await sleep(600); await p.screenshot({ path: `/workspace/ship-trip/leg2/work/smoke-${tag}-1.png` });
  await sleep(1500); await p.screenshot({ path: `/workspace/ship-trip/leg2/work/smoke-${tag}-2.png` });
  await sleep(1600); await p.screenshot({ path: `/workspace/ship-trip/leg2/work/smoke-${tag}-3card.png` });
  await p.evaluate(() => { const d = window.__shipLeg.debug(); });
  const d = await p.evaluate(() => window.__shipLeg.debug());
  const ok = d.buttons.find((x) => x.id === "ok"); if (ok) await (touch ? p.touchscreen.tap(ok.x + 20, ok.y + 20) : p.mouse.click(ok.x + 20, ok.y + 20));
  await sleep(500); await p.screenshot({ path: `/workspace/ship-trip/leg2/work/smoke-${tag}-4cabin.png` });
  console.log(tag, d.phase, errs);
}
await b.close();
