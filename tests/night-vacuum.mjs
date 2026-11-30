/**
 * Fix 50, the tiny robot vacuum (src/modules/night-vacuum.js, on night one's walk through the hallway, step backway).
 * No new words. Its body is the camera feeds' side-view vacuum. Seeing Squatch, it beeps and spins before the alarm.
 *   1. Its cone is drawn whole while it is on screen, even with Squatch far.
 *   2. Standing near it, its cone is drawn.
 *   3. Held in its cone: it beeps and spins, and only then does the one capture rule start, with it as the witness.
 *   4. With Squatch standing in it, the cone still shows past his outline.
 *   SSQ_PORT_OFFSET=2600 node tests/night-vacuum.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { NIGHT_VACUUM } = await import(pathToFileURL(join(root, "src", "modules", "night-vacuum.js")).href);
const g = await startGame({ port: 9813, name: "night-vacuum" });
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 700));
const r = await page.evaluate((V) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  const ready = () => n.ctrl && !n.cur && !n.q.length;
  for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  B.jumpBeat("backway");
  for (let i = 0; i < 40 && !ready(); i++) ss.tick(0.05);
  const out = { step: n.ch1Evening.step, room: n.room, farShow: [], earlyAlarm: false, spun: 0, beeped: 0 };
  const mine = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === V.id);
  // clear of both doorways and of a long cone
  const park = () => ((n.sq.x = 80), (n.sq.y = 220), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  // His small cone starts at his eyes. Stand so that point is inside Squatch (the game's own sight test).
  const aim = () => {
    const v = n.ch1Evening.vacuum;
    n.sq.x = v.x + Math.cos(v.a) * 14;
    n.sq.y = v.y + Math.sin(v.a) * 6;
    n.sqPose = "stand";
    n.ch1Evening.pose = "stand";
  };
  let x0 = null,
    y0 = null,
    moved = 0;
  for (let i = 0; i < 30; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    const v = n.ch1Evening.vacuum;
    x0 == null && ((x0 = v.x), (y0 = v.y));
    moved = Math.max(moved, Math.hypot(v.x - x0, v.y - y0));
    const c = mine();
    out.farShow.push(c.length ? c[0].show || 0 : -1);
  }
  out.moved = Math.round(moved);
  aim();
  ss.tick(0.02);
  ss.drawFrame();
  out.nearShow = mine().length ? mine()[0].show || 0 : 0;
  // a point on the cone well past his body, against the same point with the cone gone
  const cone = mine()[0];
  if (cone) {
    const dist = cone.len * 0.7,
      px = cone.ox + Math.cos(cone.a) * dist,
      py = cone.oy + Math.sin(cone.a) * dist,
      cv = document.querySelector("canvas"),
      g = cv.getContext("2d"),
      sc = cv.width / 960,
      pix = (x, y) => g.getImageData(Math.round(x * sc), Math.round(y * sc), 1, 1).data;
    out.past = Math.round(Math.hypot(px - n.sq.x, py - (n.sq.y - 30)));
    const on = pix(px, py);
    park();
    ss.drawFrame();
    const off = pix(px, py);
    out.pastYellow = on[0] + on[1] - on[2] - (off[0] + off[1] - off[2]);
    aim();
  }
  out.drawn = !!((B.debug().drew || {}).vacuum);
  for (let i = 0; i < 8; i++) {
    aim();
    ss.tick(0.05);
    out.earlyAlarm = out.earlyAlarm || !!n.ch1Evening.alarm;
    const v = n.ch1Evening.vacuum;
    out.spun = Math.max(out.spun, v.spin || 0);
    out.beeped = v.beeped || 0;
  }
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    aim();
    ss.tick(0.05);
    const v = n.ch1Evening.vacuum;
    out.spun = Math.max(out.spun, v.spin || 0);
    out.beeped = v.beeped || 0;
  }
  const a = n.ch1Evening.alarm;
  out.alarm = a ? { by: a.w && a.w.id, who: a.who || "" } : null;
  return out;
}, NIGHT_VACUUM);
g.check("night one's walk through the hallway, on the way home, is up", r.step === "backway" && r.room === "passage", r);
g.check("it patrols", r.moved > 15, r.moved);
g.check("1. far from it, its cone is still drawn whole (the shared strength)", r.farShow.length > 10 && r.farShow.every((s) => s === 1), r.farShow.slice(0, 4));
g.check("2. near it, its cone is drawn", r.nearShow > 0, r.nearShow);
g.check("4. the cone shows past Squatch", r.past > 40 && r.pastYellow > 25, r);
g.check("3. it beeps and spins before the alarm", !r.earlyAlarm && r.beeped >= 1 && r.spun > 0.2, r);
g.check("3. held in its cone: the alarm starts, it the witness", !!r.alarm && r.alarm.by === NIGHT_VACUUM.id && r.alarm.who === "who-robot", r.alarm);
g.check("it is drawn", r.drawn, r.drawn);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-vacuum");
