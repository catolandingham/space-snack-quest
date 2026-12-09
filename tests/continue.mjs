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

// What the page-text Continue screen looks like now (DOM, not canvas).
const measure = (page) =>
  page.evaluate(() => {
    const c = window.SSQ.ch1Continue;
    const root = document.getElementById("ss-continue");
    const vw = window.innerWidth;
    const r = root ? root.getBoundingClientRect() : null;
    const tiles = root ? [...root.querySelectorAll("[data-part]")] : [];
    const rects = tiles.map((t) => t.getBoundingClientRect());
    const lefts = [...new Set(rects.map((q) => Math.round(q.left)))];
    const small = root ? [...root.querySelectorAll("button")].filter((b) => { const q = b.getBoundingClientRect(); return q.width < 44 - 0.5 || q.height < 44 - 0.5; }).length : 0;
    const vis = (e) => !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0;
    const imgs = tiles.map((t) => t.querySelector("img"));
    return {
      showing: c.showing(), words: c.words(), numbers: c.numbers(), vw, root: !!r && vis(root),
      cols: lefts.length, n: tiles.length, firstLeft: rects[0] ? rects[0].left - r.left : -1, lastRight: rects.length ? Math.max(...rects.map((q) => q.right)) : 0, rootW: r ? r.width : 0,
      gutterL: rects[0] ? rects[0].left - r.left : -1, gutterR: r && rects.length ? r.right - Math.max(...rects.map((q) => q.right)) : -1,
      hScroll: root ? root.scrollWidth > root.clientWidth + 1 : false, vScrolls: root ? root.scrollHeight > root.clientHeight + 1 : false,
      small, pads: [...document.querySelectorAll("[data-pad]")].filter((x) => getComputedStyle(x).visibility !== "hidden" && vis(x)).length,
      menuAttr: document.body.getAttribute("data-menu-screen") || "",
      names: tiles.map((t) => t.innerText.replace(/\s+/g, " ").trim()),
      loaded: imgs.map((i) => !!i && i.complete && i.naturalWidth > 0),
      srcs: imgs.map((i) => (i ? i.getAttribute("src") : "")),
      cont: c.buttons().cont, over: c.buttons().over,
      overH: c.buttons().over ? c.buttons().over.css.h : 0, contH: c.buttons().cont ? c.buttons().cont.css.h : 0,
      overFont: document.getElementById("ss-continue-over") ? parseFloat(getComputedStyle(document.getElementById("ss-continue-over")).fontSize) : 0,
      contFont: document.getElementById("ss-continue-go") ? parseFloat(getComputedStyle(document.getElementById("ss-continue-go")).fontSize) : 0,
    };
  });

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
  window.SSQ.beat("ch1-lunch").jump("back");
  window.__ss.tick(0.05);
});
const saved = await page.evaluate(() => ({
  id: window.SSQ.ch1Continue.saved(),
  where: window.SSQ.ch1Continue.where(),
  step: window.__ss.op.ch1Lunch && window.__ss.op.ch1Lunch.step,
}));
g.check("a later lunch checkpoint saves the lunch part", saved.id === "lunch" && saved.where === "lunch" && saved.step === "back", saved);

await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ss && window.__ss.op && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await sleep(200);

await clickGame(page, 142.5, 541);
await frame(page);
await page.evaluate(() => window.__ss.drawFrame());

await sleep(400);
const menu = await measure(page);
g.check("a save: Chapter 1 shows the Continue screen", menu.showing === true && menu.root, menu.showing);
g.check("the big button names where you pick up (\"Continue: Day 2, lunch\"), then the named tiles, then Start over", menu.words[0] === "Continue: Day 2, lunch" && menu.words[menu.words.length - 1] === "Start over" && menu.names.join("|") === "1 \u00b7 Morning at home|2 \u00b7 The party|3 \u00b7 Night at home|4 \u00b7 Day 2 lunch", menu.words);
g.check("reached parts are numbered in play order", JSON.stringify(menu.numbers) === JSON.stringify(["1", "2", "3", "4"]), menu.numbers);
g.check("the tiles are two across and fill the width with a 16 px gutter", menu.cols === 2 && menu.n === 4 && Math.abs(menu.gutterL - 16) <= 1 && Math.abs(menu.gutterR - 16) <= 1 && menu.hScroll === false, { cols: menu.cols, gl: menu.gutterL, gr: menu.gutterR, vw: menu.vw });
g.check("every button is at least 44 px, and the page text is 16 px or more", menu.small === 0 && menu.overFont >= 16 && menu.contFont >= 20, menu);
g.check("no joystick and no big ACTION button on the Continue screen (menu screen)", menu.pads === 0 && /continue/.test(menu.menuAttr), menu);
g.check("each tile shows its own still (every picture loaded, none the same)", menu.loaded.every(Boolean) && new Set(menu.srcs).size === menu.n, menu.srcs);
g.check("Start over is smaller than the big button, and last", menu.over.css.h < menu.cont.css.h && menu.over.y > menu.cont.y, { over: menu.over, cont: menu.cont });
await page.screenshot({ path: join(shotDir, "continue-375.png") });

