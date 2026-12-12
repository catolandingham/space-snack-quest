import { chromium } from "playwright";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
for (const [tag, vp, touch] of [["phone", { width: 390, height: 844 }, true], ["ipad", { width: 1024, height: 768 }, false]]) {
  const b = await chromium.launch();
  for (let i = 0; i < 6; i++) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    const tap = async (x, y) => { touch ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y); await sleep(80); };
    await p.goto("file:///workspace/ship-trip/leg1/leg1-with-games.html");
    const d = () => p.evaluate(() => window.__shipLeg.debug());
    const regs = await p.evaluate(() => Object.keys(window.SHIP_GAMES));
    while ((await d()).phase !== "card") await sleep(100);
    let q = (await d()).buttons.find((x) => x.id === "ok"); await tap(q.x + 20, q.y + 20);
    let r = (await d()).rects.shelf; await tap(r.x + 10, r.y + r.h / 2);
    for (let k = 0; k < 60 && (await d()).phase !== "shelf"; k++) await sleep(100);
    q = (await d()).buttons.find((x) => x.id === "game" + i); await tap(q.x + 20, q.y + 20);
    await sleep(1500);
    const mid = (await d()).phase;
    await p.screenshot({ path: `/workspace/ship-trip/leg1/shots/combined-${tag}-game${i + 1}.png` });
    // the game's own SKIP is top right (the repo's SKIP look, SHIP UI ssSkipRect: 6 px in from the right, 6 px down, 44 high).
    // (The old test also tapped the bottom corners first: bottom left is HOW TO PLAY, whose card then swallowed the SKIP tap.)
    for (let k = 0; k < 8 && (await d()).phase === "game"; k++) { await tap(vp.width - 30, 28); await sleep(500); }
    const after = await d();
    await sleep(300);
    await p.screenshot({ path: `/workspace/ship-trip/leg1/shots/combined-${tag}-back${i + 1}.png` });
    out.push({ tag, game: i + 1, regs: regs.length, mid, after: after.phase, bubble: after.bubble, played: after.gamesPlayed, errs });
    await ctx.close();
  }
  await b.close();
}
console.log(out.map((o) => JSON.stringify(o)).join("\n"));
// fail (exit 1) unless every game opened from the shelf and its SKIP took the player back to the cabin, with no page errors
const bad = out.filter((o) => o.mid !== "game" || o.after !== "cabin" || o.errs.length);
for (const o of bad) console.log("FAIL", o.tag, "game", o.game, "opened:", o.mid, "after SKIP:", o.after, o.errs.join("|").slice(0, 200));
console.log((out.length - bad.length) + "/" + out.length + " games: SKIP returns to the cabin");
if (bad.length) process.exit(1);
