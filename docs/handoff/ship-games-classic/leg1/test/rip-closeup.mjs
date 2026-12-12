// Phone-size close-ups of the hold scene, for the rip before/after picture. Usage: FILEN=<file> OUT=<prefix> STOPS="21:1.5,22:0.85,..." node rip-closeup.mjs
import { chromium } from "playwright";
const FILE = "file:///workspace/ship-trip/leg1/" + (process.env.FILEN || "leg1.html");
const OUT = process.env.OUT || "/tmp/rip-";
const STOPS = (process.env.STOPS || "21:1.5").split(",").map((s) => s.split(":").map(Number));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vp = { width: 390, height: 844 };
const b = await chromium.launch(), ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await ctx.newPage();
const tap = async (x, y) => { await page.touchscreen.tap(x, y); await sleep(60); };
const dbg = () => page.evaluate(() => window.__shipLeg.debug());
const tapBtn = async (id) => { const q = (await dbg()).buttons.find((v) => v.id === id); await tap(q.x + q.w / 2, q.y + q.h / 2); };
const waitPhase = async (p, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await dbg()).phase === p) return true; await sleep(80); } return false; };
await page.goto(FILE); await waitPhase("card"); await sleep(300); await tapBtn("ok"); await sleep(300);
let d = await dbg(); await tap(d.rects.mops.x + d.rects.mops.w / 2, d.rects.mops.y + d.rects.mops.h * 0.5);
for (let i = 0; i < 60 && !(await dbg()).talked; i++) { await sleep(450); if ((await dbg()).bubble) await tap(vp.width / 2, vp.height * 0.3); }
await sleep(500); await tapBtn("doneplaying"); await waitPhase("cut");
const last = Math.max(...STOPS.map((s) => s[0]));
for (let k = 0; k < 40; k++) {
  d = await dbg(); if (d.phase !== "cut") break; const i = d.cut.i;
  const mine = STOPS.filter((s) => s[0] === i).sort((a, b) => a[1] - b[1]); let t0 = Date.now();
  for (const [, at] of mine) { const w = at * 1000 - (Date.now() - t0); if (w > 0) await sleep(w); await page.screenshot({ path: OUT + i + "-" + at + ".png" }); console.log("shot", i, at); }
  if (i >= last) break;
  await sleep(i < 3 ? 3200 : 400); await tap(vp.width / 2, vp.height * 0.5);
}
await b.close();
