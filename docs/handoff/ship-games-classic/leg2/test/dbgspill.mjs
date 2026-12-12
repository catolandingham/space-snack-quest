import { chromium } from "/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 768 } });
await p.goto("file:///workspace/ship-trip/leg2/leg2.html");
const d = () => p.evaluate(() => window.__shipLeg.debug());
while ((await d()).phase !== "card") await sleep(100);
let q = (await d()).buttons.find((x) => x.id === "ok"); await p.mouse.click(q.x + 20, q.y + 20); await sleep(300);
let r = (await d()).rects.spot; await p.mouse.click(r.x + r.w * 0.85, r.y + r.h / 2);
for (let i = 0; i < 8; i++) { await sleep(400); const x = await d(); console.log(x.sq.nx.toFixed(3), x.sq.tx.toFixed(3), x.mo.nx.toFixed(3), x.mo.mood, x.spot.t.toFixed(2)); }
await b.close();