// Continue starts at the lunch part's first checkpoint, not the later step ("go on") that was saved from.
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
const askStep = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue;
  return { over: c.buttons().over };
});
await clickGame(page, askStep.over.cx, askStep.over.cy);
await frame(page);
const asked = await page.evaluate(() => ({
  key: localStorage.getItem(window.SSQ.engine().ssqKey("ch1-part")),
  showing: window.SSQ.ch1Continue.showing(),
  words: window.SSQ.ch1Continue.words(),
}));
g.check("Start over asks first: the save is still there and the question shows", asked.key === "lunch" && asked.showing && asked.words.includes("No, keep my place"), asked);
await page.evaluate(() => document.getElementById("ss-continue-over-no").click());
const keptNo = await page.evaluate(() => ({ key: localStorage.getItem(window.SSQ.engine().ssqKey("ch1-part")), showing: window.SSQ.ch1Continue.showing() }));
g.check("answering No keeps the save and the screen", keptNo.key === "lunch" && keptNo.showing, keptNo);
await page.evaluate(() => document.getElementById("ss-continue-over").click());
const cleared = await page.evaluate(() => {
  const before = localStorage.getItem(window.SSQ.engine().ssqKey("ch1-part"));
  document.getElementById("ss-continue-over-yes").click();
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
await sleep(500);
const grid = await measure(page);
g.check("a late save shows every part, two across, in four rows, scrolling down, with no sideways overflow", grid.n === 8 && grid.cols === 2 && grid.hScroll === false && grid.vScrolls && JSON.stringify(grid.numbers) === JSON.stringify(["1", "2", "3", "4", "5", "6", "7", "8"]) && grid.small === 0, grid);
g.check("the names are one per part in play order", grid.names.join("|") === "1 \u00b7 Morning at home|2 \u00b7 The party|3 \u00b7 Night at home|4 \u00b7 Day 2 lunch|5 \u00b7 The loading bay|6 \u00b7 Night in the hall|7 \u00b7 The vent room|8 \u00b7 Pickup day" && grid.words[0] === "Continue: pickup day", grid.names);

const stills = await page.evaluate(async () => {
  const ids = window.SSQ.ch1Continue.parts.map((p) => p.id);
  const sums = [];
  for (const id of ids) {
    const buf = await (await fetch("docs/continue-tiles/" + id + ".png")).arrayBuffer();
    const d = new Uint8Array(buf);
    let h = 0;
    for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0;
    sums.push({ id, bytes: d.length, h });
  }
  return { sums, loaded: [...document.querySelectorAll("#ss-continue [data-part] img")].map((i) => i.complete && i.naturalWidth === 480 && i.naturalHeight === 320) };
});
g.check("every part has its own still (8 files, 480 x 320, none the same picture), rendered from the game", stills.sums.length === 8 && stills.sums.every((q) => q.bytes > 5000) && new Set(stills.sums.map((q) => q.h)).size === 8 && stills.loaded.every(Boolean), stills);
await page.screenshot({ path: join(shotDir, "continue-375-late.png") });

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
  const want = { morning: "asleep", party: "P1", home: "night", lunch: "walkin", bay: "pa", evening: "wall", escape: "card", pickup: "box" };
  for (const id of ids) {
    window.__ss.game.state = "title";
    c.open();
    c.scrollTo(id);
    const box = c.box(id);
    const wide = false;
    const before = pageErrors.length;
    try {
      window.__ss.tapAt(box.cx, box.cy, false);
      window.__ss.ch1Pointer("up", box.cx, box.cy);
      window.__ss.tick(0.05);
      const got = mark()[id],
        // (the room each part starts in, in the combined round 9 game: the hall's snack counter for the lunch and the bay,
        // the hallway ("passage") for the evening's gallery, home for the rest)
        room = window.__ss.op.room,
        wantRoom = { morning: "closet", party: "closet", home: "closet", lunch: "hall", bay: "hall", evening: "passage", escape: "closet", pickup: "closet" }[id];
      if (c.where() !== id || !box || got !== want[id] || room !== wantRoom || wide) bad.push({ id, where: c.where(), got, room, full: !!box, wide });
    } catch (e) {
      bad.push({ id, error: String(e && e.message ? e.message : e) });
    }
    if (pageErrors.length > before) bad.push({ id, page: pageErrors.slice(before) });
  }
  window.removeEventListener("error", onError);
  return { bad: bad.slice(0, 8), n: ids.length, fails: bad.length };
});
g.check("each tile starts its part, in its starting room, with no page errors (" + landed.n + " parts)", landed.fails === 0, landed);

