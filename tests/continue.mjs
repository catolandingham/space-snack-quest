/**
 * Continue (Brian 2026-11-28, his pick 3): the furthest Chapter 1 part is saved, and Chapter 1
 * on the title offers Continue, Start over, and a picture tile for each part reached.
 *   1. Save, reload, and Continue starts at the saved part.
 *   2. Start over clears the save and starts from the top.
 *   3. Each tile starts its part with no page errors.
 * Also: 375 px wide, and every tap target is at least 44 CSS px.
 *   SSQ_PORT_OFFSET=2100 node tests/continue.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9863, name: "continue" });
const shotDir = join(root, "docs", "audit-shots", "continue");
mkdirSync(shotDir, { recursive: true });

const phone = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const ipad = { width: 1024, height: 768, deviceScaleFactor: 1 };

async function frame(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function clickGame(page, gx, gy) {
  const pt = await page.evaluate(({ gx, gy }) => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    return { x: r.left + (gx / 960) * r.width, y: r.top + (gy / 640) * r.height };
  }, { gx, gy });
  await page.mouse.click(pt.x, pt.y);
}

const { page, errors } = await g.open("", phone);
const consoleErrors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});

// Nothing saved: Chapter 1 starts as it does now.
await clickGame(page, 142.5, 541);
await frame(page);
const fresh = await page.evaluate(() => ({
  state: window.__ss.game.state,
  step: window.__ss.op.ch1Morning && window.__ss.op.ch1Morning.step,
  menu: window.SSQ.ch1Continue.showing(),
}));
g.check("nothing saved: Chapter 1 starts at the morning, with no Continue screen", fresh.state === "op" && fresh.step === "asleep" && fresh.menu === false, fresh);

// Reaching a later part saves it.
await page.evaluate(() => {
  window.SSQ.ch1Continue.begin("lunch:plant");
  window.__ss.tick(0.05);
});
const saved = await page.evaluate(() => window.SSQ.ch1Continue.saved());
g.check("reaching the lunch plant saves that part", saved === "lunch:plant", saved);

await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ss && window.__ss.op && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await sleep(200);

// A real tap on Chapter 1 opens the screen.
await clickGame(page, 142.5, 541);
await frame(page);
await page.waitForFunction(() => {
  const c = window.SSQ.ch1Continue;
  if (!c.showing()) return false;
  const L = c.layout();
  const t = L.tiles[0];
  if (!t) return false;
  const ctx = document.querySelector("canvas").getContext("2d");
  const p = ctx.getImageData(Math.floor(t.x + t.w / 2), Math.floor(t.y + 8), 1, 1).data;
  return Math.abs(p[0] - 226) > 12 || Math.abs(p[1] - 229) > 12 || Math.abs(p[2] - 237) > 12;
}, { timeout: 8000 }).catch(() => {});
await frame(page);

const menu = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const canvas = document.querySelector("canvas");
  const scale = canvas.clientWidth / 960;
  const L = c.layout();
  const boxes = [L.cont, L.over, ...L.tiles.filter((t) => t.full)];
  const small = boxes.filter((b) => b.w * scale < 44 - 0.5 || b.h * scale < 44 - 0.5);
  const off = boxes.filter((b) => b.x < -0.5 || b.y < -0.5 || b.x + b.w > 960.5 || b.y + b.h > 640.5);
  return { showing: c.showing(), words: c.words(), cssW: Math.round(canvas.clientWidth), small, off, n: L.tiles.length, cont: L.cont, over: L.over };
});
g.check("a save: Chapter 1 shows the Continue screen", menu.showing === true, menu);
g.check("the only words are Continue and Start over", JSON.stringify(menu.words) === JSON.stringify(["Continue", "Start over"]), menu.words);
g.check("at 375 px every target is at least 44 px and on the picture", menu.cssW >= 320 && menu.cssW <= 375 && menu.small.length === 0 && menu.off.length === 0 && menu.n > 1, menu);

await page.evaluate(() => window.__ss.drawFrame());
await (await page.$("canvas")).screenshot({ path: join(shotDir, "continue-375.png") });

// Continue starts at the saved part.
await clickGame(page, menu.cont.x + menu.cont.w / 2, menu.cont.y + menu.cont.h / 2);
await page.evaluate(() => window.__ss.tick(0.05));
const back = await page.evaluate(() => ({
  where: window.SSQ.ch1Continue.where(),
  step: window.__ss.op.ch1Lunch && window.__ss.op.ch1Lunch.step,
  room: window.__ss.op.room,
  menu: window.SSQ.ch1Continue.showing(),
}));
g.check("Continue starts at the saved part (lunch, at the plant)", back.where === "lunch:plant" && back.step === "plant" && back.menu === false, back);

// Start over clears that save and starts from the top.
await page.evaluate(() => window.SSQ.ch1Continue.begin("lunch:plant"));
await page.evaluate(() => window.__ss.tick(0.05));
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await frame(page);
await clickGame(page, 142.5, 541);
await frame(page);
const cleared = await page.evaluate(() => {
  const before = localStorage.getItem(window.SSQ.engine().ssqKey("ch1-part"));
  const L = window.SSQ.ch1Continue.layout();
  window.__ss.tapAt(L.over.x + L.over.w / 2, L.over.y + L.over.h / 2, false);
  return {
    before,
    key: localStorage.getItem(window.SSQ.engine().ssqKey("ch1-part")),
    step: window.__ss.op.ch1Morning && window.__ss.op.ch1Morning.step,
    lunch: window.__ss.op.ch1Lunch,
    state: window.__ss.game.state,
  };
});
g.check("Start over clears the save and starts from the top", cleared.before === "lunch:plant" && cleared.key === null && cleared.state === "op" && cleared.step === "asleep" && !cleared.lunch, cleared);

// Each tile: the picture's own tap (down and up) starts that part, with no page error.
const tileResult = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const ids = c.parts.map((p) => p.id);
  c.begin(ids[ids.length - 1]);
  window.__ss.tick(0.05);
  const bad = [];
  const pageErrors = [];
  const onError = (e) => pageErrors.push(String(e.message || e));
  window.addEventListener("error", onError);
  for (const id of ids) {
    window.__ss.game.state = "title";
    c.open();
    c.scrollTo(id);
    const box = c.box(id);
    const before = pageErrors.length;
    try {
      window.__ss.tapAt(box.cx, box.cy, false);
      window.__ss.ch1Pointer("up", box.cx, box.cy);
      window.__ss.tick(0.05);
      const where = c.where();
      if (where !== id || !box.full) bad.push({ id, where, full: box && box.full });
    } catch (e) {
      bad.push({ id, error: String(e && e.message ? e.message : e) });
    }
    if (pageErrors.length > before) bad.push({ id, page: pageErrors.slice(before) });
  }
  window.removeEventListener("error", onError);
  return { bad: bad.slice(0, 12), n: ids.length, fails: bad.length };
});
g.check("each tile starts its part with no page errors (" + tileResult.n + " parts)", tileResult.fails === 0, tileResult);

// One real mouse tap on a tile, after scrolling it into view.
await page.evaluate(() => {
  window.__ss.game.state = "title";
  window.SSQ.ch1Continue.open();
  window.SSQ.ch1Continue.scrollTo("party:P2");
});
await frame(page);
const tile = await page.evaluate(() => window.SSQ.ch1Continue.box("party:P2"));
await clickGame(page, tile.cx, tile.cy);
await page.evaluate(() => window.__ss.tick(0.05));
const tapped = await page.evaluate(() => window.SSQ.ch1Continue.where());
g.check("a mouse tap on the party tile starts that part", tapped === "party:P2", tapped);

g.check("no page errors on the phone", errors.length === 0, errors);
g.check("no console errors on the phone", consoleErrors.length === 0, consoleErrors.slice(0, 5));

// iPad-size screenshot of the same screen.
const ip = await g.open("", ipad);
const ipErrors = [];
ip.page.on("console", (msg) => {
  if (msg.type() === "error") ipErrors.push(msg.text());
});
await ip.page.evaluate((id) => localStorage.setItem(window.SSQ.engine().ssqKey("ch1-part"), id), "evening:wall");
await ip.page.reload({ waitUntil: "domcontentloaded" });
await ip.page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await frame(ip.page);
await clickGame(ip.page, 142.5, 541);
await frame(ip.page);
const ipadFit = await ip.page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const canvas = document.querySelector("canvas");
  const scale = canvas.clientWidth / 960;
  const L = c.layout();
  const boxes = [L.cont, L.over, ...L.tiles.filter((t) => t.full)];
  return { showing: c.showing(), cssW: Math.round(canvas.clientWidth), small: boxes.filter((b) => b.w * scale < 44 - 0.5 || b.h * scale < 44 - 0.5).length };
});
g.check("iPad: the Continue screen is up and every target is at least 44 px", ipadFit.showing && ipadFit.small === 0, ipadFit);
await ip.page.evaluate(() => window.__ss.drawFrame());
await (await ip.page.$("canvas")).screenshot({ path: join(shotDir, "continue-ipad.png") });
g.check("no page errors on the iPad", ip.errors.length === 0, ip.errors);

await ip.ctx.close();
await g.finish("continue");
