/**
 * Round 9, fix 40b (Brian 2026-11-28: "even sometimes when he's getting out of the bed, there's some glitchiness").
 * Standing up from a bed pose (under it, asleep, sitting, lying) with his feet inside the bed puts them on the floor just
 * in front of it (room-model.js outOfBed, called by bridge.js on every pose change), so he is never drawn standing
 * inside the bed, behind its front.
 *   1. Under the bed at its middle, then standing: feet in front of the bed, same x.
 *   2. Standing from under the bed somewhere else (outside the bed): left where he is.
 *   3. A beat that stands him up and then places him (the morning's hop out of bed): its place wins.
 *   4. The party's come-out after hiding under the bed (party-capture.js calmFromHome): every frame he stands, his
 *      feet are outside the bed.
 *   SSQ_PORT_OFFSET=1700 node tests/bed-out.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { BED_OUT } = await import(pathToFileURL(join(root, "src", "modules", "room-model.js")).href);
const g = await startGame({ port: 9775, name: "bed-out" });
const { page, errors } = await g.open("?beat=party:P4", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate((B) => {
  const ss = window.__ss,
    n = ss.op,
    e = window.SSQ.engine(),
    out = {};
  const inBed = (x, y) => x > B.box.x0 && x < B.box.x1 && y > B.box.y0 && y < B.box.y1;
  n.room = "closet";
  e.set("sqPose", "under");
  e.place("sq", 205, 500);
  e.set("sqPose", "stand");
  out.one = e.pos("sq");
  e.set("sqPose", "under");
  e.place("sq", 400, 560);
  e.set("sqPose", "stand");
  out.two = e.pos("sq");
  e.set("sqPose", "sleep");
  e.place("sq", 205, 444);
  e.set("sqPose", "stand");
  e.place("sq", 330, 460);
  out.three = e.pos("sq");
  return out;
}, BED_OUT);
g.check("1. from under the bed's middle he stands on the floor in front of it", r.one.x === 205 && r.one.y === BED_OUT.front, r.one);
g.check("2. standing up outside the bed he stays where he is", r.two.x === 400 && r.two.y === 560, r.two);
g.check("3. a beat's own place after standing him up wins", r.three.x === 330 && r.three.y === 460, r.three);
// 4. frame by frame through the party's real hide-and-come-out at home
const { page: p2, errors: e2 } = await g.open("?beat=party:P4", { width: 375, height: 812 });
await p2.evaluate(() => (window.__ss.op.taught = new Set(["party-stare"])));
const comeOut = (flyer) => p2.evaluate((B, flyer) => {
  const ss = window.__ss,
    n = ss.op,
    e = window.SSQ.engine(),
    p = n.ch1PartyNow;
  const inBed = (x, y) => x > B.box.x0 && x < B.box.x1 && y > B.box.y0 && y < B.box.y1;
  // the alarm while he is at home without the flyer: he hides under the bed, the guard looks and goes
  for (let i = 0; i < 40 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
  n.room = "closet";
  e.place("sq", 305, 540);
  p.pose = "bed";
  p.flyer = flyer;
  e.set("sqPose", "under");
  e.place("sq", 205, 500);
  const capture = window.SSQ.beat("ch1-party");
  const ok = capture && capture.comeOutFromBed ? capture.comeOutFromBed() : false;
  const bad = [];
  let stood = 0;
  for (let i = 0; i < 120; i++) {
    ss.tick(0.05);
    if (n.room === "closet" && n.sqPose === "stand") (stood++, inBed(n.sq.x, n.sq.y) && bad.push([Math.round(n.sq.x), Math.round(n.sq.y)]));
  }
  return { ok, bad: bad.slice(0, 5), stood };
}, BED_OUT, flyer);
const r2 = await comeOut("bed"),
  r3 = await comeOut("paw");
g.check("4. the party's come-out from under the bed, back out to the hall: standing, his feet are never inside the bed", r2.ok && r2.stood > 5 && r2.bad.length === 0, r2);
g.check("4. the party's come-out from under the bed with the flyer (he stays home): standing, his feet are never inside the bed", r3.ok && r3.stood > 5 && r3.bad.length === 0, r3);
g.check("no page errors", errors.length === 0 && e2.length === 0, [...errors, ...e2]);
await g.finish("bed-out");