// (fixer 2 (a), 2026-11-28, outside play check 4) ↺ right after a tile starts a later part, and again once he has
// control, keeps that part: it never jumps back to the Day 1 morning (asleep in bed). The ?beat=day2 link the same.
const kept = await page.evaluate(() => {
  const c = window.SSQ.ch1Continue,
    ss = window.__ss,
    n = ss.op;
  const morningNow = () => !!(n.ch1Morning && ["asleep", "waking", "mopping", "mopped", "awake", "shake", "standup", "up"].includes(n.ch1Morning.step));
  const bad = [];
  for (const id of ["party", "home", "lunch", "bay", "evening", "escape", "pickup"]) {
    for (const when of ["start", "control"]) {
      ss.game.state = "title";
      c.open();
      c.scrollTo(id);
      const box = c.box(id);
      ss.tapAt(box.cx, box.cy, false);
      ss.ch1Pointer("up", box.cx, box.cy);
      ss.tick(0.05);
      if (when === "control") for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
      for (let i = 0; i < 3; i++) ss.tick(0.05);
      const room = n.room;
      ss.sectionReset();
      for (let i = 0; i < 4; i++) ss.tick(0.05);
      if (morningNow() || c.where() !== id) bad.push({ id, when, morning: n.ch1Morning && n.ch1Morning.step, where: c.where(), room, now: n.room });
    }
  }
  return bad;
});
g.check("(a) ↺ right after each later tile starts, and once he has control, keeps that part (never the Day 1 morning)", kept.length === 0, kept);
{
  const d2 = await g.open("?beat=day2", phone);
  await d2.page.evaluate(() => window.__ss.lockedReady);
  const r = await d2.page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    const out = {};
    for (const when of ["start", "control"]) {
      if (when === "control") for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
      ss.sectionReset();
      for (let i = 0; i < 4; i++) ss.tick(0.05);
      out[when] = { morning: n.ch1Morning && n.ch1Morning.step, home: n.ch1HomeMorning && n.ch1HomeMorning.step, scene: n.scene };
    }
    return out;
  });
  g.check("(a) ↺ after the ?beat=day2 link keeps Day 2's morning (never the Day 1 morning)", Object.values(r).every((v) => !v.morning && v.home && v.scene === "QB"), r);
  await d2.ctx.close();
}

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
await sleep(500);
const ipadFit = await measure(ip.page);
console.log("iPad grid:", JSON.stringify({ cols: ipadFit.cols, n: ipadFit.n }));
g.check("iPad: two across, targets at least 44 px, no sideways overflow, no controls", ipadFit.showing && ipadFit.cols === 2 && ipadFit.small === 0 && ipadFit.hScroll === false && ipadFit.pads === 0 && JSON.stringify(ipadFit.numbers) === JSON.stringify(["1", "2", "3", "4", "5", "6", "7", "8"]), ipadFit);
await ip.page.screenshot({ path: join(shotDir, "continue-ipad.png") });
g.check("no page errors on the iPad", ip.errors.length === 0, ip.errors);

await ip.ctx.close();
await g.finish("continue");
