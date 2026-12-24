/**
 * Leg 3 is Zip's pretzel-ship hold, the same look as Leg 2: a warm cabin, an orange ship, plain Squatch, no barrel,
 * and none of the green ship's lines. A robot plays it at 390x844, ends it, and Chapter 4 starts.
 *   node tests/leg3-hold.mjs
 */
import { join } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9190, name: "leg3-hold" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "leg3-hold");
mkdirSync(SHOTS, { recursive: true });
const src = readFileSync(join(root, "ship", "leg3.html"), "utf8");

// The lines and things the old green ship left behind.
const REMOVED = ["Shh. Barrels don't talk.", "The goat stays champion!", "Barrels don't talk"];
g.check("no barrel in the page: no prop, no spot, no word", !/barrel/i.test(src), (src.match(/.{0,40}barrel.{0,40}/i) || [])[0]);
g.check("none of the removed lines is in the page", REMOVED.every((l) => !src.includes(l)), REMOVED.filter((l) => src.includes(l)));
g.check("no goat disguise anywhere in the page (Squatch is drawn plain)", !/goat disguise/i.test(src) && src.includes('return m + " plain"'));
g.check("the kept lines are still there", src.includes('"Will they know me?"') && src.includes('"You\'re hard to miss."') && src.includes('"A whole family. Like ME."') && src.includes('"Still our song, kiddo."'));
g.check("the hold is Leg 2's wall, floor and bench colours", ["#e6c49a", "#c4a06a", "#a8743a", "#6b4428", "#8a5a32"].every((c) => src.includes(c)) && !src.includes("#7c5cd6"));

const { ctx, page, errors } = await g.open("?ship=3&debug=1", { width: 390, height: 844 });
const inFrame = (fn, ...a) => page.evaluate(fn, ...a);
async function state() {
  return page.evaluate(() => {
    const f = document.getElementById("ssq-ship-leg");
    const w = f && f.contentWindow;
    return w && w.__shipLeg ? w.__shipLeg.debug() : null;
  });
}
async function tap(x, y) {
  await page.evaluate(([x, y]) => {
    const w = document.getElementById("ssq-ship-leg").contentWindow;
    const cv = w.document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const base = { bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: "touch", isPrimary: true };
    cv.dispatchEvent(new w.PointerEvent("pointerdown", { ...base, button: 0, buttons: 1 }));
    cv.dispatchEvent(new w.PointerEvent("pointerup", { ...base, button: 0, buttons: 0 }));
  }, [x, y]);
}
let d = null;
for (let i = 0; i < 60 && !(d && d.phase); i++) { await sleep(100); d = await state(); }
g.check("Leg 3 opens on the takeoff", d && d.phase === "takeoff", d && d.phase);
await sleep(1200);
await page.screenshot({ path: join(SHOTS, "takeoff-390x844.png") });
const orange = await page.evaluate(() => {
  const canvas = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas");
  const px = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let n = 0;
  for (let p = 0; p < px.length; p += 16) if (px[p] > 180 && px[p + 1] > 90 && px[p + 1] < 190 && px[p + 2] < 100) n++;
  return n;
});
g.check("the ship leaving Phobos is pretzel orange", orange > 20, orange);

