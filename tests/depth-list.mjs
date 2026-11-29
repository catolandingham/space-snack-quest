/**
 * Round 9, the universal depth fix (room-model.js depthItems and addDepthSource; the hallway's people sorted by feet in
 * 14-ch1-day2.js). Brian 2026-11-28: "when Squatch walks by, the janitor with the pink slip glitches over him", "when he
 * walks by the bucket in the hallway, it's all of a sudden looks like the bucket's floating in space", the spill's edges
 * stopping in straight lines either side of him, and "you can walk right through the janitor".
 *   1. The hallway: Squatch with his feet below Mops's is drawn over him; with his feet above, Mops is drawn over him.
 *   2. The hallway bucket: feet below its floor line, he is drawn over it; above it, it is drawn over him.
 *   3. The wet streaks: the floor round him looks the same with him there as without (no box cut out of them).
 *   4. Held things go with their holder: the lunch bag in his paw and the pink slip in his paw are drawn right after him
 *      (feet plus a hair), so someone in front of him is drawn over them too.
 *   SSQ_PORT_OFFSET=1700 node tests/depth-list.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const RM = await import(pathToFileURL(join(root, "src", "modules", "room-model.js")).href);

const g = await startGame({ port: 9769, name: "depth-list" });
const { page, errors } = await g.open("?ch=1", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const r = await page.evaluate((half) => {
  const ss = window.__ss,
    n = ss.op,
    beat = window.SSQ.beat("ch1-lunch"),
    cv = document.querySelector("canvas"),
    c = cv.getContext("2d"),
    s = cv.width / 960,
    out = {};
  n.q = [];
  n.cur = null;
  ss.ch1JumpBeat(22);
  beat.jump("give");
  for (let i = 0; i < 160 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
  n.ctrl = false; // (no goal line in the grabs)
  const grab = (b) => c.getImageData(Math.round(b.x0 * s), Math.round(b.y0 * s), Math.round((b.x1 - b.x0) * s), Math.round((b.y1 - b.y0) * s)).data;
  const same = (a, b) => {
    let d = 0;
    for (let i = 0; i < a.length; i += 4) Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40 && d++;
    return d;
  };
  // who is on top where the two overlap: the overlap drawn with both, against each one alone
  const onTop = (place) => {
    place();
    ss.drawFrame();
    const box = { x0: n.sq.x - 20, x1: n.sq.x + 20, y0: n.sq.y - 70, y1: n.sq.y - 30 };
    const both = grab(box);
    const keepMo = n.moPose;
    n.moPose = "hidden";
    ss.drawFrame();
    const sqOnly = grab(box);
    n.moPose = keepMo;
    return same(both, sqOnly);
  };
  const mo = { x: 600, y: 470 };
  Object.assign(n.mo, mo, { f: -1 });
  n.moPose = "stand";
  n.sqPose = "stand";
  out.sqInFront = onTop(() => Object.assign(n.sq, { x: mo.x + 10, y: mo.y + 30, f: 1 }));
  out.sqBehind = onTop(() => Object.assign(n.sq, { x: mo.x + 10, y: mo.y - 30, f: 1 }));
  // 2. the bucket
  n.moPose = "hidden";
  const B = ss.op && window.SSQ.engine().roomSolids().find((b) => b.id === "hall-bucket");
  out.bucket = B;
  const atBucket = (dy) => {
    Object.assign(n.sq, { x: (B.x0 + B.x1) / 2, y: (dy > 0 ? B.y1 : B.y0) + dy, f: 1 });
    ss.drawFrame();
    const box = { x0: B.x0 + 6, x1: B.x1 - 6, y0: B.y0 - 30, y1: B.y0 };
    const both = grab(box);
    const keep = n.sq.x;
    n.sq.x = -500;
    ss.drawFrame();
    const bucketOnly = grab(box);
    n.sq.x = keep;
    return same(both, bucketOnly);
  };
  out.frontOfBucket = atBucket(6);
  out.behindBucket = atBucket(-20);
  // 3. the wet streaks round him
  const st = window.__ss.op.ch1Lunch || beat.debug().state;
  const bagWas = st.bag;
  st.bag = ""; // (no bag in his paw beside him for this grab)
  st.wet = [];
  for (let x = 300; x < 700; x += 8) st.wet.push({ x, y: 560 });
  // (x 360, clear of the office's opening: there the keypad shows while he is near it, hallway v7, round 9 fix 59)
  Object.assign(n.sq, { x: 360, y: 600, f: 1 });
  ss.drawFrame();
  const side = (x) => ({ x0: x, x1: x + 24, y0: 552, y1: 568 });
  // (beside him, just outside his drawing, where the old box round him cut the streaks)
  const near = [side(360 + half + 4), side(360 - half - 28)].map(grab);
  n.sq.x = -500;
  ss.drawFrame();
  const bare = [side(360 + half + 4), side(360 - half - 28)].map(grab);
  out.streakCut = near.map((a, i) => same(a, bare[i]));
  // 4. held things
  Object.assign(n.sq, { x: 500, y: 500 });
  st.bag = bagWas || "paw";
  const items = window.SSQ.depthItems([], null, null, c);
  out.bagY = (items.find((q) => Math.abs(q.y - (n.sq.y + 0.01)) < 1e-6) || {}).y;
  out.sqY = n.sq.y;
  return out;
}, RM.drawnHalf("sq", "passage"));
g.check("hallway: Squatch with his feet below Mops's is drawn over him", r.sqInFront < 20, r);
g.check("hallway: Squatch with his feet above Mops's is drawn under him", r.sqBehind > 60, r);
g.check("hallway bucket: it is solid (a floor strip as wide as its drawing)", !!r.bucket && r.bucket.x1 - r.bucket.x0 > 40, r.bucket);
g.check("hallway bucket: feet below its floor line, he is drawn over it", r.frontOfBucket > 20, r);
g.check("hallway bucket: feet above its floor line, it is drawn over him", r.behindBucket < 60 && r.frontOfBucket > 10 * r.behindBucket, r);
g.check("hallway: the wet streaks beside him look the same with him there (no box cut round him)", r.streakCut.every((d) => d < 8), r.streakCut);
g.check("held things: the lunch bag in his paw is drawn right after him (his feet plus a hair)", r.bagY > r.sqY && r.bagY - r.sqY < 0.1, r);
g.check("no page errors", errors.length === 0, errors);
await page.close();
await g.finish("depth-list");
