// leg3-with-games.html: every shelf slot opens its game (the real game where its file exists, else the stub) and comes back
// to the cabin with Mops's line, at phone and iPad sizes, with no errors.
import { chromium } from "/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; let fails = 0;
for (const [tag, vp, touch] of [["phone", { width: 390, height: 844 }, true], ["ipad", { width: 1024, height: 768 }, false]]) {
  const b = await chromium.launch();
  for (let i = 0; i < 12; i++) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    const tap = async (x, y) => { touch ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y); await sleep(80); };
    await p.goto("file:///workspace/ship-trip/leg3/leg3-with-games.html");
    const d = () => p.evaluate(() => window.__shipLeg.debug());
    const regs = await p.evaluate(() => Object.keys(window.SHIP_GAMES));
    const slot = await p.evaluate((k) => SHIP_GAME_SLOTS[k], i);
    const real = regs.includes(slot.id);
    while ((await d()).phase !== "card") await sleep(100);
    let q = (await d()).buttons.find((x) => x.id === "ok"); await tap(q.x + 20, q.y + 20);
    let r = (await d()).rects.shelf; await tap(r.x + 10, r.y + r.h / 2);
    for (let k = 0; k < 60 && (await d()).phase !== "shelf"; k++) await sleep(100);
    q = (await d()).buttons.find((x) => x.id === "game" + i); await tap(q.x + 20, q.y + q.h / 2);
    await sleep(1800);
    const mid = await d();
    await p.screenshot({ path: `/workspace/ship-trip/leg3/shots/combined-${tag}-game${i + 1}-${slot.id}.png` });
    if (!real) { const dn = mid.buttons.find((x) => x.id === "done"); dn && (await tap(dn.x + dn.w / 2, dn.y + dn.h / 2)); }
    else for (let k = 0; k < 8 && (await d()).phase === "game"; k++) { // the game's own SKIP (top right, the repo's place), then corners
      for (const [x, y] of [[vp.width - 30, 28], [vp.width - 60, 28], [40, vp.height - 34], [vp.width - 40, vp.height - 34]]) { if ((await d()).phase !== "game") break; await tap(x, y); await sleep(400); }
      await sleep(600);
    }
    await sleep(300);
    const after = await d();
    await p.screenshot({ path: `/workspace/ship-trip/leg3/shots/combined-${tag}-back${i + 1}.png` });
    const ok = mid.phase === "game" && after.phase === "cabin" && !!after.bubble && errs.length === 0;
    if (!ok) fails++;
    out.push((ok ? "ok   " : "FAIL ") + JSON.stringify({ tag, slot: i + 1, id: slot.id, real, mid: mid.phase, after: after.phase, bubble: after.bubble, errs }));
    await ctx.close();
  }
  await b.close();
}
console.log(out.join("\n")); console.log(out.length + " launches, " + fails + " failed");
process.exit(fails ? 1 : 0);