// to the cabin (the card, then OK)
await inFrame(() => { const c = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas"); c.__leg.phase = "card"; });
d = await state();
const ok = d.buttons.find((b) => b.id === "ok");
if (ok) await tap(ok.x + ok.w / 2, ok.y + ok.h / 2);
await sleep(400);
await inFrame(() => { const c = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas"); c.__leg.phase = "cabin"; c.__leg.t = 4; });
await sleep(300);
await page.screenshot({ path: join(SHOTS, "hold-390x844.png") });
const hold = await page.evaluate(() => {
  const canvas = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas");
  const px = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let tan = 0, sea = 0, brown = 0;
  for (let p = 0; p < px.length; p += 24) {
    const r = px[p], gch = px[p + 1], b = px[p + 2];
    if (r > 200 && gch > 160 && gch < 220 && b > 120 && b < 180) tan++;
    if (r > 140 && r < 190 && gch > 180 && b > 170) sea++;
    if (r > 140 && r < 180 && gch > 100 && gch < 125 && b > 50 && b < 70) brown++;
  }
  return { tan, sea, brown, phase: canvas.__leg.phase, skipH: (canvas.__leg.buttons.find((b) => b.id === "skip") || { h: 0 }).h };
});
g.check("the cabin is the warm hold (tan wall, brown floor), not the sea-green gas ship", hold.phase === "cabin" && hold.tan > 500 && hold.sea < hold.tan / 10 && hold.brown > 200, hold);
g.check("SKIP is a 44 px target", hold.skipH >= 44, hold);

// Tap where the barrel used to stand: nothing speaks, nothing moves.
d = await state();
await tap(d.W * 0.865, d.rects.win.y + d.rects.win.h + (d.H - (d.rects.win.y + d.rects.win.h)) * 0.2);
await sleep(300);
const afterOld = await state();
g.check("the old barrel's place does nothing", !afterOld.bubble && afterOld.talkI < 0, afterOld.bubble);

// Play the talk, collecting every bubble, and tap the other things; no removed line may ever show.
const seen = new Set();
const t0 = Date.now();
while (Date.now() - t0 < 20000) {
  d = await state();
  if (d.bubble) seen.add(d.bubble);
  if (d.talked) break;
  const m = d.rects.mops;
  if (d.talkI < 0) await tap(m.x + m.w / 2, m.y + Math.min(m.h / 2, 40)); else await tap(d.W / 2, Math.min(d.H * 0.4, 280));
  await sleep(250);
}
d = await state();
g.check("the talk finishes", d.talked, d.talkI);
const board = d.rects.board, bench = d.rects.spot;
await tap(board.x + board.w / 2, board.y + board.h / 2);
await sleep(1800);
d = await state(); if (d.bubble) seen.add(d.bubble);
await tap(bench.x + bench.w / 2, bench.y + bench.h / 2);
await sleep(3500);
d = await state(); if (d.bubble) seen.add(d.bubble);
const said = [...seen];
g.check("the kept lines show", said.includes("Will they know me?") && said.includes("You're hard to miss."), said);
g.check("no removed line shows on screen", said.every((l) => !REMOVED.includes(l)), said);
g.check("Squatch is plain in the hold (mood has no disguise, no dressed flag)", await inFrame(() => !document.getElementById("ssq-ship-leg").contentWindow.SHIP_SQUATCH_DRESSED));
await page.screenshot({ path: join(SHOTS, "line-390x844.png") });

// The shelf, then the end: DONE PLAYING lands, NEXT starts Chapter 4.
d = await state();
const shelf = d.rects.shelf;
await tap(shelf.x + shelf.w / 2, shelf.y + shelf.h / 2);
for (let i = 0; i < 40 && (await state()).phase !== "shelf"; i++) await sleep(100);
await sleep(300);
await page.screenshot({ path: join(SHOTS, "shelf-390x844.png") });
d = await state();
g.check("the shelf opens with 13 games", d.phase === "shelf" && d.buttons.filter((b) => /^game\d+$/.test(b.id)).length === 13, d.phase);
// Backgammon is the first tile (Brian, 2026-12-12): it opens ship/backgammon.html over the cabin, and SKIP brings the cabin back.
const bgTile = d.buttons.find((b) => b.id === "game0");
g.check("the first tile is BACKGAMMON and Leg 3 lists it once", /id: "backgammon", folder: "game13-backgammon", name: "BACKGAMMON"/.test(src) && src.split('id: "backgammon"').length === 2, !!bgTile);
await tap(bgTile.x + bgTile.w / 2, bgTile.y + bgTile.h / 2);
await page.waitForFunction(() => { try { const f = document.getElementById("ssq-ship-game"); const c = f && f.contentWindow.document.querySelector("canvas"); return !!(c && c.getBoundingClientRect().width > 0 && f.contentWindow.document.querySelector("canvas").__bg); } catch (e) { return false; } }, { timeout: 8000 });
const bgSrc = await page.evaluate(() => document.getElementById("ssq-ship-game").getAttribute("src"));
g.check("the BACKGAMMON tile opens ship/backgammon.html", /ship\/backgammon\.html/.test(bgSrc), bgSrc);
await sleep(400);
await page.screenshot({ path: join(SHOTS, "backgammon-390x844.png") });
await page.evaluate(() => { const f = document.getElementById("ssq-ship-game"); const w = f.contentWindow; const c = w.document.querySelector("canvas"); const r = c.getBoundingClientRect(); const o = { bubbles: true, clientX: r.right - 24, clientY: r.top + 28, pointerId: 2, pointerType: "touch", isPrimary: true, button: 0 }; c.dispatchEvent(new w.PointerEvent("pointerdown", { ...o, buttons: 1 })); w.dispatchEvent(new w.PointerEvent("pointerup", { ...o, buttons: 0 })); });
await page.waitForFunction(() => !document.getElementById("ssq-ship-game"), { timeout: 5000 });
for (let i = 0; i < 40 && !(await state()).buttons.some((b) => b.id === "doneplaying"); i++) await sleep(100);
d = await state();
g.check("leaving BACKGAMMON returns to the cabin with DONE PLAYING", d.phase === "cabin" && d.buttons.some((b) => b.id === "doneplaying"), d.phase);
for (let i = 0; i < 40 && !(await state()).buttons.some((b) => b.id === "doneplaying"); i++) await sleep(100);
d = await state();
const done = d.buttons.find((b) => b.id === "doneplaying");
g.check("DONE PLAYING is there", !!done, d.buttons.map((b) => b.id));
if (done) await tap(done.x + done.w / 2, done.y + done.h / 2);
for (let i = 0; i < 150 && !((await state()).phase === "arrived" && (await state()).buttons.some((b) => b.id === "next")); i++) await sleep(100);
d = await state();
await page.screenshot({ path: join(SHOTS, "arrived-390x844.png") });
const next = d.buttons.find((b) => b.id === "next");
g.check("the leg lands and offers NEXT", d.phase === "arrived" && !!next, d.phase);
if (next) await tap(next.x + next.w / 2, next.y + next.h / 2);
await page.waitForFunction(() => String(window.__ss.op.scene || "").startsWith("M"), { timeout: 8000 }).catch(() => {});
const scene = await page.evaluate(() => String(window.__ss.op.scene || ""));
g.check("the leg ends and Chapter 4 starts", scene.startsWith("M"), scene);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("leg3-hold");
