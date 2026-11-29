/**
 * Round 9, depth in the rooms that draw their own people: the party hall (party-draw.js drawHall, room-model.js
 * HALL_BASELINES, picture-cutout.js). Brian 2026-11-28 asked for one rule everywhere: props people walk near are drawn
 * in one list with them, by the feet.
 *   1. Squatch standing behind the middle plant (feet above its pot's floor line): the plant is painted over him, so
 *      the pot looks the same as with nobody there.
 *   2. In front of it (feet below the pot): he is drawn over the pot, and the plant is not painted over anyone.
 *   3. Behind a bar stool: the stool is listed as painted over him.
 *   4. Nobody stands inside anybody: a guest on his feet, a frame later he is beside her.
 *   SSQ_PORT_OFFSET=1700 node tests/hall-depth.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { HALL_BASELINES } = await import(pathToFileURL(join(root, "src", "modules", "room-model.js")).href);
const g = await startGame({ port: 9773, name: "hall-depth" });
const { page, errors } = await g.open("?beat=party:P6", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
await new Promise((r) => setTimeout(r, 1200));
const r = await page.evaluate((HB) => {
  const ss = window.__ss,
    n = ss.op,
    P = window.SSQ.beat("ch1-party"),
    p = n.ch1PartyNow,
    cv = document.querySelector("canvas"),
    c = cv.getContext("2d"),
    s = cv.width / 960,
    out = {};
  n.ctrl = false;
  // (everyone else out of the way, so only he and the things are in the grabs)
  for (const q of Object.values(p.people)) Object.assign(q, { x: 40, y: 600, task: "wait", wait: 99 });
  const grab = (b) => c.getImageData(Math.round(b.x0 * s), Math.round(b.y0 * s), Math.round((b.x1 - b.x0) * s), Math.round((b.y1 - b.y0) * s)).data;
  const diff = (a, b) => {
    let d = 0;
    for (let i = 0; i < a.length; i += 4) Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40 && d++;
    return d;
  };
  const at = (x, y) => (Object.assign(n.sq, { x, y, f: 1, moving: false }), (p.pose = "stand"), (n.sqPose = "stand"), ss.drawFrame());
  const pl = HB.plant,
    pot = { x0: pl.x0 + 14, x1: pl.x1 - 14, y0: pl.back - 30, y1: pl.back + 10 };
  at(-500, 600);
  const potEmpty = grab(pot);
  at((pl.x0 + pl.x1) / 2, pl.back - 4);
  out.behind = diff(grab(pot), potEmpty);
  out.behindOver = (P.now().hallDepth || []).map((q) => q.id + ":" + q.over.join(","));
  at((pl.x0 + pl.x1) / 2, pl.back + 40);
  out.front = diff(grab(pot), potEmpty);
  out.frontOver = (P.now().hallDepth || []).filter((q) => q.over.includes("sq")).length;
  const st = HB["stool-low"];
  at((st.x0 + st.x1) / 2, st.back - 6);
  out.stool = (P.now().hallDepth || []).filter((q) => q.id === "stool-low" && q.over.includes("sq")).length;
  return out;
}, HALL_BASELINES);
g.check("1. behind the plant, the plant is painted over him (its pot looks as with nobody there)", r.behind < 15 && r.behindOver.includes("plant:sq"), r);
g.check("2. in front of the plant he is drawn over its pot, and nothing is painted over anyone", r.front > 100 && r.frontOver === 0, r);
g.check("3. behind a bar stool, the stool is painted over him", r.stool === 1, r.stool);
// 4. Nobody stands inside anybody (play check 2026-11-28: Squatch in a guest's feet twice in day 1): a guest standing on
// his feet, one frame later he is beside her, not inside her feet.
const r4 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    p = n.ch1PartyNow,
    g = p.people.teal;
  n.ctrl = true;
  n.q = [];
  n.cur = null;
  p.pose = "stand";
  n.sqPose = "stand";
  Object.assign(n.sq, { x: 600, y: 470, moving: false });
  Object.assign(g, { x: 604, y: 472, task: "wait", wait: 99 });
  ss.tick(0.05);
  const inFeet = Math.abs(n.sq.x - g.x) < 25 && n.sq.y > g.y - 14 && n.sq.y < g.y + 8;
  return { sq: [Math.round(n.sq.x), Math.round(n.sq.y)], g: [Math.round(g.x), Math.round(g.y)], inFeet };
});
g.check("4. a guest who stands on his feet: a frame later he is beside her, not inside her feet", !r4.inFeet, r4);
g.check("no page errors", errors.length === 0, errors);
await g.finish("hall-depth");
