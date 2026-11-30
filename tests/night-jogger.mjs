/**
 * Fix 50, the night jogger (src/modules/night-jogger.js, on night one's walk through the hallway, step nightway).
 * No new words. His drawing is the camera feeds' runner.
 *   1. While he is on screen his cone is drawn whole (the shared strength), even with Squatch far; out of sight, no cone.
 *   2. Standing near him, his cone is drawn.
 *   3. Held in his cone: the one capture rule starts, and he is its witness.
 *   SSQ_PORT_OFFSET=2600 node tests/night-jogger.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { NIGHT_JOGGER } = await import(pathToFileURL(join(root, "src", "modules", "night-jogger.js")).href);
const g = await startGame({ port: 9812, name: "night-jogger" });
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 700));
const r = await page.evaluate((J) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  const ready = () => n.ctrl && !n.cur && !n.q.length;
  for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  B.jumpBeat("nightway");
  for (let i = 0; i < 40 && !ready(); i++) ss.tick(0.05);
  const out = { step: n.ch1Evening.step, room: n.room, farShow: [], offCone: 0 };
  // out of sight first: no cone, nothing drawn
  for (let i = 0; i < 10; i++) {
    ss.tick(0.05);
    ss.drawFrame();
    ((B.debug().drew || {}).cones || []).some((c) => c.id === J.id) && out.offCone++;
  }
  n.ch1Evening.jogger.t = J.gap + 0.3;
  const mine = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === J.id);
  const park = () => ((n.sq.x = 80), (n.sq.y = 560), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const aim = () => {
    const j = n.ch1Evening.jogger,
      a = J.tilt;
    n.sq.x = j.x + Math.cos(a) * 70;
    n.sq.y = J.y + Math.sin(a) * 36;
    n.sqPose = "stand";
    n.ch1Evening.pose = "stand";
  };
  let moved = 0,
    x0 = null;
  for (let i = 0; i < 30; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    const j = n.ch1Evening.jogger;
    x0 == null && (x0 = j.x);
    moved = Math.max(moved, Math.abs(j.x - x0));
    const c = mine();
    out.farShow.push(c.length ? c[0].show || 0 : -1);
  }
  out.moved = Math.round(moved);
  aim();
  ss.tick(0.02);
  ss.drawFrame();
  out.nearShow = mine().length ? mine()[0].show || 0 : 0;
  out.drawn = !!((B.debug().drew || {}).jogger);
  for (let i = 0; i < 50 && !n.ch1Evening.alarm; i++) {
    aim();
    ss.tick(0.05);
    ss.drawFrame();
  }
  const a = n.ch1Evening.alarm;
  out.alarm = a ? { by: a.w && a.w.id, who: a.who || "" } : null;
  return out;
}, NIGHT_JOGGER);
g.check("night one's walk through the hallway, on the way to the bay, is up", r.step === "nightway" && r.room === "passage", r);
g.check("he runs his loop", r.moved > 30, r.moved);
g.check("1. out of sight, he has no cone", r.offCone === 0, r.offCone);
g.check("1. on screen, his cone is drawn whole even with Squatch far", r.farShow.length > 10 && r.farShow.every((s) => s === 1), r.farShow.slice(0, 4));
g.check("2. near him, his cone is drawn whole", r.nearShow === 1, r.nearShow);
g.check("3. held in his cone: the alarm starts, him its witness", !!r.alarm && r.alarm.by === NIGHT_JOGGER.id && r.alarm.who === "who-tourist", r.alarm);
g.check("he is drawn", r.drawn, r.drawn);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-jogger");
