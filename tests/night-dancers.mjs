/**
 * Fix 50, the slow-dancing couple (src/modules/night-dancers.js, on night one's walk through the main hall, step
 * nighthall). No new words.
 *   1. Their cones are not drawn while Squatch is far from them.
 *   2. Standing near them, a cone is drawn.
 *   3. Held in a cone: the one capture rule starts, and its witness is one of the couple.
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
  const spot = (i) => ({ x: D.x + (i === 0 ? -1 : 1) * (D.apart / 2), y: D.y + (i === 0 ? -6 : 8) });
  const aim = () => {
    const d = n.ch1Evening.dancers,
      a = d.t * D.sweep,
      p = spot(0);
    n.sq.x = p.x + Math.cos(a) * 55;
    n.sq.y = p.y + Math.sin(a) * 36;
    n.sqPose = "stand";
    n.ch1Evening.pose = "stand";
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
  out.drawn = ((B.debug().drew || {}).dancers || []).length;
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
g.check("1. far from the couple, their cones are not drawn", r.farShow.length > 10 && r.farShow.every((s) => s === 0), r.farShow.slice(0, 4));
g.check("2. near them, a cone is drawn", r.nearShow > 0, r.nearShow);
g.check("3. held in a cone: the alarm starts, one of the couple its witness", !!r.alarm && NIGHT_DANCERS.ids.includes(r.alarm.by) && r.alarm.who === "who-tourist", r.alarm);
g.check("the couple is drawn", r.drawn === 2, r.drawn);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-dancers");
