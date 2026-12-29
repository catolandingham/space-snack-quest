/**
 * Nobody is drawn smaller than on the live game (Brian, 2026-12-23: "a character is never drawn smaller to make a layout fit").
 *
 * On 2026-12-23 every page the short-screen checks cover was walked on the live game (origin/main 8c4b7e9d) and on this branch, at
 * the same screen sizes, and the size each page hands its own drawSquatch and drawMops was read at every step (in screen pixels).
 * Three places were smaller on the branch. They are held here at the live game's sizes:
 *
 *   1. Tic-Tac-Toe's start menu on a phone on its side. The menu had been laid out again like the other shelf games' menus, with the
 *      two friends at 0.55 of the panel's height: 109 and 98 at 844x390, where the live game has 126 and 116.
 *   2. Ship ride 2 while the list of games is open. Zip's Riddles added a ninth row, and the whole page (the cabin behind the list,
 *      Squatch and Mops in it) was drawn smaller to make room: 104.3 for 105.6 at 390x640, 76.4 for 78 at 844x390.
 *   3. Ship ride 3 while the list of games is open, the same way (a thirteenth row): 115.6 for 119.7 at 390x740.
 *
 * The fix in each is to move things, never to shrink anybody: the menu's friends are 0.66 of the panel's height, and the lists set
 * their rows closer together (the rows keep their size) so the page keeps the live game's scale.
 *
 * Each place is reached with the short-screen checks' own walk (tests/short-screen-fit/<page>.mjs), stopped at the step named.
 * For the lists it also checks that every row is still a full button (48 units or more, 4 or more apart), on the visible screen
 * with 8 px to spare, and that none overlap.
 *
 * Connect 4's two players (never under 120) are held in tests/ship-seats/connect4.mjs.
 *
 *   SSQ_PORT_OFFSET=80 node tests/ship-size-not-under-live.mjs
 *   SHOTS=<dir>   also save a picture of each place
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, PORT_OFFSET } from "./game-page.mjs";

const PORT = 9289;
const g = await startGame({ port: PORT, name: "ship-size-not-under-live" });
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// The live game's sizes (origin/main 8c4b7e9d, read 2026-12-23): what the page hands drawSquatch and drawMops, in screen pixels.
const LIVE = [
  { page: "tictactoe", step: "start screen", at: [844, 390], squatch: 126, mops: 115.9 },
  { page: "tictactoe", step: "start screen", at: [740, 360], squatch: 99.6, mops: 91.6 },
  { page: "leg2", step: "shelf of games", at: [390, 640], squatch: 105.6, mops: 107.7, rows: 9 },
  { page: "leg2", step: "shelf of games", at: [390, 600], squatch: 99, mops: 101, rows: 9 },
  { page: "leg2", step: "shelf of games", at: [844, 390], squatch: 78, mops: 79.6, rows: 9 },
  { page: "leg2", step: "shelf of games", at: [740, 360], squatch: 70.4, mops: 71.8, rows: 9 },
  { page: "leg3", step: "shelf of games", at: [390, 844], squatch: 132.6, mops: 135.3, rows: 13 },
  { page: "leg3", step: "shelf of games", at: [390, 740], squatch: 119.7, mops: 122.1, rows: 13 },
  { page: "leg3", step: "shelf of games", at: [390, 664], squatch: 107.1, mops: 109.2, rows: 13 },
  { page: "leg3", step: "shelf of games", at: [390, 640], squatch: 103.4, mops: 105.4, rows: 13 },
  { page: "leg3", step: "shelf of games", at: [390, 600], squatch: 96.9, mops: 98.8, rows: 13 },
];
const ROUND = 0.15; // the sizes above were kept to one decimal place

// In the page: every size handed to drawSquatch and drawMops while `window.__sz.on`, times the canvas's scale on screen.
function recorder() {
  const rec = (window.__sz = { on: false, hits: {} });
  const wrap = () => {
    for (const name of ["drawSquatch", "drawMops"]) {
      const f = window[name];
      if (typeof f !== "function" || f.__sz) continue;
      const w = function (ctx, x, y, size) {
        if (rec.on && ctx && ctx.canvas && ctx.canvas.isConnected && typeof size === "number") {
          const cv = ctx.canvas, q = cv.getBoundingClientRect(), m = ctx.getTransform();
          if (q.height && cv.height) (rec.hits[name] = rec.hits[name] || []).push(Math.abs(size) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) * (q.height / cv.height));
        }
        return f.apply(this, arguments);
      };
      w.__sz = true; window[name] = w;
    }
    requestAnimationFrame(wrap);
  };
  requestAnimationFrame(wrap);
}

const STOP = Symbol("far enough");
for (const want of LIVE) {
  const [w, h] = want.at, at = `${want.page} at ${w}x${h}, ${want.step}`;
  const mod = await import(`./short-screen-fit/${want.page}.mjs`);
  const ctx = await g.browser.createBrowserContext(), page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.SHIP_DEBUG = true; });
  await page.evaluateOnNewDocument(recorder);
  await page.goto(`http://127.0.0.1:${PORT + PORT_OFFSET}${mod.url}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game || !!window.__shipLeg, { timeout: 10000 });
  await sleep(400);
  const controls = () => page.evaluate(() => { const o = window.__game || window.__shipLeg; return o && o._controls ? o._controls() : null; });
  let seen = null;
  const helper = { // the short-screen walk's helper, cut down to what a walk needs to reach the step
    page, sleep, name: want.page, size: { w, h, vis: h, name: `${w}x${h}` }, controls,
    until: async (fn, ms = 8000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(60); } return false; },
    tapAt: async (x, y) => { await page.mouse.click(x, y); await sleep(80); },
    press: async (id, ms = 6000) => {
      let c = null; const t0 = Date.now();
      while (Date.now() - t0 < ms) { const r = await controls(); c = r && r.controls.find((b) => b.id === id); if (c) break; await sleep(60); }
      if (!c) throw new Error(`no control "${id}" to press`);
      await helper.tapAt(c.x + c.w / 2, c.y + c.h / 2);
    },
    checkpoint: async (step, opt = {}) => {
      await sleep(opt.settle ?? 350);
      if (!step.startsWith(want.step)) return controls();
      await page.evaluate(() => { window.__sz.hits = {}; window.__sz.on = true; });
      await sleep(500);
      const hits = await page.evaluate(() => { window.__sz.on = false; return window.__sz.hits; });
      seen = { hits, ctl: await controls() };
      if (SHOTS) writeFileSync(join(SHOTS, `${want.page}-${w}x${h}.png`), await page.screenshot());
      throw STOP;
    },
  };
  try { await mod.run(helper); } catch (e) { if (e !== STOP) errors.push("the walk stopped: " + String(e && e.message ? e.message : e)); }
  g.check(`${at}: the walk reached the step`, !!seen, errors);
  if (seen) {
    const least = (name) => (seen.hits[name] && seen.hits[name].length ? Math.min(...seen.hits[name]) : 0);
    const sq = least("drawSquatch"), mo = least("drawMops");
    g.check(`${at}: Squatch is drawn no smaller than on the live game (${want.squatch})`, sq >= want.squatch - ROUND, { drawn: +sq.toFixed(1), live: want.squatch });
    g.check(`${at}: Mops is drawn no smaller than on the live game (${want.mops})`, mo >= want.mops - ROUND, { drawn: +mo.toFixed(1), live: want.mops });
    if (want.rows) {
      const k = seen.ctl.k, rows = seen.ctl.controls.filter((c) => /^game\d+$/.test(c.id)), away = seen.ctl.controls.find((c) => c.id === "walkaway"), all = away ? [...rows, away] : rows;
      g.check(`${at}: the list has its ${want.rows} games and WALK AWAY`, rows.length === want.rows && !!away, { rows: rows.length, away: !!away });
      g.check(`${at}: every row is a full button (48 or more of the page's own units high)`, all.length > 0 && all.every((c) => c.h / k >= 47.9), all.map((c) => +(c.h / k).toFixed(1)));
      const bad = [];
      for (const c of all) if (c.x < -0.75 || c.y < -0.75 || c.x + c.w > w + 0.75 || c.y + c.h > h - 8 + 0.75) bad.push(`${c.id} ends at ${(c.y + c.h).toFixed(1)} of ${h}`);
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 1 && oy > 1) bad.push(`${a.id} overlaps ${b.id}`);
        else if (ox > 1 && oy > -3.9 * k) bad.push(`${a.id} and ${b.id} are ${(-oy / k).toFixed(1)} apart`); // one above the other: 4 units or more between them
      }
      g.check(`${at}: every row is on the visible screen with 8 px to spare, none overlap, and they are 4 or more apart`, bad.length === 0, bad);
      const skip = seen.ctl.controls.find((c) => c.id === "skip");
      g.check(`${at}: no row is under SKIP`, !!skip && all.every((c) => !(Math.min(c.x + c.w, skip.x + skip.w) - Math.max(c.x, skip.x) > 1 && Math.min(c.y + c.h, skip.y + skip.h) - Math.max(c.y, skip.y) > 1)), skip);
    }
  }
  g.check(`${at}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await g.finish("ship-size-not-under-live");
