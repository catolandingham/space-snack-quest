/**
 * Fix 50, the slow-dancing couple (src/modules/night-dancers.js, on night one's walk through the main hall, step
 * nighthall). No new words.
 *   1. Their cones are drawn whole while they are on screen, even with Squatch far.
 *   2. Standing near them, a cone is drawn.
 *   3. Held in a cone: the one capture rule starts, and its witness is one of the couple.
 *   4. They are one pair on one feet line. Squatch with his feet in front of that line is drawn over them;
 *      with his feet behind it, they are drawn over him.
 *   SSQ_PORT_OFFSET=2600 node tests/night-dancers.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { NIGHT_DANCERS } = await import(pathToFileURL(join(root, "src", "modules", "night-dancers.js")).href);
const g = await startGame({ port: 9811, name: "night-dancers" });
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 700));
const r = await page.evaluate((D) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  const ready = () => n.ctrl && !n.cur && !n.q.length;
  for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  B.jumpBeat("nighthall");
  for (let i = 0; i < 40 && !ready(); i++) ss.tick(0.05);
  const out = { step: n.ch1Evening.step, room: n.room, farShow: [], nearShow: 0 };
  const cones = () => ((B.debug().drew || {}).cones || []).filter((c) => D.ids.includes(c.id));
  const park = () => ((n.sq.x = 120), (n.sq.y = 580), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const spot = (i) => ({ x: D.x + (i === 0 ? -1 : 1) * (D.hold / 2), y: D.y });
  const aim = () => {
    const d = n.ch1Evening.dancers,
      a = d.t * D.sweep,
      p = spot(0);
    n.sq.x = p.x + Math.cos(a) * 55;
    n.sq.y = p.y + Math.sin(a) * 36;
    n.sqPose = "stand";
    n.ch1Evening.pose = "stand";
  };
  // one pair, and who is drawn on top where the two overlap
  const cv = document.querySelector("canvas"),
    ctx = cv.getContext("2d"),
    sc = cv.width / 960,
    grab = (b) => ctx.getImageData(Math.round(b.x0 * sc), Math.round(b.y0 * sc), Math.max(1, Math.round((b.x1 - b.x0) * sc)), Math.max(1, Math.round((b.y1 - b.y0) * sc))).data,
    diff = (a, b) => {
      let d = 0;
      for (let i = 0; i < a.length; i += 4) Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40 && d++;
      return d;
    },
    // the pair's legs, which Squatch's head covers when his feet are in front of theirs
    overlap = { x0: D.x - 14, x1: D.x + 14, y0: D.y - 22, y1: D.y - 4 };
  const cover = (y) => {
    n.sq.x = D.x;
    n.sq.y = y;
    n.sqPose = "stand";
    n.ch1Evening.pose = "stand";
    ss.drawFrame();
    const both = grab(overlap);
    const keep = n.ch1Evening.dancers;
    n.ch1Evening.dancers = null;
    ss.drawFrame();
    const sqOnly = grab(overlap);
    n.ch1Evening.dancers = keep;
    n.sq.x = -400;
    ss.drawFrame();
    const pairOnly = grab(overlap);
    n.ch1Evening.dancers = keep;
    return { sq: diff(both, sqOnly), pair: diff(both, pairOnly) };
  };
  for (let i = 0; i < 24; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    const mine = cones();
    out.farShow.push(mine.length ? Math.max(...mine.map((c) => c.show || 0)) : -1);
  }
  aim();
  ss.tick(0.02);
  ss.drawFrame();
  out.nearShow = Math.max(0, ...cones().map((c) => c.show || 0));
  out.front = cover(D.y + 36);
  out.behind = cover(D.y - 80);
  out.pair = (B.debug().drew || {}).pair || null;
  let alarm = null;
  for (let i = 0; i < 50 && !n.ch1Evening.alarm; i++) {
    aim();
    ss.tick(0.05);
    ss.drawFrame();
  }
  const a = n.ch1Evening.alarm;
  alarm = a ? { by: a.w && a.w.id, who: a.who || "" } : null;
  out.alarm = alarm;
  out.step = n.ch1Evening.step;
  return out;
}, NIGHT_DANCERS);
g.check("night one's walk through the main hall is up", r.step === "nighthall" && r.room === "hall", r);
g.check("1. far from the couple, their cones are still drawn whole (the shared strength)", r.farShow.length > 10 && r.farShow.every((s) => s === 1), r.farShow.slice(0, 4));
g.check("2. near them, a cone is drawn", r.nearShow > 0, r.nearShow);
g.check("3. held in a cone: the alarm starts, one of the couple its witness", !!r.alarm && NIGHT_DANCERS.ids.includes(r.alarm.by) && r.alarm.who === "who-tourist", r.alarm);
g.check("4. they are one pair on one feet line", !!r.pair && r.pair.y === NIGHT_DANCERS.y && r.pair.x === NIGHT_DANCERS.x, r.pair);
g.check("4. Squatch in front of that line is drawn over them", r.front.sq < 25 && r.front.pair > 40, r.front);
g.check("4. Squatch behind that line is drawn under them", r.behind.sq > r.behind.pair && r.behind.sq > 40, r.behind);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-dancers");
