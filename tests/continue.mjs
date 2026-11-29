/**
 * Continue (Brian 2026-11-28, his pick 3; tiles one per part, 2026-11-29): the furthest Chapter 1
 * part is saved, and Chapter 1 on the title offers Continue, Start over, and one picture tile per
 * part already reached. Each tile starts that part's first checkpoint.
 *   1. Save, reload, and Continue starts at the saved part's start.
 *   2. Start over clears the save.
 *   3. Each tile starts its part with no page errors. Numbers run 1, 2, 3... and nothing scrolls sideways.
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

// A later checkpoint in the lunch still saves the lunch part, not that checkpoint.
await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  c.begin("lunch");
  window.SSQ.beat("ch1-lunch").jump("snack");
  window.__ss.tick(0.05);
});
const saved = await page.evaluate(() => ({
  id: window.SSQ.ch1Continue.saved(),
  where: window.SSQ.ch1Continue.where(),
  step: window.__ss.op.ch1Lunch && window.__ss.op.ch1Lunch.step,
}));
g.check("a later lunch checkpoint saves the lunch part", saved.id === "lunch" && saved.where === "lunch" && saved.step === "snack", saved);

await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ss && window.__ss.op && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await sleep(200);

await clickGame(page, 142.5, 541);
await frame(page);
await page.evaluate(() => window.__ss.drawFrame());

const menu = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const canvas = document.querySelector("canvas");
  const scale = canvas.clientWidth / 960;
  const L = c.layout();
  const boxes = [L.cont, L.over, ...L.tiles];
  const small = boxes.filter((b) => b.w * scale < 44 - 0.5 || b.h * scale < 44 - 0.5);
  const wide = L.tiles.filter((t) => t.x < -0.5 || t.x + t.w > 960.5);
  return {
    showing: c.showing(),
    words: c.words(),
    numbers: c.numbers(),
    cssW: Math.round(canvas.clientWidth),
    small,
    wide,
    n: L.tiles.length,
    cols: L.cols,
    rows: L.rows,
    hScroll: L.hScroll,
    vScroll: L.vScroll,
    cont: L.cont,
    over: L.over,
  };
});
g.check("a save: Chapter 1 shows the Continue screen", menu.showing === true, menu.showing);
g.check("the only words are Continue and Start over", JSON.stringify(menu.words) === JSON.stringify(["Continue", "Start over"]), menu.words);
g.check("reached parts are numbered in play order", JSON.stringify(menu.numbers) === JSON.stringify(["1", "2", "3", "4"]), menu.numbers);
g.check("at 375 px every target is at least 44 px and nothing hangs off the sides", menu.cssW >= 320 && menu.cssW <= 375 && menu.small.length === 0 && menu.wide.length === 0 && menu.hScroll === false && menu.n === 4, menu);

// Continue starts at the lunch part's first checkpoint, not the snack step that was saved from.
await clickGame(page, menu.cont.x + menu.cont.w / 2, menu.cont.y + menu.cont.h / 2);
await page.evaluate(() => window.__ss.tick(0.05));
const back = await page.evaluate(() => ({
  where: window.SSQ.ch1Continue.where(),
  step: window.__ss.op.ch1Lunch && window.__ss.op.ch1Lunch.step,
  menu: window.SSQ.ch1Continue.showing(),
}));
g.check("Continue starts at the lunch part's start", back.where === "lunch" && back.step === "walkin" && back.menu === false, back);

// Start over clears that save and starts from the top.
await page.evaluate(() => {
  window.SSQ.ch1Continue.begin("lunch");
  window.__ss.tick(0.05);
});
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
g.check("Start over clears the save and starts from the top", cleared.before === "lunch" && cleared.key === null && cleared.state === "op" && cleared.step === "asleep" && !cleared.lunch, cleared);

// A save far enough to show several rows (every part).
await page.evaluate((id) => localStorage.setItem(window.SSQ.engine().ssqKey("ch1-part"), id), "pickup");
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await frame(page);
await clickGame(page, 142.5, 541);
await frame(page);
await page.waitForFunction(() => {
  window.__ss.drawFrame();
  const L = window.SSQ.ch1Continue.layout();
  const t = L.tiles[3];
  if (!t) return false;
  const p = document.querySelector("canvas").getContext("2d").getImageData(Math.floor(t.x + t.w * 0.65), Math.floor(t.y + t.h * 0.65), 1, 1).data;
  return Math.abs(p[0] - 226) > 12 || Math.abs(p[1] - 229) > 12 || Math.abs(p[2] - 237) > 12;
}, { timeout: 8000 }).catch(() => {});
await page.evaluate(() => window.__ss.drawFrame());
const grid = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const canvas = document.querySelector("canvas");
  const scale = canvas.clientWidth / 960;
  const L = c.layout();
  const wide = L.tiles.filter((t) => t.x < -0.5 || t.x + t.w > 960.5);
  const small = [...L.tiles, L.cont, L.over].filter((b) => b.w * scale < 44 - 0.5 || b.h * scale < 44 - 0.5);
  return { n: L.tiles.length, cols: L.cols, rows: L.rows, vScroll: L.vScroll, hScroll: L.hScroll, wide: wide.length, small: small.length, numbers: c.numbers(), ids: c.parts.map((p) => p.id) };
});
console.log("375 grid:", JSON.stringify({ cols: grid.cols, rows: grid.rows, vScroll: grid.vScroll, n: grid.n }));
g.check("a late save shows every part, about four across, on more than one row, with no sideways overflow", grid.n === 8 && grid.cols === 4 && grid.rows >= 2 && grid.hScroll === false && grid.wide === 0 && grid.small === 0 && JSON.stringify(grid.numbers) === JSON.stringify(["1", "2", "3", "4", "5", "6", "7", "8"]), grid);
await (await page.$("canvas")).screenshot({ path: join(shotDir, "continue-375.png") });

// Each tile starts its part (the first checkpoint), with no page error.
const landed = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const ids = c.parts.map((p) => p.id);
  const bad = [];
  const pageErrors = [];
  const onError = (ev) => pageErrors.push(String(ev.message || ev));
  window.addEventListener("error", onError);
  const mark = () => {
    const n = window.__ss.op;
    return {
      morning: n.ch1Morning && n.ch1Morning.step,
      party: n.ch1PartyNow && n.ch1PartyNow.scene,
      home: n.ch1HomeMorning && n.ch1HomeMorning.step,
      lunch: n.ch1Lunch && n.ch1Lunch.step,
      bay: n.ch1Bay && n.ch1Bay.step,
      evening: n.ch1Evening && n.ch1Evening.step,
      escape: n.ch1Escape && n.ch1Escape.step,
      pickup: n.ch1Pickup && n.ch1Pickup.step,
    };
  };
  const want = { morning: "asleep", party: "P1", home: "night", lunch: "walkin", bay: "pa", evening: "wall", escape: "card", pickup: "note" };
  for (const id of ids) {
    window.__ss.game.state = "title";
    c.open();
    c.scrollTo(id);
    const box = c.box(id);
    const L = c.layout();
    const wide = L.tiles.some((t) => t.x < -0.5 || t.x + t.w > 960.5);
    const before = pageErrors.length;
    try {
      window.__ss.tapAt(box.cx, box.cy, false);
      window.__ss.ch1Pointer("up", box.cx, box.cy);
      window.__ss.tick(0.05);
      const got = mark()[id];
      if (c.where() !== id || !box.full || got !== want[id] || wide) bad.push({ id, where: c.where(), got, full: box && box.full, wide });
    } catch (e) {
      bad.push({ id, error: String(e && e.message ? e.message : e) });
    }
    if (pageErrors.length > before) bad.push({ id, page: pageErrors.slice(before) });
  }
  window.removeEventListener("error", onError);
  return { bad: bad.slice(0, 8), n: ids.length, fails: bad.length };
});
g.check("each tile starts its part with no page errors (" + landed.n + " parts)", landed.fails === 0, landed);

// One real mouse tap on a tile.
await page.evaluate(() => {
  window.__ss.game.state = "title";
  window.SSQ.ch1Continue.open();
  window.SSQ.ch1Continue.scrollTo("party");
});
await frame(page);
const tile = await page.evaluate(() => window.SSQ.ch1Continue.box("party"));
await clickGame(page, tile.cx, tile.cy);
await page.evaluate(() => window.__ss.tick(0.05));
const tapped = await page.evaluate(() => ({
  where: window.SSQ.ch1Continue.where(),
  scene: window.__ss.op.ch1PartyNow && window.__ss.op.ch1PartyNow.scene,
}));
g.check("a mouse tap on the party tile starts that part", tapped.where === "party" && tapped.scene === "P1", tapped);

g.check("no page errors on the phone", errors.length === 0, errors);
g.check("no console errors on the phone", consoleErrors.length === 0, consoleErrors.slice(0, 5));

// iPad-size screenshot, same late save, several rows.
const ip = await g.open("", ipad);
const ipErrors = [];
ip.page.on("console", (msg) => {
  if (msg.type() === "error") ipErrors.push(msg.text());
});
await ip.page.evaluate((id) => localStorage.setItem(window.SSQ.engine().ssqKey("ch1-part"), id), "pickup");
await ip.page.reload({ waitUntil: "domcontentloaded" });
await ip.page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await frame(ip.page);
await clickGame(ip.page, 142.5, 541);
await frame(ip.page);
await ip.page.waitForFunction(() => {
  window.__ss.drawFrame();
  const L = window.SSQ.ch1Continue.layout();
  const t = L.tiles[3];
  if (!t) return false;
  const p = document.querySelector("canvas").getContext("2d").getImageData(Math.floor(t.x + t.w * 0.65), Math.floor(t.y + t.h * 0.65), 1, 1).data;
  return Math.abs(p[0] - 226) > 12 || Math.abs(p[1] - 229) > 12 || Math.abs(p[2] - 237) > 12;
}, { timeout: 8000 }).catch(() => {});
await ip.page.evaluate(() => window.__ss.drawFrame());
const ipadFit = await ip.page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  const canvas = document.querySelector("canvas");
  const scale = canvas.clientWidth / 960;
  const L = c.layout();
  const boxes = [L.cont, L.over, ...L.tiles.filter((t) => t.full)];
  const wide = L.tiles.filter((t) => t.x < -0.5 || t.x + t.w > 960.5);
  return { showing: c.showing(), rows: L.rows, cols: L.cols, vScroll: L.vScroll, hScroll: L.hScroll, wide: wide.length, small: boxes.filter((b) => b.w * scale < 44 - 0.5 || b.h * scale < 44 - 0.5).length, numbers: c.numbers() };
});
console.log("iPad grid:", JSON.stringify({ cols: ipadFit.cols, rows: ipadFit.rows, vScroll: ipadFit.vScroll }));
g.check("iPad: several rows, targets at least 44 px, no sideways overflow", ipadFit.showing && ipadFit.rows >= 2 && ipadFit.small === 0 && ipadFit.wide === 0 && ipadFit.hScroll === false && JSON.stringify(ipadFit.numbers) === JSON.stringify(["1", "2", "3", "4", "5", "6", "7", "8"]), ipadFit);
await (await ip.page.$("canvas")).screenshot({ path: join(shotDir, "continue-ipad.png") });
g.check("no page errors on the iPad", ip.errors.length === 0, ip.errors);

await ip.ctx.close();
await g.finish("continue");
