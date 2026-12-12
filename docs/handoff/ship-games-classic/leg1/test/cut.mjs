// The end-of-trip cutscene: DONE PLAYING -> every shot (one tap each) -> landing -> arrival with the crate. Also SKIP from the middle.
import { chromium } from "playwright";
const FILE = "file:///workspace/ship-trip/leg1/" + (process.env.FILEN || "leg1.html");
const SHOTS = "/workspace/ship-trip/leg1/shots/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const check = (n, ok, x) => { results.push({ n, ok: !!ok }); if (!ok) console.log("FAIL", n, x ?? ""); };
async function run(tag, vp, touch, skipAt) {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch }), page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const tap = async (x, y) => { touch ? await page.touchscreen.tap(x, y) : await page.mouse.click(x, y); await sleep(60); };
  const dbg = () => page.evaluate(() => window.__shipLeg.debug());
  const tapBtn = async (id) => { const q = (await dbg()).buttons.find((v) => v.id === id); if (!q) throw new Error("no button " + id); await tap(q.x + q.w / 2, q.y + q.h / 2); };
  const waitPhase = async (p, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await dbg()).phase === p) return true; await sleep(80); } return false; };
  const yellow = () => page.evaluate(() => { const c = document.getElementById("leg"), im = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < im.length; i += 4) { const r = im[i] / 255, g = im[i + 1] / 255, bb = im[i + 2] / 255, mx = Math.max(r, g, bb), mn = Math.min(r, g, bb); if (mx < 0.55 || mx === mn || (mx - mn) / mx < 0.45) continue;
      let h = mx === r ? ((g - bb) / (mx - mn)) * 60 : mx === g ? (2 + (bb - r) / (mx - mn)) * 60 : (4 + (r - g) / (mx - mn)) * 60; h = (h + 360) % 360; if (h >= 45 && h <= 70) n++; } return n; });
  await page.goto(FILE); check(tag + " card", await waitPhase("card")); await sleep(300); await tapBtn("ok");
  await sleep(300); let d = await dbg(); check(tag + " no DONE PLAYING before the talk", !d.buttons.find((v) => v.id === "doneplaying"));
  await tap(d.rects.mops.x + d.rects.mops.w / 2, d.rects.mops.y + d.rects.mops.h * 0.5);
  for (let i = 0; i < 60 && !(await dbg()).talked; i++) { await sleep(450); if ((await dbg()).bubble) await tap(vp.width / 2, vp.height * 0.3); }
  await sleep(500); d = await dbg(); check(tag + " talked", d.talked, JSON.stringify({ ph: d.phase, ti: d.talkI, b: d.bubble, sq: [d.sq.nx, d.sq.moving] }));
  const dp = d.buttons.find((v) => v.id === "doneplaying"); check(tag + " DONE PLAYING shown, >=44", dp && dp.w >= 44 && dp.h >= 44, dp);
  await sleep(4000); check(tag + " never automatic", (await dbg()).phase === "cabin");
  await tapBtn("doneplaying");
  check(tag + " cutscene starts", await waitPhase("cut", 9000));
  const seen = []; let minText = 99, minBtn = 999, maxY = 0;
  for (let k = 0; k < 30; k++) {
    d = await dbg(); if (d.phase !== "cut") break;
    const i = d.cut.i; seen.push(i);
    await sleep(1500); // let walks and the camera settle
    d = await dbg(); minText = Math.min(minText, d.minTextPx);
    for (const q of d.buttons) minBtn = Math.min(minBtn, q.w, q.h);
    if (i === 0) check(tag + " SKIP waits 3 s into the cutscene", !d.buttons.some((q) => q.id === "skip")); else check(tag + " SKIP on shot " + i, d.buttons.some((q) => q.id === "skip"));
    const y = await yellow(); maxY = Math.max(maxY, y); if (y > 40) console.log(tag, "shot", i, "yellow px", y);
    await page.screenshot({ path: SHOTS + "cutscene-" + tag + "-" + String(i).padStart(2, "0") + ".png" });
    await sleep(2500); check(tag + " shot " + i + " waits for a tap", (await dbg()).cut?.i === i);
    if (skipAt != null && i === skipAt) { await tapBtn("skip"); break; }
    await tap(vp.width / 2, vp.height * 0.5);
  }
  if (skipAt == null) check(tag + " every shot seen once, in order", seen.join() === [...Array(27).keys()].join(), seen.join());
  check(tag + " landing after", await waitPhase("landing", 3000));
  check(tag + " arrived", await waitPhase("arrived", 7000)); await sleep(1500);
  await page.screenshot({ path: SHOTS + "cutscene-" + tag + "-99-gasstop.png" });
  d = await dbg(); check(tag + " cutDone", d.cutDone);
  await tapBtn("next"); await sleep(300); check(tag + " ended", await page.evaluate(() => window.__shipLegEnded === 1));
  check(tag + " text >= 14", minText >= 14, minText); check(tag + " buttons >= 44", minBtn >= 44, minBtn);
  check(tag + " no errors", errors.length === 0, errors.join("|").slice(0, 300));
  console.log(tag, "max yellow px in cutscene:", maxY, "min text", minText, "min button", minBtn);
  await b.close();
}
if (!process.env.ONLY || process.env.ONLY === "phone") await run("phone", { width: 390, height: 844 }, true);
if (!process.env.ONLY || process.env.ONLY === "ipad") await run("ipad", { width: 1024, height: 768 }, false);
if (!process.env.ONLY || process.env.ONLY === "skip") await run("phone-skip", { width: 390, height: 844 }, true, 5);
console.log(results.filter((r) => r.ok).length + "/" + results.length + " passed");
